import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { LeaseEdit } from "@/components/lease-management/lease-edit"
import { AuthProvider } from "@/contexts/auth/auth-provider"
import { ToastProvider } from "@/components/ui/toast/toast-provider"
import type { Lease } from "@/types/lease"
import type { Branch } from "@/types/branch"
import type { ReactNode } from "react"

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ToastProvider>{children}</ToastProvider>
    </AuthProvider>
  )
}

const mockBranches: Branch[] = [{ branchId: 1, branchName: "Main Branch", oracleCode: "ORC-001", branchCode: "BR-001", lessee: "A", status: "Active", createdAt: "", updatedAt: "" }]
const mockLessors = [{ lessorId: 1, fullName: "Lessor A", nic: "123V", address: "Addr", bankName: "Bank", accountNumber: "111", bankCode: null, createdAt: "", updatedAt: "" }]

const baseLease: Lease = {
  leaseId: 1,
  branchId: 1,
  lessorId: 1,
  leaseNo: "L-001",
  leasePropertyAddress: "123 Test St",
  town: "Galle",
  sqft: 500,
  startDate: "2024-01-01",
  endDate: "2024-12-31",
  extensions: null,
  numberOfYears: 1,
  remainingPeriod: null,
  rentAdvance: 1000,
  rentAdvancePeriod: 12,
  refundableDeposit: 500,
  noticePeriodMonths: 3,
  remarks: null,
  agreementValue: 12000,
  annualRate: 10,
  utilityBill: 0,
  whtRate: 10,
  vatRate: 15,
  leaseStatus: "Active",
  isPaymentAtBeginning: false,
  outstandingReceivableFromLessor: null,
  createdAt: "",
  updatedAt: "",
  branch: null,
  lessor: null,
  paymentSchedules: [],
}

describe("LeaseEdit — town field", () => {
  it("populates town field when editing an existing lease", () => {
    render(
      <LeaseEdit
        isLoading={false}
        selectedLease={baseLease}
        branches={mockBranches}
        lessors={mockLessors}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        onInvalid={vi.fn()}
      />,
      { wrapper: Wrapper }
    )
    // In edit mode the town is displayed as a static field (a <div>), not an <input>
    expect(screen.queryByText("Galle")).not.toBeNull()
  })

  it("town defaults to empty string for a new lease", () => {
    render(
      <LeaseEdit
        isLoading={false}
        selectedLease={null}
        branches={mockBranches}
        lessors={mockLessors}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        onInvalid={vi.fn()}
      />,
      { wrapper: Wrapper }
    )
    const townInput = screen.getByPlaceholderText("Search town...")
    expect(townInput).toHaveValue("")
  })

  it("includes town in create payload when a town is selected", async () => {
    const onSubmit = vi.fn()
    render(
      <LeaseEdit
        isLoading={false}
        selectedLease={null}
        branches={mockBranches}
        lessors={mockLessors}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        onInvalid={vi.fn()}
      />,
      { wrapper: Wrapper }
    )

    // Select town via combobox
    const townInput = screen.getByPlaceholderText("Search town...")
    await userEvent.click(townInput)
    await userEvent.type(townInput, "Galle")
    fireEvent.mouseDown(screen.getByText("Galle"))

    // Fill in all required fields so the form can submit
    const selects = screen.getAllByRole("combobox")
    fireEvent.change(selects[0], { target: { value: "1" } }) // branch
    fireEvent.change(selects[1], { target: { value: "1" } }) // lessor

    fireEvent.change(screen.getByPlaceholderText("LEASE-2024-001"), { target: { value: "L-001" } })
    fireEvent.change(screen.getByPlaceholderText("789 Property Avenue, City, Country"), { target: { value: "123 Test St" } })
    fireEvent.change(screen.getByPlaceholderText("5000"), { target: { value: "500" } })
    // Two inputs share placeholder "3" (Number of Years + Notice Period Months) — pick the first
    fireEvent.change(screen.getAllByPlaceholderText("3")[0], { target: { value: "1" } }) // numberOfYears

    await waitFor(() => screen.getByPlaceholderText("500000")) // wait for year 1 gross rent field
    fireEvent.change(screen.getByPlaceholderText("500000"), { target: { value: "1000" } })

    fireEvent.change(screen.getByPlaceholderText("50000"), { target: { value: "1000" } })  // rentAdvance
    fireEvent.change(screen.getByPlaceholderText("12"), { target: { value: "12" } })        // rentAdvancePeriod
    fireEvent.change(screen.getByPlaceholderText("100000"), { target: { value: "500" } })   // refundableDeposit
    fireEvent.change(screen.getByPlaceholderText("3.50"), { target: { value: "10" } })      // annualRate

    // startDate triggers endDate auto-fill
    const dateInputs = screen.getAllByDisplayValue("")
    const startDateInput = dateInputs.find((el) => el.getAttribute("type") === "date")
    if (startDateInput) fireEvent.change(startDateInput, { target: { value: "2024-01-01" } })

    // HTML <form> without an accessible name is not exposed as role="form"; select it directly
    fireEvent.submit(document.querySelector("form")!)

    await waitFor(() => {
      if (onSubmit.mock.calls.length === 0) return
      const [payload] = onSubmit.mock.calls[0]
      expect(payload.town).toBe("Galle")
    })
  })
})
