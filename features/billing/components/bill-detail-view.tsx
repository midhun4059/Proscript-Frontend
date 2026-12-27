"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileText,
  LoaderCircle,
  Package,
  ReceiptText,
  Stethoscope,
  UserRound,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import { checkoutBill, getBillById, reopenBill } from "../billing.api";
import { useBillingPermissions } from "../billing.permissions";
import type {
  BillBatchOption,
  BillDetail,
  BillDoctorRef,
  BillItem,
  CheckoutBillItemPayload,
  PaymentMode,
} from "../billing.types";
import {
  calculateLineTotal,
  formatBillDate,
  formatBillDateTime,
  formatBillingStatus,
  formatCurrency,
  formatPaymentMode,
  formatQuantity,
  getBillAppointment,
  getBillDoctor,
  getBillDoctorName,
  getBillPatient,
  getBillPatientName,
  getBillPrescriptionIdentifier,
  getBillPublicId,
  getBillingStatusBadgeClasses,
  getConsultationFee,
  getConsultationLabel,
  PAYMENT_MODE_OPTIONS,
  roundMoney,
} from "../billing.utils";

type BillDetailViewProps = {
  billId: string;
};

type ItemSelection = {
  quantity: string;
  batchId: string;
};

type BillItemRow = {
  item: BillItem;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  selectedBatchId: string;
  availableQuantity: number | null;
  quantityIssue: string | null;
  batchIssue: string | null;
  stockIssue: string | null;
};

type BillItemFieldProps = {
  idPrefix: string;
  item: BillItem;
  row: BillItemRow;
  editable: boolean;
  showDraftIssues: boolean;
  disabled: boolean;
  selection: ItemSelection | undefined;
  showLabel?: boolean;
  onChange: (value: string) => void;
};

const QUANTITY_EPSILON = 1e-6;

function createInitialSelections(
  bill: BillDetail | null,
): Record<string, ItemSelection> {
  const selections: Record<string, ItemSelection> = {};

  if (!bill) {
    return selections;
  }

  for (const item of bill.items ?? []) {
    const batches = item.availableBatches ?? [];
    const preferredBatchId =
      item.batchId && batches.some((batch) => batch._id === item.batchId)
        ? item.batchId
        : batches[0]?._id ?? "";
    const quantityNumber =
      Number(item.quantity) > 0
        ? Number(item.quantity)
        : Number(item.suggestedQuantity) > 0
          ? Number(item.suggestedQuantity)
          : 0;

    selections[item._id] = {
      quantity: quantityNumber > 0 ? String(quantityNumber) : "",
      batchId: preferredBatchId,
    };
  }

  return selections;
}

function ReceiptInfoCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-6">
      <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#153E75]">
        <span className="flex size-8 items-center justify-center rounded-lg bg-[#EEF4FF] text-[#155EEF]">
          {icon}
        </span>
        {title}
      </h2>
      <div className="mt-3 border-b border-[#E5E7EB]" />
      <div className="mt-4 space-y-2.5">{children}</div>
    </section>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  const isEmpty = typeof value === "string" && value.trim().length === 0;

  return (
    <div className="flex items-start justify-between gap-4 text-[13px] leading-5">
      <span className="shrink-0 text-[#64748B]">{label}</span>
      <span className="min-w-0 break-words text-right font-medium text-[#172B4D]">
        {isEmpty || value === null || value === undefined ? "—" : value}
      </span>
    </div>
  );
}

function formatItemMeta(item: BillItem): string {
  const parts: string[] = [];

  if (item.dose?.trim()) {
    parts.push(`Dose ${item.dose.trim()}`);
  }

  if (item.frequency?.trim()) {
    parts.push(item.frequency.trim());
  }

  if (
    typeof item.durationDays === "number" &&
    Number.isFinite(item.durationDays) &&
    item.durationDays > 0
  ) {
    parts.push(`${formatQuantity(item.durationDays)} day(s)`);
  }

  return parts.join(" • ");
}

function getDoctorEmail(doctor: BillDoctorRef | null): string {
  if (
    doctor?.userId &&
    typeof doctor.userId === "object" &&
    doctor.userId.email?.trim()
  ) {
    return doctor.userId.email.trim();
  }

  return "";
}

function getBatchOptionLabel(batch: BillBatchOption): string {
  return `${batch.batchNumber} • ${formatBillDate(batch.expiryDate)}`;
}

function getItemUnitPriceLabel(
  row: BillItemRow,
  editable: boolean,
): string {
  if (!editable) {
    return formatCurrency(row.unitPrice);
  }

  const selectedBatch = (row.item.availableBatches ?? []).find(
    (batch) => batch._id === row.selectedBatchId,
  );

  return selectedBatch ? formatCurrency(selectedBatch.sellingPrice) : "—";
}

