import { useEffect, useState } from "react"
import { Plus, UserCog, UserPlus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { PageHeader } from "@/components/ui/page-header"
import { UserDetails } from "@/components/user-management/user-details"
import { type User, type UserRole, type CreateUserInput, USER_ROLES as roleOptions } from "@/types/user"
import { useUsers } from "@/hooks/useUsers"
import { useToast } from "@/hooks/useToast"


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

    const { addToast } = useToast()
    const { data: userData, fetchListError, fetchListLoading } = useUsers()

    const isEditing = Boolean(selectedUser)

    useEffect(() => {
        if (fetchListError) {
            const message = fetchListError instanceof Error ? fetchListError.message : "Failed to fetch user data."
            addToast({
                title: "Unable to Load User Data",
                description: message,
                type: "error"
            })
        }
    }, [fetchListError, addToast])
    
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
            <PageHeader
                title="User Management"
                description="Manage user access, roles, and authentication activity."
                actions={
                    <Button
                        size="lg"
                        className="px-4 cursor-pointer"
                        onClick={() => { setSelectedUser(null); setActiveTab("form") }}
                    >
                        <Plus className="size-4" />
                        <span>Register User</span>
                    </Button>
                }
            />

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
                <UserDetails
                    isLoading={fetchListLoading}
                    error={fetchListError}
                    userData={userData}
                    onEdit={(user) => setSelectedUser(user)}
                />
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
                                {isEditing ? "Edit User" : "Register User"}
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
