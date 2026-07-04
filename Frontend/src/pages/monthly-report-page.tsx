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
  const { year: currentYear, month: currentMonth } = getCurrentYearMonth()

  const [selectedYear, setSelectedYear] = useState(String(currentYear))
  const [selectedMonthPart, setSelectedMonthPart] = useState(currentMonth)
  const [activeView, setActiveView] = useState<MonthlyReportView>("monthly-rent-pay-schedule")

  const selectedMonth = useMemo(
    () => `${selectedYear}-${selectedMonthPart}`,
    [selectedMonthPart, selectedYear],
  )
  const yearOptions = useMemo(() => buildYearOptions(currentYear, 5, 2), [currentYear])
  const monthOptions = useMemo(() => buildMonthOptions(), [])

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

          <div className="grid grid-cols-2 gap-2 sm:w-auto">
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              Year
              <select
                value={selectedYear}
                onChange={(event) => setSelectedYear(event.target.value)}
                className="h-10 w-full min-w-28 rounded-lg border bg-background px-3 text-sm text-foreground"
              >
                {yearOptions.map((yearOption) => (
                  <option key={yearOption.value} value={yearOption.value}>
                    {yearOption.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              Month
              <select
                value={selectedMonthPart}
                onChange={(event) => setSelectedMonthPart(event.target.value)}
                className="h-10 w-full min-w-28 rounded-lg border bg-background px-3 text-sm text-foreground"
              >
                {monthOptions.map((monthOption) => (
                  <option key={monthOption.value} value={monthOption.value}>
                    {monthOption.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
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

function getCurrentYearMonth() {
  const today = new Date()
  return {
    year: today.getFullYear(),
    month: String(today.getMonth() + 1).padStart(2, "0"),
  }
}

function buildYearOptions(currentYear: number, yearsBack: number, yearsForward: number) {
  const options: Array<{ value: string; label: string }> = []

  for (let year = currentYear - yearsBack; year <= currentYear + yearsForward; year += 1) {
    const value = String(year)
    options.push({ value, label: value })
  }

  return options
}

function buildMonthOptions() {
  return Array.from({ length: 12 }, (_, index) => {
    const value = String(index + 1).padStart(2, "0")
    const label = new Intl.DateTimeFormat("en-US", { month: "long" }).format(
      new Date(2000, index, 1),
    )
    return { value, label }
  })
}

function formatMonthLabel(value: string) {
  const [year, month] = value.split("-")
  const date = new Date(Number(year), Number(month) - 1, 1)
  const label = monthFormatter.format(date)
  return label.replace(" ", "'")
}
