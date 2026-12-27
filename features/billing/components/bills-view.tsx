"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CreditCard,
  Eye,
  ReceiptText,
  Search,
  Wallet,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import { getBills, getBillsOverview } from "../billing.api";
import { useBillingPermissions } from "../billing.permissions";
import type {
  BillSummary,
  BillingOverview,
  BillingStatus,
  PaymentMode,
} from "../billing.types";
import {
  formatBillDate,
  formatBillingStatus,
  formatCurrency,
  formatPaymentMode,
  getBillDoctorMeta,
  getBillDoctorName,
  getBillPatientMeta,
  getBillPatientName,
  getBillPublicId,
  getBillingStatusBadgeClasses,
  getConsultationFee,
  getConsultationLabel,
} from "../billing.utils";

type StatusFilter = "all" | BillingStatus;
type PaymentFilter = "all" | PaymentMode;

const PAGE_LIMIT = 10;

type SummaryCardProps = {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: ReactNode;
  iconClassName: string;
};

function SummaryCard({
  label,
  value,
  hint,
  icon,
  iconClassName,
}: SummaryCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
            {label}
          </p>
          <p className="mt-2 truncate text-xl font-semibold text-slate-950 2xl:text-2xl">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-xs text-slate-500">{hint}</p>
          ) : null}
        </div>
        <span className={cn("shrink-0 rounded-xl p-2.5", iconClassName)}>
          {icon}
        </span>
      </div>
    </div>
  );
}

