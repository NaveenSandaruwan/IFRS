import { useEffect, useState } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { PageHeader } from "@/components/ui/page-header"
import { BranchList } from "@/components/branch-management/branch-list"
import { BranchDetails } from "@/components/branch-management/branch-details"
import { BranchEdit } from "@/components/branch-management/branch-edit"
import type { BranchStatus, Branch } from "@/types/branch"
import type { CreateBranchInput } from "@/types/branch"
import { useBranches } from "@/hooks/useBranches"
import { useToast } from "@/hooks/useToast"


const emptyForm : CreateBranchInput = {
    oracleCode: "",
    branchName: "",
    lessee: "",
    status: "Active" as BranchStatus,
}

export function BranchManagementPage() {
    const [activeTab, setActiveTab] = useState<"list" | "details" | "editor">("list")
    const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)

    const { data: branchData, refresh: refreshBranches, addBranch, editBranch } = useBranches()

    const selectedBranch = branchData.find((branch) => branch.branchId === selectedBranchId)

    const emptyForm = {
        oracleCode: "",
        branchCode: "",
        branchName: "",
        lessee: "",
        status: "Active" as BranchStatus,
    }
    const [formValues, setFormValues] = useState(emptyForm)

    const { fetchListLoading, fetchBranchLoading, mutationLoading, fetchError, fetchBranchError, data: branchData, fetchBranch, addBranch, editBranch, resetErrors, refresh } = useBranches()
    const { addToast } = useToast()

    const isEditing = activeTab === "editor" && selectedBranchId !== null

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
            setFormValues(emptyForm)
        } else if (activeTab === "editor" && selectedBranchId) {
            const branch = branchData.find((b) => b.branchId === selectedBranchId)
            if (branch) {
                setFormValues({
                    oracleCode: branch.oracleCode,
                    branchName: branch.branchName,
                    lessee: branch.lessee,
                    status: branch.status,
                })
            }
        }
    }, [activeTab])

            const matchesQuery =
                branch.branchName.toLowerCase().includes(normalizedQuery) ||
                branch.oracleCode.toLowerCase().includes(normalizedQuery) ||
                branch.branchCode.toLowerCase().includes(normalizedQuery) ||
                branch.lessee.toLowerCase().includes(normalizedQuery)

            return matchesStatus && matchesQuery
        })
    }, [filterStatus, searchQuery, branchData])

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

    const handleSubmit = async (payload: CreateBranchInput) => {
        try {
            if (isEditing && selectedBranchId) {
                await editBranch(selectedBranchId, { branchId: selectedBranchId, ...payload })
                addToast({
                    title: "Branch Updated",
                    description: `Branch "${payload.branchName}" has been updated successfully.`,
                    type: "success"
                })
            } else {
                await addBranch(payload)
                addToast({
                    title: "Branch Created",
                    description: `Branch "${payload.branchName}" has been created successfully.`,
                    type: "success"
                })
            }
            setFormValues(emptyForm)
            setSelectedBranchId(null)
        } catch (error) {
            addToast({
                title: "Error",
                description: error instanceof Error ? error.message : "An error occurred while saving the branch.",
                type: "error"
            })
        }
    }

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
                                branchCode: selectedBranch.branchCode,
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
                <div className="space-y-4 p-1">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex w-full flex-1 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm shadow-xs">
                            <Search className="size-4 text-muted-foreground" />
                            <input
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder="Search by branch, oracle code, branch code, or lessee"
                                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                            />
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {["all", "active", "inactive"].map((status) => (
                                <Button
                                    key={status}
                                    size="sm"
                                    variant="outline"
                                    className={cn(
                                        "capitalize",
                                        filterStatus === status &&
                                        "border-primary/40 bg-primary/10 text-primary"
                                    )}
                                    onClick={() =>
                                        setFilterStatus(status as "all" | "active" | "inactive")
                                    }
                                >
                                    {status} ({filterCounts[status as "all" | "active" | "inactive"]})
                                </Button>
                            ))}
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-xl border">
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="border-b bg-muted/90 text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3 text-left">Oracle Code</th>
                                        <th className="px-4 py-3 text-left">Branch Code</th>
                                        <th className="px-4 py-3 text-left">Branch Name</th>
                                        <th className="px-4 py-3 text-left">Lessee</th>
                                        <th className="px-4 py-3 text-left">Active Leases</th>
                                        <th className="px-4 py-3 text-left">Status</th>
                                        <th className="px-4 py-3 text-left">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filteredBranches.length > 0 ? (
                                        filteredBranches.map((branch) => {
                                            const activeLeases = branch.leases.filter(
                                                (lease) => lease.status === "Active"
                                            ).length

                                            return (
                                                <tr
                                                    key={branch.branchId}
                                                    className="transition-colors hover:bg-muted/50"
                                                >
                                                    <td className="px-4 py-3 font-medium">
                                                        {branch.oracleCode}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium">
                                                        {branch.branchCode}
                                                    </td>
                                                    <td className="px-4 py-3">{branch.branchName}</td>
                                                    <td className="px-4 py-3">{branch.lessee}</td>
                                                    <td className="px-4 py-3">{activeLeases}</td>
                                                    <td className="px-4 py-3">
                                                        <span
                                                            className={cn(
                                                                "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
                                                                branch.status === "Active"
                                                                    ? "border-primary/30 bg-primary/10 text-primary"
                                                                    : "border-muted-foreground/20 bg-muted text-muted-foreground"
                                                            )}
                                                        >
                                                            {branch.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => {
                                                                setSelectedBranchId(branch.branchId)
                                                                setActiveTab("details")
                                                            }}
                                                        >
                                                            View
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="ml-2"
                                                            onClick={() => {
                                                                setSelectedBranchId(branch.branchId)
                                                                setFormValues({
                                                                    oracleCode: branch.oracleCode,
                                                                    branchCode: branch.branchCode,
                                                                    branchName: branch.branchName,
                                                                    lessee: branch.lessee,
                                                                    status: branch.status,
                                                                })
                                                                setActiveTab("editor")
                                                            }}
                                                        >
                                                            Edit
                                                        </Button>
                                                    </td>
                                                </tr>
                                            )
                                        })) : (
                                        <tr>
                                            <td
                                                className="px-4 py-8 text-center text-muted-foreground"
                                                colSpan={7}
                                            >
                                                No branches found.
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
                    {!selectedBranch ? (
                        <div className="rounded-xl border border-dashed bg-muted/40 p-10 text-center text-sm text-muted-foreground">
                            Select a branch from the list to view details.
                        </div>
                    ) : (
                        <>
                            <div className="grid gap-4 lg:grid-cols-2">
                                <div className="rounded-2xl border p-5">
                                    <div className="flex items-center gap-2 border-b pb-3">
                                        <Info className="size-4 text-muted-foreground" />
                                        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                                            Branch Information
                                        </h3>
                                    </div>
                                    <div className="mt-4 grid gap-3 text-sm">
                                        <InfoRow label="Oracle Code" value={selectedBranch.oracleCode} />
                                        <InfoRow label="Branch Code" value={selectedBranch.branchCode} />
                                        <InfoRow label="Branch Name" value={selectedBranch.branchName} />
                                        <InfoRow label="Lessee" value={selectedBranch.lessee} />
                                        <InfoRow label="Status" value={selectedBranch.status} />
                                        <InfoRow
                                            label="Active Leases"
                                            value={String(
                                                selectedBranch.leases.filter(
                                                    (lease) => lease.status === "Active"
                                                ).length
                                            )}
                                        />
                                    </div>
                                </div>
                                <div className="rounded-2xl border p-5">
                                    <div className="flex items-center gap-2 border-b pb-3">
                                        <ChartNoAxesColumn className="size-4 text-muted-foreground" />
                                        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                                            Payment Summary
                                        </h3>
                                    </div>
                                    {/* <div className="mt-4 grid gap-3 text-sm">
                                        <InfoRow
                                            label="Total Monthly Rent"
                                            value={selectedBranch.paymentSummary.totalMonthlyRent}
                                        />
                                        <InfoRow
                                            label="Total Lease Liability"
                                            value={selectedBranch.paymentSummary.totalLeaseLiability}
                                        />
                                        <InfoRow
                                            label="ROU Asset Value"
                                            value={selectedBranch.paymentSummary.rouAssetValue}
                                        />
                                        <InfoRow
                                            label="Next Payment Due"
                                            value={selectedBranch.paymentSummary.nextPaymentDue}
                                        />
                                    </div> */}
                                </div>
                            </div>

                            <div className="border-b">
                                {["active", "historical"].map((tab) => (
                                    <Button
                                        key={tab}
                                        size="sm"
                                        variant="ghost"
                                        className={cn(
                                            "h-10 rounded-none border-b-2 border-transparent px-4 capitalize text-muted-foreground",
                                            detailsTab === tab && "border-b-primary text-primary"
                                        )}
                                        onClick={() =>
                                            setDetailsTab(
                                                tab as "active" | "historical"
                                            )
                                        }
                                    >
                                        {tab}
                                    </Button>
                                ))}
                            </div>

                            <LeaseTable
                                leases={selectedBranch.leases.filter(
                                    (lease) =>
                                        lease.status ===
                                        (detailsTab === "active" ? "Active" : "Historical")
                                )}
                            />
                        </>
                    )}
                </div>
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
                            <FormField label="Branch code">
                                <input
                                    value={formValues.branchCode}
                                    onChange={(event) =>
                                        setFormValues((prev) => ({
                                            ...prev,
                                            branchCode: event.target.value,
                                        }))
                                    }
                                    placeholder="BR-001"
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