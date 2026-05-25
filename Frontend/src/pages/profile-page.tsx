import { useState } from "react"
import { UserCircle2 } from "lucide-react"

import { ProfileDetails } from "@/components/profile/profile-details"
import { ProfileSecurity } from "@/components/profile/profile-security"
import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { PageHeader } from "@/components/ui/page-header"
import { type UserRole } from "@/types/user"

type Profile = {
	fullName: string
	email: string
	role: UserRole
	registeredAt: string
}

const sampleProfile: Profile = {
	fullName: "System User",
	email: "user@softlogic.com",
	role: "user",
	registeredAt: "2026-05-10T08:15:00.000Z",
}

export function ProfilePage() {
	const [activeTab, setActiveTab] = useState<"details" | "security">("details")
	const [profile, setProfile] = useState<Profile>(sampleProfile)

	const handleProfileSave = async (payload: Pick<Profile, "fullName" | "email">) => {
		setProfile((current) => ({
			...current,
			fullName: payload.fullName,
			email: payload.email,
		}))
	}

	const handleSecuritySave = async () => {
		return Promise.resolve()
	}

	return (
		<section className="mx-auto w-full max-w-6xl">
			<PageHeader
				title="My Profile"
				description="Review your profile details and change your password when needed."
			/>

			<div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
				<article className="mt-2 p-6 border rounded-2xl bg-card">
					<div className="flex flex-col items-center text-center">
						<div className="flex size-24 items-center justify-center rounded-full border bg-muted/30 text-muted-foreground">
							<UserCircle2 className="size-16" />
						</div>
						<div className="mt-5 w-full space-y-5 text-center">
							<div>
								<p className="text-2xl font-semibold text-foreground">{profile.fullName}</p>
								<p className="mt-1 text-sm text-muted-foreground">{profile.email}</p>
							</div>

							<div className="flex justify-center">
								<span className="inline-flex items-center rounded-full border bg-muted/50 px-3 py-1 text-xs font-medium capitalize text-foreground">
									{profile.role}
								</span>
							</div>

							<div className="space-y-1">
								<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Member Since</p>
								<p className="text-sm text-foreground">
									{new Date(profile.registeredAt).toLocaleDateString(undefined, {
										year: "numeric",
										month: "short",
										day: "numeric",
									})}
								</p>
							</div>
						</div>
					</div>
				</article>

				<div className="space-y-6">
					<HorizontalTabs
						tabs={[
							{ value: "details", label: "Profile Details" },
							{ value: "security", label: "Security" },
						]}
						value={activeTab}
						onChange={(value) => setActiveTab(value as "details" | "security")}
					/>

					{activeTab === "details" ? (
						<ProfileDetails
							key={`${profile.fullName}-${profile.email}-${profile.registeredAt}`}
							profile={profile}
							onSubmit={handleProfileSave}
						/>
					) : (
						<ProfileSecurity
							key={`${profile.fullName}-${profile.email}`}
							profile={profile}
							onSubmit={handleSecuritySave}
						/>
					)}
				</div>
			</div>
		</section>
	)
}
