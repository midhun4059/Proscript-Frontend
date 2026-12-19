import Link from "next/link";
import type { Route } from "next";
import {
  Building2,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  Link2,
  Pencil,
  Power,
  Stethoscope,
  Unlink,
} from "lucide-react";

import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils/cn";

import type { Doctor } from "../doctors.types";
import {
  buildWeeklyScheduleGroups,
  formatConsultationFee,
  getDoctorPublicId,
  getDoctorRoomLabel,
  getDoctorUserName,
  hasDoctorSignature,
  isDoctorProfileLinked,
} from "../doctors.utils";

type DoctorCardProps = {
  doctor: Doctor;
  canViewDetail: boolean;
  canEdit: boolean;
  canManageStatus: boolean;
  onToggleStatus: (doctor: Doctor) => void;
};

const actionButtonClassName =
  "inline-flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900";

const metaRowClassName =
  "flex items-center gap-1.5 text-[11px] leading-4 text-slate-500";

export function DoctorCard({
  doctor,
  canViewDetail,
  canEdit,
  canManageStatus,
  onToggleStatus,
}: DoctorCardProps) {
  const publicId = getDoctorPublicId(doctor);
  const name = getDoctorUserName(doctor);
  const specialization = doctor.specialization?.trim() || "Specialization not set";
  const registrationNumber = doctor.registrationNumber?.trim() || "Not provided";
  const fee = doctor.consultationFee ?? null;
  const regularFee = formatConsultationFee(fee?.normalFee);
  const specialFee = formatConsultationFee(fee?.specialFee);
  const showSpecialFee = fee?.isSpecialFeeEnabled === true;
  const scheduleGroups = buildWeeklyScheduleGroups(doctor.weeklyAvailability);
  const roomLabel = getDoctorRoomLabel(doctor);
  const linked = isDoctorProfileLinked(doctor);
  const signatureAvailable = hasDoctorSignature(doctor);

  return (
    <article
      aria-label={`${name} practitioner card`}
      className="group flex h-full min-w-0 flex-col gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:border-slate-300 hover:shadow-md focus-within:border-blue-300 focus-within:shadow-md motion-reduce:transition-none sm:p-5"
    >
      {/* Identity */}
      <header className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100"
        >
          <Stethoscope className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            title={name}
            className="truncate text-[15px] font-bold leading-5 tracking-tight text-slate-900"
          >
            {name}
          </h2>
          <p
            title={specialization}
            className="mt-0.5 truncate text-xs font-medium text-blue-600"
          >
            {specialization}
          </p>
          <span
            title={`Lic Ref: Reg No: ${registrationNumber}`}
            className="mt-2 inline-flex max-w-full items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium leading-4 text-slate-600"
          >
            <span className="truncate">Lic Ref: Reg No: {registrationNumber}</span>
          </span>
        </div>
      </header>

      {/* Consultation fees */}
      <section
        aria-label="Consultation fees"
        className="rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3"
      >
        <dl className="space-y-2 text-xs">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Normal consult</dt>
            <dd className="font-semibold text-slate-900">{regularFee}</dd>
          </div>
          {showSpecialFee ? (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Special consult</dt>
              <dd className="font-semibold text-blue-600">{specialFee}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      {/* Weekly OPD timetable */}
      <section
        aria-label="Weekly OPD timetable"
        className="flex-1 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3"
      >
        <h3 className="flex items-center gap-1.5 text-[10px] font-semibold uppercase leading-4 tracking-[0.14em] text-slate-500">
          <Clock className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          Weekly OPD timetable
        </h3>
        {scheduleGroups.length === 0 ? (
          <p className="mt-2 text-xs leading-5 text-slate-500">
            No OPD schedule configured
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {scheduleGroups.map((group, index) => (
              <li
                key={`${group.daysLabel}-${group.timeLabel}-${index}`}
                className="flex items-center justify-between gap-2 text-xs leading-4"
              >
                <span
                  title={group.daysLabel}
                  className="min-w-0 truncate font-medium text-slate-700"
                >
                  {group.daysLabel}
                </span>
                <span className="shrink-0 whitespace-nowrap text-slate-500">
                  {group.timeLabel}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Profile info and actions */}
      <footer className="mt-auto border-t border-slate-100 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <p
              title={roomLabel}
              className="flex items-center gap-1.5 text-xs font-semibold leading-4 text-slate-700"
            >
              <Building2
                className="size-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span className="truncate">{roomLabel}</span>
            </p>
            <p title={linked ? "Linked Profile" : "Unlinked Profile"} className={metaRowClassName}>
              {linked ? (
                <Link2 className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              ) : (
                <Unlink className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              )}
              <span className="truncate">{linked ? "Linked Profile" : "Unlinked Profile"}</span>
            </p>
            <p
              title={signatureAvailable ? "Signature uploaded" : "No signature file"}
              className={metaRowClassName}
            >
              {signatureAvailable ? (
                <FileCheck2
                  className="size-3.5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
              ) : (
                <FileText
                  className="size-3.5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
              )}
              <span className="truncate">
                {signatureAvailable ? "Signature uploaded" : "No signature file"}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-2">
            {canViewDetail || canEdit || canManageStatus ? (
              <div className="flex items-center gap-1.5">
                {canViewDetail ? (
                  <Link
                    href={`/doctors/${publicId}` as Route}
                    aria-label={`View ${name}`}
                    title="View doctor"
                    className={cn(actionButtonClassName, "hover:text-blue-600")}
                  >
                    <Eye className="size-4" aria-hidden="true" />
                  </Link>
                ) : null}
                {canEdit ? (
                  <Link
                    href={`/doctors/${publicId}/edit` as Route}
                    aria-label={`Edit ${name}`}
                    title="Edit doctor"
                    className={cn(actionButtonClassName, "hover:text-blue-600")}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Link>
                ) : null}
                {canManageStatus ? (
                  <button
                    type="button"
                    onClick={() => onToggleStatus(doctor)}
                    aria-label={`${doctor.isActive ? "Deactivate" : "Activate"} ${name}`}
                    title={doctor.isActive ? "Deactivate doctor" : "Activate doctor"}
                    className={cn(
                      actionButtonClassName,
                      doctor.isActive
                        ? "hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        : "hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700",
                    )}
                  >
                    <Power className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}

            <StatusBadge
              active={doctor.isActive}
              inactiveTone="neutral"
              className="uppercase tracking-[0.08em]"
            />
          </div>
        </div>
      </footer>
    </article>
  );
}

export function DoctorCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="size-11 shrink-0 animate-pulse rounded-xl bg-slate-100" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
        </div>
      </div>

      <div className="space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3">
        <div className="h-3 w-full animate-pulse rounded bg-slate-200/70" />
        <div className="h-3 w-full animate-pulse rounded bg-slate-200/70" />
      </div>

      <div className="flex-1 space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3">
        <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200/70" />
        <div className="h-3 w-full animate-pulse rounded bg-slate-200/70" />
      </div>

      <div className="border-t border-slate-100 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex gap-1.5">
              <div className="size-8 animate-pulse rounded-lg bg-slate-100" />
              <div className="size-8 animate-pulse rounded-lg bg-slate-100" />
              <div className="size-8 animate-pulse rounded-lg bg-slate-100" />
            </div>
            <div className="h-5 w-16 animate-pulse rounded-full bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
