import { useEffect, useMemo, useState, type ReactNode } from "react"
import { Plus, Info, ChartNoAxesColumn, Building2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { PageHeader } from "@/components/ui/page-header"
import { BranchList } from "@/components/branch-management/branch-list"
import { type BranchLease, type BranchStatus } from "@/types/branch"
import { cn } from "@/lib/utils"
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
    const [detailsTab, setDetailsTab] = useState<"active" | "historical">("active")
    const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)
    const [formValues, setFormValues] = useState(emptyForm)

    const { loading, mutationError, fetchError, data: branchData, fetchBranch, addBranch, editBranch } = useBranches()
    const { addToast } = useToast()

    const selectedBranch = branchData.find((branch) => branch.branchId === selectedBranchId)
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
                                        <InfoRow label="Branch Name" value={selectedBranch.branchName} />
                                        <InfoRow label="Lessee" value={selectedBranch.lessee} />
                                        <InfoRow label="Status" value={selectedBranch.status} />
                                        <InfoRow
                                            label="Active Leases"
                                            value={String(
                                                selectedBranch.leases?.filter(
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
                                leases={selectedBranch.leases ? selectedBranch.leases.filter(
                                    (lease) =>
                                        lease.status ===
                                        (detailsTab === "active" ? "Active" : "Historical")
                                ) : []}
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

function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium text-foreground">{value}</span>
        </div>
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

function LeaseTable({ leases }: { leases: BranchLease[] }) {
    return (
        <div className="overflow-hidden rounded-xl border">
            <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                    <thead className="border-b bg-muted/90 text-xs uppercase text-muted-foreground">
                        <tr>
                            <th className="px-4 py-3 text-left">Lease No</th>
                            <th className="px-4 py-3 text-left">Lessor</th>
                            <th className="px-4 py-3 text-left">Start Date</th>
                            <th className="px-4 py-3 text-left">End Date</th>
                            <th className="px-4 py-3 text-left">Address</th>
                            <th className="px-4 py-3 text-left">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {leases.map((lease) => (
                            <tr
                                key={lease.leaseNo}
                                className="transition-colors hover:bg-muted/50"
                            >
                                <td className="px-4 py-3 font-medium">{lease.leaseNo}</td>
                                <td className="px-4 py-3">{lease.lessor}</td>
                                <td className="px-4 py-3">{lease.startDate}</td>
                                <td className="px-4 py-3">{lease.endDate}</td>
                                <td className="px-4 py-3">{lease.leasePropertyAddress}</td>
                                <td className="px-4 py-3">
                                    <span className="inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                                        {lease.status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
