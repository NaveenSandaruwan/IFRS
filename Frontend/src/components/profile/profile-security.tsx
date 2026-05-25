import { useMemo, useState, type SubmitEvent } from "react"
import { Eye, EyeOff, KeyRound, RefreshCw, Save } from "lucide-react"

import { Button } from "@/components/ui/button"

export type ProfileSecurityInput = {
    currentPassword: string
    newPassword: string
    confirmPassword: string
}

type ProfileSecurityProps = {
    profile: {
        fullName: string
        email: string
    }
    onSubmit: (payload: ProfileSecurityInput) => Promise<void>
}

const emptyPasswordState: ProfileSecurityInput = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
}

export function ProfileSecurity({ profile, onSubmit }: ProfileSecurityProps) {
    const [passwordValues, setPasswordValues] = useState(emptyPasswordState)
    const [showPasswords, setShowPasswords] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const isPasswordUpdateRequested =
        passwordValues.currentPassword !== "" ||
        passwordValues.newPassword !== "" ||
        passwordValues.confirmPassword !== "" 

    const isPasswordSectionValid = !isPasswordUpdateRequested || (
        passwordValues.currentPassword.trim() !== "" &&
        passwordValues.newPassword.trim().length >= 8 &&
        passwordValues.confirmPassword.trim() !== "" &&
        passwordValues.newPassword === passwordValues.confirmPassword
    )

    const isFormValid = isPasswordSectionValid && isPasswordUpdateRequested

    const helperText = useMemo(() => {
        if (!isPasswordUpdateRequested) {
            return "Enter your current password and new password only when you want to make a change."
        }

        if (passwordValues.newPassword.trim().length > 0 && passwordValues.newPassword.trim().length < 8) {
            return "New password must be at least 8 characters long."
        }

        if (
            passwordValues.confirmPassword.trim() !== "" &&
            passwordValues.newPassword !== passwordValues.confirmPassword
        ) {
            return "New password and confirmation must match."
        }

        return "Password information looks ready to save."
    }, [isPasswordUpdateRequested, passwordValues])

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()

        setIsSaving(true)

        try {
            await onSubmit(passwordValues)
            setPasswordValues(emptyPasswordState)
        } finally {
            setIsSaving(false)
        }
    }

    const handleReset = () => {
        setPasswordValues(emptyPasswordState)
    }

    return (
        <form className="space-y-5 p-1" onSubmit={handleSubmit}>
            <div className="rounded-2xl border bg-card p-5">
                <div className="flex items-center gap-2 border-b pb-3">
                    <KeyRound className="size-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                        Change Password
                    </h3>
                </div>

                <div className="mt-2 flex items-center justify-between gap-3">
                    <div>
                        <p className="mt-1 text-xs text-muted-foreground">{helperText}</p>
                    </div>
                    <button
                        type="button"
                        className="cursor-pointer rounded-md border p-2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPasswords((visible) => !visible)}
                        aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                    >
                        {showPasswords ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label htmlFor="current-password" className="text-sm font-medium text-foreground">
                        Current Password
                        <input
                            id="current-password"
                            name="currentPassword"
                            type={showPasswords ? "text" : "password"}
                            value={passwordValues.currentPassword}
                            onChange={(event) => setPasswordValues((prev) => ({ ...prev, currentPassword: event.target.value }))}
                            className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                        />
                    </label>

                    <label htmlFor="new-password" className="text-sm font-medium text-foreground">
                        New Password
                        <input
                            id="new-password"
                            name="newPassword"
                            type={showPasswords ? "text" : "password"}
                            value={passwordValues.newPassword}
                            onChange={(event) => setPasswordValues((prev) => ({ ...prev, newPassword: event.target.value }))}
                            className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                        />
                    </label>

                    <label htmlFor="confirm-password" className="text-sm font-medium text-foreground">
                        Confirm Password
                        <input
                            id="confirm-password"
                            name="confirmPassword"
                            type={showPasswords ? "text" : "password"}
                            value={passwordValues.confirmPassword}
                            onChange={(event) => setPasswordValues((prev) => ({ ...prev, confirmPassword: event.target.value }))}
                            className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                        />
                    </label>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Button
                        type="submit"
                        className="cursor-pointer px-4"
                        disabled={isSaving || !isFormValid}
                    >
                        <Save className="size-4" />
                        {isSaving ? "Saving..." : "Save Password"}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className="cursor-pointer px-4"
                        onClick={handleReset}
                        disabled={isSaving || !isPasswordUpdateRequested}
                    >
                        <RefreshCw className="size-4" />
                        Reset
                    </Button>
                </div>
            </div>
        </form>
    )
}