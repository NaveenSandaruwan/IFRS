import { useState } from "react"
import { FileSpreadsheet, CalendarDays, TrendingDown } from "lucide-react"

import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { Ifrs16ReportingPage as LeaseIndentureSummaryReport } from "@/components/ifrs16-reporting/ifrs16-reporting-page"
import { MonthlyRentPayScheduleReport } from "@/components/ifrs16-reporting/monthly-rent-pay-schedule-report"
import { LeaseLiabilityScheduleReport } from "@/components/ifrs16-reporting/lease-liability-schedule-report"

type ReportView = "summary-of-lease-indentures" | "monthly-rent-pay-schedule" | "lease-liability-schedule"

const tabs = [
  { value: "summary-of-lease-indentures", label: "Summary of Lease Indentures" },
  { value: "monthly-rent-pay-schedule", label: "Monthly Rent Pay Schedule" },
  { value: "lease-liability-schedule", label: "Lease Liability Schedule" },
] as const

export function Ifrs16ReportingShell() {
  const [activeView, setActiveView] = useState<ReportView>(
    "summary-of-lease-indentures",
  )

  return (
    <section className="mx-auto w-full max-w-[96rem] space-y-6">
      <div className="rounded-xl border bg-card p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium">
          {activeView === "summary-of-lease-indentures" ? (
            <FileSpreadsheet className="size-4 text-muted-foreground" />
          ) : activeView === "monthly-rent-pay-schedule" ? (
            <CalendarDays className="size-4 text-muted-foreground" />
          ) : (
            <TrendingDown className="size-4 text-muted-foreground" />
          )}
          IFRS 16 Reporting
        </div>
        <HorizontalTabs
          tabs={tabs as unknown as { value: string; label: string }[]}
          value={activeView}
          onChange={(value) => setActiveView(value as ReportView)}
        />
      </div>

      {activeView === "summary-of-lease-indentures" ? (
        <LeaseIndentureSummaryReport />
      ) : activeView === "monthly-rent-pay-schedule" ? (
        <MonthlyRentPayScheduleReport />
      ) : (
        <LeaseLiabilityScheduleReport />
      )}
    </section>
  )
}