function getFieldLabelClass(showLabel: boolean): string {
  return showLabel
    ? "mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]"
    : "sr-only";
}

function BillItemProductDetails({ item }: { item: BillItem }) {
  const meta = formatItemMeta(item);

  return (
    <>
      <p className="break-words font-semibold text-[#172B4D]">
        {item.medicineName}
      </p>
      <p className="mt-0.5 break-words text-[12px] leading-5 text-[#64748B]">
        {item.stockItemName}
        {item.baseUnit ? ` (${item.baseUnit})` : ""}
      </p>
      {meta ? (
        <p className="mt-1 break-words text-[11.5px] leading-4 text-[#94A3B8]">
          {meta}
        </p>
      ) : null}
      {item.sourceSection === "supplement" ? (
        <span className="mt-1.5 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          Supplement
        </span>
      ) : null}
    </>
  );
}

function BillItemQuantityField({
  idPrefix,
  item,
  row,
  editable,
  showDraftIssues,
  disabled,
  selection,
  showLabel = false,
  onChange,
}: BillItemFieldProps) {
  if (!editable) {
    return (
      <div>
        {showLabel ? (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Quantity
          </p>
        ) : null}
        <span className="font-medium text-[#172B4D]">
          {formatQuantity(row.quantity)}
          {item.baseUnit ? ` ${item.baseUnit}` : ""}
        </span>
      </div>
    );
  }

  const inputId = `${idPrefix}-bill-qty-${item._id}`;

  return (
    <div>
      <label htmlFor={inputId} className={getFieldLabelClass(showLabel)}>
        Quantity
        <span className="sr-only"> for {item.medicineName}</span>
      </label>
      <input
        id={inputId}
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        value={selection?.quantity ?? ""}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        aria-invalid={Boolean(row.quantityIssue || row.stockIssue)}
        className={cn(
          "h-9 w-full rounded-lg border bg-white px-2.5 text-[12.5px] font-medium text-[#172B4D] shadow-sm outline-none transition focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15 disabled:cursor-not-allowed disabled:bg-slate-50",
          row.quantityIssue || row.stockIssue
            ? "border-rose-300"
            : "border-[#D7DEE8]",
        )}
      />
      {Number(item.suggestedQuantity) > 0 ? (
        <p className="mt-1 text-[11px] leading-4 text-[#94A3B8]">
          Auto: {formatQuantity(item.suggestedQuantity)}
        </p>
      ) : null}
      {showDraftIssues && row.quantityIssue ? (
        <p className="mt-1 text-[11px] font-medium leading-4 text-rose-600">
          {row.quantityIssue}
        </p>
      ) : null}
      {showDraftIssues && row.stockIssue ? (
        <p className="mt-1 text-[11px] font-medium leading-4 text-rose-600">
          {row.stockIssue}
        </p>
      ) : null}
    </div>
  );
}

function BillItemBatchField({
  idPrefix,
  item,
  row,
  editable,
  showDraftIssues,
  disabled,
  selection,
  showLabel = false,
  onChange,
}: BillItemFieldProps) {
  if (!editable) {
    return (
      <div>
        {showLabel ? (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Batch (FEFO)
          </p>
        ) : null}
        <p className="font-medium text-[#172B4D]">
          {item.batchNumber?.trim() || "—"}
        </p>
        {item.batchExpiryDate ? (
          <p className="mt-0.5 text-[11.5px] leading-4 text-[#64748B]">
            Exp {formatBillDate(item.batchExpiryDate)}
          </p>
        ) : null}
      </div>
    );
  }

  const batches = item.availableBatches ?? [];
  const selectId = `${idPrefix}-bill-batch-${item._id}`;
  const selectedBatch =
    batches.find((batch) => batch._id === selection?.batchId) ?? null;

  return (
    <div>
      <label htmlFor={selectId} className={getFieldLabelClass(showLabel)}>
        Batch (FEFO)
        <span className="sr-only"> for {item.medicineName}</span>
      </label>
      <select
        id={selectId}
        value={selection?.batchId ?? ""}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || batches.length === 0}
        aria-invalid={Boolean(row.batchIssue || row.stockIssue)}
        className={cn(
          "h-9 w-full rounded-lg border bg-white px-2.5 pr-6 text-[12px] font-medium text-[#172B4D] shadow-sm outline-none transition focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500",
          showDraftIssues && (row.batchIssue || row.stockIssue)
            ? "border-rose-300"
            : "border-[#D7DEE8]",
        )}
      >
        {batches.length === 0 ? (
          <option value="">No stock batches available</option>
        ) : null}
        {batches.length > 0 &&
        !batches.some((batch) => batch._id === (selection?.batchId ?? "")) ? (
          <option value="">Select batch</option>
        ) : null}
        {batches.map((batch) => (
          <option key={batch._id} value={batch._id}>
            {getBatchOptionLabel(batch)}
          </option>
        ))}
      </select>
      {selectedBatch ? (
        <p className="mt-1 break-words text-[11px] leading-4 text-[#94A3B8]">
          Available {formatQuantity(selectedBatch.quantityAvailable)}
          {item.baseUnit ? ` ${item.baseUnit}` : ""} •{" "}
          {formatCurrency(selectedBatch.sellingPrice)}
        </p>
      ) : null}
      {showDraftIssues && row.batchIssue ? (
        <p className="mt-1 text-[11px] font-medium leading-4 text-rose-600">
          {row.batchIssue}
        </p>
      ) : null}
    </div>
  );
}

