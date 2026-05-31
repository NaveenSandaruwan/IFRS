import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Building2,
  CalendarClock,
  Info,
  Pencil,
  Plus,
  Search,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/useToast";
import { useLessors } from "@/hooks/useLessors";
import type { CreateLessorInput, Lessor } from "@/types/lessor";
import { approveChangeRequest } from "@/api/change-requests.api";
import { RoleGate } from "@/components/auth/role-gate";

type SubmitAction = "primary" | "combined";

type LessorFormValues = CreateLessorInput;

const emptyForm: LessorFormValues = {
  fullName: "",
  nic: "",
  address: "",
  bankName: "",
  accountNumber: "",
  bankCode: "",
};

export function LessorManagementPage() {
  const { addToast } = useToast();
  const {
    data: lessors,
    loading,
    error,
    refresh,
    fetchLessor,
    addLessor,
    editLessor,
  } = useLessors();

  const [activeTab, setActiveTab] = useState<"list" | "details" | "editor">(
    "list",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLessorId, setSelectedLessorId] = useState<number | null>(null);
  const [selectedLessor, setSelectedLessor] = useState<Lessor | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<LessorFormValues>(emptyForm);
  const [saving, setSaving] = useState(false);

  const isEditing = Boolean(selectedLessorId);

  useEffect(() => {
    let isActive = true;

    async function loadLessorDetails() {
      if (activeTab !== "details") {
        return;
      }

      if (!selectedLessorId) {
        setSelectedLessor(null);
        setDetailsError(null);
        return;
      }

      setDetailsLoading(true);
      setDetailsError(null);

      try {
        const lessor = await fetchLessor(selectedLessorId);
        if (isActive) {
          setSelectedLessor(lessor);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load lessor details.";
        if (isActive) {
          setSelectedLessor(null);
          setDetailsError(message);
        }
        addToast({
          title: "Unable to load lessor",
          description: message,
          type: "error",
        });
      } finally {
        if (isActive) {
          setDetailsLoading(false);
        }
      }
    }

    loadLessorDetails();

    return () => {
      isActive = false;
    };
  }, [activeTab, addToast, fetchLessor, selectedLessorId]);

  const filteredLessors = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return lessors;
    }

    return lessors.filter((lessor) => {
      const haystack = [
        lessor.fullName,
        lessor.nic,
        lessor.bankName,
        lessor.address,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [lessors, searchQuery]);

  async function handleCreateOrUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const submitEvent = event.nativeEvent as SubmitEvent;
    const submitter = submitEvent.submitter as HTMLButtonElement | null;
    const action: SubmitAction =
      submitter?.value === "combined" ? "combined" : "primary";

    if (
      !formValues.fullName.trim() ||
      !formValues.nic.trim() ||
      !formValues.address.trim() ||
      !formValues.bankName.trim() ||
      !formValues.accountNumber.trim()
    ) {
      addToast({
        title: "Missing information",
        description: "Please fill in every lessor field before saving.",
        type: "error",
      });
      return;
    }

    setSaving(true);

    try {
      if (isEditing && selectedLessorId) {
        const updated = await editLessor(
          selectedLessorId,
          {
            lessorId: selectedLessorId,
            ...formValues,
          },
          {
            updateLocalState: action !== "combined",
          },
        );

        if (action === "combined") {
          await approveChangeRequest(updated.request.entityChangeRequestId);
        }

        const latestLessor = await fetchLessor(updated.lessor.lessorId);
        setSelectedLessor(latestLessor);
        setSelectedLessorId(latestLessor.lessorId);
        await refresh();
        setActiveTab("details");
        addToast({
          title:
            action === "combined" ? "Lessor Updated & Saved" : "Lessor updated",
          description:
            action === "combined"
              ? `${latestLessor.fullName ?? "Lessor"} has been updated and saved successfully.`
              : `${latestLessor.fullName ?? "Lessor"} has been updated successfully.`,
          type: "success",
        });
      } else {
        const created = await addLessor(formValues);
        setSelectedLessor(created);
        setSelectedLessorId(created.lessorId);
        setActiveTab("details");
        addToast({
          title: "Lessor created",
          description: `${created.fullName ?? "Lessor"} has been added successfully.`,
          type: "success",
        });
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to save lessor.";
      addToast({
        title: "Save failed",
        description: message,
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  function openCreateForm() {
    setSelectedLessorId(null);
    setSelectedLessor(null);
    setFormValues(emptyForm);
    setActiveTab("editor");
  }

  function openEditForm(lessor: Lessor) {
    setSelectedLessorId(lessor.lessorId);
    setSelectedLessor(lessor);
    setFormValues({
      fullName: lessor.fullName ?? "",
      nic: lessor.nic ?? "",
      address: lessor.address ?? "",
      bankName: lessor.bankName ?? "",
      accountNumber: lessor.accountNumber ?? "",
      bankCode: lessor.bankCode ?? "",
    });
    setActiveTab("editor");
  }

  const detailsSource =
    selectedLessor ??
    lessors.find((lessor) => lessor.lessorId === selectedLessorId) ??
    null;

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Lessor Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, review, update, and remove lessor records for IFRS lease
            tracking.
          </p>
        </div>
        <Button
          size="lg"
          className="cursor-pointer px-4"
          onClick={openCreateForm}
        >
          <Plus className="size-4" />
          <span>Add Lessor</span>
        </Button>
      </header>

      <div className="border-b">
        <Button
          variant="ghost"
          className={cn(
            "h-10 rounded-none border-b-2 border-transparent px-4 text-muted-foreground cursor-pointer",
            activeTab === "list" && "border-b-primary text-primary",
          )}
          onClick={() => setActiveTab("list")}
        >
          Lessor List
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "h-10 rounded-none border-b-2 border-transparent px-4 text-muted-foreground cursor-pointer",
            activeTab === "details" && "border-b-primary text-primary",
          )}
          onClick={() => setActiveTab("details")}
        >
          Lessor Details
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "h-10 rounded-none border-b-2 border-transparent px-4 text-muted-foreground cursor-pointer",
            activeTab === "editor" && "border-b-primary text-primary",
          )}
          onClick={() => {
            if (detailsSource) {
              openEditForm(detailsSource);
            } else {
              openCreateForm();
            }
          }}
        >
          Lessor Editor
        </Button>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Failed to load lessors.
          <Button
            variant="link"
            className="ml-2 h-auto p-0 text-destructive"
            onClick={refresh}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {activeTab === "list" ? (
        <div className="space-y-4 p-1">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex w-full flex-1 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm shadow-xs">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by name, NIC, address, or bank"
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="cursor-default">
                All ({lessors.length})
              </Button>
              <Button size="sm" variant="outline" className="cursor-default">
                Filtered ({filteredLessors.length})
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b bg-muted/90 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left">Full Name</th>
                    <th className="px-4 py-3 text-left">NIC</th>
                    <th className="px-4 py-3 text-left">Bank</th>
                    <th className="px-4 py-3 text-left">Account Number</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {loading ? (
                    <tr>
                      <td
                        className="px-4 py-8 text-center text-muted-foreground"
                        colSpan={5}
                      >
                        Loading lessors...
                      </td>
                    </tr>
                  ) : filteredLessors.length > 0 ? (
                    filteredLessors.map((lessor) => (
                      <tr
                        key={lessor.lessorId}
                        className="transition-colors hover:bg-muted/50"
                      >
                        <td className="px-4 py-3 font-medium">
                          {lessor.fullName ?? "--"}
                        </td>
                        <td className="px-4 py-3">{lessor.nic ?? "--"}</td>
                        <td className="px-4 py-3">{lessor.bankName ?? "--"}</td>
                        <td className="px-4 py-3">
                          {lessor.accountNumber ?? "--"}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedLessorId(lessor.lessorId);
                              setActiveTab("details");
                            }}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="ml-2"
                            onClick={() => openEditForm(lessor)}
                          >
                            Edit
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        className="px-4 py-8 text-center text-muted-foreground"
                        colSpan={5}
                      >
                        No lessors found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === "details" ? (
        <div className="space-y-5 p-1">
          {!detailsSource ? (
            <div className="rounded-xl border border-dashed bg-muted/40 p-10 text-center text-sm text-muted-foreground">
              Select a lessor from the list to view the full record.
            </div>
          ) : detailsLoading ? (
            <div className="rounded-xl border bg-muted/40 p-10 text-center text-sm text-muted-foreground">
              Loading lessor details...
            </div>
          ) : detailsError ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive">
              {detailsError}
            </div>
          ) : (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border p-5">
                  <div className="flex items-center gap-2 border-b pb-3">
                    <Info className="size-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                      Lessor Information
                    </h3>
                  </div>
                  <div className="mt-4 grid gap-3 text-sm">
                    <InfoRow label="Full Name" value={detailsSource.fullName} />
                    <InfoRow label="NIC" value={detailsSource.nic} />
                    <InfoRow label="Address" value={detailsSource.address} />
                    <InfoRow label="Bank Name" value={detailsSource.bankName} />
                    <InfoRow
                      label="Account Number"
                      value={detailsSource.accountNumber}
                    />
                    <InfoRow label="Bank Code" value={detailsSource.bankCode} />
                  </div>
                </div>
                <div className="rounded-2xl border p-5">
                  <div className="flex items-center gap-2 border-b pb-3">
                    <CalendarClock className="size-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                      Audit Information
                    </h3>
                  </div>
                  <div className="mt-4 grid gap-3 text-sm">
                    <InfoRow
                      label="Lessor ID"
                      value={String(detailsSource.lessorId)}
                    />
                    <InfoRow
                      label="Created At"
                      value={formatDateTime(detailsSource.createdAt)}
                    />
                    <InfoRow
                      label="Updated At"
                      value={formatDateTime(detailsSource.updatedAt)}
                    />
                    <InfoRow
                      label="Linked Leases"
                      value={String(detailsSource.leases?.length ?? 0)}
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border p-5">
                <div className="flex items-center gap-2 border-b pb-3">
                  <Building2 className="size-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Related Leases
                  </h3>
                </div>
                <div className="mt-4 overflow-hidden rounded-xl border">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="border-b bg-muted/90 text-xs uppercase text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3 text-left">Lease No</th>
                          <th className="px-4 py-3 text-left">Property</th>
                          <th className="px-4 py-3 text-left">
                            Agreement Value
                          </th>
                          <th className="px-4 py-3 text-left">Annual Rate</th>
                          <th className="px-4 py-3 text-left">Status</th>
                          <th className="px-4 py-3 text-left">Start Date</th>
                          <th className="px-4 py-3 text-left">End Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {detailsSource.leases?.length ? (
                          detailsSource.leases.map((lease) => (
                            <tr
                              key={lease.leaseId}
                              className="transition-colors hover:bg-muted/50"
                            >
                              <td className="px-4 py-3 font-medium">
                                {lease.leaseNo ?? "--"}
                              </td>
                              <td className="px-4 py-3">
                                {lease.leasePropertyAddress ?? "--"}
                              </td>
                              <td className="px-4 py-3">
                                {formatDisplayValue(lease.agreementValue)}
                              </td>
                              <td className="px-4 py-3">
                                {formatPercentage(lease.annualRate)}
                              </td>
                              <td className="px-4 py-3">
                                {lease.leaseStatus ?? "--"}
                              </td>
                              <td className="px-4 py-3">
                                {lease.startDate ?? "--"}
                              </td>
                              <td className="px-4 py-3">
                                {lease.endDate ?? "--"}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              className="px-4 py-8 text-center text-muted-foreground"
                              colSpan={7}
                            >
                              This lessor has no linked leases yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <form className="space-y-5 p-1" onSubmit={handleCreateOrUpdate}>
          <div className="rounded-2xl border p-5">
            <div className="flex items-center gap-2 border-b pb-3">
              {isEditing ? (
                <Pencil className="size-4 text-muted-foreground" />
              ) : (
                <Users className="size-4 text-muted-foreground" />
              )}
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {isEditing ? "Edit Lessor" : "Add Lessor"}
              </h3>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField label="Full name">
                <input
                  value={formValues.fullName}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      fullName: event.target.value,
                    }))
                  }
                  placeholder="John Doe"
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </FormField>
              <FormField label="NIC">
                <input
                  value={formValues.nic}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      nic: event.target.value,
                    }))
                  }
                  placeholder="123456789"
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </FormField>
              <FormField label="Bank name">
                <input
                  value={formValues.bankName}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      bankName: event.target.value,
                    }))
                  }
                  placeholder="First National Bank"
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </FormField>
              <FormField label="Account number">
                <input
                  value={formValues.accountNumber}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      accountNumber: event.target.value,
                    }))
                  }
                  placeholder="98765432"
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </FormField>
              <FormField label="Bank code">
                <input
                  value={formValues.bankCode}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      bankCode: event.target.value,
                    }))
                  }
                  placeholder="BOC"
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </FormField>
              <FormField label="Address">
                <textarea
                  value={formValues.address}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      address: event.target.value,
                    }))
                  }
                  placeholder="123 Main Street, City, Country"
                  rows={4}
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40 sm:col-span-2"
                />
              </FormField>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                value="primary"
                className="px-4"
                disabled={saving}
              >
                {saving ? "Saving..." : isEditing ? "Update" : "Create Lessor"}
              </Button>
              <RoleGate allowedRoles={["admin"]}>
                {isEditing ? (
                  <Button
                    type="submit"
                    value="combined"
                    className="px-4"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Update & Save"}
                  </Button>
                ) : null}
              </RoleGate>
              <Button
                type="button"
                variant="outline"
                className="px-4"
                onClick={() => setActiveTab("list")}
              >
                Cancel
              </Button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[60%] truncate font-medium text-foreground">
        {value ?? "--"}
      </span>
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="text-sm font-medium text-foreground">
      {label}
      {children}
    </label>
  );
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDisplayValue(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  if (typeof value === "number") {
    return new Intl.NumberFormat("en-LK", {
      maximumFractionDigits: 2,
    }).format(value);
  }

  return value;
}

function formatPercentage(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const numericValue = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(numericValue)) {
    return String(value);
  }

  return `${new Intl.NumberFormat("en-LK", {
    maximumFractionDigits: 2,
  }).format(numericValue)}%`;
}
