import { useState, type SubmitEvent } from "react"
import { CalendarClock, Mail, RotateCcw, Save, ShieldCheck, UserCircle2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { type UserRole } from "@/types/user"

type ProfileDetailsProps = {
    profile: {
        fullName: string
        email: string
        role: UserRole
        registeredAt: string
    }
    onSubmit: (payload: { fullName: string; email: string }) => Promise<void>
}

export function ProfileDetails({ profile, onSubmit }: ProfileDetailsProps) {
    const [fullName, setFullName] = useState(profile.fullName)
    const [email, setEmail] = useState(profile.email)
    const [isSaving, setIsSaving] = useState(false)

    const isFormValid = fullName.trim() !== "" && email.trim() !== ""

    const hasChanges =
        fullName.trim() !== profile.fullName ||
        email.trim() !== profile.email

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()

        setIsSaving(true)

        try {
            await onSubmit({
                fullName: fullName.trim(),
                email: email.trim(),
            })
        } finally {
            setIsSaving(false)
        }
    }

    const handleReset = () => {
        setFullName(profile.fullName)
        setEmail(profile.email)
    }

    return (
        <form className="space-y-6 p-1" onSubmit={handleSubmit}>
            <div className="rounded-2xl border bg-card p-5">
                <div className="flex items-center gap-2 border-b pb-3">
                    <UserCircle2 className="size-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                        Profile Details
                    </h3>
                </div>

                <div className="mt-2 flex items-center justify-between gap-3 py-1.5">
                    <div>
                        <p className="mt-1 text-xs text-muted-foreground">Update your profile information at any time.</p>
                    </div>
                </div>

                <div className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label htmlFor="profile-full-name" className="text-sm font-medium text-foreground">
                            Full Name
                            <input
                                id="profile-full-name"
                                name="fullName"
                                value={fullName}
                                onChange={(event) => setFullName(event.target.value)}
                                placeholder="Enter full name"
                                className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                            />
                        </label>

                        <label htmlFor="profile-email" className="text-sm font-medium text-foreground">
                            Email Address
                            <div className="relative mt-2">
                                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="profile-email"
                                    name="email"
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="name@softlogic.com"
                                    className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                                />
                            </div>
                        </label>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
                        <label htmlFor="profile-email" className="text-sm font-medium text-foreground">
                            Role
                            <div className="relative mt-2">
                                <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="role"
                                    name="role"
                                    value={profile.role[0].toUpperCase() + profile.role.slice(1)}
                                    className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40 text-muted-foreground"
                                    disabled
                                />
                            </div>
                        </label>

                        <label htmlFor="profile-email" className="text-sm font-medium text-foreground">
                            Member Since
                            <div className="relative mt-2">
                                <CalendarClock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="member-since"
                                    name="member-since"
                                    type="text"
                                    value={new Date(profile.registeredAt).toLocaleDateString(undefined, {
                                        year: "numeric",
                                        month: "short",
                                        day: "numeric",
                                    })}
                                    className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40 text-muted-foreground"
                                    disabled
                                />
                            </div>
                        </label>
                    </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Button
                        type="submit"
                        className="cursor-pointer px-4"
                        disabled={isSaving || !isFormValid || !hasChanges}
                    >
                        <Save className="size-4" />
                        {isSaving ? "Saving..." : "Save Changes"}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className="cursor-pointer px-4"
                        onClick={handleReset}
                        disabled={isSaving || !hasChanges}
                    >
                        <RotateCcw className="size-4" />
                        Reset
                    </Button>
                </div>
            </div>
        </form>
    )
}