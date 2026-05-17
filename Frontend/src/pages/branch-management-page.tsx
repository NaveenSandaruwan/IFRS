import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { branchData, type BranchLease } from "@/data/branches"
import {
  Search,
  Plus,
  Info,
  ChartNoAxesColumn
} from "lucide-react"
import { cn } from "@/lib/utils"

export function BranchManagementPage() {
  const [activeTab, setActiveTab] = useState<"list" | "details">("list")
  const [detailsTab, setDetailsTab] = useState<
    "active" | "historical" | "documents"
  >("active")
  const [searchQuery, setSearchQuery] = useState("")
  const [filterStatus, setFilterStatus] = useState<
    "all" | "active" | "inactive"
  >("all")
  const [selectedBranchId, setSelectedBranchId] = useState(
    branchData[0]?.id ?? ""
  )

  const selectedBranch = branchData.find(
    (branch) => branch.id === selectedBranchId
  )

  const filteredBranches = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()

    return branchData.filter((branch) => {
      const matchesStatus =
        filterStatus === "all" ||
        branch.status.toLowerCase() === filterStatus

      if (!normalizedQuery) {
        return matchesStatus
      }

      const matchesQuery =
        branch.name.toLowerCase().includes(normalizedQuery) ||
        branch.oracleCode.toLowerCase().includes(normalizedQuery) ||
        branch.lessee.toLowerCase().includes(normalizedQuery) ||
        branch.region.toLowerCase().includes(normalizedQuery)

      return matchesStatus && matchesQuery
    })
  }, [filterStatus, searchQuery])

  const filterCounts = useMemo(() => {
    const activeCount = branchData.filter(
      (branch) => branch.status === "Active"
    ).length
    const inactiveCount = branchData.filter(
      (branch) => branch.status === "Inactive"
    ).length

    return {
      all: branchData.length,
      active: activeCount,
      inactive: inactiveCount,
    }
  }, [])

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Branch Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            All registered branches and their lease status.
          </p>
        </div>
        <Button size="lg" className="px-4 cursor-pointer">
          <Plus className="size-4" />
          <span>Add Branch</span>
        </Button>
      </header>

      <div className="border-b">
        <Button
          variant="ghost"
          className={cn(
            "h-10 rounded-none border-b-2 border-transparent px-4 text-muted-foreground cursor-pointer",
            activeTab === "list" && "border-b-primary text-primary"
          )}
          onClick={() => setActiveTab("list")}
        >
          Branch List
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "h-10 rounded-none border-b-2 border-transparent px-4 text-muted-foreground cursor-pointer",
            activeTab === "details" && "border-b-primary text-primary"
          )}
          onClick={() => setActiveTab("details")}
        >
          Branch Details
        </Button>
      </div>

      {activeTab === "list" ? (
        <div className="space-y-4 p-1">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex w-full flex-1 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm shadow-xs">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by branch, oracle code, region, or lessee"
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
                    <th className="px-4 py-3 text-left">Branch Name</th>
                    <th className="px-4 py-3 text-left">Lessee</th>
                    <th className="px-4 py-3 text-left">Region</th>
                    <th className="px-4 py-3 text-left">Active Leases</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredBranches.map((branch) => {
                    const activeLeases = branch.leases.filter(
                      (lease) => lease.status === "Active"
                    ).length

                    return (
                      <tr
                        key={branch.id}
                        className="transition-colors hover:bg-muted/50"
                      >
                        <td className="px-4 py-3 font-medium">
                          {branch.oracleCode}
                        </td>
                        <td className="px-4 py-3">{branch.name}</td>
                        <td className="px-4 py-3">{branch.lessee}</td>
                        <td className="px-4 py-3">{branch.region}</td>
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
                              setSelectedBranchId(branch.id)
                              setActiveTab("details")
                            }}
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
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
                    <InfoRow label="Branch Name" value={selectedBranch.name} />
                    <InfoRow label="Lessee" value={selectedBranch.lessee} />
                    <InfoRow label="Region" value={selectedBranch.region} />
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
                  <div className="mt-4 grid gap-3 text-sm">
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
                  </div>
                </div>
              </div>

              <div className="border-b">
                {["active", "historical", "documents"].map((tab) => (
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
                        tab as "active" | "historical" | "documents"
                      )
                    }
                  >
                    {tab}
                  </Button>
                ))}
              </div>

              {detailsTab === "documents" ? (
                <div className="rounded-xl border border-dashed bg-muted/40 p-10 text-center text-sm text-muted-foreground">
                  Documents will be added here.
                </div>
              ) : (
                <LeaseTable
                  leases={selectedBranch.leases.filter(
                    (lease) =>
                      lease.status ===
                      (detailsTab === "active" ? "Active" : "Historical")
                  )}
                />
              )}
            </>
          )}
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
              <th className="px-4 py-3 text-left">Monthly Rent</th>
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
                <td className="px-4 py-3">{lease.monthlyRent}</td>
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
