"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Link2, LoaderCircle, Plus, Search, Trash2, UserRound, X } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { getApiErrorMessage } from "@/lib/api/errors";

import { getPatients } from "../patients.api";
import type { Patient } from "../patients.types";
import { getPatientPublicId } from "../patients.utils";
import {
  RELATIONSHIP_OPTIONS,
  patientFormSchema,
  type PatientContactFormValues,
  type PatientFormValues,
} from "../patients.validation";

type PatientFormProps = {
  defaultValues?: Partial<PatientFormValues>;
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  currentPatientId?: string;
  onSubmit: (values: PatientFormValues) => Promise<void>;
  onCancel: () => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";

function ToggleField({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition",
        checked
          ? "border-teal-200 bg-teal-50/70"
          : "border-slate-200 bg-white hover:border-slate-300",
        disabled ? "cursor-not-allowed opacity-60" : "",
      )}
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-xs leading-5 text-slate-500">{description}</span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 rounded-full transition",
          checked ? "bg-teal-600" : "bg-slate-300",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition",
            checked ? "left-[22px]" : "left-0.5",
          )}
        />
      </span>
    </button>
  );
}

function createEmptyContact(): PatientContactFormValues {
  return {
    relatedPatientId: "",
    contactName: "",
    relationshipToPatient: "Other",
    phoneNumber: "",
    isPrimary: false,
    canReceiveReminders: false,
    consentForReminders: false,
  };
}