export function BillDetailView({ billId }: BillDetailViewProps) {
  const { canViewTable, canManage } = useBillingPermissions();

  const [bill, setBill] = useState<BillDetail | null>(null);
  const [selections, setSelections] = useState<Record<string, ItemSelection>>(
    {},
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode | "">("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [confirmCheckoutOpen, setConfirmCheckoutOpen] = useState(false);
  const [confirmVoidOpen, setConfirmVoidOpen] = useState(false);
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [voidSubmitting, setVoidSubmitting] = useState(false);

  const loadBill = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setActionError(null);

    try {
      const result = await getBillById(billId);
      setBill(result);
      setSelections(createInitialSelections(result));
      setPaymentMode("");
    } catch (error) {
      setBill(null);
      setSelections({});
      setLoadError(
        isForbiddenError(error)
          ? "Your role does not include access to view this billing receipt."
          : getApiErrorMessage(error),
      );
    } finally {
      setLoading(false);
    }
  }, [billId]);

  useEffect(() => {
    if (!canViewTable) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the receipt when the route id changes.
    void loadBill();
  }, [canViewTable, loadBill, reloadKey]);

  const isDraft = bill?.billingStatus === "draft";
  const isPaid = bill?.billingStatus === "paid";
  const canEditDraft = Boolean(isDraft && canManage);

  function updateSelection(
    itemId: string,
    patch: Partial<ItemSelection>,
  ) {
    setSelections((current) => ({
      ...current,
      [itemId]: {
        quantity: current[itemId]?.quantity ?? "",
        batchId: current[itemId]?.batchId ?? "",
        ...patch,
      },
    }));
    setActionError(null);
  }

  const itemComputation = useMemo(() => {
    if (!bill) {
      return {
        rows: [] as BillItemRow[],
        itemsTotal: 0,
        hasIssues: false,
      };
    }

    const rows = (bill.items ?? []).map((item): BillItemRow => {
      const batches = item.availableBatches ?? [];
      const selection = selections[item._id];
      const selectedBatch =
        batches.find((batch) => batch._id === selection?.batchId) ?? null;

      if (bill.billingStatus === "paid") {
        return {
          item,
          quantity: Number(item.quantity) || 0,
          unitPrice: Number(item.unitPrice) || 0,
          lineTotal: Number(item.totalPrice) || 0,
          selectedBatchId: item.batchId ?? "",
          availableQuantity: null,
          quantityIssue: null,
          batchIssue: null,
          stockIssue: null,
        };
      }

      const quantity = Number(selection?.quantity);
      const quantityValid = Number.isFinite(quantity) && quantity > 0;
      const unitPrice = selectedBatch
        ? Number(selectedBatch.sellingPrice) || 0
        : 0;
      const lineTotal = calculateLineTotal(quantityValid ? quantity : 0, unitPrice);

      const quantityIssue = quantityValid
        ? null
        : "Enter a quantity greater than zero.";
      const batchIssue =
        batches.length === 0
          ? "No stock batch is available for this medicine — checkout is blocked."
          : selectedBatch
            ? null
            : "Select an available batch.";
      const stockIssue =
        selectedBatch &&
        quantityValid &&
        quantity > selectedBatch.quantityAvailable + QUANTITY_EPSILON
          ? `Quantity exceeds available stock (${formatQuantity(
              selectedBatch.quantityAvailable,
            )}).`
          : null;

      return {
        item,
        quantity: quantityValid ? quantity : 0,
        unitPrice,
        lineTotal,
        selectedBatchId: selectedBatch?._id ?? "",
        availableQuantity: selectedBatch
          ? selectedBatch.quantityAvailable
          : null,
        quantityIssue,
        batchIssue,
        stockIssue,
      };
    });

    return {
      rows,
      itemsTotal: roundMoney(
        rows.reduce((sum, row) => sum + row.lineTotal, 0),
      ),
      hasIssues: rows.some(
        (row) => row.quantityIssue || row.batchIssue || row.stockIssue,
      ),
    };
  }, [bill, selections]);

  const consultationFee = bill ? getConsultationFee(bill) : 0;
  const displayItemsTotal = isPaid
    ? roundMoney(
        (bill?.items ?? []).reduce(
          (sum, item) => sum + (Number(item.totalPrice) || 0),
          0,
        ),
      )
    : itemComputation.itemsTotal;
  const displayGrandTotal = isPaid
    ? Number(bill?.totalAmount) || 0
    : roundMoney(consultationFee + itemComputation.itemsTotal);
  const displayPaid = isPaid ? Number(bill?.paidAmount) || 0 : 0;
  const displayDue = isPaid
    ? Number(bill?.dueAmount) || 0
    : displayGrandTotal;

  function buildCheckoutPayload(): {
    payload: CheckoutBillItemPayload[] | null;
    issues: string[];
  } {
    if (!bill) {
      return { payload: null, issues: ["Bill is not loaded."] };
    }

    const issues: string[] = [];
    const payload: CheckoutBillItemPayload[] = [];

    for (const item of bill.items ?? []) {
      const selection = selections[item._id];
      const batches = item.availableBatches ?? [];
      const selectedBatch =
        batches.find((batch) => batch._id === selection?.batchId) ?? null;

      if (!selectedBatch) {
        issues.push(
          batches.length === 0
            ? `No stock batch is available for "${item.medicineName}".`
            : `Select a valid batch for "${item.medicineName}".`,
        );
        continue;
      }

      const quantity = Number(selection?.quantity);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        issues.push(
          `Enter a quantity greater than zero for "${item.medicineName}".`,
        );
        continue;
      }

      if (quantity > selectedBatch.quantityAvailable + QUANTITY_EPSILON) {
        issues.push(
          `Quantity for "${item.medicineName}" exceeds available stock in batch "${selectedBatch.batchNumber}" (${formatQuantity(
            selectedBatch.quantityAvailable,
          )} available).`,
        );
        continue;
      }

      payload.push({
        itemId: item._id,
        batchId: selectedBatch._id,
        quantity,
      });
    }

    return { payload: issues.length > 0 ? null : payload, issues };
  }

  function handleCheckoutClick() {
    if (!bill || !canManage) {
      return;
    }

    setActionError(null);

    if (!paymentMode) {
      setActionError("Select a payment mode before completing checkout.");
      return;
    }

    if (!isDraft) {
      setActionError("Only draft bills can be checked out.");
      return;
    }

    const { payload, issues } = buildCheckoutPayload();

    if (issues.length > 0 || !payload) {
      setActionError(issues[0] ?? "Resolve the bill items before checkout.");
      return;
    }

    setConfirmCheckoutOpen(true);
  }

  async function handleConfirmCheckout() {
    if (!bill || !paymentMode) {
      return;
    }

    const { payload, issues } = buildCheckoutPayload();

    if (issues.length > 0 || !payload) {
      setConfirmCheckoutOpen(false);
      setActionError(issues[0] ?? "Resolve the bill items before checkout.");
      return;
    }

    setCheckoutSubmitting(true);
    setActionError(null);

    try {
      const updated = await checkoutBill(getBillPublicId(bill), {
        paymentMode,
        items: payload,
      });

      setBill(updated);
      setSelections(createInitialSelections(updated));
      setPaymentMode("");
      setConfirmCheckoutOpen(false);
    } catch (error) {
      setConfirmCheckoutOpen(false);
      setActionError(getApiErrorMessage(error));
    } finally {
      setCheckoutSubmitting(false);
    }
  }

  async function handleConfirmVoid() {
    if (!bill) {
      return;
    }

    setVoidSubmitting(true);
    setActionError(null);

    try {
      const updated = await reopenBill(getBillPublicId(bill));
      setBill(updated);
      setSelections(createInitialSelections(updated));
      setPaymentMode("");
      setConfirmVoidOpen(false);
    } catch (error) {
      setConfirmVoidOpen(false);
      setActionError(getApiErrorMessage(error));
    } finally {
      setVoidSubmitting(false);
    }
  }

  if (!canViewTable) {
    return (
      <div className="space-y-4 lg:space-y-5">
        <BackToBillingLink />
        <AccessDeniedCard
          title="Viewing billing receipts is not enabled for your role"
          description="Your role does not include the billing table component permission."
          backHref="/billing"
          backLabel="Back to billing"
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4 lg:space-y-5">
        <BackToBillingLink />
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white py-16 text-sm text-[#64748B] shadow-sm">
          <LoaderCircle
            className="size-5 animate-spin text-[#155EEF]"
            aria-hidden="true"
          />
          Loading billing receipt...
        </div>
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="space-y-4 lg:space-y-5">
        <BackToBillingLink />
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              {loadError ?? "This billing receipt could not be loaded."}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#536273] transition hover:border-[#CBD5E1] hover:text-[#172B4D]"
            >
              Try again
            </button>
            <Link
              href={"/billing" as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004EEB]"
            >
              Back to billing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const patient = getBillPatient(bill);
  const doctor = getBillDoctor(bill);
  const appointment = getBillAppointment(bill);
  const prescriptionIdentifier = getBillPrescriptionIdentifier(bill);
  const doctorName = getBillDoctorName(bill);
  const patientName = getBillPatientName(bill);
  const doctorMeta = [
    doctor?.specialization?.trim(),
    doctor?.qualification?.trim(),
  ]
    .filter(Boolean)
    .join(" • ");
  const showDraftIssues = Boolean(isDraft && canManage);

  return (
    <div className="space-y-4 lg:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <BackToBillingLink />

        <div className="flex flex-wrap items-center gap-2.5">
          {prescriptionIdentifier ? (
            <Link
              href={
                `/prescription/${encodeURIComponent(
                  prescriptionIdentifier,
                )}` as Route
              }
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-semibold text-[#536273] transition hover:border-[#CBD5E1] hover:text-[#172B4D]"
            >
              <FileText className="size-4" aria-hidden="true" />
              Open Prescription
            </Link>
          ) : null}

          {isPaid && canManage ? (
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setConfirmVoidOpen(true);
              }}
              disabled={voidSubmitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Void / Reopen Bill
            </button>
          ) : null}
        </div>
      </div>

      {bill.needsReview ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-[13px] leading-5 text-amber-800"
        >
          <AlertTriangle className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            The linked prescription changed after this receipt was paid. This
            receipt keeps its original paid snapshots; void and reopen the bill
            to re-sync it with the latest prescription.
          </div>
        </div>
      ) : null}

      {actionError ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-[13px] leading-5 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">{actionError}</div>
        </div>
      ) : null}

      {/* Receipt header / clinic identity */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-6 shadow-sm shadow-slate-900/[0.03] sm:px-8 sm:py-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-[30px] font-bold leading-none tracking-tight sm:text-[38px] lg:text-[42px]">
              <span className="text-[#153E75]">ProScript</span>{" "}
              <span className="text-[#155EEF]">Clinic</span>
            </p>
            <p className="mt-2 text-[13px] font-medium text-[#64748B]">
              Secure clinic operations for the ProScript care team.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F4F8FF] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#155EEF] ring-1 ring-[#D6E4FF]">
              <ReceiptText className="size-3.5" aria-hidden="true" />
              Billing Receipt
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold",
                getBillingStatusBadgeClasses(bill.billingStatus),
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full",
                  isPaid ? "bg-emerald-500" : "bg-amber-500",
                )}
              />
              {formatBillingStatus(bill.billingStatus)}
            </span>
            <p className="text-[20px] font-bold tracking-tight text-[#153E75]">
              {bill.receiptNumber}
            </p>
            <p className="text-xs text-[#64748B]">
              Generated: {formatBillDateTime(bill.generatedAt)}
            </p>
            {bill.paidAt ? (
              <p className="text-xs text-[#64748B]">
                Paid: {formatBillDateTime(bill.paidAt)}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Patient / Doctor / Visit details */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ReceiptInfoCard
          title="Patient Details"
          icon={<UserRound className="size-4" aria-hidden="true" />}
        >
          <p className="text-[15px] font-semibold text-[#172B4D]">
            {patientName}
          </p>
          <InfoRow label="Patient code" value={patient?.patientCode ?? ""} />
          <InfoRow
            label="Age / Gender"
            value={[
              typeof patient?.age === "number" &&
              Number.isFinite(patient.age)
                ? `${patient.age} yrs`
                : "",
              patient?.gender ?? "",
            ]
              .filter(Boolean)
              .join(" • ")}
          />
          <InfoRow label="Phone" value={patient?.phoneNumber ?? ""} />
        </ReceiptInfoCard>

        <ReceiptInfoCard
          title="Doctor Details"
          icon={<Stethoscope className="size-4" aria-hidden="true" />}
        >
          <p className="text-[15px] font-semibold text-[#172B4D]">
            {doctorName}
          </p>
          <InfoRow label="Specialization" value={doctorMeta} />
          <InfoRow
            label="Registration No."
            value={doctor?.registrationNumber ?? ""}
          />
          <InfoRow label="Room" value={doctor?.roomNumber ?? ""} />
          <InfoRow label="Phone" value={doctor?.phoneNumber ?? ""} />
          <InfoRow label="Email" value={getDoctorEmail(doctor)} />
        </ReceiptInfoCard>

        <ReceiptInfoCard
          title="Visit & Consultation"
          icon={<FileText className="size-4" aria-hidden="true" />}
        >
          <InfoRow
            label="Prescription"
            value={
              prescriptionIdentifier ? (
                <Link
                  href={
                    `/prescription/${encodeURIComponent(
                      prescriptionIdentifier,
                    )}` as Route
                  }
                  className="font-semibold text-[#155EEF] hover:underline"
                >
                  {prescriptionIdentifier}
                </Link>
              ) : (
                "—"
              )
            }
          />
          <InfoRow
            label="Appointment"
            value={
              appointment?.appointmentDateTime
                ? formatBillDateTime(appointment.appointmentDateTime)
                : ""
            }
          />
          <InfoRow label="Consultation" value={getConsultationLabel(bill)} />
          <InfoRow
            label="Consultation fee"
            value={formatCurrency(consultationFee)}
          />
          <InfoRow
            label="Billing status"
            value={formatBillingStatus(bill.billingStatus)}
          />
        </ReceiptInfoCard>
      </div>

      {/* Bill items + summary */}
      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1fr)_320px] 2xl:items-start 2xl:gap-4">
        <section className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-bold tracking-tight text-[#153E75]">
                Bill Items
              </h2>
              <p className="mt-1 max-w-2xl text-[12.5px] leading-5 text-[#64748B]">
                Only clinic-stocked medicines are billed. Medicine consumables
                are deducted from stock at checkout and are not shown as
                separate billed rows.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-[#F8FAFC] px-3 py-1 text-[11px] font-semibold text-[#536273] ring-1 ring-[#E5E7EB]">
              {(bill.items ?? []).length} item
              {(bill.items ?? []).length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="mt-4 border-b border-[#E5E7EB]" />

          {(bill.items ?? []).length === 0 ? (
            <div className="pt-5">
              <EmptyState
                icon={<ReceiptText className="size-6" />}
                title="No billable medicines on this receipt"
                description="This prescription has no clinic-stocked medicines to bill. Only the consultation fee applies and can be settled at checkout."
              />
            </div>
          ) : (
            <>
              {/* Table for xl and wider: no horizontal scrolling. Drafts use
                  compact fixed widths for Product, Quantity and totals so the
                  Batch field absorbs spare width; paid receipts distribute
                  the width across all columns for balanced static spacing. */}
              <div className="mt-4 hidden overflow-hidden rounded-xl border border-[#E5E7EB] xl:block">
                <table className="w-full table-fixed border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#536273]">
                      <th
                        scope="col"
                        className={cn(
                          "px-1.5 py-2.5 text-center",
                          canEditDraft ? "w-9" : "w-[4%]",
                        )}
                      >
                        #
                      </th>
                      <th
                        scope="col"
                        className={cn(
                          "px-2.5 py-2.5",
                          canEditDraft ? "w-[185px]" : "w-[27%]",
                        )}
                      >
                        Product / Stock Item
                      </th>
                      <th
                        scope="col"
                        className={cn(
                          "px-2.5 py-2.5",
                          canEditDraft ? "w-[110px]" : "w-[15.5%]",
                        )}
                      >
                        Quantity
                      </th>
                      <th
                        scope="col"
                        className={cn(
                          "px-2 py-2.5",
                          !canEditDraft && "w-[18%]",
                        )}
                      >
                        Batch (FEFO)
                      </th>
                      <th
                        scope="col"
                        className={cn(
                          "px-2 py-2.5 text-right",
                          canEditDraft ? "w-[96px]" : "w-[15.5%]",
                        )}
                      >
                        Unit Price
                      </th>
                      <th
                        scope="col"
                        className={cn(
                          "px-2.5 py-2.5 text-right",
                          canEditDraft ? "w-[112px]" : "w-[20%]",
                        )}
                      >
                        Line Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {itemComputation.rows.map((row, index) => {
                      const { item } = row;
                      const editable = canEditDraft;

                      return (
                        <tr
                          key={item._id}
                          className="border-b border-[#E5E7EB] align-top text-[12.5px] leading-5 text-[#172B4D] last:border-b-0"
                        >
                          <td className="px-1.5 py-3.5 text-center align-top text-[12px] font-semibold text-[#64748B]">
                            {index + 1}
                          </td>

                          <td className="px-2.5 py-3.5 align-top text-[12.5px] leading-5 text-[#172B4D]">
                            <BillItemProductDetails item={item} />
                          </td>

                          <td className="px-2.5 py-3.5 align-top">
                            <BillItemQuantityField
                              idPrefix="table"
                              item={item}
                              row={row}
                              editable={editable}
                              showDraftIssues={showDraftIssues}
                              disabled={checkoutSubmitting}
                              selection={selections[item._id]}
                              onChange={(value) =>
                                updateSelection(item._id, { quantity: value })
                              }
                            />
                          </td>

                          <td className="px-2 py-3.5 align-top">
                            <BillItemBatchField
                              idPrefix="table"
                              item={item}
                              row={row}
                              editable={editable}
                              showDraftIssues={showDraftIssues}
                              disabled={checkoutSubmitting}
                              selection={selections[item._id]}
                              onChange={(value) =>
                                updateSelection(item._id, { batchId: value })
                              }
                            />
                          </td>

                          <td className="whitespace-nowrap px-2 py-3.5 text-right align-top text-[12.5px] font-medium tabular-nums">
                            {getItemUnitPriceLabel(row, editable)}
                          </td>

                          <td className="whitespace-nowrap px-2.5 py-3.5 text-right align-top text-[13px] font-semibold tabular-nums text-[#153E75]">
                            {formatCurrency(row.lineTotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Card rows below xl: no horizontal scroll on laptops/tablets,
                  and product details stay visible beside the line total. */}
              <div className="mt-4 space-y-3 xl:hidden">
                {itemComputation.rows.map((row, index) => {
                  const { item } = row;
                  const editable = canEditDraft;

                  return (
                    <article
                      key={item._id}
                      className="rounded-xl border border-[#E5E7EB] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#F8FAFC] text-[11px] font-semibold text-[#536273] ring-1 ring-[#E5E7EB]">
                            {index + 1}
                          </span>
                          <div className="min-w-0 text-[13px] leading-5">
                            <BillItemProductDetails item={item} />
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#94A3B8]">
                            Line Total
                          </p>
                          <p className="mt-0.5 whitespace-nowrap text-[15px] font-bold tabular-nums text-[#153E75]">
                            {formatCurrency(row.lineTotal)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-dashed border-[#E5E7EB] pt-3 sm:grid-cols-2">
                        <BillItemQuantityField
                          idPrefix="card"
                          item={item}
                          row={row}
                          editable={editable}
                          showDraftIssues={showDraftIssues}
                          disabled={checkoutSubmitting}
                          selection={selections[item._id]}
                          showLabel
                          onChange={(value) =>
                            updateSelection(item._id, { quantity: value })
                          }
                        />
                        <BillItemBatchField
                          idPrefix="card"
                          item={item}
                          row={row}
                          editable={editable}
                          showDraftIssues={showDraftIssues}
                          disabled={checkoutSubmitting}
                          selection={selections[item._id]}
                          showLabel
                          onChange={(value) =>
                            updateSelection(item._id, { batchId: value })
                          }
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-[#F8FAFC] px-3 py-2 text-[12px]">
                        <span className="text-[#64748B]">Unit Price</span>
                        <span className="font-semibold tabular-nums text-[#172B4D]">
                          {getItemUnitPriceLabel(row, editable)}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Right-side summary (side panel on very wide screens, below items otherwise) */}
        <aside className="min-w-0 self-start rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-6">
          <h2 className="text-[20px] font-bold tracking-tight text-[#153E75]">
            Receipt Summary
          </h2>
          <p className="mt-1 text-[12px] text-[#64748B]">
            {bill.receiptNumber} • {patientName}
          </p>

          <div className="mt-4 space-y-3">
            {itemComputation.rows.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3 text-[12px] italic text-[#64748B]">
                No billable medicines — only the consultation fee applies.
              </p>
            ) : (
              itemComputation.rows.map((row) => (
                <div
                  key={row.item._id}
                  className="flex items-start justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <p
                      title={row.item.medicineName}
                      className="truncate font-medium text-[#172B4D]"
                    >
                      {row.item.medicineName}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[#94A3B8]">
                      {formatQuantity(row.quantity)} ×{" "}
                      {formatCurrency(row.unitPrice)}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold tabular-nums text-[#172B4D]">
                    {formatCurrency(row.lineTotal)}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="mt-4 space-y-2 border-t border-dashed border-[#E5E7EB] pt-4 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">Medicines subtotal</span>
              <span className="font-medium tabular-nums text-[#172B4D]">
                {formatCurrency(displayItemsTotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#64748B]">
                {getConsultationLabel(bill)}
              </span>
              <span className="font-medium tabular-nums text-[#172B4D]">
                {formatCurrency(consultationFee)}
              </span>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[#101B35] px-4 py-4 text-white">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                Grand Total
              </span>
              <span className="text-[22px] font-bold tabular-nums">
                {formatCurrency(displayGrandTotal)}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[12px] text-slate-300">
              <span>Paid {formatCurrency(displayPaid)}</span>
              <span>Due {formatCurrency(displayDue)}</span>
            </div>
          </div>

          {isPaid ? (
            <div className="mt-4 space-y-1.5 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3 text-[12px] leading-5 text-emerald-800">
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Payment received
              </p>
              <p>Mode: {formatPaymentMode(bill.paymentMode)}</p>
              <p>Paid at: {formatBillDateTime(bill.paidAt)}</p>
            </div>
          ) : canManage ? (
            <div className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="bill-payment-mode"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#64748B]"
                >
                  Payment Mode
                </label>
                <select
                  id="bill-payment-mode"
                  value={paymentMode}
                  onChange={(event) => {
                    setPaymentMode(event.target.value as PaymentMode | "");
                    setActionError(null);
                  }}
                  disabled={checkoutSubmitting}
                  className="h-11 w-full rounded-xl border border-[#D7DEE8] bg-white px-3.5 text-[13px] font-medium text-[#172B4D] shadow-sm outline-none transition focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15 disabled:cursor-not-allowed disabled:bg-slate-50"
                >
                  <option value="">Select payment mode</option>
                  {PAYMENT_MODE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] leading-4 text-[#94A3B8]">
                  Checkout settles the full grand total and deducts stock once
                  payment is recorded.
                </p>
              </div>

              {showDraftIssues && itemComputation.hasIssues ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] leading-4 text-amber-800">
                  Resolve the highlighted medicine rows before checkout.
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleCheckoutClick}
                disabled={checkoutSubmitting}
                aria-busy={checkoutSubmitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#155EEF] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {checkoutSubmitting ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <CreditCard className="size-4" aria-hidden="true" />
                )}
                {checkoutSubmitting
                  ? "Processing checkout..."
                  : "Complete Checkout"}
              </button>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-3 text-[12px] leading-5 text-[#64748B]">
              Checkout and payment actions are not enabled for your role. This
              receipt stays in draft until front office or an administrator
              records payment.
            </div>
          )}
        </aside>
      </div>

      {/* Paid stock deduction audit (incl. consumables) */}
      {isPaid && (bill.stockDeductions?.length ?? 0) > 0 ? (
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-6">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#EEF4FF] text-[#155EEF]">
              <Package className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold text-[#153E75]">
                Stock Deducted at Checkout
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Billed medicines and deduct-only consumables recorded against
                this receipt. Reopening the bill restores these batches.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {bill.stockDeductions.map((entry, index) => (
              <div
                key={`${entry.stockItemId}-${entry.billed ? "billed" : "consumable"}-${index}`}
                className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[13px] font-semibold text-[#172B4D]">
                    {entry.stockItemName?.trim() || "Stock item"}
                  </p>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em]",
                      entry.billed
                        ? "bg-sky-100 text-sky-700"
                        : "bg-violet-100 text-violet-700",
                    )}
                  >
                    {entry.billed ? "Billed" : "Consumable"}
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[#64748B]">
                  Quantity deducted: {formatQuantity(entry.quantity)}
                </p>
                {(entry.allocations?.length ?? 0) > 0 ? (
                  <p className="mt-1 text-[11.5px] leading-4 text-[#94A3B8]">
                    {(entry.allocations ?? [])
                      .map(
                        (allocation) =>
                          `${allocation.batchNumber || "Batch"} × ${formatQuantity(
                            allocation.quantity,
                          )}`,
                      )
                      .join(", ")}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <ConfirmDialog
        open={confirmCheckoutOpen}
        title="Complete checkout?"
        description={
          bill
            ? `Collect ${formatCurrency(
                displayGrandTotal,
              )} via ${formatPaymentMode(
                paymentMode,
              )}. Stock for billed medicines and linked consumables will be deducted and receipt ${bill.receiptNumber} marked paid.`
            : ""
        }
        confirmLabel="Complete checkout"
        cancelLabel="Review bill"
        loading={checkoutSubmitting}
        onConfirm={() => void handleConfirmCheckout()}
        onClose={() => {
          if (!checkoutSubmitting) {
            setConfirmCheckoutOpen(false);
          }
        }}
      />

      <ConfirmDialog
        open={confirmVoidOpen}
        title="Void and reopen this bill?"
        description={`Reopening receipt ${bill.receiptNumber} restores every batch quantity deducted at checkout and returns the receipt to draft so it can be reviewed and checked out again.`}
        confirmLabel="Void & reopen"
        cancelLabel="Keep paid"
        tone="danger"
        loading={voidSubmitting}
        onConfirm={() => void handleConfirmVoid()}
        onClose={() => {
          if (!voidSubmitting) {
            setConfirmVoidOpen(false);
          }
        }}
      />
    </div>
  );
}

function BackToBillingLink() {
  return (
    <Link
      href={"/billing" as Route}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] transition hover:text-[#155EEF]"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back to Billing
    </Link>
  );
}
