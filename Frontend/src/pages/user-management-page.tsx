import { useEffect, useState } from "react"
import { Check, Pencil, Plus, Shield, UserCog, UserPlus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { cn } from "@/lib/utils"
import { getInitials } from "@/lib/user.util"
import { rolePermissionMatrix, userData } from "@/data/users"
import { type User, type UserRole, type CreateUserInput, USER_ROLES as roleOptions } from "@/types/user"


const emptyForm : CreateUserInput = {
    fullName: "",
    email: "",
    role: "user" as UserRole,
    password: "",
}


export function UserManagementPage() {
    const [activeTab, setActiveTab] = useState<"details" | "form">("details")
    const [selectedUser, setSelectedUser] = useState<User | null>(null)
    const [formValues, setFormValues] = useState(emptyForm)

    const isEditing = Boolean(selectedUser)

    useEffect(() => {
        if (selectedUser) {
            setFormValues({
                fullName: selectedUser.fullName,
                email: selectedUser.email,
                role: selectedUser.role,
                password: "",
            })
            setActiveTab("form")
            return
        } else {
            setFormValues(emptyForm)
        }
    }, [selectedUser])

    return (
        <section className="mx-auto w-full max-w-6xl space-y-6">
            <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        User Management
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Manage user access, roles, and authentication activity.
                    </p>
                </div>
                <Button
                    size="lg"
                    className="px-4 cursor-pointer"
                    onClick={() => { setSelectedUser(null); setActiveTab("form") }}
                >
                    <Plus className="size-4" />
                    <span>Invite User</span>
                </Button>
            </header>

            <HorizontalTabs
                tabs={[
                    { value: "details", label: "User Details" },
                    { value: "form", label: "User Editor" },
                ]}
                value={activeTab}
                onChange={(value) => {
                    if (value === "details") {
                        setSelectedUser(null)
                    }
                    setActiveTab(value as "details" | "form")
                }}
            />

            {activeTab === "details" ? (
                <div className="space-y-5 p-1">
                    <div className="overflow-hidden rounded-xl border">
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="border-b bg-muted/90 text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3 text-left">Name</th>
                                        <th className="px-4 py-3 text-left">Email</th>
                                        <th className="px-4 py-3 text-left">Role</th>
                                        <th className="px-4 py-3 text-left">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {userData.map((user) => (
                                        <tr key={user.userId} className="transition-colors hover:bg-muted/50">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex size-9 items-center justify-center rounded-full border bg-muted/60 text-xs font-semibold text-muted-foreground">
                                                        {getInitials(user.fullName)}
                                                    </div>
                                                    <span className="font-medium text-foreground">
                                                        {user.fullName}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {user.email}
                                            </td>
                                            <td className="px-4 py-3">{user.role.charAt(0).toUpperCase() + user.role.slice(1)}</td>
                                            <td className="px-4 py-3">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="gap-2"
                                                    onClick={() => {
                                                        setSelectedUser({ userId: user.userId, fullName: user.fullName, email: user.email, role: user.role })
                                                    }}
                                                >
                                                    <Pencil className="size-3.5" />
                                                    Edit
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="rounded-2xl border p-5">
                        <div className="flex items-center gap-2 border-b pb-3">
                            <Shield className="size-4 text-muted-foreground" />
                            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                                Role Permission Matrix
                            </h3>
                        </div>
                        <div className="mt-4 overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="border-b bg-muted/80 text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3 text-left">Permission</th>
                                        <th className="px-4 py-3 text-center">Admin</th>
                                        <th className="px-4 py-3 text-center">User</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {rolePermissionMatrix.map((row, index) => (
                                        <tr
                                            key={row.permission}
                                            className={cn(
                                                "transition-colors",
                                                index % 2 === 0 ? "bg-muted/50" : "bg-background"
                                            )}
                                        >
                                            <td className="px-4 py-3 font-medium">
                                                {row.permission}
                                            </td>
                                            <PermissionCell enabled={row.admin} />
                                            <PermissionCell enabled={row.user} />
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-5 p-1">
                    <div className="rounded-2xl border p-5">
                        <div className="flex items-center gap-2 border-b pb-3">
                            {isEditing ? (
                                <UserCog className="size-4 text-muted-foreground" />
                            ) : (
                                <UserPlus className="size-4 text-muted-foreground" />
                            )}
                            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                                {isEditing ? "Edit User" : "Invite User"}
                            </h3>
                        </div>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <label className="text-sm font-medium text-foreground">
                                Full Name
                                <input
                                    value={formValues.fullName}
                                    onChange={(event) => setFormValues((prev) => ({ ...prev, fullName: event.target.value }))}
                                    placeholder="Enter full name"
                                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                                />
                            </label>
                            <label className="text-sm font-medium text-foreground">
                                Email Address
                                <input
                                    type="email"
                                    value={formValues.email}
                                    onChange={(event) => setFormValues((prev) => ({ ...prev, email: event.target.value }))}
                                    placeholder="name@ifrsbank.com"
                                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                                />
                            </label>
                            <label className="text-sm font-medium text-foreground">
                                Role
                                <select
                                    value={formValues.role}
                                    onChange={(event) => setFormValues((prev) => ({ ...prev, role: event.target.value as UserRole }))}
                                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                                >
                                    {roleOptions.map((role) => (
                                        <option key={role} value={role}>
                                            {role.charAt(0).toUpperCase() + role.slice(1)}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {!selectedUser && (
                                <label className="text-sm font-medium text-foreground">
                                    Initial Password
                                    <input
                                        type="password"
                                        value={formValues.password}
                                        onChange={(event) => setFormValues((prev) => ({ ...prev, password: event.target.value }))}
                                        className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                                    />
                                </label>
                            )}
                        </div>
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Button className="px-4">
                                {isEditing ? "Update User" : "Register User"}
                            </Button>
                            <Button
                                variant="outline"
                                className="px-4"
                                onClick={() => {
                                    setSelectedUser(null)
                                    setActiveTab("details")
                                }}
                            >
                                Cancel
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    )
}


function PermissionCell({ enabled }: { enabled: boolean }) {
    return (
        <td className="px-4 py-3 text-center">
            {enabled ? (
                <Check className="mx-auto size-4 text-emerald-500" />
            ) : (
                <X className="mx-auto size-4 text-destructive" />
            )}
        </td>
    )
}