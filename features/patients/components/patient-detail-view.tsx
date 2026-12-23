"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Stethoscope,
  UserRound,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { formatDate, formatDateTime, getInitials } from "@/lib/utils/format";

import { getPatientById } from "../patients.api";
import type { Patient } from "../patients.types";
import { getPatientAge, getPatientPublicId } from "../patients.utils";

type PatientDetailViewProps = {
  patientId: string;
};

export function PatientDetailView({ patientId }: PatientDetailViewProps) {
  const canViewDetail = useHasComponentPermission("patient_management", "view_patient");
  const canEdit = useHasComponentPermission("patient_management", "edit_patient");

  const [patient, setPatient] = useState<Patient | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!canViewDetail) {
      return;
    }

    let cancelled = false;

    void getPatientById(patientId)
      .then((value) => {
        if (cancelled) return;
        setPatient(value);
        setError(null);
        setStatus("ready");
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setPatient(null);
        setError(getApiErrorMessage(reason));
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [patientId, canViewDetail, reloadKey]);

  function retry() {
    setStatus("loading");
    setError(null);
    setReloadKey((key) => key + 1);
  }

  if (!canViewDetail) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Patient care" title="Patient details" description="Review the patient record." />
        <AccessDeniedCard
          title="Patient details are not enabled for your role"
          description="Your role does not include the view-patient component permission."
          backHref="/patients"
          backLabel="Back to patients"
        />
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
        <LoaderCircle className="size-5 animate-spin text-teal-600" />
        Loading patient...
      </div>
    );
  }

  if (status === "error" || !patient) {
    return (
      <div className="space-y-5">
        <Link
          href={"/patients" as Route}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Back to patients
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">{error ?? "This patient could not be loaded."}</div>
        </div>
        <button
          type="button"
          onClick={retry}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={"/patients" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to patients
      </Link>

      <PageHeader
        eyebrow="Patient care"
        title={patient.fullName}
        description="Review the patient record and details."
        actions={
          canEdit ? (
            <Link
              href={`/patients/${getPatientPublicId(patient)}/edit` as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Pencil className="size-4" />
              Edit patient
            </Link>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
          {getInitials(patient.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{patient.patientCode}</p>
          <p className="truncate text-xs text-slate-500">{patient.gender} / Age {getPatientAge(patient)}</p>
        </div>
        <StatusBadge active={patient.isActive} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">Patient details</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Full name</dt>
                <dd className="truncate font-medium text-slate-800">{patient.fullName}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Phone</dt>
                <dd className="truncate font-medium text-slate-800">{patient.phoneNumber || "-"}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Date of birth</dt>
                <dd className="truncate font-medium text-slate-800">{formatDate(patient.dateOfBirth)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Stethoscope className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Diagnosis</dt>
                <dd className="font-medium text-slate-800">
                  {patient.diagnosis && patient.diagnosis.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {patient.diagnosis.map((item) => (
                        <span
                          key={item}
                          className="inline-flex rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-100"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "-"
                  )}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Address</dt>
                <dd className="font-medium text-slate-800">{patient.address || "-"}</dd>
              </div>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">Record info</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Patient code</dt>
                <dd className="truncate font-mono text-xs font-semibold text-slate-800">{patient.patientCode}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Created</dt>
                <dd className="truncate font-medium text-slate-800">{formatDateTime(patient.createdAt)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Last updated</dt>
                <dd className="truncate font-medium text-slate-800">{formatDateTime(patient.updatedAt)}</dd>
              </div>
            </div>
          </dl>
         
        </section>
      </div>


      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">Linked patients / contacts</h2>
          <p className="mt-1 text-sm text-slate-500">Family or related contacts saved for this patient.</p>

          {patient.contacts && patient.contacts.length > 0 ? (
            <div className="mt-4 space-y-3">
              {patient.contacts.map((contact, index) => {
                const related =
                  contact.relatedPatientId && typeof contact.relatedPatientId === "object"
                    ? contact.relatedPatientId
                    : null;
                return (
                  <div
                    key={contact._id ?? `${contact.contactName}-${index}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {related?.fullName || contact.contactName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {contact.relationshipToPatient || "Other"}
                          {related?.patientCode ? ` · ${related.patientCode}` : ""}
                        </p>
                      </div>
                      {contact.isPrimary ? (
                        <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-100">
                          Primary
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                      <p><span className="text-slate-400">Phone:</span> {contact.phoneNumber || related?.phoneNumber || "-"}</p>
                      <p><span className="text-slate-400">Reminders:</span> {contact.canReceiveReminders ? "Enabled" : "Off"}</p>
                      <p><span className="text-slate-400">Consent:</span> {contact.consentForReminders ? "Given" : "Not given"}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
              No linked contacts added.
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">Linked from other patients</h2>
          <p className="mt-1 text-sm text-slate-500">Patients who have linked this person as their contact/relative.</p>

          {patient.linkedPatients && patient.linkedPatients.length > 0 ? (
            <div className="mt-4 space-y-3">
              {patient.linkedPatients.map((item, index) => (
                <div
                  key={item.patient?._id ?? `${item.relationship ?? "rel"}-${index}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    {item.patient?.fullName || "Linked patient"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.relationship || "Relative"}
                    {item.patient?.patientCode ? ` · ${item.patient.patientCode}` : ""}
                  </p>
                  <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                    <p><span className="text-slate-400">Phone:</span> {item.patient?.phoneNumber || "-"}</p>
                    <p><span className="text-slate-400">Gender:</span> {item.patient?.gender || "-"}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
              No other patients have linked this record.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