export function BillsView() {
  const router = useRouter();
  const { canViewCards, canViewTable, canViewList } = useBillingPermissions();

  const [bills, setBills] = useState<BillSummary[]>([]);
  const [overview, setOverview] = useState<BillingOverview | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBills, setTotalBills] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");

  const loadBills = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getBills({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        billingStatus:
          statusFilter === "all" ? undefined : statusFilter,
        paymentMode: paymentFilter === "all" ? undefined : paymentFilter,
      });

      setBills(result.bills);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalBills(result.pagination.totalBills);
      setError(null);
    } catch (reason) {
      setBills([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view billing receipts."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [page, paymentFilter, search, statusFilter]);

  const loadOverview = useCallback(async () => {
    if (!canViewCards) {
      return;
    }

    try {
      setOverview(await getBillsOverview());
    } catch {
      setOverview(null);
    }
  }, [canViewCards]);

  useEffect(() => {
    if (!canViewTable) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches receipts on filter/page changes.
    void loadBills();
  }, [canViewTable, loadBills]);

  useEffect(() => {
    if (!canViewCards) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads billing totals when the page opens.
    void loadOverview();
  }, [canViewCards, loadOverview]);

  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    paymentFilter !== "all";

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setStatusFilter("all");
    setPaymentFilter("all");
    setPage(1);
  }

  function openBill(bill: BillSummary) {
    const identifier = getBillPublicId(bill);
    router.push(`/billing/${encodeURIComponent(identifier)}` as Route);
  }

  if (!canViewList) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Billing & checkout"
          title="Billing"
          description="Review prescription receipts, select payment modes, and complete checkout."
        />
        <AccessDeniedCard
          title="Billing is not enabled for your role"
          description="Your role does not include the component permission required to view billing receipts."
          backHref="/dashboard"
          backLabel="Back to dashboard"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Billing & checkout"
        title="Billing"
        description="Every saved prescription creates a draft receipt. Open a receipt to review clinic medicines, choose the payment mode, and complete checkout."
      />

      {canViewCards && overview ? (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.25fr)_minmax(0,1.25fr)]">
          <SummaryCard
            label="Total receipts"
            value={overview.totalBills}
            icon={<ReceiptText className="size-5" />}
            iconClassName="bg-slate-100 text-slate-600"
          />
          <SummaryCard
            label="Draft"
            value={overview.draftBills}
            icon={<Clock3 className="size-5" />}
            iconClassName="bg-amber-50 text-amber-700"
          />
          <SummaryCard
            label="Paid"
            value={overview.paidBills}
            icon={<CheckCircle2 className="size-5" />}
            iconClassName="bg-emerald-50 text-emerald-700"
          />
          <SummaryCard
            label="Collected"
            value={formatCurrency(overview.totalCollected)}
            icon={<Wallet className="size-5" />}
            iconClassName="bg-sky-50 text-sky-700"
          />
          <SummaryCard
            label="Pending"
            value={formatCurrency(overview.totalPending)}
            icon={<CreditCard className="size-5" />}
            iconClassName="bg-rose-50 text-rose-700"
          />
        </section>
      ) : null}

      {canViewTable ? (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by receipt no., patient, doctor, or status"
                aria-label="Search billing receipts"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />
            </form>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value as StatusFilter);
                    setPage(1);
                  }}
                  className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 sm:w-40"
                  aria-label="Filter by billing status"
                >
                  <option value="all">All statuses</option>
                  <option value="draft">Draft</option>
                  <option value="paid">Paid</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
              </div>

              <div className="relative">
                <select
                  value={paymentFilter}
                  onChange={(event) => {
                    setPaymentFilter(event.target.value as PaymentFilter);
                    setPage(1);
                  }}
                  className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 sm:w-40"
                  aria-label="Filter by payment mode"
                >
                  <option value="all">All payments</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>

          {loading && bills.length === 0 ? (
            <div
              className="space-y-3 p-5"
              aria-busy="true"
              aria-live="polite"
            >
              <span className="sr-only">Loading billing receipts...</span>
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : error ? (
            <div className="p-5">
              <div
                role="alert"
                className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-12 text-center"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                  <AlertCircle className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-950">
                  Unable to load billing receipts
                </h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-rose-700">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => void loadBills()}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                >
                  Try again
                </button>
              </div>
            </div>
          ) : bills.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<ReceiptText className="size-6" />}
                title={
                  hasFilters
                    ? "No receipts match these filters"
                    : "No billing receipts yet"
                }
                description={
                  hasFilters
                    ? "Try a different search term, billing status, or payment mode."
                    : "Save a prescription to automatically generate its draft billing receipt."
                }
                action={
                  hasFilters ? (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                    >
                      Clear filters
                    </button>
                  ) : (
                    <Link
                      href="/prescription"
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      Go to prescriptions
                    </Link>
                  )
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      <th className="px-3 py-3">Receipt</th>
                      <th className="px-3 py-3">Patient</th>
                      <th className="px-3 py-3">Doctor</th>
                      <th className="px-3 py-3">Consultation</th>
                      <th className="px-3 py-3 text-right">Total</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.map((bill) => {
                      const publicId = getBillPublicId(bill);
                      const patientName = getBillPatientName(bill);
                      const patientMeta = getBillPatientMeta(bill);
                      const doctorName = getBillDoctorName(bill);
                      const doctorMeta = getBillDoctorMeta(bill);

                      return (
                        <tr
                          key={bill._id}
                          onClick={() => openBill(bill)}
                          className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                        >
                          <td className="px-3 py-4">
                            <Link
                              href={`/billing/${encodeURIComponent(publicId)}` as Route}
                              prefetch={false}
                              onClick={(event) => event.stopPropagation()}
                              className="whitespace-nowrap text-sm font-semibold text-slate-900 transition hover:text-teal-700"
                            >
                              {bill.receiptNumber}
                            </Link>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {formatBillDate(bill.generatedAt)}
                            </p>
                          </td>

                          <td className="px-3 py-4">
                            <div className="min-w-0">
                              <p
                                title={patientName}
                                className="max-w-[170px] truncate text-sm font-semibold text-slate-900"
                              >
                                {patientName}
                              </p>
                              <p className="mt-0.5 max-w-[170px] truncate text-xs text-slate-500">
                                {patientMeta || "No patient details"}
                              </p>
                            </div>
                          </td>

                          <td className="px-3 py-4">
                            <div className="min-w-0">
                              <p
                                title={doctorName}
                                className="max-w-[170px] truncate text-sm font-semibold text-slate-900"
                              >
                                {doctorName}
                              </p>
                              <p className="mt-0.5 max-w-[170px] truncate text-xs text-slate-500">
                                {doctorMeta || "No doctor details"}
                              </p>
                            </div>
                          </td>

                          <td className="px-3 py-4">
                            <p className="text-sm font-medium text-slate-700">
                              {getConsultationLabel(bill)}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {formatCurrency(getConsultationFee(bill))}
                            </p>
                          </td>

                          <td className="px-3 py-4 text-right">
                            <p className="whitespace-nowrap text-sm font-semibold text-slate-900">
                              {formatCurrency(bill.totalAmount)}
                            </p>
                            <p className="mt-0.5 whitespace-nowrap text-xs text-slate-500">
                              Due {formatCurrency(bill.dueAmount)}
                            </p>
                          </td>

                          <td className="px-3 py-4">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                getBillingStatusBadgeClasses(
                                  bill.billingStatus,
                                ),
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "size-1.5 rounded-full",
                                  bill.billingStatus === "paid"
                                    ? "bg-emerald-500"
                                    : "bg-amber-500",
                                )}
                              />
                              {formatBillingStatus(bill.billingStatus)}
                            </span>
                            <p className="mt-1 max-w-[130px] truncate text-xs text-slate-500">
                              {bill.billingStatus === "paid"
                                ? formatPaymentMode(bill.paymentMode)
                                : "Awaiting checkout"}
                            </p>
                            {bill.needsReview ? (
                              <p className="mt-1 text-[11px] font-medium text-amber-700">
                                Needs review
                              </p>
                            ) : null}
                          </td>

                          <td className="px-3 py-4 text-right">
                            <Link
                              href={`/billing/${encodeURIComponent(publicId)}` as Route}
                              prefetch={false}
                              onClick={(event) => event.stopPropagation()}
                              aria-label={`Open receipt ${bill.receiptNumber}`}
                              title="Open receipt"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                            >
                              <Eye className="size-3.5" aria-hidden="true" />
                              View
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Showing page {page} of {totalPages} ({totalBills}{" "}
                  result{totalBills === 1 ? "" : "s"})
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
                    disabled={page <= 1 || loading}
                    className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) => Math.min(totalPages, current + 1))
                    }
                    disabled={page >= totalPages || loading}
                    className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
