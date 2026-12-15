"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { LoaderCircle, Search, Stethoscope, UserRound, X } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { getApiErrorMessage } from "@/lib/api/errors";

import { searchUsers } from "../doctors.api";
import type { UserOption } from "../doctors.types";
import { doctorFormSchema, type DoctorFormValues } from "../doctors.validation";

type DoctorFormProps = {
  mode: "create" | "edit";
  defaultValues?: Partial<DoctorFormValues>;
  selectedUser?: UserOption | null;
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (values: DoctorFormValues) => Promise<void>;
  onCancel: () => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";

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
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                />
              </div>
              <button
                type="button"
                onClick={() => void runSearch(query)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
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
                <LoaderCircle className="size-4 animate-spin text-teal-600" />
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
                      <span className="mt-1 shrink-0 text-xs font-semibold text-teal-700">Select</span>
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
  onSubmit,
  onCancel,
}: DoctorFormProps) {
  const schema = useMemo(() => doctorFormSchema, []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedUser, setPickedUser] = useState<UserOption | null>(selectedUser ?? null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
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
    },
  });

  const userId = useWatch({ control, name: "userId" });

  function handleSelectUser(user: UserOption) {
    setPickedUser(user);
    setValue("userId", user._id, { shouldDirty: true, shouldValidate: true });
    setPickerOpen(false);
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

        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 rounded-lg bg-white p-2 text-teal-700 ring-1 ring-slate-200">
              <Stethoscope className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-950">Linked user</h3>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                {mode === "create"
                  ? "Select the user account to link as a doctor."
                  : "The linked user account for this doctor profile."}
              </p>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">User (required)</label>
                {mode === "create" ? (
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm shadow-sm transition hover:border-slate-300 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
                  >
                    <Search className="size-4 shrink-0 text-slate-400" />
                    <span className={cn("min-w-0 flex-1 truncate", pickedUser ? "text-slate-900" : "text-slate-400")}>
                      {pickedUser
                        ? `${pickedUser.fullName} (${getUserRoleName(pickedUser)})`
                        : "Search and select a user by name or email"}
                    </span>
                  </button>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900">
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
                {errors.userId ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.userId.message}</p> : null}
                {pickedUser && mode === "create" ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Selected: {pickedUser.fullName} · {getUserRoleName(pickedUser)}
                    {pickedUser.email ? ` · ${pickedUser.email}` : ""}
                  </p>
                ) : null}
                <input type="hidden" {...register("userId")} value={userId ?? ""} />
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="registrationNumber" className="mb-2 block text-sm font-medium text-slate-700">Registration number</label>
            <input id="registrationNumber" type="text" placeholder="e.g. REG-12345" className={inputClassName} {...register("registrationNumber")} />
            {errors.registrationNumber ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.registrationNumber.message}</p> : null}
          </div>

          <div>
            <label htmlFor="specialization" className="mb-2 block text-sm font-medium text-slate-700">Specialization</label>
            <input id="specialization" type="text" placeholder="e.g. General Medicine" className={inputClassName} {...register("specialization")} />
            {errors.specialization ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.specialization.message}</p> : null}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="qualification" className="mb-2 block text-sm font-medium text-slate-700">Qualification</label>
            <input id="qualification" type="text" placeholder="e.g. MBBS, MD" className={inputClassName} {...register("qualification")} />
            {errors.qualification ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.qualification.message}</p> : null}
          </div>

          <div>
            <label htmlFor="phoneNumber" className="mb-2 block text-sm font-medium text-slate-700">Phone number</label>
            <input id="phoneNumber" type="text" placeholder="Optional" className={inputClassName} {...register("phoneNumber")} />
          </div>

          <div>
            <label htmlFor="signatureUrl" className="mb-2 block text-sm font-medium text-slate-700">Signature URL</label>
            <input id="signatureUrl" type="url" placeholder="https://..." className={inputClassName} {...register("signatureUrl")} />
            {errors.signatureUrl ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.signatureUrl.message}</p> : null}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {submitting ? "Saving..." : submitLabel}
          </button>
        </div>
      </form>

      {pickerOpen ? <UserPickerModal onClose={() => setPickerOpen(false)} onSelect={handleSelectUser} /> : null}
    </>
  );
}
