"use client";

import { useCallback, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  CalendarDays,
  Clock3,
  LoaderCircle,
  Search,
  Stethoscope,
  UserRound,
} from "lucide-react";

import { SearchPickerModal } from "@/components/ui/search-picker-modal";
import type { Doctor } from "@/features/doctors/doctors.types";
import type { Patient } from "@/features/patients/patients.types";
import { cn } from "@/lib/utils/cn";

import { searchDoctors, searchPatients } from "../appointments.api";
import type {
  AppointmentDoctor,
  AppointmentPatient,
  AppointmentStatus,
} from "../appointments.types";
import {
  APPOINTMENT_SEVERITY_OPTIONS,
  APPOINTMENT_TYPE_OPTIONS,
  appointmentFormSchema,
  type AppointmentFormValues,
} from "../appointments.validation";
import {
  formatTwelveHourTime,
  getIstDateInputValue,
  getStatusClasses,
} from "../appointments.utils";
import { AppointmentStatusSelect } from "./appointment-status-select";

type AppointmentFormProps = {
  mode: "create" | "edit";
  defaultValues?: Partial<AppointmentFormValues>;
  selectedPatient?: Patient | AppointmentPatient | null;
  selectedDoctor?: Doctor | AppointmentDoctor | null;
  canEditStatus?: boolean;
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (values: AppointmentFormValues) => Promise<void>;
  onCancel: () => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#155EEF] focus:ring-4 focus:ring-[#155EEF]/10";

function getDoctorName(doctor: Doctor | AppointmentDoctor): string {
  const user = doctor.userId;
  if (user && typeof user === "object") return user.fullName || "Unknown doctor";
  return "Unknown doctor";
}

function getDoctorMeta(doctor: Doctor | AppointmentDoctor): string {
  const user = doctor.userId;
  const email = user && typeof user === "object" ? user.email : "";
  return [doctor.specialization, email].filter(Boolean).join(" - ");
}

function PatientPickerModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (patient: Patient) => void;
}) {
  const searchActivePatients = useCallback(async (query: string) => {
    const patients = await searchPatients(query);
    return patients.filter((patient) => !patient.isDeleted);
  }, []);

  return (
    <SearchPickerModal<Patient>
      title="Select patient"
      description="Search by patient name, phone number, or patient code."
      ariaLabel="Search patient"
      searchLabel="Search patient"
      placeholder="Type name, phone number, or patient code"
      loadingLabel="Searching patients..."
      emptyHint="Enter at least 3 characters to find a patient."
      noResultsLabel="No patients found for"
      search={searchActivePatients}
      onClose={onClose}
      onSelect={onSelect}
      renderItem={(patient) => (
        <span className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-[#175CD3]">
            <UserRound className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="truncate text-sm font-semibold text-[#101B35]">
                {patient.fullName}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                {patient.patientCode}
              </span>
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              Phone: {patient.phoneNumber || "-"}
              {patient.gender ? ` - ${patient.gender}` : ""}
            </span>
          </span>
        </span>
      )}
    />
  );
}

function DoctorPickerModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (doctor: Doctor) => void;
}) {
  return (
    <SearchPickerModal<Doctor>
      title="Select doctor"
      description="Search by doctor name, specialization, registration, or email."
      ariaLabel="Search doctor"
      searchLabel="Search doctor"
      placeholder="Type doctor name, specialization, or registration"
      loadingLabel="Searching doctors..."
      emptyHint="Enter at least 3 characters to find a doctor."
      noResultsLabel="No doctors found for"
      search={searchDoctors}
      onClose={onClose}
      onSelect={onSelect}
      renderItem={(doctor) => (
        <span className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-[#175CD3]">
            <Stethoscope className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="truncate text-sm font-semibold text-[#101B35]">
                {getDoctorName(doctor)}
              </span>
              {doctor.specialization ? (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {doctor.specialization}
                </span>
              ) : null}
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              {getDoctorMeta(doctor) ||
                doctor.registrationNumber ||
                "No details"}
            </span>
          </span>
        </span>
      )}
    />
  );
}

export function AppointmentForm({
  mode,
  defaultValues,
  selectedPatient,
  selectedDoctor,
  canEditStatus = false,
  submitting,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: AppointmentFormProps) {
  const [patientPickerOpen, setPatientPickerOpen] = useState(false);
  const [doctorPickerOpen, setDoctorPickerOpen] = useState(false);
  const [pickedPatient, setPickedPatient] = useState<
    Patient | AppointmentPatient | null
  >(selectedPatient ?? null);
  const [pickedDoctor, setPickedDoctor] = useState<
    Doctor | AppointmentDoctor | null
  >(selectedDoctor ?? null);

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: {
      patientId: defaultValues?.patientId ?? "",
      doctorId: defaultValues?.doctorId ?? "",
      appointmentDate: defaultValues?.appointmentDate ?? "",
      appointmentTime: defaultValues?.appointmentTime ?? "",
      appointmentType: defaultValues?.appointmentType ?? "New Appointment",
      disease: defaultValues?.disease ?? "",
      severity: defaultValues?.severity ?? "",
      appointmentStatus: defaultValues?.appointmentStatus ?? "Scheduled",
    },
  });

  const patientId = useWatch({ control, name: "patientId" });
  const doctorId = useWatch({ control, name: "doctorId" });
  const appointmentTime = useWatch({ control, name: "appointmentTime" });
  const appointmentStatus = useWatch({ control, name: "appointmentStatus" });

  function handleSelectPatient(patient: Patient) {
    setPickedPatient(patient);
    setValue("patientId", patient._id, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setPatientPickerOpen(false);
  }

  function handleSelectDoctor(doctor: Doctor) {
    setPickedDoctor(doctor);
    setValue("doctorId", doctor._id, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setDoctorPickerOpen(false);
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
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-[#F4F7FD] p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 rounded-xl bg-white p-2 text-[#175CD3] shadow-sm ring-1 ring-slate-200">
                <UserRound className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-[#101B35]">Patient</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Search and select an existing patient.
                </p>
                <div className="mt-4">
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Patient (required)
                  </label>
                  <button
                    type="button"
                    onClick={() => setPatientPickerOpen(true)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm shadow-sm transition hover:border-[#155EEF] focus:border-[#155EEF] focus:outline-none focus:ring-4 focus:ring-[#155EEF]/10"
                  >
                    <Search className="size-4 shrink-0 text-slate-400" />
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate",
                        pickedPatient ? "text-[#101B35]" : "text-slate-400",
                      )}
                    >
                      {pickedPatient
                        ? `${pickedPatient.fullName}${pickedPatient.patientCode ? ` (${pickedPatient.patientCode})` : ""}`
                        : "Search and select a patient"}
                    </span>
                  </button>
                  {errors.patientId ? (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.patientId.message}
                    </p>
                  ) : null}
                  {pickedPatient ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Phone: {pickedPatient.phoneNumber || "-"}
                      {pickedPatient.gender ? ` - ${pickedPatient.gender}` : ""}
                    </p>
                  ) : null}
                  <input
                    type="hidden"
                    {...register("patientId")}
                    value={patientId ?? ""}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#F4F7FD] p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 rounded-xl bg-white p-2 text-[#175CD3] shadow-sm ring-1 ring-slate-200">
                <Stethoscope className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-[#101B35]">Doctor</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Search and select an available doctor.
                </p>
                <div className="mt-4">
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Doctor (required)
                  </label>
                  <button
                    type="button"
                    onClick={() => setDoctorPickerOpen(true)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm shadow-sm transition hover:border-[#155EEF] focus:border-[#155EEF] focus:outline-none focus:ring-4 focus:ring-[#155EEF]/10"
                  >
                    <Search className="size-4 shrink-0 text-slate-400" />
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate",
                        pickedDoctor ? "text-[#101B35]" : "text-slate-400",
                      )}
                    >
                      {pickedDoctor
                        ? `${getDoctorName(pickedDoctor)}${pickedDoctor.specialization ? ` (${pickedDoctor.specialization})` : ""}`
                        : "Search and select a doctor"}
                    </span>
                  </button>
                  {errors.doctorId ? (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.doctorId.message}
                    </p>
                  ) : null}
                  {pickedDoctor ? (
                    <p className="mt-2 text-xs text-slate-500">
                      {getDoctorMeta(pickedDoctor) || "Doctor selected"}
                    </p>
                  ) : null}
                  <input
                    type="hidden"
                    {...register("doctorId")}
                    value={doctorId ?? ""}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="appointmentDate"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Appointment date
            </label>
            <div className="relative">
              <CalendarDays
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="appointmentDate"
                type="date"
                lang="en-IN"
                min={mode === "create" ? getIstDateInputValue() : undefined}
                className={cn(inputClassName, "pl-11")}
                {...register("appointmentDate")}
              />
            </div>
            {errors.appointmentDate ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.appointmentDate.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="appointmentTime"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Appointment time
            </label>
            <div className="relative">
              <Clock3
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="appointmentTime"
                type="time"
                lang="en-IN"
                className={cn(inputClassName, "pl-11")}
                {...register("appointmentTime")}
              />
            </div>
            {appointmentTime ? (
              <p className="mt-2 text-xs text-slate-500">
                Selected: {formatTwelveHourTime(appointmentTime)}
              </p>
            ) : null}
            {errors.appointmentTime ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.appointmentTime.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="appointmentType"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Appointment type
            </label>
            <select
              id="appointmentType"
              className={inputClassName}
              {...register("appointmentType")}
            >
              {APPOINTMENT_TYPE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.appointmentType ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.appointmentType.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="severity"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Severity
            </label>
            <select
              id="severity"
              className={inputClassName}
              {...register("severity")}
            >
              <option value="">Not set</option>
              {APPOINTMENT_SEVERITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.severity ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.severity.message}
              </p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="disease"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Reason / symptoms
            </label>
            <textarea
              id="disease"
              rows={3}
              maxLength={250}
              placeholder="Describe the patient's symptoms or reason for visit"
              className={cn(
                inputClassName,
                "h-auto resize-y py-2.5 leading-6",
              )}
              {...register("disease")}
            />
            {errors.disease ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.disease.message}
              </p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Status
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <AppointmentStatusSelect
                value={(appointmentStatus ?? "Scheduled") as AppointmentStatus}
                disabled={mode === "create" || !canEditStatus}
                label="Appointment status"
                onChange={(status) => {
                  setValue("appointmentStatus", status, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
              />
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
                  getStatusClasses(appointmentStatus ?? "Scheduled"),
                )}
              >
                {mode === "create"
                  ? "New appointments start as Scheduled"
                  : canEditStatus
                    ? "Status is saved with this form"
                    : "Status cannot be changed by your role"}
              </span>
            </div>
            {errors.appointmentStatus ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.appointmentStatus.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#101B35] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#155EEF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#175CD3] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {submitting ? "Saving..." : submitLabel}
          </button>
        </div>
      </form>

      {patientPickerOpen ? (
        <PatientPickerModal
          onClose={() => setPatientPickerOpen(false)}
          onSelect={handleSelectPatient}
        />
      ) : null}
      {doctorPickerOpen ? (
        <DoctorPickerModal
          onClose={() => setDoctorPickerOpen(false)}
          onSelect={handleSelectDoctor}
        />
      ) : null}
    </>
  );
}
