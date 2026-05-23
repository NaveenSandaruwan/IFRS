import { useEffect, useState, type ReactNode } from "react"
import { Plus, Building2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { PageHeader } from "@/components/ui/page-header"
import { BranchList } from "@/components/branch-management/branch-list"
import { BranchDetails } from "@/components/branch-management/branch-details"
import type { BranchStatus, Branch } from "@/types/branch"
import { useBranches } from "@/hooks/useBranches"
import { useToast } from "@/hooks/useToast"


const emptyForm = {
    oracleCode: "",
    branchName: "",
    lessee: "",
    status: "Active" as BranchStatus,
}

export function BranchManagementPage() {
    const [activeTab, setActiveTab] = useState<"list" | "details" | "editor">("list")
    const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)
    const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)
    const [formValues, setFormValues] = useState(emptyForm)

    const { loading, fetchError, fetchBranchError, data: branchData, fetchBranch, addBranch, editBranch, resetErrors } = useBranches()
    const { addToast } = useToast()

    const isEditing = Boolean(selectedBranchId && selectedBranch)

    useEffect(() => {
        if (fetchError) {
            const message = fetchError instanceof Error ? fetchError.message : "Failed to fetch branch data."
            addToast({
                title: "Unable to Load Branch Data",
                description: message,
                type: "error"
            })
        }
    }, [fetchError, addToast])

    useEffect(() => {
        resetErrors()
        if (activeTab === "list") {
            setSelectedBranchId(null)
            setSelectedBranch(null)
        }
    }, [activeTab])
    
    useEffect(() => {
        // If user clicks, editor tab, this will run because selectedbranchId is set. 
        // Then, if error, then toast will also appear.

        if (!selectedBranchId) {
            setSelectedBranch(null)
            return
        }

        const loadBranch = async () => {
            try {
                const result = await fetchBranch(selectedBranchId)
                setSelectedBranch(result)
                resetErrors()
            } catch (error) {
                setSelectedBranch(null)
                addToast({
                    title: "Unable to Load Branch Details",
                    description: error instanceof Error ? error.message : "Failed to fetch branch details.",
                    type: "error"
                })
            }
        }

        loadBranch()
    }, [selectedBranchId])

    return (
        <section className="mx-auto w-full max-w-6xl space-y-6">
            <PageHeader
                title="Branch Management"
                description="All registered branches and their lease status."
                actions={
                    <Button
                        size="lg"
                        className="px-4 cursor-pointer"
                        onClick={() => {
                            setSelectedBranchId(null)
                            setFormValues(emptyForm)
                            setActiveTab("editor")
                        }}
                    >
                        <Plus className="size-4" />
                        <span>Add Branch</span>
                    </Button>
                }
            />

            <HorizontalTabs
                tabs={[
                    { value: "list", label: "Branch List" },
                    { value: "details", label: "Branch Details" },
                    { value: "editor", label: "Branch Editor" },
                ]}
                value={activeTab}
                onChange={(value) => {
                    if (value === "editor") {
                        if (selectedBranch) {
                            setFormValues({
                                oracleCode: selectedBranch.oracleCode,
                                branchName: selectedBranch.branchName,
                                lessee: selectedBranch.lessee,
                                status: selectedBranch.status,
                            })
                        } else {
                            setSelectedBranchId(null)
                            setFormValues(emptyForm)
                        }
                    }
                    setActiveTab(value as "list" | "details" | "editor")
                }}
            />

            {activeTab === "list" ? (
                <BranchList
                    loading={loading}
                    error={fetchError} 
                    branchData={branchData} 
                    onViewClick={(branchId) => {
                        setSelectedBranchId(branchId)
                        setActiveTab("details")
                    }}
                    onEditClick={(branchId) => {
                        setSelectedBranchId(branchId)
                        const branch = branchData.find((b) => b.branchId === branchId)
                        if (branch) {
                            setFormValues({
                                oracleCode: branch.oracleCode,
                                branchName: branch.branchName,
                                lessee: branch.lessee,
                                status: branch.status,
                            })
                        }
                        setActiveTab("editor")
                    }}
                />
            ) : activeTab === "details" ? (
                <BranchDetails selectedBranch={selectedBranch} error={fetchBranchError} />
            ) : (
                <div className="space-y-5 p-1">
                    <div className="rounded-2xl border p-5">
                        <div className="flex items-center gap-2 border-b pb-3">
                            <Building2 className="size-4 text-muted-foreground" />
                            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                                {isEditing ? "Edit Branch" : "Add Branch"}
                            </h3>
                        </div>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <FormField label="Oracle code">
                                <input
                                    value={formValues.oracleCode}
                                    onChange={(event) =>
                                        setFormValues((prev) => ({
                                            ...prev,
                                            oracleCode: event.target.value,
                                        }))
                                    }
                                    placeholder="OR-1001"
                                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                                />
                            </FormField>
                            <FormField label="Branch name">
                                <input
                                    value={formValues.branchName}
                                    onChange={(event) =>
                                        setFormValues((prev) => ({
                                            ...prev,
                                            branchName: event.target.value,
                                        }))
                                    }
                                    placeholder="Enter branch name"
                                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                                />
                            </FormField>
                            <FormField label="Lessee">
                                <input
                                    value={formValues.lessee}
                                    onChange={(event) =>
                                        setFormValues((prev) => ({
                                            ...prev,
                                            lessee: event.target.value,
                                        }))
                                    }
                                    placeholder="Enter lessee"
                                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                                />
                            </FormField>
                            <FormField label="Status">
                                <select
                                    value={formValues.status}
                                    onChange={(event) =>
                                        setFormValues((prev) => ({
                                            ...prev,
                                            status: event.target.value as BranchStatus,
                                        }))
                                    }
                                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                                >
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                </select>
                            </FormField>
                        </div>
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Button className="px-4" onClick={() => {
                                if (isEditing && selectedBranchId) {
                                    editBranch(selectedBranchId, {
                                        branchId: selectedBranchId,
                                        ...formValues,
                                    })
                                } else {
                                    addBranch(formValues)
                                }
                                setFormValues(emptyForm)
                                setActiveTab("list")
                                setSelectedBranchId(null)
                            }}>
                                {isEditing ? "Update Branch" : "Create Branch"}
                            </Button>
                            <Button variant="outline" onClick={() => {
                                setFormValues(emptyForm)
                                setActiveTab("list")
                            }}>
                                Cancel
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    )
}


function FormField({ label, children }: { label: string; children: ReactNode }) {
    return (
        <label className="text-sm font-medium text-foreground">
            {label}
            {children}
        </label>
    )
}