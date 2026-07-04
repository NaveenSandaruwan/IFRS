import { useMemo, useState } from "react"

import { LeaseLiabilityScheduleReport } from "@/components/ifrs16-reporting/lease-liability-schedule-report"
import { MonthlyRentPayScheduleReport } from "@/components/ifrs16-reporting/monthly-rent-pay-schedule-report"
import { RouAssetAmortisationScheduleReport } from "@/components/ifrs16-reporting/rou-asset-amortisation-schedule-report"
import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { PageHeader } from "@/components/ui/page-header"

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "2-digit",
})

type MonthlyReportView =
  | "monthly-rent-pay-schedule"
  | "lease-liability-schedule"
  | "rou-asset-amortisation-schedule"

const tabs = [
  { value: "rou-asset-amortisation-schedule", label: "ROU Asset Amortisation Schedule" },
  { value: "monthly-rent-pay-schedule", label: "Monthly Rent Pay Schedule" },
  { value: "lease-liability-schedule", label: "Lease Liability Schedule" },
  
] as const

export function MonthlyReportPage() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue())
  const [activeView, setActiveView] = useState<MonthlyReportView>("monthly-rent-pay-schedule")

  const monthOptions = useMemo(() => buildMonthOptions(36, 36), [])

  const selectedMonthLabel = useMemo(() => formatMonthLabel(selectedMonth), [selectedMonth])

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        title="Monthly Report"
        description="Review the monthly rent pay schedule and lease liability schedule for a selected reporting month."
      />

      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Reporting Month</p>
            <p className="text-lg font-semibold tracking-tight">{selectedMonthLabel}</p>
          </div>

          <label className="space-y-1 text-xs font-medium text-muted-foreground">
            Select month
            <select
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className="h-10 min-w-44 rounded-lg border bg-background px-3 text-sm text-foreground"
            >
              {monthOptions.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <HorizontalTabs
        tabs={tabs as unknown as { value: string; label: string }[]}
        value={activeView}
        onChange={(value) => setActiveView(value as MonthlyReportView)}
      />

      {activeView === "monthly-rent-pay-schedule" ? (
        <MonthlyRentPayScheduleReport selectedMonth={selectedMonth} compact />
      ) : activeView === "lease-liability-schedule" ? (
        <LeaseLiabilityScheduleReport selectedMonth={selectedMonth} compact />
      ) : (
        <RouAssetAmortisationScheduleReport selectedMonth={selectedMonth} compact />
      )}
    </section>
  )
}

function getCurrentMonthValue() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  return `${year}-${month}`
}

function buildMonthOptions(monthsBack: number, monthsForward: number) {
  const options: Array<{ value: string; label: string }> = []
  const start = new Date()
  start.setDate(1)
  start.setMonth(start.getMonth() - monthsBack)

  const totalMonths = monthsBack + monthsForward + 1

  for (let index = 0; index < totalMonths; index += 1) {
    const current = new Date(start)
    current.setMonth(start.getMonth() + index)

    const value = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}`
    options.push({
      value,
      label: formatMonthLabel(value),
    })
  }

  return options
}

function formatMonthLabel(value: string) {
  const [year, month] = value.split("-")
  const date = new Date(Number(year), Number(month) - 1, 1)
  const label = monthFormatter.format(date)
  return label.replace(" ", "'")
}
