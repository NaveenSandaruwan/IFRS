# Security Review — IFRS Lease Management System

**Date:** 2026-08-15
**Scope:** `Backend/IFRS` (ASP.NET Core / EF Core / PostgreSQL), `Frontend` (React + Vite), `Database` scripts, CI workflow
**Branch reviewed:** `value-to-sqft-visualization` @ `b920557`
**Method:** Manual source review (static). No dynamic testing or dependency CVE scan was performed.

---

## Summary

| Severity | Count |
|---|---|
| Critical | 2 |
| High | 6 |
| Medium | 7 |
| Low | 6 |
| **Total** | **21** |

**Headline:** two issues make the rest largely moot. The JWT signing key is committed in `appsettings.json`, so anyone with repo access can mint a valid admin token. And almost every write/delete endpoint is protected by a bare `[Authorize]` with no role check — role enforcement lives almost entirely in the React UI, which is trivially bypassed by calling the API directly.

The good news: no SQL injection (EF Core LINQ throughout, no raw SQL), no `dangerouslySetInnerHTML` or `eval` in the frontend, passwords are hashed with BCrypt, refresh tokens are stored hashed (SHA-256) and rotated on use, and the approval workflow has optimistic-concurrency snapshots.

---

## Critical

### C-1 — JWT signing key committed to source control
**Files:** [appsettings.json:9](Backend/IFRS/appsettings.json#L9), [Program.cs:75](Backend/IFRS/Program.cs#L75), [JwtService.cs:22](Backend/IFRS/services/JwtService.cs#L22)

```json
"Jwt": { "Key": "IFRS_SuperSecretKey_ChangeThisInProduction_2026" }
```

`appsettings.json` is git-tracked (confirmed via `git ls-files`). The symmetric HS256 key is the only thing standing between an attacker and a forged token. Anyone who can read the repo — current developers, former developers, anyone who ever cloned it, anyone who gets a copy of the build output — can forge a token with `role: admin` and any `sub`, and the API will accept it. Token expiry, refresh-token rotation, and BCrypt password hashing all become irrelevant.

The key is also low-entropy and human-guessable in structure.

**Impact:** Complete authentication and authorization bypass. Full read/write access to all lease, lessor, branch, banking, and user data.

**Fix:** Rotate the key immediately (invalidates all issued tokens — expected). Move it to environment variables / user-secrets / a secret manager. Generate ≥256 bits of entropy: `openssl rand -base64 48`. Fail startup loudly if `Jwt:Key` is absent rather than falling back to `string.Empty` as `Program.cs:75` currently does — an empty key means every token validates against a degenerate key. Purge the value from git history (`git filter-repo`) or treat it as permanently burned.

---

### C-2 — Broken access control: write endpoints have no role enforcement
**Files:**
- [LeasesController.cs:517](Backend/IFRS/controllers/LeasesController.cs#L517) (`POST`), [LeasesController.cs:637](Backend/IFRS/controllers/LeasesController.cs#L637) (`DELETE`)
- [LessorsController.cs:55](Backend/IFRS/controllers/LessorsController.cs#L55) (`POST`), [LessorsController.cs:103](Backend/IFRS/controllers/LessorsController.cs#L103) (`DELETE`)
- [LeasePaymentSchedulesController.cs:58](Backend/IFRS/controllers/LeasePaymentSchedulesController.cs#L58), [:95](Backend/IFRS/controllers/LeasePaymentSchedulesController.cs#L95), [:113](Backend/IFRS/controllers/LeasePaymentSchedulesController.cs#L113)
- [LeaseDocumentsController.cs:125](Backend/IFRS/controllers/LeaseDocumentsController.cs#L125), [:169](Backend/IFRS/controllers/LeaseDocumentsController.cs#L169), [:212](Backend/IFRS/controllers/LeaseDocumentsController.cs#L212)
- [BranchesController.cs:95](Backend/IFRS/controllers/BranchesController.cs#L95) (`POST`)

The system defines three roles — `admin`, `data_entry`, `auditor` ([User.cs:6-11](Backend/IFRS/models/User.cs#L6-L11)). The frontend clearly treats `auditor` as read-only: [role-gate.tsx](Frontend/src/components/auth/role-gate.tsx) wraps every edit/delete button in `allowedRoles={["admin", "data_entry"]}`, and `ProtectedRoute` locks user management and change requests to `admin`.

The backend does not enforce any of this. Only three endpoints in the entire API carry a role requirement: `POST/PUT/DELETE /api/users` and `DELETE /api/branches/{id}`. Everything else is bare `[Authorize]` — any valid token, any role.

**Attack:** An `auditor` (or a compromised low-privilege account) sends `DELETE /api/leases/42` with their own legitimate token and destroys the lease record. The same account can create leases, rewrite payment schedules, delete lease documents, and create lessors with attacker-controlled bank account numbers.

Worse, the client-side gate is driven by `localStorage.getItem("user").role` ([auth-provider.tsx:42-43](Frontend/src/contexts/auth/auth-provider.tsx#L42-L43)) — a user can edit that value in DevTools to unlock the admin UI, and the backend will honour every request the UI then makes.

**Impact:** Privilege escalation and unauthorized modification/destruction of financial records by any authenticated user.

**Fix:** Add explicit `[Authorize(Roles = "...")]` to every mutating action. Better: make the default deny — register a fallback authorization policy and opt endpoints in, so a newly added controller action is locked by default rather than open by default. Keep the client-side `RoleGate` as UX only, never as a control.

---

## High

### H-1 — Database credentials committed to source control
**Files:** [appsettings.json:3](Backend/IFRS/appsettings.json#L3), [appsettings.Development.json:10](Backend/IFRS/appsettings.Development.json#L10), [Program.cs:41-42](Backend/IFRS/Program.cs#L41-L42), [Database/script.ps1:13-15](Database/script.ps1#L13-L15)

```
Host=localhost;Port=55432;Database=appdb;Username=appuser;Password=apppassword
```

Present in both tracked appsettings files, and `Program.cs` has a hardcoded fallback (`Password=password`) when configuration is missing. Currently these are local dev values, but the same file is what will be deployed — and the fallback silently activates in any environment where configuration fails to load.

**Fix:** Environment variables or a secret store for all environments. Remove the `??` fallback in `Program.cs` and throw instead — a missing connection string should crash on startup, not quietly connect to a default.

---

### H-2 — Access token stored in `localStorage`
**Files:** [client.ts:37](Frontend/src/api/client.ts#L37), [client.ts:107-108](Frontend/src/api/client.ts#L107-L108), [auth-provider.tsx:49-50](Frontend/src/contexts/auth/auth-provider.tsx#L49-L50)

The backend already does the right thing — it sets `accessToken` and `refreshToken` as `HttpOnly` cookies ([AuthController.cs:104-130](Backend/IFRS/controllers/AuthController.cs#L104-L130)). The frontend then *also* copies the token from the response body into `localStorage` and sends it as a `Bearer` header. This throws away the XSS protection the HttpOnly cookie provides, for no benefit — every request already sends `credentials: "include"`.

Any XSS anywhere in the app (a dependency compromise, a future unsafe render) yields the token plus the cached `user` object.

**Fix:** Stop returning the access token in the response body and stop persisting it client-side; rely on the HttpOnly cookie the backend already sets. Keep only non-sensitive display fields (name, role) in memory/`localStorage` — and remember the backend must never trust that role value.

---

### H-3 — No password policy
**Files:** [AuthModels.cs:12-13](Backend/IFRS/models/AuthModels.cs#L12-L13), [:37-38](Backend/IFRS/models/AuthModels.cs#L37-L38), [:59](Backend/IFRS/models/AuthModels.cs#L59)

`Password` and `NewPassword` carry only `[Required]`. A one-character password (`"a"`) is accepted for the bootstrap admin, for admin-created users, and for self-service password changes. No length, complexity, or breach-list check.

**Fix:** `[MinLength(12)]` at minimum, plus a check against a common-password list. Apply to all three request models. Enforce server-side — the frontend form is not the control.

---

### H-4 — No rate limiting or account lockout on login
**Files:** [AuthController.cs:47-62](Backend/IFRS/controllers/AuthController.cs#L47-L62), [Program.cs](Backend/IFRS/Program.cs)

`POST /api/auth` accepts unlimited attempts. There is no `AddRateLimiter` call anywhere in the pipeline, no failed-attempt counter on `User`, no lockout, no CAPTCHA. Combined with H-3 (no password minimum), online brute-force is entirely practical.

The `/api/auth/refresh` and `/api/auth/setup` endpoints are equally unthrottled.

**Fix:** Add ASP.NET Core rate limiting (`builder.Services.AddRateLimiter(...)` + `app.UseRateLimiter()`), keyed on IP *and* on submitted email. Add progressive lockout after N failures. Log failed authentications — currently nothing is logged.

---

### H-5 — SignalR hub lets any user broadcast arbitrary notifications
**File:** [NotificationHub.cs:24-32](Backend/IFRS/Notifications/Hubs/NotificationHub.cs#L24-L32)

```csharp
public Task SendNotificationToUser(int userId, NotificationDto notification)
    => Clients.User(userId.ToString()).SendAsync("ReceiveNotification", notification);

public Task BroadcastNotification(NotificationDto notification)
    => Clients.All.SendAsync("ReceiveNotification", notification);
```

These are public hub methods on a `[Authorize]`-only hub, which means **any authenticated client can invoke them**. There is no role check and no server-side validation of the `NotificationDto` payload.

**Attack:** A low-privilege user connects to `/hubs/notifications` and calls `BroadcastNotification` with a forged message — "Lease approval required, click here" — delivered to every connected user with the app's own UI as the frame. An effective internal phishing primitive, and a way to fabricate audit-trail-looking events.

**Fix:** These are server-to-client operations; they should not be client-invokable at all. Remove them from the hub and push notifications from `INotificationService` via `IHubContext<NotificationHub>` instead. If a client-callable variant is genuinely needed, gate it with `[Authorize(Roles = "admin")]` and validate the payload server-side.

---

### H-6 — Mass assignment: EF entities bound directly from request bodies
**Files:** [LeasesController.cs:520](Backend/IFRS/controllers/LeasesController.cs#L520) `CreateLease(Lease lease)`, [BranchesController.cs:97](Backend/IFRS/controllers/BranchesController.cs#L97) `CreateBranch(Branch branch)`, [LessorsController.cs:58](Backend/IFRS/controllers/LessorsController.cs#L58) `CreateLessor(Lessor lessor)`

These actions model-bind the EF entity itself, navigation properties included. `Lease` exposes `Branch`, `Lessor`, and `PaymentSchedules`; `Branch` exposes `Leases`. Posting a nested object causes EF to insert the related row as a side effect:

```json
POST /api/leases
{ "leaseNo": "X", "lessor": { "fullName": "attacker", "accountNumber": "..." } }
```

…silently creates a new `Lessor`, bypassing the `CreateLessor` path and its (such as it is) validation. Deeply nested graphs also let a single request write many rows. Note that the `PUT` endpoints already do this correctly via `LeaseUpdateRequestDto` / `BranchUpdateRequestDto` — the create paths were just never converted.

**Fix:** Introduce `CreateLeaseDto` / `CreateBranchDto` / `CreateLessorDto` containing only client-settable scalar fields, and map explicitly. Matches the pattern the update endpoints already use.

---

## Medium

### M-1 — Change-request workflow permits self-approval
**File:** [EntityChangeRequestService.cs:230-287](Backend/IFRS/services/EntityChangeRequestService.cs#L230-L287)

`ReviewRequestAsync` validates the status and that the request is still pending, but never compares `reviewedBy` against `request.RequestedBy`. An admin can submit a lease update and immediately approve their own request, defeating the maker-checker control the whole `EntityChangeRequest` subsystem exists to provide. For a system handling lease liabilities and lessor bank details, that segregation of duties is likely an audit requirement.

**Fix:** Reject when `reviewedBy == request.RequestedBy` (HTTP 403). If single-admin deployments need an escape hatch, make it an explicit, logged configuration flag rather than a silent gap.

---

### M-2 — File upload: no size limit, client-controlled content type
**File:** [LeaseDocumentsController.cs:55-66](Backend/IFRS/controllers/LeaseDocumentsController.cs#L55-L66), [:127](Backend/IFRS/controllers/LeaseDocumentsController.cs#L127)

Three problems:

1. **No size cap.** No `[RequestSizeLimit]`, no `MultipartBodyLengthLimit` configuration. `ReadFileAsync` buffers the entire upload into a `MemoryStream`, then into a `byte[]`, then stores it in a PostgreSQL column. Repeated large uploads exhaust server memory and bloat the database.
2. **Content type is trusted from the client.** `IsSupportedFile` checks `file.ContentType`, which is attacker-supplied in the multipart headers, and the file extension, also attacker-supplied. No magic-byte inspection. The stored `ContentType` is then echoed back verbatim on download ([:118-121](Backend/IFRS/controllers/LeaseDocumentsController.cs#L118-L121)).
3. **No malware scanning** on files that users will download and open.

Exploitability is limited because `File(...)` with a filename sets `Content-Disposition: attachment`, so the browser downloads rather than renders. But a polyglot file (valid PNG header + HTML payload) declared as `image/png` will be stored, and any future code path that serves it inline — or a user opening the "image" in a browser — becomes an XSS vector. See also M-3 (no `nosniff` header).

**Fix:** Add `[RequestSizeLimit(10_000_000)]` and configure `FormOptions.MultipartBodyLengthLimit`. Validate magic bytes and derive the stored content type from the sniffed type, not the client's claim. Stream to storage rather than buffering fully. Consider moving blobs out of the database.

---

### M-3 — Missing transport and browser security hardening
**File:** [Program.cs:143-156](Backend/IFRS/Program.cs#L143-L156), [AuthController.cs:101-102](Backend/IFRS/controllers/AuthController.cs#L101-L102)

The pipeline has no `UseHttpsRedirection()`, no `UseHsts()`, and no security response headers — `X-Content-Type-Options: nosniff`, `X-Frame-Options`/`frame-ancestors`, `Content-Security-Policy`, `Referrer-Policy` are all absent.

Related: cookies are set with `Secure = IsSecureRequest()` — a *conditional* secure flag. Over plain HTTP the auth cookies are issued without `Secure` and travel in cleartext. `CookiePolicyOptions` reinforces this with `CookieSecurePolicy.SameAsRequest` ([Program.cs:150](Backend/IFRS/Program.cs#L150)). The launch profile does serve HTTP on `:5217` ([launchSettings.json:8](Backend/IFRS/Properties/launchSettings.json#L8)).

**Fix:** Add HTTPS redirection and HSTS for non-development. Hardcode `Secure = true` and `CookieSecurePolicy.Always` outside Development. Add the security headers via middleware. Note that `SameSite=None` (required here for cross-origin cookie auth) is only valid alongside `Secure` — browsers reject `SameSite=None` without it, so the current conditional flag also makes the cookies unreliable.

---

### M-4 — Refresh token handling gaps
**Files:** [AuthService.cs:53-77](Backend/IFRS/services/AuthService.cs#L53-L77), [AuthController.cs:64-84](Backend/IFRS/controllers/AuthController.cs#L64-L84)

Rotation is implemented correctly (old token deleted on use, tokens stored SHA-256 hashed), but:

- **No reuse detection.** If a stolen token is replayed after the legitimate client has already used it, the replay simply fails — the family is not revoked, so the attacker's *earlier* successful theft window is never invalidated and the legitimate session continues unaware.
- **No revocation on logout-all / password change / role change.** Changing a user's role via `PUT /api/users/{id}` leaves their existing 8-hour refresh token valid; they keep the old role until it expires.
- **Expired tokens accumulate** in the `RefreshTokens` table — deleted only when someone happens to present them. No cleanup job (Hangfire is already available).
- **CSRF surface.** `/api/auth/refresh` is `[AllowAnonymous]`, authenticates purely from a `SameSite=None` cookie, and `AddAntiforgery()` is registered at [Program.cs:113](Backend/IFRS/Program.cs#L113) but `UseAntiforgery()` is never called and no action carries `[ValidateAntiForgeryToken]`. The `[Consumes("application/json")]` attribute blocks simple form-based CSRF, and CORS restricts scripted cross-origin reads — so this is mitigated, not closed.

**Fix:** Track a token family/lineage and revoke the whole family on reuse. Delete a user's refresh tokens on password change, role change, and deactivation. Schedule a Hangfire cleanup for expired rows. Either wire up antiforgery properly or drop the unused `AddAntiforgery()` so it doesn't read as protection that isn't there.

---

### M-5 — Any authenticated user can enumerate all users
**File:** [UsersController.cs:24-40](Backend/IFRS/controllers/UsersController.cs#L24-L40)

`GET /api/users` returns every user's ID, full name, email, and role to any authenticated caller regardless of role. `GET /api/users/{id}` likewise. Only the mutating actions are admin-gated.

**Fix:** `[Authorize(Roles = "admin")]` on the list and get-by-id actions, with a separate `GET /api/users/me` for self-lookup.

---

### M-6 — Bulk PII and banking data exposed to all authenticated users
**Files:** [LessorsController.cs:30-36](Backend/IFRS/controllers/LessorsController.cs#L30-L36), [LeasesController.cs:167](Backend/IFRS/controllers/LeasesController.cs#L167)

`GET /api/lessors` returns every lessor's NIC (national identity number), address, bank name, and account number in one unpaginated response. The IFRS-16 report endpoint does the same, joined with lease financials. Any account — including the read-only `auditor` — can dump the entire lessor database in a single request.

Given this is national-ID and bank-account data, this likely carries data-protection obligations beyond the technical risk.

**Fix:** Restrict banking fields to the roles that need them; mask account numbers in list views (`****4321`) and return full values only on an explicit single-record fetch that is access-logged. Paginate. Consider encrypting NIC and account number at rest.

---

### M-7 — Unbounded queries and missing pagination
**Files:** [DashboardController.cs:116](Backend/IFRS/controllers/DashboardController.cs#L116), [LeasesController.cs:327](Backend/IFRS/controllers/LeasesController.cs#L327), [LeaseDocumentsController.cs:70](Backend/IFRS/controllers/LeaseDocumentsController.cs#L70)

`TopLessors(int top = 10)` passes `top` straight to `.Take(top)` with no bound — a negative value throws (unhandled 500), a huge value returns everything. `GetLeases()` loads all leases with `Branch`, `Lessor`, and `PaymentSchedules` eagerly included and no paging; `GetLeaseDocuments()` and `GetLeasePaymentSchedules()` are similarly unbounded.

**Fix:** Clamp `top` to a sane range. Add pagination (the notifications module already has `PagedResult` — reuse it).

---

## Low

### L-1 — Race condition in admin bootstrap
[AuthController.cs:31-45](Backend/IFRS/controllers/AuthController.cs#L31-L45) — the `IsUserTableEmptyAsync()` check and the insert are not atomic and not transactional. Two concurrent `POST /api/auth/setup` requests against a fresh database can both pass the check and both create an admin. Narrow window, but the endpoint is `[AllowAnonymous]` and unthrottled (H-4). **Fix:** unique constraint plus a serializable transaction, or disable the endpoint via configuration once provisioned.

### L-2 — Admin can delete themselves / the last admin
[UsersController.cs:110-122](Backend/IFRS/controllers/UsersController.cs#L110-L122) — no guard against deleting your own account or the final admin, locking everyone out of user management permanently (the bootstrap endpoint won't help, since the table is no longer empty). **Fix:** reject self-deletion and last-admin deletion. Prefer soft-delete/deactivate for audit retention.

### L-3 — Hangfire dashboard has no authorization filter
[Program.cs:169-172](Backend/IFRS/Program.cs#L169-L172) — `UseHangfireDashboard("/hangfire")` is registered without an `IDashboardAuthorizationFilter`. It is Development-gated today, which is the only thing preventing exposure. The dashboard permits triggering and deleting jobs. **Fix:** add an authorization filter now, so it's safe if the environment guard is ever loosened.

### L-4 — Dependency versions and no vulnerability scanning
[IFRS.csproj](Backend/IFRS/IFRS.csproj) targets `net10.0` but pins `Microsoft.AspNetCore.Authentication.JwtBearer`, `Microsoft.EntityFrameworkCore`, `Npgsql.EntityFrameworkCore.PostgreSQL`, and `Microsoft.AspNetCore.Mvc.NewtonsoftJson` to `8.0.4`. The CI workflow ([dotnet-tests.yml](.github/workflows/dotnet-tests.yml)) runs tests only — no `dotnet list package --vulnerable`, no `npm audit`, no Dependabot config. **Note:** I did not run a CVE scan, so this is a process gap rather than a confirmed vulnerable dependency. **Fix:** align package versions with the target framework, add `dotnet list package --vulnerable --include-transitive` and `npm audit --audit-level=high` as CI gates, enable Dependabot.

### L-5 — CORS and host configuration
[Program.cs:98-111](Backend/IFRS/Program.cs#L98-L111) — the policy is named `"AllowAll"` while actually reading an origin allowlist; the name invites someone to later "simplify" it into a genuine `AllowAnyOrigin()`, which combined with `AllowCredentials()` would be a serious hole. Production config still points at the placeholder `https://your-production-domain.com` ([appsettings.json:12](Backend/IFRS/appsettings.json#L12)), and `AllowedHosts` is `"*"` (no Host-header validation). **Fix:** rename the policy to reflect what it does, set the real origin, and constrain `AllowedHosts`.

### L-6 — No security logging or audit trail for auth events
No logging of failed logins, successful logins, privilege changes, or deletions anywhere in `AuthController`/`AuthService`/`UsersController`. Detection and post-incident reconstruction are both impossible. The `EntityChangeRequest` table gives a partial trail for *approved updates* only — creates and deletes leave no trace. **Fix:** structured logging for all auth outcomes and privileged mutations.

---

## Not found (verified clean)

- **SQL injection** — EF Core LINQ throughout; no `FromSqlRaw`/`ExecuteSqlRaw`/string-concatenated SQL anywhere in the codebase.
- **XSS sinks in the frontend** — no `dangerouslySetInnerHTML`, no `innerHTML` assignment, no `eval`. React's default escaping is intact.
- **Password storage** — BCrypt via `BCrypt.Net-Next` with per-hash salt. Correct.
- **Refresh token storage** — SHA-256 hashed at rest, CSPRNG-generated (`RandomNumberGenerator.GetBytes(64)`), rotated on use.
- **Committed `.env`** — `Frontend/.env` is untracked; only `.env.example` is in git.
- **Path traversal in downloads** — documents are stored as DB blobs keyed by integer ID; no filesystem paths are constructed from user input.

---

## TODO

### Immediate — do before any further deployment

- [ ] **C-1** Rotate the JWT signing key; generate ≥256 bits of entropy
- [ ] **C-1** Move `Jwt:Key` to environment variables / user-secrets; remove from `appsettings.json`
- [ ] **C-1** Throw on startup if `Jwt:Key` is missing (remove the `?? string.Empty` fallback at `Program.cs:75`)
- [ ] **C-1** Purge the key from git history, or document it as permanently compromised
- [ ] **C-2** Add `[Authorize(Roles = ...)]` to every mutating endpoint across all controllers
- [ ] **C-2** Register a default-deny fallback authorization policy so new endpoints are locked by default
- [ ] **H-1** Move DB credentials out of `appsettings*.json`; delete the hardcoded fallback at `Program.cs:41-42`
- [ ] **H-1** Rotate the `appuser` database password

### Short term — this sprint

- [ ] **H-2** Stop returning the access token in the response body; drop `localStorage` token storage and rely on the existing HttpOnly cookie
- [ ] **H-3** Add `[MinLength(12)]` + complexity/breach-list validation to all three password fields
- [ ] **H-4** Add ASP.NET Core rate limiting on `/api/auth`, `/api/auth/refresh`, `/api/auth/setup`
- [ ] **H-4** Add failed-attempt tracking and progressive account lockout
- [ ] **H-5** Remove `SendNotificationToUser` and `BroadcastNotification` from `NotificationHub`; push via `IHubContext` instead
- [ ] **H-6** Replace direct entity binding in `CreateLease` / `CreateBranch` / `CreateLessor` with explicit create DTOs
- [ ] **M-1** Reject self-approval in `ReviewRequestAsync` (`reviewedBy != RequestedBy`)
- [ ] **M-2** Add `[RequestSizeLimit]` and `MultipartBodyLengthLimit` to document upload
- [ ] **M-2** Validate uploaded files by magic bytes; store the sniffed content type, not the client's claim
- [ ] **M-3** Add `UseHttpsRedirection()` + `UseHsts()`; set cookie `Secure = true` unconditionally outside Development
- [ ] **M-3** Add security headers: `nosniff`, `X-Frame-Options`, CSP, `Referrer-Policy`
- [ ] **M-5** Restrict `GET /api/users` and `GET /api/users/{id}` to admin; add `GET /api/users/me`

### Medium term

- [ ] **M-4** Implement refresh-token family tracking with reuse detection and family revocation
- [ ] **M-4** Revoke refresh tokens on password change, role change, and deactivation
- [ ] **M-4** Add a Hangfire job to purge expired refresh tokens
- [ ] **M-4** Either wire up `UseAntiforgery()` properly or remove the unused `AddAntiforgery()` registration
- [ ] **M-6** Mask lessor bank account numbers in list responses; access-log full-value reads
- [ ] **M-6** Evaluate encryption at rest for NIC and bank account fields
- [ ] **M-7** Clamp `TopLessors(top)`; add pagination to leases, documents, and payment schedules
- [ ] **L-1** Make admin bootstrap atomic; add a config switch to disable it post-provisioning
- [ ] **L-2** Block self-deletion and last-admin deletion; move to soft-delete
- [ ] **L-3** Add an `IDashboardAuthorizationFilter` to the Hangfire dashboard
- [ ] **L-6** Add structured security logging for auth events and privileged mutations

### Process

- [ ] **L-4** Align NuGet package versions with the `net10.0` target framework
- [ ] **L-4** Add `dotnet list package --vulnerable --include-transitive` to CI as a failing gate
- [ ] **L-4** Add `npm audit --audit-level=high` to the frontend CI job
- [ ] **L-4** Enable Dependabot / Renovate
- [ ] **L-5** Rename the `"AllowAll"` CORS policy; set the real production origin; constrain `AllowedHosts`
- [ ] Add a secret-scanning pre-commit hook (gitleaks / trufflehog)
- [ ] Schedule a follow-up dynamic assessment (DAST / authenticated penetration test) once the Critical and High items are closed

---

## Caveats

This was a static source review. It did not include: dependency CVE scanning against live advisory databases, dynamic/authenticated penetration testing, infrastructure and deployment configuration (no IaC or container manifests are present in the repo), or the PostgreSQL server's own hardening. Severity ratings are qualitative judgements based on this codebase in isolation, without knowledge of the production network topology or compensating controls.
