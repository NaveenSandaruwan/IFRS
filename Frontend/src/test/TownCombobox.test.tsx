import { render, screen, fireEvent } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import { TownCombobox } from "@/components/lease-management/lease-edit"

describe("TownCombobox", () => {
  it("displays the current value when closed", () => {
    render(<TownCombobox value="Kandy" onChange={() => {}} />)
    expect(screen.getByRole("textbox")).toHaveValue("Kandy")
  })

  it("opens dropdown on focus", async () => {
    render(<TownCombobox value="" onChange={() => {}} />)
    await userEvent.click(screen.getByRole("textbox"))
    expect(screen.getByRole("list")).toBeInTheDocument()
  })

  it("filters towns by typed query", async () => {
    render(<TownCombobox value="" onChange={() => {}} />)
    await userEvent.click(screen.getByRole("textbox"))
    await userEvent.type(screen.getByRole("textbox"), "Col")
    expect(screen.getByText("Colombo")).toBeInTheDocument()
    expect(screen.queryByText("Kandy")).not.toBeInTheDocument()
  })

  it("shows no-results message when nothing matches", async () => {
    render(<TownCombobox value="" onChange={() => {}} />)
    await userEvent.click(screen.getByRole("textbox"))
    await userEvent.type(screen.getByRole("textbox"), "zzzzz")
    expect(screen.getByText("No towns found")).toBeInTheDocument()
  })

  it("calls onChange with the selected town", async () => {
    const onChange = vi.fn()
    render(<TownCombobox value="" onChange={onChange} />)
    await userEvent.click(screen.getByRole("textbox"))
    await userEvent.type(screen.getByRole("textbox"), "Col")
    fireEvent.mouseDown(screen.getByText("Colombo"))
    expect(onChange).toHaveBeenCalledWith("Colombo")
  })

  it("closes dropdown after selection", async () => {
    render(<TownCombobox value="" onChange={() => {}} />)
    await userEvent.click(screen.getByRole("textbox"))
    await userEvent.type(screen.getByRole("textbox"), "Col")
    fireEvent.mouseDown(screen.getByText("Colombo"))
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })

  it("shows selected value on input after selection", async () => {
    let currentValue = ""
    const { rerender } = render(
      <TownCombobox value={currentValue} onChange={(v) => { currentValue = v }} />
    )
    await userEvent.click(screen.getByRole("textbox"))
    await userEvent.type(screen.getByRole("textbox"), "Col")
    fireEvent.mouseDown(screen.getByText("Colombo"))

    rerender(<TownCombobox value="Colombo" onChange={() => {}} />)
    expect(screen.getByRole("textbox")).toHaveValue("Colombo")
  })

  it("closes dropdown on outside click", async () => {
    render(
      <div>
        <TownCombobox value="" onChange={() => {}} />
        <button>outside</button>
      </div>
    )
    await userEvent.click(screen.getByRole("textbox"))
    expect(screen.getByRole("list")).toBeInTheDocument()

    fireEvent.mouseDown(screen.getByText("outside"))
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })

  it("Kalmunai appears exactly once in the list", async () => {
    render(<TownCombobox value="" onChange={() => {}} />)
    await userEvent.click(screen.getByRole("textbox"))
    await userEvent.type(screen.getByRole("textbox"), "Kalmunai")
    const items = screen.getAllByText("Kalmunai")
    expect(items).toHaveLength(1)
  })
})