function LinkedPatientPicker({
  currentPatientId,
  onClose,
  onSelect,
}: {
  currentPatientId?: string;
  onClose: () => void;
  onSelect: (patient: Patient) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const requestIdRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    return () => {
      window.clearTimeout(timer);
    };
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
      const response = await getPatients({
        search: trimmed,
        page: 1,
        limit: 10,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      const filtered = response.patients.filter(
        (patient) =>
          getPatientPublicId(patient) !== currentPatientId && !patient.isDeleted,
      );
      setResults(filtered);
    } catch (reason) {
      if (requestId !== requestIdRef.current) {
        return;
      }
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

    return () => {
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- query drives auto-search; runSearch uses latest query value.
  }, [query]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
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
      aria-label="Search patient to link"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-950">Link existing patient</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Search by patient name, phone number, or patient code.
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
            <label htmlFor="linked-patient-search" className="mb-2 block text-sm font-medium text-slate-700">
              Search patient
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
                />
                <input
                  ref={inputRef}
                  id="linked-patient-search"
                  type="text"
                  value={query}
                  onChange={(event) => handleQueryChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void runSearch(query);
                    }
                  }}
                  placeholder="Type name, phone number, or patient code"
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
            <p className="mt-2 text-xs text-slate-400">
              Type at least 3 characters to search automatically.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          ) : null}

          <div className="max-h-[22rem] overflow-y-auto rounded-xl border border-slate-200">
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500">
                <LoaderCircle className="size-4 animate-spin text-teal-600" />
                Searching patients...
              </div>
            ) : !canSearch ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                Enter at least 3 characters to find a patient.
              </div>
            ) : results.length === 0 && hasSearched ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                No patients found for “{trimmed}”.
              </div>
            ) : results.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-slate-500">
                Matching patients will appear here.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {results.map((patient) => (
                  <li key={patient._id}>
                    <button
                      type="button"
                      onClick={() => onSelect(patient)}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                    >
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                        <UserRound className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {patient.fullName}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                            {patient.patientCode}
                          </span>
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          Phone: {patient.phoneNumber || "-"}
                          {patient.gender ? ` · ${patient.gender}` : ""}
                        </span>
                      </span>
                      <span className="mt-1 shrink-0 text-xs font-semibold text-teal-700">
                        Select
                      </span>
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

export function PatientForm({
  defaultValues,
  submitting,
  error,
  submitLabel,
  currentPatientId,
  onSubmit,
  onCancel,
}: PatientFormProps) {
  const schema = useMemo(() => patientFormSchema, []);
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: defaultValues?.fullName ?? "",
      dateOfBirth: defaultValues?.dateOfBirth ?? "",
      age: defaultValues?.age ?? "",
      gender: defaultValues?.gender ?? "Male",
      phoneNumber: defaultValues?.phoneNumber ?? "",
      address: defaultValues?.address ?? "",
      diagnosis: defaultValues?.diagnosis ?? "",
      contacts: defaultValues?.contacts ?? [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "contacts",
  });

  const contacts = useWatch({ control, name: "contacts" }) ?? [];

  function handleSelectLinkedPatient(index: number, patient: Patient) {
    setValue(`contacts.${index}.relatedPatientId`, getPatientPublicId(patient), {
      shouldDirty: true,
      shouldValidate: true,
    });
    setValue(`contacts.${index}.contactName`, patient.fullName, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setValue(`contacts.${index}.phoneNumber`, patient.phoneNumber ?? "", {
      shouldDirty: true,
      shouldValidate: true,
    });
    setPickerIndex(null);
  }

  function clearLinkedPatient(index: number) {
    setValue(`contacts.${index}.relatedPatientId`, "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  function handleReminderToggle(index: number, nextValue: boolean) {
    setValue(`contacts.${index}.canReceiveReminders`, nextValue, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  function handleConsentToggle(index: number, nextValue: boolean) {
    setValue(`contacts.${index}.consentForReminders`, nextValue, {
      shouldDirty: true,
      shouldValidate: true,
    });

    if (!nextValue) {
      setValue(`contacts.${index}.canReceiveReminders`, false, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }

  const normalizedError = typeof error === "string" ? error.toLowerCase() : "";
  const showDuplicateHint =
    normalizedError.includes("already exists") ||
    (normalizedError.includes("phone") &&
      (normalizedError.includes("already") ||
        normalizedError.includes("exist") ||
        normalizedError.includes("used") ||
        normalizedError.includes("duplicate")));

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
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <p>{error}</p>
            {showDuplicateHint ? (
              <p className="rounded-lg bg-white/70 px-3 py-2 text-rose-700">
                A matching patient/phone number may already exist. If this person is related to an
                existing patient, add them under{" "}
                <span className="font-semibold">Linked patients / family contacts</span> (shared phone
                numbers are allowed for linked relatives) instead of creating a duplicate record.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="fullName" className="mb-2 block text-sm font-medium text-slate-700">
              Full name
            </label>
            <input
              id="fullName"
              type="text"
              placeholder="e.g. Ramesh Kumar"
              aria-invalid={errors.fullName ? "true" : "false"}
              className={inputClassName}
              {...register("fullName")}
            />
            {errors.fullName ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.fullName.message}</p> : null}
          </div>

          <div>
            <label htmlFor="gender" className="mb-2 block text-sm font-medium text-slate-700">
              Gender
            </label>
            <select id="gender" className={inputClassName} {...register("gender")}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            {errors.gender ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.gender.message}</p> : null}
          </div>

          <div>
            <label htmlFor="phoneNumber" className="mb-2 block text-sm font-medium text-slate-700">
              Phone number
            </label>
            <input
              id="phoneNumber"
              type="text"
              placeholder="Optional"
              className={inputClassName}
              {...register("phoneNumber")}
            />
          </div>

          <div>
            <label htmlFor="dateOfBirth" className="mb-2 block text-sm font-medium text-slate-700">
              Date of birth
            </label>
            <input id="dateOfBirth" type="date" className={inputClassName} {...register("dateOfBirth")} />
            <p className="mt-2 text-xs text-slate-400">If DOB is unknown, enter age instead.</p>
          </div>

          <div>
            <label htmlFor="age" className="mb-2 block text-sm font-medium text-slate-700">
              Age
            </label>
            <input
              id="age"
              type="text"
              inputMode="numeric"
              placeholder="Used when DOB is unknown"
              aria-invalid={errors.age ? "true" : "false"}
              className={inputClassName}
              {...register("age")}
            />
            {errors.age ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.age.message}</p> : null}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="diagnosis" className="mb-2 block text-sm font-medium text-slate-700">
              Diagnosis
            </label>
            <input
              id="diagnosis"
              type="text"
              placeholder="e.g. Diabetes, Hypertension (comma separated)"
              className={inputClassName}
              {...register("diagnosis")}
            />
            <p className="mt-2 text-xs text-slate-400">Enter one or more diagnoses separated by commas.</p>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="address" className="mb-2 block text-sm font-medium text-slate-700">
              Address
            </label>
            <textarea
              id="address"
              rows={3}
              placeholder="Optional"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              {...register("address")}
            />
            {errors.address ? <p className="mt-2 text-xs font-medium text-rose-600">{errors.address.message}</p> : null}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 rounded-lg bg-white p-2 text-teal-700 ring-1 ring-slate-200">
                <Link2 className="size-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-950">Linked patients / family contacts</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Link an existing patient as a relative/contact. Linked patients can share the same phone number.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => append(createEmptyContact())}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950 sm:w-auto"
            >
              <Plus className="size-4" />
              Add linked patient
            </button>
          </div>

          {fields.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-5 text-sm text-slate-500">
              No linked patients added. Use this when the patient is related to an existing patient record.
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {fields.map((field, index) => {
                const contact = contacts[index];
                const contactErrors = errors.contacts?.[index];
                const selectedRelatedId = contact?.relatedPatientId ?? "";

                return (
                  <div key={field.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Linked patient {index + 1}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          Search and select an existing patient, or enter contact details manually.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="inline-flex items-center gap-1.5 self-start rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                        aria-label={`Remove linked patient ${index + 1}`}
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </button>
                    </div>

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Existing patient (optional)
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <button
                            type="button"
                            onClick={() => setPickerIndex(index)}
                            className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm shadow-sm transition hover:border-slate-300 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
                          >
                            <Search className="size-4 shrink-0 text-slate-400" />
                            <span className={cn("min-w-0 flex-1 truncate", selectedRelatedId ? "text-slate-900" : "text-slate-400")}>
                              {selectedRelatedId
                                ? (contact?.contactName?.trim() || "Linked patient selected")
                                : "Search by name, phone number, or patient code"}
                            </span>
                          </button>
                          {selectedRelatedId ? (
                            <button
                              type="button"
                              onClick={() => clearLinkedPatient(index)}
                              className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                            >
                              Clear
                            </button>
                          ) : null}
                        </div>
                        <p className="mt-2 text-xs text-slate-400">
                          {selectedRelatedId
                            ? "An existing patient is linked. You can still adjust relationship/contact details below."
                            : "Click to search and link an existing patient record."}
                        </p>
                      </div>

                      <div>
                        <label htmlFor={`contacts.${index}.contactName`} className="mb-2 block text-sm font-medium text-slate-700">
                          Contact name
                        </label>
                        <input
                          id={`contacts.${index}.contactName`}
                          type="text"
                          placeholder="e.g. Anita Thomas"
                          className={inputClassName}
                          {...register(`contacts.${index}.contactName`)}
                        />
                        {contactErrors?.contactName ? (
                          <p className="mt-2 text-xs font-medium text-rose-600">{contactErrors.contactName.message}</p>
                        ) : null}
                      </div>

                      <div>
                        <label htmlFor={`contacts.${index}.relationshipToPatient`} className="mb-2 block text-sm font-medium text-slate-700">
                          Relationship
                        </label>
                        <select
                          id={`contacts.${index}.relationshipToPatient`}
                          className={inputClassName}
                          {...register(`contacts.${index}.relationshipToPatient`)}
                        >
                          {RELATIONSHIP_OPTIONS.map((relationship) => (
                            <option key={relationship} value={relationship}>
                              {relationship}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label htmlFor={`contacts.${index}.phoneNumber`} className="mb-2 block text-sm font-medium text-slate-700">
                          Contact phone number
                        </label>
                        <input
                          id={`contacts.${index}.phoneNumber`}
                          type="text"
                          placeholder="Optional"
                          className={inputClassName}
                          {...register(`contacts.${index}.phoneNumber`)}
                        />
                      </div>

                      <div className="grid gap-3 md:col-span-2 xl:grid-cols-3">
                        <ToggleField
                          label="Primary contact"
                          description="Only one contact can be primary."
                          checked={Boolean(contact?.isPrimary)}
                          onChange={(value) =>
                            setValue(`contacts.${index}.isPrimary`, value, {
                              shouldDirty: true,
                              shouldValidate: true,
                            })
                          }
                        />
                        <ToggleField
                          label="Can receive reminders"
                          description="Allow appointment reminders."
                          checked={Boolean(contact?.canReceiveReminders)}
                          onChange={(value) => handleReminderToggle(index, value)}
                        />
                        <ToggleField
                          label="Consent for reminders"
                          description="Required before reminders are enabled."
                          checked={Boolean(contact?.consentForReminders)}
                          onChange={(value) => handleConsentToggle(index, value)}
                        />
                      </div>

                      {contactErrors?.isPrimary ? (
                        <p className="text-xs font-medium text-rose-600 md:col-span-2">{contactErrors.isPrimary.message}</p>
                      ) : null}
                      {contactErrors?.consentForReminders ? (
                        <p className="text-xs font-medium text-rose-600 md:col-span-2">
                          {contactErrors.consentForReminders.message}
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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

      {pickerIndex !== null ? (
        <LinkedPatientPicker
          currentPatientId={currentPatientId}
          onClose={() => setPickerIndex(null)}
          onSelect={(patient) => {
            handleSelectLinkedPatient(pickerIndex, patient);
          }}
        />
      ) : null}
    </>
  );
}




