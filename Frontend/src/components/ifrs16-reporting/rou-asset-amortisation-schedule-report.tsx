import { useEffect, useMemo, useState } from "react"
import { Download, Filter, Search } from "lucide-react"

import { getBranches } from "@/api/branches.api"
import { getLeases, getLeasePaymentCashflows } from "@/api/leases.api"
import {
  buildRouAssetAmortisationScheduleRows,
  type RouAssetAmortisationScheduleRow,
} from "@/lib/reporting-calculations"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/useToast"
import type { Branch } from "@/types/branch"

type FilterState = {
  branchId: string
  leaseStatus: string
  monthFrom: string
  monthTo: string
}

type RouAssetAmortisationScheduleReportProps = {
  selectedMonth?: string
  compact?: boolean
}

const emptyFilters: FilterState = {
  branchId: "",
  leaseStatus: "Active",
  monthFrom: "",
  monthTo: "",
}

export function RouAssetAmortisationScheduleReport({
  selectedMonth,
  compact = false,
}: RouAssetAmortisationScheduleReportProps) {
  const { addToast } = useToast()

  const [filters, setFilters] = useState<FilterState>(emptyFilters)
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(emptyFilters)
  const [rows, setRows] = useState<RouAssetAmortisationScheduleRow[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const rowsPerPage = 20

  const filterCount = useMemo(
    () => Object.values(appliedFilters).filter((v) => v.trim().length > 0).length,
    [appliedFilters],
  )

  const totalPages = Math.max(Math.ceil(rows.length / rowsPerPage), 1)
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage
    return rows.slice(start, start + rowsPerPage)
  }, [currentPage, rows])

  const effectiveReportMonth = selectedMonth?.trim() || appliedFilters.monthTo || currentMonthValue()

  const totals = useMemo(() => {
    return {
      rouAssetAtInception: round2(sum(rows, (row) => row.rouAssetAtInception)),
      rentAdvance: round2(sum(rows, (row) => row.rentAdvance)),
      rouAssetAtInceptionInclAdvance: round2(sum(rows, (row) => row.rouAssetAtInceptionInclAdvance)),
      totalLeaseDays: round2(sum(rows, (row) => row.totalLeaseDays)),
      remainingLeaseDaysAtMonthEnd: round2(sum(rows, (row) => row.remainingLeaseDaysAtMonthEnd)),
      perDayAmortisation: round2(sum(rows, (row) => row.perDayAmortisation)),
      perMonthAmortisation: round2(sum(rows, (row) => row.perMonthAmortisation)),
      cumulativeAmortisation: round2(sum(rows, (row) => row.cumulativeAmortisation)),
      carryingValueOfRouAsset: round2(sum(rows, (row) => row.carryingValueOfRouAsset)),
    }
  }, [rows])

  const inclusionsDuringMonth = useMemo(() => {
    return round2(
      rows
        .filter((row) => row.agreementStartDate?.slice(0, 7) === effectiveReportMonth)
        .reduce((sumValue, row) => sumValue + row.rouAssetAtInceptionInclAdvance, 0),
    )
  }, [effectiveReportMonth, rows])

  const summary = useMemo(() => {
    const carryingValueAtEndOfCurrentMonth = totals.carryingValueOfRouAsset
    const rouAssetAmortisationForMonth = totals.perMonthAmortisation
    const carryingValueAtEndOfPreviousMonth = round2(
      carryingValueAtEndOfCurrentMonth - inclusionsDuringMonth + rouAssetAmortisationForMonth,
    )

    return {
      carryingValueAtEndOfPreviousMonth,
      inclusionsDuringMonth,
      carryingValueAtEndOfCurrentMonth,
      rouAssetAmortisationForMonth,
    }
  }, [inclusionsDuringMonth, totals.carryingValueOfRouAsset, totals.perMonthAmortisation])

  useEffect(() => {
    if (compact) {
      return
    }

    let active = true
    getBranches()
      .then((b) => { if (active) setBranches(b) })
      .catch(() => { if (active) setBranches([]) })
    return () => { active = false }
  }, [compact])

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const allLeases = await getLeases()

        const filteredLeases = allLeases.filter((lease) => {
          if (appliedFilters.branchId.trim() && String(lease.branchId ?? "") !== appliedFilters.branchId.trim()) {
            return false
          }

          if (
            appliedFilters.leaseStatus.trim() &&
            (lease.leaseStatus ?? "").toLowerCase() !== appliedFilters.leaseStatus.trim().toLowerCase()
          ) {
            return false
          }

          return true
        })

        const cashflowsByLeaseId = new Map<number, Awaited<ReturnType<typeof getLeasePaymentCashflows>>["cashflows"]>()

        await Promise.all(
          filteredLeases.map(async (lease) => {
            try {
              const response = await getLeasePaymentCashflows(lease.leaseId, effectiveReportMonth)
              cashflowsByLeaseId.set(lease.leaseId, response.cashflows ?? [])
            } catch {
              cashflowsByLeaseId.set(lease.leaseId, [])
            }
          }),
        )

        const built = buildRouAssetAmortisationScheduleRows(
          filteredLeases,
          cashflowsByLeaseId,
          effectiveReportMonth,
        ).sort((a, b) => {
          const byBranch = (a.branchCode ?? "").localeCompare(b.branchCode ?? "")
          if (byBranch !== 0) return byBranch
          return (a.branchName ?? "").localeCompare(b.branchName ?? "")
        })

        if (active) {
          setRows(built)
          setCurrentPage(1)
        }
      } catch (err) {
        const message = err instanceof Error
          ? err.message
          : "Failed to load ROU asset amortisation schedule."

        if (active) {
          setError(message)
          setRows([])
        }

        addToast({ title: "Unable to load report", description: message, type: "error" })
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    load()
    return () => { active = false }
  }, [addToast, appliedFilters, compact, effectiveReportMonth])

  function exportToCsv() {
    if (!rows.length) {
      addToast({
        title: "No data to export",
        description: "Apply filters or load data before exporting.",
        type: "error",
      })
      return
    }

    const headers = [
      "Branch Code",
      "Branch Name",
      "Agreement Start Date",
      "Agreement End Date",
      "ROU Asset as at Inception",
      "Rent Advance",
      "ROU Asset as at Inception (incl. advance)",
      "No. Of Days",
      "Remaining Lease Period as at Month End",
      "Per Day Amortisation",
      "Per Month Amortisation",
      "Cumulative Amortisation",
      "Carrying Value of ROU Asset",
    ]

    const lines = rows.map((row) => [
      row.branchCode,
      row.branchName,
      row.agreementStartDate,
      row.agreementEndDate,
      row.rouAssetAtInception,
      row.rentAdvance,
      row.rouAssetAtInceptionInclAdvance,
      row.totalLeaseDays,
      row.remainingLeaseDaysAtMonthEnd,
      row.perDayAmortisation,
      row.perMonthAmortisation,
      row.cumulativeAmortisation,
      row.carryingValueOfRouAsset,
    ].map(toCsvCell))

    const totalsLine = [
      "TOTAL",
      "",
      "",
      "",
      totals.rouAssetAtInception,
      totals.rentAdvance,
      totals.rouAssetAtInceptionInclAdvance,
      totals.totalLeaseDays,
      totals.remainingLeaseDaysAtMonthEnd,
      totals.perDayAmortisation,
      totals.perMonthAmortisation,
      totals.cumulativeAmortisation,
      totals.carryingValueOfRouAsset,
    ].map(toCsvCell)

    const summaryLines = [
      ["Carrying Value at end of Previous Month", summary.carryingValueAtEndOfPreviousMonth],
      ["Inclusions during the month", summary.inclusionsDuringMonth],
      ["Carrying Value at end of Current Month", summary.carryingValueAtEndOfCurrentMonth],
      ["ROU Asset Amortisation for the Month", summary.rouAssetAmortisationForMonth],
    ].map((line) => line.map(toCsvCell))

    const csv = [
      headers.map(toCsvCell),
      ...lines,
      totalsLine,
      [],
      ...summaryLines,
    ].map((line) => line.join(",")).join("\n")

    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" })
    const url = window.URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `rou-asset-amortisation-schedule-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    window.URL.revokeObjectURL(url)

    addToast({
      title: "Export complete",
      description: "Report downloaded as an Excel-compatible CSV file.",
      type: "success",
    })
  }

  return (
    <section className="mx-auto w-full max-w-384 space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">ROU Asset Amortisation Schedule</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monthly amortisation and carrying value movement of right-of-use assets by lease.
          </p>
        </div>
        <Button
          variant="outline"
          className="cursor-pointer"
          onClick={exportToCsv}
          disabled={loading || rows.length === 0}
        >
          <Download className="size-4" />
          Export to Excel
        </Button>
      </header>

      {!compact && (
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-4 flex items-center gap-2 text-sm font-medium">
            <Filter className="size-4 text-muted-foreground" />
            Filters
            <span className="text-xs text-muted-foreground">({filterCount} applied)</span>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              Branch
              <select
                value={filters.branchId}
                onChange={(event) => setFilters((current) => ({ ...current, branchId: event.target.value }))}
                className="h-9 w-full rounded-lg border bg-background px-2.5 text-sm text-foreground"
              >
                <option value="">All branches</option>
                {branches.map((branch) => (
                  <option key={branch.branchId} value={String(branch.branchId)}>
                    {branch.branchCode || branch.oracleCode} - {branch.branchName}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              Lease Status
              <select
                value={filters.leaseStatus}
                onChange={(event) => setFilters((current) => ({ ...current, leaseStatus: event.target.value }))}
                className="h-9 w-full rounded-lg border bg-background px-2.5 text-sm text-foreground"
              >
                <option value="Active">Active</option>
                <option value="Terminate">Terminate</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              Month From
              <input
                type="month"
                value={filters.monthFrom}
                onChange={(event) => setFilters((current) => ({ ...current, monthFrom: event.target.value }))}
                className="h-9 w-full rounded-lg border bg-background px-2.5 text-sm text-foreground"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              Month To
              <input
                type="month"
                value={filters.monthTo}
                onChange={(event) => setFilters((current) => ({ ...current, monthTo: event.target.value }))}
                className="h-9 w-full rounded-lg border bg-background px-2.5 text-sm text-foreground"
              />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button className="cursor-pointer" onClick={() => { setCurrentPage(1); setAppliedFilters(filters) }}>
              <Search className="size-4" />
              Apply Filters
            </Button>
            <Button
              variant="outline"
              className="cursor-pointer"
              onClick={() => { setFilters(emptyFilters); setAppliedFilters(emptyFilters); setCurrentPage(1) }}
              disabled={loading}
            >
              Reset
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="overflow-x-auto">
          <table className="min-w-400 text-sm">
            <thead className="text-xs uppercase text-white/90">
              <tr className="bg-black/50">
                <th className="border px-3 py-3 text-left">Branch Code</th>
                <th className="border px-3 py-3 text-left">Branch Name</th>
                <th className="border px-3 py-3 text-left">Agreement Start Date</th>
                <th className="border px-3 py-3 text-left">Agreement End Date</th>
                <th className="border px-3 py-3 text-right">ROU Asset as at Inception</th>
                <th className="border px-3 py-3 text-right">Rent Advance</th>
                <th className="border px-3 py-3 text-right">ROU Asset as at Inception (incl. advance)</th>
                <th className="border px-3 py-3 text-right">No. Of Days</th>
                <th className="border px-3 py-3 text-right">Remaining Lease Period as at Month End</th>
                <th className="border px-3 py-3 text-right">Per Day Amortisation</th>
                <th className="border px-3 py-3 text-right">Per Month Amortisation</th>
                <th className="border px-3 py-3 text-right">Cumulative Amortisation</th>
                <th className="border px-3 py-3 text-right">Carrying Value of ROU Asset</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={13} className="px-4 py-6 text-center text-muted-foreground">
                    Loading ROU asset amortisation schedule...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-4 py-6 text-center text-muted-foreground">
                    No records found for the selected filters.
                  </td>
                </tr>
              ) : (
                <>
                  {paginatedRows.map((row) => (
                    <tr key={row.leaseId} className="hover:bg-muted/30">
                      <td className="px-3 py-2">{displayValue(row.branchCode)}</td>
                      <td className="px-3 py-2">{displayValue(row.branchName)}</td>
                      <td className="px-3 py-2">{displayDate(row.agreementStartDate)}</td>
                      <td className="px-3 py-2">{displayDate(row.agreementEndDate)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(row.rouAssetAtInception)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(row.rentAdvance)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(row.rouAssetAtInceptionInclAdvance)}</td>
                      <td className="px-3 py-2 text-right">{formatNumber(row.totalLeaseDays)}</td>
                      <td className="px-3 py-2 text-right">{formatNumber(row.remainingLeaseDaysAtMonthEnd)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(row.perDayAmortisation)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(row.perMonthAmortisation)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(row.cumulativeAmortisation)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(row.carryingValueOfRouAsset)}</td>
                    </tr>
                  ))}

                  <tr className="bg-muted/50 font-semibold">
                    <td className="px-3 py-2" colSpan={4}>TOTAL</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(totals.rouAssetAtInception)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(totals.rentAdvance)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(totals.rouAssetAtInceptionInclAdvance)}</td>
                    <td className="px-3 py-2 text-right">{formatNumber(totals.totalLeaseDays)}</td>
                    <td className="px-3 py-2 text-right">{formatNumber(totals.remainingLeaseDaysAtMonthEnd)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(totals.perDayAmortisation)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(totals.perMonthAmortisation)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(totals.cumulativeAmortisation)}</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(totals.carryingValueOfRouAsset)}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        {!compact && (
          <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="text-muted-foreground">
              Showing {rows.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, rows.length)} of {rows.length}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={() => setCurrentPage((value) => Math.max(value - 1, 1))}
                disabled={currentPage <= 1 || loading}
              >
                Previous
              </Button>
              <span className="text-xs text-muted-foreground">Page {currentPage} of {totalPages}</span>
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={() => setCurrentPage((value) => Math.min(value + 1, totalPages))}
                disabled={currentPage >= totalPages || loading}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border bg-card p-4 text-sm">
        <div className="grid gap-2 md:grid-cols-2">
          <div className="flex items-center justify-between gap-3 border-b pb-2">
            <span className="text-muted-foreground">Carrying Value at end of Previous Month</span>
            <span className="font-medium">{formatCurrency(summary.carryingValueAtEndOfPreviousMonth)}</span>
          </div>
          <div className="flex items-center justify-between gap-3 border-b pb-2">
            <span className="text-muted-foreground">Inclusions during the month</span>
            <span className="font-medium">{formatCurrency(summary.inclusionsDuringMonth)}</span>
          </div>
          <div className="flex items-center justify-between gap-3 border-b pb-2 md:border-b-0">
            <span className="text-muted-foreground">Carrying Value at end of Current Month</span>
            <span className="font-medium">{formatCurrency(summary.carryingValueAtEndOfCurrentMonth)}</span>
          </div>
          <div className="flex items-center justify-between gap-3 md:border-b-0">
            <span className="text-muted-foreground">ROU Asset Amortisation for the Month</span>
            <span className="font-medium">{formatCurrency(summary.rouAssetAmortisationForMonth)}</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function currentMonthValue() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

function round2(value: number) {
  return Math.round(value * 100) / 100
}

function sum<T>(items: T[], selector: (item: T) => number) {
  return items.reduce((accumulator, item) => accumulator + Number(selector(item) || 0), 0)
}

function displayValue(value: string | null | undefined) {
  return value ?? "-"
}

function displayDate(value: string | null | undefined) {
  if (!value) {
    return "-"
  }

  return value
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value)
}

function toCsvCell(value: unknown) {
  if (value === null || value === undefined) return ""
  return `"${String(value).replace(/"/g, '""')}"`
}
