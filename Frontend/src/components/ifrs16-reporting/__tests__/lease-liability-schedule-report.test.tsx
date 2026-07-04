import { render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { LeaseLiabilityScheduleReport } from "@/components/ifrs16-reporting/lease-liability-schedule-report"

const addToast = vi.fn()

vi.mock("@/hooks/useToast", () => ({
  useToast: () => ({ addToast }),
}))

const getLeasesMock = vi.fn(async () => [
  {
    leaseId: 1,
    branchId: 1,
    leaseStatus: "Active",
    annualRate: 0,
    startDate: "2026-01-01",
    endDate: "2026-02-28",
    isPaymentAtBeginning: false,
    branch: {
      branchCode: "B-01",
      branchName: "Main Branch",
    },
  },
])

const getLeasePaymentCashflowsMock = vi.fn(async (_leaseId: number, month?: string) => {
  if (month) {
    return {
      cashflows: [
        {
          dueDate: `${month}-01`,
          monthName: "Feb",
          year: 2026,
          netCashFlow: 100,
          presentValue: 100,
        },
      ],
    }
  }

  return {
    cashflows: [
      {
        dueDate: "2026-01-01",
        monthName: "Jan",
        year: 2026,
        netCashFlow: 100,
        presentValue: 1000,
      },
      {
        dueDate: "2026-02-01",
        monthName: "Feb",
        year: 2026,
        netCashFlow: 100,
        presentValue: 100,
      },
    ],
  }
})

vi.mock("@/api/branches.api", () => ({
  getBranches: vi.fn(),
}))

vi.mock("@/api/leases.api", () => ({
  getLeases: () => getLeasesMock(),
  getLeasePaymentCashflows: (...args: Parameters<typeof getLeasePaymentCashflowsMock>) =>
    getLeasePaymentCashflowsMock(...args),
}))

describe("LeaseLiabilityScheduleReport", () => {
  it("uses the full lease schedule and shows the selected month with carried-forward values", async () => {
    render(<LeaseLiabilityScheduleReport selectedMonth="2026-02" compact />)

    await waitFor(() => {
      expect(getLeasesMock).toHaveBeenCalledTimes(1)
      expect(getLeasePaymentCashflowsMock).toHaveBeenCalledWith(1)
    })

    expect(screen.getByText("Feb 2026")).toBeInTheDocument()
    expect(screen.getByText("1,000.00")).toBeInTheDocument()
    expect(screen.queryByText("100.00")).toBeInTheDocument()
    expect(addToast).not.toHaveBeenCalled()
  })
})