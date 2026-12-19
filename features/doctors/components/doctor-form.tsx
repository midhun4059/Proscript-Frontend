"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import {
  CalendarClock,
  IndianRupee,
  LoaderCircle,
  Search,
  ShieldCheck,
  Stethoscope,
  Upload,
  UserRound,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { getApiErrorMessage } from "@/lib/api/errors";

import { searchUsers } from "../doctors.api";
import {
  WEEK_DAY_LABELS,
  WEEK_DAY_SHORT_LABELS,
  WEEK_DAYS,
} from "../doctors.constants";
import type { UserOption, WeekDay } from "../doctors.types";
import { doctorFormSchema, type DoctorFormValues } from "../doctors.validation";

type DoctorFormProps = {
  mode: "create" | "edit";
  defaultValues?: Partial<DoctorFormValues>;
  selectedUser?: UserOption | null;
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  statusControl?: ReactNode;
  onSubmit: (values: DoctorFormValues) => Promise<void>;
  onCancel: () => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400";

const readOnlyInputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-600 shadow-sm outline-none";

const labelClassName =
  "mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-700";

const timeInputClassName =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 sm:w-[9.5rem]";

function getUserRoleName(user: UserOption): string {
  const role = user.roleId;
  if (!role || typeof role === "string") {
    return "No role";
  }
  return role.roleName ?? "No role";
}

function UserPickerModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (user: UserOption) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const requestIdRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(timer);
  }, []);

  async function runSearch(searchValue: string) {
    const trimmed = searchValue.trim();
    if (trimmed.length < 3) {
      requestIdRef.current += 1;
      setResults([]);
      setError(null);
      setHasSearched(false);
      setLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const users = await searchUsers(trimmed);
      if (requestId !== requestIdRef.current) return;
      setResults(users);
    } catch (reason) {
      if (requestId !== requestIdRef.current) return;
      setResults([]);
      setError(getApiErrorMessage(reason));
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      return;
    }

    const timer = window.setTimeout(() => {
      void runSearch(query);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleQueryChange(value: string) {
    setQuery(value);
    if (value.trim().length < 3) {
      requestIdRef.current += 1;
      setResults([]);
      setError(null);
      setHasSearched(false);
      setLoading(false);
    }
  }

  const trimmed = query.trim();
  const canSearch = trimmed.length >= 3;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Search user to link"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-950">Link user</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Search by user full name or email. Select the user to create the doctor profile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div>
            <label htmlFor="doctor-user-search" className="mb-2 block text-sm font-medium text-slate-700">
              Search user
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  ref={inputRef}
                  id="doctor-user-search"
                  type="text"
                  value={query}
                  onChange={(event) => handleQueryChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void runSearch(query);
                    }
                  }}
                  placeholder="Type full name or email"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
              <button
                type="button"
                onClick={() => void runSearch(query)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                aria-label="Search"
                title="Search"
              >
                <Search className="size-4" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-400">Type at least 3 characters to search automatically.</p>
          </div>

          {error ? (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="max-h-[22rem] overflow-y-auto rounded-xl border border-slate-200">
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500">
                <LoaderCircle className="size-4 animate-spin text-blue-600" />
                Searching users...
              </div>
            ) : !canSearch ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                Enter at least 3 characters to find a user.
              </div>
            ) : results.length === 0 && hasSearched ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                No users found for “{trimmed}”.
              </div>
            ) : results.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">Matching users will appear here.</div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {results.map((user) => (
                  <li key={user._id}>
                    <button
                      type="button"
                      onClick={() => onSelect(user)}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                    >
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                        <UserRound className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="truncate text-sm font-semibold text-slate-900">{user.fullName}</span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {getUserRoleName(user)}
                          </span>
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {user.email || "No email"}
                          {user.isActive === false ? " · Inactive" : ""}
                        </span>
                      </span>
                      <span className="mt-1 shrink-0 text-xs font-semibold text-blue-700">Select</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DoctorForm({
  mode,
  defaultValues,
  selectedUser,
  submitting,
  error,
  submitLabel,
  statusControl,
  onSubmit,
  onCancel,
}: DoctorFormProps) {
  const schema = useMemo(() => doctorFormSchema, []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedUser, setPickedUser] = useState<UserOption | null>(selectedUser ?? null);
  const retainedTimesRef = useRef<
    Partial<Record<WeekDay, { startTime: string; endTime: string }>>
  >({});

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<DoctorFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      userId: defaultValues?.userId ?? "",
      registrationNumber: defaultValues?.registrationNumber ?? "",
      qualification: defaultValues?.qualification ?? "",
      specialization: defaultValues?.specialization ?? "",
      phoneNumber: defaultValues?.phoneNumber ?? "",
      signatureUrl: defaultValues?.signatureUrl ?? "",
      normalFee: defaultValues?.normalFee ?? "",
      isSpecialFeeEnabled: defaultValues?.isSpecialFeeEnabled ?? false,
      specialFee: defaultValues?.specialFee ?? "",
      weeklyAvailability: defaultValues?.weeklyAvailability ?? [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "weeklyAvailability",
  });

  const isSpecialFeeEnabled = useWatch({
    control,
    name: "isSpecialFeeEnabled",
  });

  const orderedAvailability = useMemo(
    () =>
      fields
        .map((field, index) => ({ field, index }))
        .sort(
          (first, second) =>
            WEEK_DAYS.indexOf(first.field.day) -
            WEEK_DAYS.indexOf(second.field.day),
        ),
    [fields],
  );

  function handleSelectUser(user: UserOption) {
    setPickedUser(user);
    setValue("userId", user._id, { shouldDirty: true, shouldValidate: true });
    setPickerOpen(false);
  }

  function handleToggleSpecialFee(checked: boolean) {
    setValue("isSpecialFeeEnabled", checked, {
      shouldDirty: true,
      shouldValidate: true,
    });

    if (!checked) {
      setValue("specialFee", "", {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }

  function handleToggleDay(day: WeekDay) {
    const index = fields.findIndex((field) => field.day === day);

    if (index >= 0) {
      const current = getValues("weeklyAvailability")[index];
      if (current) {
        retainedTimesRef.current[day] = {
          startTime: current.startTime,
          endTime: current.endTime,
        };
      }
      remove(index);
      return;
    }

    const retained = retainedTimesRef.current[day];
    append({
      day,
      startTime: retained?.startTime ?? "09:00",
      endTime: retained?.endTime ?? "13:00",
    });
  }

  return (
    <>
      <form
        className="space-y-6"
        onSubmit={handleSubmit(async (values) => {
          await onSubmit(values);
        })}
        noValidate
      >
        {error ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700">
            {error}
          </div>
        ) : null}

        <div>
          <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
            <span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <Stethoscope className="size-4" />
            </span>
            <h2 className="text-sm font-semibold text-slate-950">
              Practitioner configuration
            </h2>
          </div>

          <div className="mt-5 grid gap-x-8 gap-y-5 lg:grid-cols-2">
            {/* Left column */}
            <div className="space-y-5">
              <div>
                <label htmlFor="doctorFullName" className={labelClassName}>
                  Doctor full name
                </label>
                <input
                  id="doctorFullName"
                  type="text"
                  readOnly
                  value={pickedUser?.fullName ?? ""}
                  placeholder="Auto-filled from the linked user account"
                  className={readOnlyInputClassName}
                />
                <p className="mt-2 text-xs text-slate-400">
                  Derived from the selected user account. It is not edited manually.
                </p>
              </div>

              <div>
                <label className={labelClassName}>
                  Link to user account <span className="text-rose-500">*</span>
                </label>
                {mode === "create" ? (
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm shadow-sm transition hover:border-blue-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  >
                    <Search className="size-4 shrink-0 text-slate-400" />
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate",
                        pickedUser ? "text-slate-900" : "text-slate-400",
                      )}
                    >
                      {pickedUser
                        ? `${pickedUser.fullName} (${getUserRoleName(pickedUser)})`
                        : "Search and select a user by name or email"}
                    </span>
                  </button>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900">
                    {pickedUser ? (
                      <div>
                        <p className="font-medium">{pickedUser.fullName}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {getUserRoleName(pickedUser)}
                          {pickedUser.email ? ` · ${pickedUser.email}` : ""}
                        </p>
                      </div>
                    ) : (
                      <span className="text-slate-500">Linked user</span>
                    )}
                  </div>
                )}
                {errors.userId ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {errors.userId.message}
                  </p>
                ) : null}
                {pickedUser && mode === "create" ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Selected: {pickedUser.fullName} · {getUserRoleName(pickedUser)}
                    {pickedUser.email ? ` · ${pickedUser.email}` : ""}
                  </p>
                ) : null}
                <input type="hidden" {...register("userId")} />
              </div>

              <div>
                <label htmlFor="specialization" className={labelClassName}>
                  Specialization domain <span className="text-rose-500">*</span>
                </label>
                <input
                  id="specialization"
                  type="text"
                  placeholder="e.g. General Medicine"
                  className={inputClassName}
                  {...register("specialization")}
                />
                {errors.specialization ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {errors.specialization.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="qualification" className={labelClassName}>
                  Qualifications <span className="text-rose-500">*</span>
                </label>
                <input
                  id="qualification"
                  type="text"
                  placeholder="e.g. MBBS, MD"
                  className={inputClassName}
                  {...register("qualification")}
                />
                {errors.qualification ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {errors.qualification.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="registrationNumber" className={labelClassName}>
                  Medical registration / license number{" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  id="registrationNumber"
                  type="text"
                  placeholder="e.g. REG-12345"
                  className={inputClassName}
                  {...register("registrationNumber")}
                />
                {errors.registrationNumber ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {errors.registrationNumber.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="phoneNumber" className={labelClassName}>
                  Contact mobile number
                </label>
                <input
                  id="phoneNumber"
                  type="tel"
                  inputMode="tel"
                  placeholder="Optional"
                  className={inputClassName}
                  {...register("phoneNumber")}
                />
              </div>
            </div>

            {/* Right column */}
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isSpecialFeeEnabled}
                    onChange={(event) =>
                      handleToggleSpecialFee(event.target.checked)
                    }
                    className="mt-0.5 size-4 shrink-0 rounded border-slate-300 text-blue-600 accent-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    <span className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Enable special consultation fee (add-on)
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      Turn this on to configure a separate special consultation fee.
                    </span>
                  </span>
                </label>
              </div>

              <div>
                <label htmlFor="normalFee" className={labelClassName}>
                  Normal fee (INR) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <IndianRupee
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="normalFee"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className={cn(inputClassName, "pl-10")}
                    {...register("normalFee")}
                  />
                </div>
                {errors.normalFee ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {errors.normalFee.message}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">
                    Standard consultation charge in INR.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="specialFee" className={labelClassName}>
                  Special fee (INR)
                </label>
                <div className="relative">
                  <IndianRupee
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="specialFee"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder={
                      isSpecialFeeEnabled
                        ? "0.00"
                        : "Enable special consultation fee first"
                    }
                    disabled={!isSpecialFeeEnabled}
                    className={cn(inputClassName, "pl-10")}
                    {...register("specialFee")}
                  />
                </div>
                {errors.specialFee ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {errors.specialFee.message}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">
                    {isSpecialFeeEnabled
                      ? "Applied when a special consultation is selected."
                      : "Inactive until the special fee option is enabled."}
                  </p>
                )}
              </div>

              <div>
                <span className={labelClassName}>Practitioner status</span>
                {statusControl ?? (
                  <div className="flex h-11 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5">
                    <span className="text-sm font-medium text-slate-700">
                      Active
                    </span>
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/10 ring-inset">
                      Active
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm ring-1 ring-slate-200">
                    <Upload className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="signatureUrl"
                      className="block text-sm font-medium text-slate-900"
                    >
                      Physician signature image
                    </label>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Paste a hosted image URL for now. Direct image upload will be added later.
                    </p>
                  </div>
                </div>
                <input
                  id="signatureUrl"
                  type="url"
                  placeholder="https://example.com/signature.png"
                  className={cn(inputClassName, "mt-3")}
                  {...register("signatureUrl")}
                />
                {errors.signatureUrl ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {errors.signatureUrl.message}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Weekly OPD scheduler */}
        <div className="border-t border-slate-200 pt-6">
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <CalendarClock className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-950">
                Weekly OPD days scheduler
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Select the days this practitioner holds OPD and set the hours for each selected day.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {WEEK_DAYS.map((day) => {
              const active = fields.some((field) => field.day === day);

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleToggleDay(day)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex h-10 min-w-14 items-center justify-center rounded-xl border px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15",
                    active
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                      : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700",
                  )}
                >
                  {WEEK_DAY_SHORT_LABELS[day]}
                </button>
              );
            })}
          </div>

          {orderedAvailability.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center text-sm text-slate-500">
              Select one or more OPD days above to configure start and end times.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {orderedAvailability.map(({ field, index }) => (
                <div
                  key={field.id}
                  className="rounded-xl border border-slate-300 bg-white p-3 shadow-sm sm:p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                        <CalendarClock className="size-4" />
                      </span>
                      {WEEK_DAY_LABELS[field.day]}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`weeklyAvailability.${index}.startTime`}
                        className="sr-only"
                      >
                        {WEEK_DAY_LABELS[field.day]} start time
                      </label>
                      <input
                        id={`weeklyAvailability.${index}.startTime`}
                        type="time"
                        step={60}
                        aria-label={`${WEEK_DAY_LABELS[field.day]} start time`}
                        className={timeInputClassName}
                        {...register(
                          `weeklyAvailability.${index}.startTime`,
                        )}
                      />
                      <span className="text-xs font-medium text-slate-500">
                        to
                      </span>
                      <label
                        htmlFor={`weeklyAvailability.${index}.endTime`}
                        className="sr-only"
                      >
                        {WEEK_DAY_LABELS[field.day]} end time
                      </label>
                      <input
                        id={`weeklyAvailability.${index}.endTime`}
                        type="time"
                        step={60}
                        aria-label={`${WEEK_DAY_LABELS[field.day]} end time`}
                        className={timeInputClassName}
                        {...register(`weeklyAvailability.${index}.endTime`)}
                      />
                      <button
                        type="button"
                        onClick={() => handleToggleDay(field.day)}
                        aria-label={`Remove ${WEEK_DAY_LABELS[field.day]}`}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  </div>

                  {errors.weeklyAvailability?.[index]?.startTime ? (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.weeklyAvailability[index]?.startTime?.message}
                    </p>
                  ) : null}
                  {errors.weeklyAvailability?.[index]?.endTime ? (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.weeklyAvailability[index]?.endTime?.message}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <ShieldCheck className="size-4" />
            )}
            {submitting ? "Saving..." : submitLabel}
          </button>
        </div>
      </form>

      {pickerOpen ? (
        <UserPickerModal
          onClose={() => setPickerOpen(false)}
          onSelect={handleSelectUser}
        />
      ) : null}
    </>
  );
}
