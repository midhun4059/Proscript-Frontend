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
  Pencil,
  Phone,
  Stethoscope,
  UserRound,
  Wallet,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { formatDateTime, getInitials } from "@/lib/utils/format";

import { getDoctorById } from "../doctors.api";
import { WEEK_DAY_LABELS } from "../doctors.constants";
import type { Doctor } from "../doctors.types";
import {
  getDoctorPublicId,
  getDoctorUserEmail,
  getDoctorUserName,
  getDoctorUserRoleName,
  formatInr,
  formatTimeLabel,
  sortWeeklyAvailability,
} from "../doctors.utils";

type DoctorDetailViewProps = {
  doctorId: string;
};

export function DoctorDetailView({ doctorId }: DoctorDetailViewProps) {
  const canViewDetail = useHasComponentPermission("doctor_management", "doctor_view");
  const canEdit = useHasComponentPermission("doctor_management", "doctor_edit");

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!canViewDetail) {
      return;
    }

    let cancelled = false;

    void getDoctorById(doctorId)
      .then((value) => {
        if (cancelled) return;
        setDoctor(value);
        setError(null);
        setStatus("ready");
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setDoctor(null);
        setError(getApiErrorMessage(reason));
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [doctorId, canViewDetail, reloadKey]);

  function retry() {
    setStatus("loading");
    setError(null);
    setReloadKey((key) => key + 1);
  }

  if (!canViewDetail) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Doctor management" title="Doctor details" description="Review the doctor profile." />
        <AccessDeniedCard
          title="Doctor details are not enabled for your role"
          description="Your role does not include the view-doctor component permission."
          backHref="/doctors"
          backLabel="Back to doctors"
        />
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
        <LoaderCircle className="size-5 animate-spin text-teal-600" />
        Loading doctor...
      </div>
    );
  }

  if (status === "error" || !doctor) {
    return (
      <div className="space-y-5">
        <Link
          href={"/doctors" as Route}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Back to doctors
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">{error ?? "This doctor could not be loaded."}</div>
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

  const publicId = getDoctorPublicId(doctor);
  const name = getDoctorUserName(doctor);
  const fee = doctor.consultationFee ?? null;
  const availability = sortWeeklyAvailability(doctor.weeklyAvailability ?? []);

  return (
    <div className="space-y-6">
      <Link
        href={"/doctors" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to doctors
      </Link>

      <PageHeader
        eyebrow="Doctor management"
        title={name}
        description="Review the doctor profile and linked user account."
        actions={
          canEdit ? (
            <Link
              href={`/doctors/${publicId}/edit` as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Pencil className="size-4" />
              Edit doctor
            </Link>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
          {getInitials(name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{doctor.registrationNumber}</p>
          <p className="truncate text-xs text-slate-500">{doctor.specialization}</p>
        </div>
        <StatusBadge active={doctor.isActive} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">Doctor details</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Full name</dt>
                <dd className="truncate font-medium text-slate-800">{name}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Email</dt>
                <dd className="truncate font-medium text-slate-800">{getDoctorUserEmail(doctor) || "-"}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Stethoscope className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Registration number</dt>
                <dd className="font-mono text-xs font-semibold text-slate-800">{doctor.registrationNumber}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Stethoscope className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Qualification</dt>
                <dd className="font-medium text-slate-800">{doctor.qualification || "-"}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Stethoscope className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Specialization</dt>
                <dd className="font-medium text-slate-800">{doctor.specialization || "-"}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Phone</dt>
                <dd className="truncate font-medium text-slate-800">{doctor.phoneNumber || "-"}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Wallet className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Normal consultation fee</dt>
                <dd className="font-medium text-slate-800">{formatInr(fee?.normalFee ?? 0)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Wallet className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Special consultation fee</dt>
                <dd className="font-medium text-slate-800">
                  {fee?.isSpecialFeeEnabled
                    ? formatInr(fee.specialFee ?? 0)
                    : "Not enabled"}
                </dd>
              </div>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-950">Account & record</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Role</dt>
                <dd className="truncate font-medium text-slate-800">{getDoctorUserRoleName(doctor)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Created</dt>
                <dd className="truncate font-medium text-slate-800">{formatDateTime(doctor.createdAt)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-400">Last updated</dt>
                <dd className="truncate font-medium text-slate-800">{formatDateTime(doctor.updatedAt)}</dd>
              </div>
            </div>
            {doctor.signatureUrl ? (
              <div className="flex items-start gap-3">
                <Stethoscope className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-400">Signature URL</dt>
                  <dd className="break-all font-medium text-slate-800">{doctor.signatureUrl}</dd>
                </div>
              </div>
            ) : null}
          </dl>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-950">Weekly OPD availability</h2>
        </div>
        {availability.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No OPD days configured.</p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {availability.map((entry) => (
              <li
                key={entry.day}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm"
              >
                <span className="font-medium text-slate-800">{WEEK_DAY_LABELS[entry.day] ?? entry.day}</span>
                <span className="text-xs font-medium text-slate-500">
                  {formatTimeLabel(entry.startTime)} – {formatTimeLabel(entry.endTime)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
