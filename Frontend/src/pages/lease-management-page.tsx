import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type WheelEvent,
  type ReactNode,
} from "react";
import {
  CalendarClock,
  Info,
  Pencil,
  Plus,
  Search,
  FileText,
  Building2,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/useToast";
import { useLessors } from "@/hooks/useLessors";
import { useLeases } from "@/hooks/useLeases";
import { getBranches } from "@/api/branches.api";
import { approveChangeRequest } from "@/api/change-requests.api";
import { type Branch } from "@/types/branch";
import type {
  CreateLeaseInput,
  Lease,
  LeasePaymentScheduleInput,
  LeaseStatus,
} from "@/types/lease";
import RoleGate from "@/components/auth/role-gate";

type SubmitAction = "primary" | "combined";

type LeaseCreateFormValues = Omit<
  CreateLeaseInput,
  | "paymentSchedules"
  | "branchId"
  | "lessorId"
  | "sqft"
  | "numberOfYears"
  | "rentAdvance"
  | "rentAdvancePeriod"
  | "refundableDeposit"
  | "noticePeriodMonths"
  | "agreementValue"
  | "annualRate"
  | "utilityBill"
  | "whtRate"
  | "vatRate"
> & {
  branchId: string;
  lessorId: string;
  sqft: string;
  numberOfYears: string;
  rentAdvance: string;
  rentAdvancePeriod: string;
  refundableDeposit: string;
  noticePeriodMonths: string;
  agreementValue: string;
  annualRate: string;
  utilityBill: string;
  whtRate: string;
  vatRate: string;
};

const emptyForm: LeaseCreateFormValues = {
  branchId: "",
  lessorId: "",
  leaseNo: "",
  leasePropertyAddress: "",
  sqft: "",
  startDate: "",
  endDate: "",
  extensions: "",
  numberOfYears: "",
  rentAdvance: "",
  rentAdvancePeriod: "",
  refundableDeposit: "",
  noticePeriodMonths: "",
  remarks: "",
  agreementValue: "",
  annualRate: "",
  utilityBill: "",
  whtRate: "",
  vatRate: "",
  leaseStatus: "Active",
  isPaymentAtBeginning: false,
};

const statusOptions: LeaseStatus[] = ["Active", "Terminate"];

const integerInputClass =
  "mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

function stopWheelChange(event: WheelEvent<HTMLInputElement>) {
  event.currentTarget.blur();
}

export function LeaseManagementPage() {
  const { addToast } = useToast();
  const { data: branches } = useBranchCatalog();
  const { data: lessors } = useLessors();
  const {
    data: leases,
    loading,
    error,
    refresh,
    fetchLease,
    addLease,
    editLease,
  } = useLeases();

  const [activeTab, setActiveTab] = useState<"list" | "details" | "editor">(
    "list",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLeaseId, setSelectedLeaseId] = useState<number | null>(null);
  const [selectedLease, setSelectedLease] = useState<Lease | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [editLeaseStatus, setEditLeaseStatus] = useState<LeaseStatus>("Active");
  const [formValues, setFormValues] =
    useState<LeaseCreateFormValues>(emptyForm);
  const [yearlyGrossRents, setYearlyGrossRents] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const isEditing = Boolean(selectedLeaseId);
  const isTerminatedLease =
    isEditing && normalizeStatus(selectedLease?.leaseStatus) === "Terminate";
  const rentPayingMonths = useMemo(() => {
    const years = Number(formValues.numberOfYears);
    return Number.isInteger(years) && years > 0 ? years * 12 : 0;
  }, [formValues.numberOfYears]);

  const rentAdvancePeriodError = useMemo(() => {
    if (isEditing) {
      return null;
    }

    if (!formValues.rentAdvancePeriod.trim()) {
      return null;
    }

    const rentAdvancePeriodValue = Number(formValues.rentAdvancePeriod);
    if (Number.isNaN(rentAdvancePeriodValue) || rentAdvancePeriodValue <= 0) {
      return "Rent advance period must be greater than 0.";
    }

    if (rentPayingMonths > 0 && rentAdvancePeriodValue > rentPayingMonths) {
      return `Rent advance period cannot exceed ${rentPayingMonths} rent-paying months.`;
    }

    return null;
  }, [formValues.rentAdvancePeriod, isEditing, rentPayingMonths]);

  const rentAdvanceAmountError = useMemo(() => {
    if (isEditing) {
      return null;
    }

    if (!formValues.rentAdvance.trim()) {
      return null;
    }

    const rentAdvanceValue = Number(formValues.rentAdvance);
    if (Number.isNaN(rentAdvanceValue) || rentAdvanceValue < 0) {
      return "Rent advance must be 0 or greater.";
    }

    const agreementValue = Number(formValues.agreementValue);
    if (
      Number.isFinite(agreementValue) &&
      agreementValue >= 0 &&
      rentAdvanceValue > agreementValue
    ) {
      return "Rent advance cannot exceed agreement value.";
    }

    return null;
  }, [formValues.rentAdvance, formValues.agreementValue, isEditing]);

  useEffect(() => {
    let isActive = true;

    async function loadLeaseDetails() {
      if (activeTab !== "details") {
        return;
      }

      if (!selectedLeaseId) {
        setSelectedLease(null);
        setDetailsError(null);
        return;
      }

      setDetailsLoading(true);
      setDetailsError(null);

      try {
        const lease = await fetchLease(selectedLeaseId);
        if (isActive) {
          setSelectedLease(lease);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load lease details.";
        if (isActive) {
          setSelectedLease(null);
          setDetailsError(message);
        }
        addToast({
          title: "Unable to load lease",
          description: message,
          type: "error",
        });
      } finally {
        if (isActive) {
          setDetailsLoading(false);
        }
      }
    }

    loadLeaseDetails();

    return () => {
      isActive = false;
    };
  }, [activeTab, addToast, fetchLease, selectedLeaseId]);

  useEffect(() => {
    if (isEditing) {
      setYearlyGrossRents([]);
      return;
    }

    const years = Number(formValues.numberOfYears);
    if (!Number.isInteger(years) || years <= 0) {
      setYearlyGrossRents([]);
      return;
    }

    setYearlyGrossRents((current) => {
      if (current.length === years) {
        return current;
      }

      if (current.length > years) {
        return current.slice(0, years);
      }

      return [
        ...current,
        ...Array.from({ length: years - current.length }, () => ""),
      ];
    });
  }, [formValues.numberOfYears, isEditing]);

  useEffect(() => {
    if (isEditing) {
      return;
    }

    const years = Number(formValues.numberOfYears);
    if (!Number.isInteger(years) || years <= 0) {
      if (formValues.agreementValue !== "") {
        setFormValues((current) => ({
          ...current,
          agreementValue: "",
        }));
      }
      return;
    }

    const totalAgreementValue = yearlyGrossRents
      .slice(0, years)
      .reduce((sum, value) => {
        const amount = Number(value);
        // Each entered value is monthly; convert to yearly by multiplying by 12
        return Number.isFinite(amount) && amount >= 0 ? sum + amount * 12 : sum;
      }, 0);

    const computedAgreementValue = totalAgreementValue.toString();
    if (computedAgreementValue !== formValues.agreementValue) {
      setFormValues((current) => ({
        ...current,
        agreementValue: computedAgreementValue,
      }));
    }
  }, [
    yearlyGrossRents,
    formValues.numberOfYears,
    formValues.agreementValue,
    isEditing,
  ]);

  useEffect(() => {
    if (isEditing) {
      return;
    }

    const years = Number(formValues.numberOfYears);
    if (!formValues.startDate || !Number.isInteger(years) || years <= 0) {
      return;
    }

    const derivedEndDate = calculateLeaseEndDate(formValues.startDate, years);
    if (derivedEndDate && derivedEndDate !== formValues.endDate) {
      setFormValues((current) => ({
        ...current,
        endDate: derivedEndDate,
      }));
    }
  }, [
    formValues.startDate,
    formValues.numberOfYears,
    formValues.endDate,
    isEditing,
  ]);

  const filteredLeases = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return leases;
    }

    return leases.filter((lease) => {
      const haystack = [
        lease.leaseNo,
        lease.leasePropertyAddress,
        lease.leaseStatus,
        lease.branch?.oracleCode,
        lease.branch?.branchName,
        lease.lessor?.fullName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [leases, searchQuery]);

  async function handleCreateOrUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const submitEvent = event.nativeEvent as SubmitEvent;
    const submitter = submitEvent.submitter as HTMLButtonElement | null;
    const action: SubmitAction =
      submitter?.value === "combined" ? "combined" : "primary";

    const annualRateValue = Number(formValues.annualRate);
    const numberOfYearsValue = Number(formValues.numberOfYears);
    const paymentScheduleValues = yearlyGrossRents.map((value, index) => {
      const grossAmount = Number(value);

      return {
        leaseYear: index + 1,
        grossAmount,
      } satisfies LeasePaymentScheduleInput;
    });

    if (!isEditing) {
      if (
        !formValues.branchId.trim() ||
        !formValues.lessorId.trim() ||
        !formValues.leaseNo.trim() ||
        !formValues.leasePropertyAddress.trim() ||
        !formValues.sqft.trim() ||
        !formValues.numberOfYears.trim() ||
        !formValues.startDate ||
        !formValues.endDate ||
        !formValues.rentAdvance.trim() ||
        !formValues.rentAdvancePeriod.trim() ||
        !formValues.refundableDeposit.trim() ||
        !formValues.noticePeriodMonths.trim() ||
        !formValues.agreementValue.trim() ||
        !formValues.annualRate.trim() ||
        Number.isNaN(annualRateValue) ||
        annualRateValue < 0 ||
        annualRateValue > 100 ||
        !Number.isInteger(numberOfYearsValue) ||
        numberOfYearsValue <= 0 ||
        rentAdvanceAmountError !== null ||
        rentAdvancePeriodError !== null ||
        yearlyGrossRents.length !== numberOfYearsValue ||
        paymentScheduleValues.some(
          (schedule) =>
            Number.isNaN(schedule.grossAmount) || schedule.grossAmount < 0,
        )
      ) {
        addToast({
          title: "Missing information",
          description:
            rentAdvanceAmountError ??
            rentAdvancePeriodError ??
            "Please complete the lease fields and enter a gross rent value for each year.",
          type: "error",
        });
        return;
      }
    }

    setSaving(true);

    try {
      if (isEditing && selectedLeaseId && selectedLease) {
        const updated = await editLease(
          selectedLeaseId,
          {
            leaseId: selectedLeaseId,
            branchId: selectedLease.branchId ?? 0,
            lessorId: selectedLease.lessorId ?? 0,
            leaseNo: selectedLease.leaseNo ?? "",
            leasePropertyAddress: selectedLease.leasePropertyAddress ?? "",
            sqft: selectedLease.sqft ?? 0,
            startDate: selectedLease.startDate ?? "",
            endDate: selectedLease.endDate ?? "",
            extensions: selectedLease.extensions ?? "",
            numberOfYears: selectedLease.numberOfYears ?? 0,
            rentAdvance: selectedLease.rentAdvance ?? 0,
            rentAdvancePeriod: selectedLease.rentAdvancePeriod ?? 0,
            refundableDeposit: selectedLease.refundableDeposit ?? 0,
            noticePeriodMonths: selectedLease.noticePeriodMonths ?? 0,
            remarks: selectedLease.remarks ?? "",
            agreementValue: selectedLease.agreementValue ?? 0,
            annualRate: selectedLease.annualRate ?? 0,
            utilityBill: selectedLease.utilityBill ?? 0,
            whtRate: selectedLease.whtRate ?? 0,
            vatRate: selectedLease.vatRate ?? 0,
            leaseStatus: editLeaseStatus,
            isPaymentAtBeginning: selectedLease.isPaymentAtBeginning,
          },
          {
            updateLocalState: action !== "combined",
          },
        );

        if (action === "combined") {
          await approveChangeRequest(updated.request.entityChangeRequestId);
        }

        const latestLease = await fetchLease(updated.lease.leaseId);
        setSelectedLease(latestLease);
        setSelectedLeaseId(latestLease.leaseId);
        await refresh();
        setActiveTab("details");
        addToast({
          title:
            action === "combined" ? "Lease Updated & Saved" : "Lease updated",
          description:
            action === "combined"
              ? `Lease ${latestLease.leaseNo ?? "record"} has been updated and saved successfully.`
              : `Lease ${latestLease.leaseNo ?? "record"} updated successfully.`,
          type: "success",
        });
      } else {
        const created = await addLease({
          branchId: Number(formValues.branchId),
          lessorId: Number(formValues.lessorId),
          leaseNo: formValues.leaseNo,
          leasePropertyAddress: formValues.leasePropertyAddress,
          sqft: Number(formValues.sqft),
          startDate: formValues.startDate,
          endDate: formValues.endDate,
          extensions: formValues.extensions,
          numberOfYears: Number(formValues.numberOfYears),
          rentAdvance: Number(formValues.rentAdvance),
          rentAdvancePeriod: Number(formValues.rentAdvancePeriod),
          refundableDeposit: Number(formValues.refundableDeposit),
          noticePeriodMonths: Number(formValues.noticePeriodMonths),
          remarks: formValues.remarks,
          agreementValue: Number(formValues.agreementValue),
          annualRate: Number(formValues.annualRate),
          utilityBill: Number(formValues.utilityBill),
          whtRate: Number(formValues.whtRate),
          vatRate: Number(formValues.vatRate),
          leaseStatus: formValues.leaseStatus,
          isPaymentAtBeginning: formValues.isPaymentAtBeginning,
          paymentSchedules: paymentScheduleValues,
        });
        setSelectedLease(created);
        setSelectedLeaseId(created.leaseId);
        setActiveTab("details");
        addToast({
          title: "Lease created",
          description: `Lease ${created.leaseNo ?? "record"} created successfully.`,
          type: "success",
        });
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to save lease.";
      addToast({ title: "Save failed", description: message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  function openCreateForm() {
    setSelectedLeaseId(null);
    setSelectedLease(null);
    setFormValues(emptyForm);
    setYearlyGrossRents([]);
    setActiveTab("editor");
  }

  function openEditForm(lease: Lease) {
    setSelectedLeaseId(lease.leaseId);
    setSelectedLease(lease);
    setEditLeaseStatus(normalizeStatus(lease.leaseStatus));
    setActiveTab("editor");
  }

  const detailsSource =
    selectedLease ??
    leases.find((lease) => lease.leaseId === selectedLeaseId) ??
    null;

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Lease Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create lease records, review the full lease payload, and change only
            the lease status after creation.
          </p>
        </div>
        <Button
          size="lg"
          className="cursor-pointer px-4"
          onClick={openCreateForm}
        >
          <Plus className="size-4" />
          <span>Add Lease</span>
        </Button>
      </header>

      <div className="border-b">
        <Button
          variant="ghost"
          className={cn(
            "h-10 rounded-none border-b-2 border-transparent px-4 text-muted-foreground cursor-pointer",
            activeTab === "list" && "border-b-primary text-primary",
          )}
          onClick={() => setActiveTab("list")}
        >
          Lease List
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "h-10 rounded-none border-b-2 border-transparent px-4 text-muted-foreground cursor-pointer",
            activeTab === "details" && "border-b-primary text-primary",
          )}
          onClick={() => {
            if (!selectedLeaseId && leases.length > 0) {
              setSelectedLeaseId(leases[0].leaseId);
              setSelectedLease(null);
            }
            setActiveTab("details");
          }}
        >
          Lease Details
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "h-10 rounded-none border-b-2 border-transparent px-4 text-muted-foreground cursor-pointer",
            activeTab === "editor" && "border-b-primary text-primary",
          )}
          onClick={() => {
            if (detailsSource) {
              openEditForm(detailsSource);
            } else {
              openCreateForm();
            }
          }}
        >
          Lease Editor
        </Button>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Failed to load leases.
          <Button
            variant="link"
            className="ml-2 h-auto p-0 text-destructive"
            onClick={refresh}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {activeTab === "list" ? (
        <div className="space-y-4 p-1">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex w-full flex-1 items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm shadow-xs">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by lease no, branch, lessor, or status"
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="cursor-default">
                All ({leases.length})
              </Button>
              <Button size="sm" variant="outline" className="cursor-default">
                Filtered ({filteredLeases.length})
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b bg-muted/90 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left">Lease No</th>
                    <th className="px-4 py-3 text-left">Branch</th>
                    <th className="px-4 py-3 text-left">Lessor</th>
                    <th className="px-4 py-3 text-left">Address</th>
                    <th className="px-4 py-3 text-left">Annual Rate</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {loading ? (
                    <tr>
                      <td
                        className="px-4 py-8 text-center text-muted-foreground"
                        colSpan={7}
                      >
                        Loading leases...
                      </td>
                    </tr>
                  ) : filteredLeases.length > 0 ? (
                    filteredLeases.map((lease) => (
                      <tr
                        key={lease.leaseId}
                        className="transition-colors hover:bg-muted/50"
                      >
                        <td className="px-4 py-3 font-medium">
                          {lease.leaseNo ?? "--"}
                        </td>
                        <td className="px-4 py-3">
                          {lease.branch?.branchName ??
                            lease.branch?.oracleCode ??
                            `#${lease.branchId ?? "--"}`}
                        </td>
                        <td className="px-4 py-3">
                          {lease.lessor?.fullName ??
                            `#${lease.lessorId ?? "--"}`}
                        </td>
                        <td className="px-4 py-3">
                          {lease.leasePropertyAddress ?? "--"}
                        </td>
                        <td className="px-4 py-3">
                          {formatPercentage(lease.annualRate)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            status={normalizeStatus(lease.leaseStatus)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedLeaseId(lease.leaseId);
                              setActiveTab("details");
                            }}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="ml-2"
                            onClick={() => openEditForm(lease)}
                          >
                            Edit
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        className="px-4 py-8 text-center text-muted-foreground"
                        colSpan={7}
                      >
                        No leases found.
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
          {!detailsSource ? (
            <div className="rounded-xl border border-dashed bg-muted/40 p-10 text-center text-sm text-muted-foreground">
              Select a lease from the list to view the full record.
            </div>
          ) : detailsLoading ? (
            <div className="rounded-xl border bg-muted/40 p-10 text-center text-sm text-muted-foreground">
              Loading lease details...
            </div>
          ) : detailsError ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive">
              {detailsError}
            </div>
          ) : (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border p-5">
                  <SectionHeader
                    icon={<Info className="size-4 text-muted-foreground" />}
                    title="Lease Information"
                  />
                  <div className="mt-4 grid gap-3 text-sm">
                    <InfoRow label="Lease No" value={detailsSource.leaseNo} />
                    <InfoRow
                      label="Branch"
                      value={
                        detailsSource.branch?.branchName ??
                        detailsSource.branch?.oracleCode ??
                        `#${detailsSource.branchId ?? "--"}`
                      }
                    />
                    <InfoRow
                      label="Lessor"
                      value={
                        detailsSource.lessor?.fullName ??
                        `#${detailsSource.lessorId ?? "--"}`
                      }
                    />
                    <InfoRow
                      label="Property Address"
                      value={detailsSource.leasePropertyAddress}
                    />
                    <InfoRow
                      label="Status"
                      value={normalizeStatus(detailsSource.leaseStatus)}
                    />
                  </div>
                </div>
                <div className="rounded-2xl border p-5">
                  <SectionHeader
                    icon={
                      <CalendarClock className="size-4 text-muted-foreground" />
                    }
                    title="Audit Information"
                  />
                  <div className="mt-4 grid gap-3 text-sm">
                    <InfoRow
                      label="Lease ID"
                      value={String(detailsSource.leaseId)}
                    />
                    <InfoRow
                      label="Created At"
                      value={formatDateTime(detailsSource.createdAt)}
                    />
                    <InfoRow
                      label="Updated At"
                      value={formatDateTime(detailsSource.updatedAt)}
                    />
                    <InfoRow
                      label="Payment Schedules"
                      value={String(
                        detailsSource.paymentSchedules?.length ?? 0,
                      )}
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border p-5">
                <SectionHeader
                  icon={<Building2 className="size-4 text-muted-foreground" />}
                  title="Lease Terms"
                />
                <div className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
                  <InfoRow
                    label="Sqft"
                    value={formatDisplayValue(detailsSource.sqft)}
                  />
                  <InfoRow label="Start Date" value={detailsSource.startDate} />
                  <InfoRow label="End Date" value={detailsSource.endDate} />
                  <InfoRow
                    label="Number of Years"
                    value={formatDisplayValue(detailsSource.numberOfYears)}
                  />
                  <InfoRow
                    label="Remaining Period"
                    value={detailsSource.remainingPeriod}
                  />
                  <InfoRow
                    label="Agreement Value"
                    value={formatCurrency(detailsSource.agreementValue)}
                  />
                  <InfoRow
                    label="Annual Rate"
                    value={formatPercentage(detailsSource.annualRate)}
                  />
                  <InfoRow
                    label="Utility Bill"
                    value={formatCurrency(detailsSource.utilityBill)}
                  />
                  <InfoRow
                    label="WHT Rate"
                    value={formatPercentage(detailsSource.whtRate)}
                  />
                  <InfoRow
                    label="VAT Rate"
                    value={formatPercentage(detailsSource.vatRate)}
                  />
                  <InfoRow
                    label="Rent Advance"
                    value={formatCurrency(detailsSource.rentAdvance)}
                  />
                  <InfoRow
                    label="Rent Advance Period"
                    value={formatDisplayValue(detailsSource.rentAdvancePeriod)}
                  />
                  <InfoRow
                    label="Refundable Deposit"
                    value={formatCurrency(detailsSource.refundableDeposit)}
                  />
                  <InfoRow
                    label="Notice Period Months"
                    value={formatDisplayValue(detailsSource.noticePeriodMonths)}
                  />
                  <InfoRow
                    label="Payment Timing"
                    value={
                      detailsSource.isPaymentAtBeginning
                        ? "Beginning of Month"
                        : "End of Month"
                    }
                  />
                  <InfoRow
                    label="Extensions"
                    value={detailsSource.extensions}
                  />
                  <InfoRow label="Remarks" value={detailsSource.remarks} />
                </div>
              </div>

              <div className="rounded-2xl border p-5">
                <SectionHeader
                  icon={<FileText className="size-4 text-muted-foreground" />}
                  title="Payment Schedules"
                />
                <div className="mt-4 overflow-hidden rounded-xl border">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="border-b bg-muted/90 text-xs uppercase text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3 text-left">Year</th>
                          <th className="px-4 py-3 text-left">Gross Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {detailsSource.paymentSchedules?.length ? (
                          detailsSource.paymentSchedules.map((schedule) => (
                            <tr
                              key={schedule.paymentScheduleId}
                              className="transition-colors hover:bg-muted/50"
                            >
                              <td className="px-4 py-3 font-medium">
                                {formatDisplayValue(schedule.leaseYear)}
                              </td>
                              <td className="px-4 py-3">
                                {formatCurrency(schedule.grossAmount)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              className="px-4 py-8 text-center text-muted-foreground"
                              colSpan={2}
                            >
                              No payment schedules attached.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <form className="space-y-5 p-1" onSubmit={handleCreateOrUpdate}>
          <div className="rounded-2xl border p-5">
            <SectionHeader
              icon={
                isEditing ? (
                  <Pencil className="size-4 text-muted-foreground" />
                ) : (
                  <Users className="size-4 text-muted-foreground" />
                )
              }
              title={isEditing ? "Edit Lease Status" : "Add Lease"}
            />

            {!isEditing ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField label="Branch">
                  <select
                    value={formValues.branchId}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        branchId: event.target.value,
                      }))
                    }
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                  >
                    <option value={0}>Select a branch</option>
                    {branches.map((branch) => (
                      <option key={branch.branchId} value={branch.branchId}>
                        {branch.branchName ??
                          branch.oracleCode ??
                          `Branch ${branch.branchId}`}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Lessor">
                  <select
                    value={formValues.lessorId}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        lessorId: event.target.value,
                      }))
                    }
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                  >
                    <option value={0}>Select a lessor</option>
                    {lessors.map((lessor) => (
                      <option key={lessor.lessorId} value={lessor.lessorId}>
                        {lessor.fullName ?? `Lessor ${lessor.lessorId}`}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Lease No">
                  <input
                    value={formValues.leaseNo}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        leaseNo: event.target.value,
                      }))
                    }
                    placeholder="LEASE-2024-001"
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                  />
                </FormField>
                <FormField label="Lease Property Address">
                  <input
                    value={formValues.leasePropertyAddress}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        leasePropertyAddress: event.target.value,
                      }))
                    }
                    placeholder="789 Property Avenue, City, Country"
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                  />
                </FormField>
                <FormField label="Sqft">
                  <input
                    type="number"
                    value={formValues.sqft}
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        sqft: event.target.value,
                      }))
                    }
                    className={integerInputClass}
                    placeholder="5000"
                  />
                </FormField>
                <FormField label="Number of Years">
                  <input
                    type="number"
                    value={formValues.numberOfYears}
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        numberOfYears: event.target.value,
                      }))
                    }
                    className={integerInputClass}
                    placeholder="3"
                  />
                </FormField>
                {!isEditing && Number(formValues.numberOfYears) > 0 ? (
                  <div className="sm:col-span-2 rounded-xl border border-dashed bg-muted/30 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-semibold">
                          Yearly Gross Rent
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Enter one gross rent value for each lease year.
                        </p>
                      </div>
                      <span className="rounded-full border bg-background px-2.5 py-1 text-xs text-muted-foreground">
                        {yearlyGrossRents.length} / {formValues.numberOfYears}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {Array.from({
                        length: Number(formValues.numberOfYears),
                      }).map((_, index) => (
                        <FormField
                          key={index}
                          label={`Year ${index + 1} Gross Rent`}
                        >
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={yearlyGrossRents[index] ?? ""}
                            onWheel={stopWheelChange}
                            onChange={(event) =>
                              setYearlyGrossRents((current) => {
                                const next = [...current];
                                next[index] = event.target.value;
                                return next;
                              })
                            }
                            className={integerInputClass}
                            placeholder="500000"
                          />
                        </FormField>
                      ))}
                    </div>
                  </div>
                ) : null}
                <FormField label="Start Date">
                  <input
                    type="date"
                    value={formValues.startDate}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        startDate: event.target.value,
                      }))
                    }
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                  />
                </FormField>
                <FormField label="End Date">
                  <input
                    type="date"
                    value={formValues.endDate}
                    readOnly={!isEditing}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        endDate: event.target.value,
                      }))
                    }
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40 read-only:bg-muted/40"
                  />
                </FormField>
                <FormField label="Rent Advance">
                  <input
                    type="number"
                    value={formValues.rentAdvance}
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        rentAdvance: event.target.value,
                      }))
                    }
                    aria-invalid={Boolean(rentAdvanceAmountError)}
                    className={cn(
                      integerInputClass,
                      rentAdvanceAmountError &&
                        "border-destructive focus:ring-destructive/30",
                    )}
                    placeholder="50000"
                  />
                  {rentAdvanceAmountError ? (
                    <p className="mt-2 text-xs text-destructive">
                      {rentAdvanceAmountError}
                    </p>
                  ) : null}
                </FormField>
                <FormField label="Rent Advance Period">
                  <input
                    type="number"
                    value={formValues.rentAdvancePeriod}
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        rentAdvancePeriod: event.target.value,
                      }))
                    }
                    aria-invalid={Boolean(rentAdvancePeriodError)}
                    className={cn(
                      integerInputClass,
                      rentAdvancePeriodError &&
                        "border-destructive focus:ring-destructive/30",
                    )}
                    placeholder="12"
                  />
                  {rentAdvancePeriodError ? (
                    <p className="mt-2 text-xs text-destructive">
                      {rentAdvancePeriodError}
                    </p>
                  ) : null}
                </FormField>
                <FormField label="Refundable Deposit">
                  <input
                    type="number"
                    value={formValues.refundableDeposit}
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        refundableDeposit: event.target.value,
                      }))
                    }
                    className={integerInputClass}
                    placeholder="100000"
                  />
                </FormField>
                <FormField label="Notice Period Months">
                  <input
                    type="number"
                    value={formValues.noticePeriodMonths}
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        noticePeriodMonths: event.target.value,
                      }))
                    }
                    className={integerInputClass}
                    placeholder="3"
                  />
                </FormField>
                <FormField label="Agreement Value">
                  <input
                    type="number"
                    value={formValues.agreementValue}
                    onWheel={stopWheelChange}
                    readOnly
                    className={cn(integerInputClass, "read-only:bg-muted/40")}
                    placeholder="2000000"
                  />
                </FormField>
                <FormField label="Annual Rate (%)">
                  <input
                    type="number"
                    value={formValues.annualRate}
                    min={0}
                    max={100}
                    step="0.01"
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        annualRate: event.target.value,
                      }))
                    }
                    className={integerInputClass}
                    placeholder="3.50"
                  />
                </FormField>
                <FormField label="Utility Bill">
                  <input
                    type="number"
                    value={formValues.utilityBill}
                    min={0}
                    step="0.01"
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        utilityBill: event.target.value,
                      }))
                    }
                    className={integerInputClass}
                    placeholder="0.00"
                  />
                </FormField>
                <FormField label="WHT Rate (%)">
                  <input
                    type="number"
                    value={formValues.whtRate}
                    min={0}
                    max={100}
                    step="0.01"
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        whtRate: event.target.value,
                      }))
                    }
                    className={integerInputClass}
                    placeholder="0.00"
                  />
                </FormField>
                <FormField label="VAT Rate (%)">
                  <input
                    type="number"
                    value={formValues.vatRate}
                    min={0}
                    max={100}
                    step="0.01"
                    onWheel={stopWheelChange}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        vatRate: event.target.value,
                      }))
                    }
                    className={integerInputClass}
                    placeholder="0.00"
                  />
                </FormField>
                <div className="sm:col-span-2">
                  <p className="text-sm font-medium text-foreground">
                    Payment Timing
                  </p>
                  <div className="mt-2 flex gap-6">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="radio"
                        name="paymentTiming"
                        checked={!formValues.isPaymentAtBeginning}
                        onChange={() =>
                          setFormValues((current) => ({
                            ...current,
                            isPaymentAtBeginning: false,
                          }))
                        }
                      />
                      End of Month
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="radio"
                        name="paymentTiming"
                        checked={formValues.isPaymentAtBeginning}
                        onChange={() =>
                          setFormValues((current) => ({
                            ...current,
                            isPaymentAtBeginning: true,
                          }))
                        }
                      />
                      Beginning of Month
                    </label>
                  </div>
                </div>
                <FormField label="Extensions">
                  <textarea
                    value={formValues.extensions}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        extensions: event.target.value,
                      }))
                    }
                    rows={3}
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40 sm:col-span-2"
                  />
                </FormField>
                <FormField label="Remarks">
                  <textarea
                    value={formValues.remarks}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        remarks: event.target.value,
                      }))
                    }
                    rows={3}
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40 sm:col-span-2"
                  />
                </FormField>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <StaticField
                  label="Lease No"
                  value={selectedLease?.leaseNo ?? "--"}
                />
                <StaticField
                  label="Branch"
                  value={
                    selectedLease?.branch?.branchName ??
                    selectedLease?.branch?.oracleCode ??
                    `#${selectedLease?.branchId ?? "--"}`
                  }
                />
                <StaticField
                  label="Lessor"
                  value={
                    selectedLease?.lessor?.fullName ??
                    `#${selectedLease?.lessorId ?? "--"}`
                  }
                />
                <StaticField
                  label="Property Address"
                  value={selectedLease?.leasePropertyAddress ?? "--"}
                />
                <StaticField
                  label="Agreement Value"
                  value={formatCurrency(selectedLease?.agreementValue ?? 0)}
                />
                <FormField label="Lease Status">
                  <select
                    value={editLeaseStatus}
                    disabled={isTerminatedLease}
                    onChange={(event) =>
                      setEditLeaseStatus(event.target.value as LeaseStatus)
                    }
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40 disabled:cursor-not-allowed disabled:bg-muted/40"
                  >
                    {statusOptions
                      .filter(
                        (status) =>
                          !isTerminatedLease || status === "Terminate",
                      )
                      .map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                  </select>
                  {isTerminatedLease ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      This lease is terminated and cannot be changed back to
                      Active.
                    </p>
                  ) : null}
                </FormField>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                value="primary"
                className="px-4"
                disabled={saving}
              >
                {saving ? "Saving..." : isEditing ? "Update" : "Create Lease"}
              </Button>
              <RoleGate allowedRoles={["admin"]}>
                {isEditing ? (
                  <Button
                    type="submit"
                    value="combined"
                    className="px-4"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Update & Save"}
                  </Button>
                ) : null}
              </RoleGate>
              <Button
                type="button"
                variant="outline"
                className="px-4"
                onClick={() => setActiveTab("list")}
              >
                Cancel
              </Button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}

function useBranchCatalog() {
  const [data, setData] = useState<Branch[]>([]);

  const refresh = useMemo(
    () => async () => {
      try {
        const branches = await getBranches();
        setData(branches);
      } catch {
        setData([]);
      }
    },
    [],
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, refresh };
}

function SectionHeader({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 border-b pb-3">
      {icon}
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
    </div>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[60%] truncate font-medium text-foreground">
        {value ?? "--"}
      </span>
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="text-sm font-medium text-foreground">
      {label}
      {children}
    </label>
  );
}

function StaticField({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-sm font-medium text-foreground">
      <div className="text-muted-foreground">{label}</div>
      <div className="mt-2 rounded-lg border bg-muted/30 px-3 py-2 text-foreground">
        {value}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: LeaseStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        status === "Active"
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-muted-foreground/20 bg-muted text-muted-foreground",
      )}
    >
      {status}
    </span>
  );
}

function normalizeStatus(
  status: LeaseStatus | string | null | undefined,
): LeaseStatus {
  return status === "Terminate" ? "Terminate" : "Active";
}

function calculateLeaseEndDate(startDate: string, numberOfYears: number) {
  const start = new Date(`${startDate}T00:00:00Z`);
  if (
    Number.isNaN(start.getTime()) ||
    !Number.isInteger(numberOfYears) ||
    numberOfYears <= 0
  ) {
    return "";
  }

  const end = new Date(
    Date.UTC(
      start.getUTCFullYear() + numberOfYears,
      start.getUTCMonth(),
      start.getUTCDate(),
    ),
  );
  end.setUTCDate(end.getUTCDate() - 1);

  return end.toISOString().slice(0, 10);
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatCurrency(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const numericValue = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(numericValue)) {
    return String(value);
  }

  return new Intl.NumberFormat("en-LK", { maximumFractionDigits: 2 }).format(
    numericValue,
  );
}

function formatPercentage(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  const numericValue = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(numericValue)) {
    return String(value);
  }

  return `${new Intl.NumberFormat("en-LK", {
    maximumFractionDigits: 2,
  }).format(numericValue)}%`;
}

function formatDisplayValue(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "--";
  }

  return String(value);
}
