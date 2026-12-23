import type { PrescriptionDoctorHeaderData } from "../prescriptions.form";

type DoctorHeaderProps = {
  doctor: PrescriptionDoctorHeaderData;
};

export function DoctorHeader({ doctor }: DoctorHeaderProps) {
  const fullName = doctor.fullName.trim() || "Doctor";
  const credentials = [doctor.qualification, doctor.specialization]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(" • ");
  const contactLines = [
    doctor.roomNumber ? `Room: ${doctor.roomNumber}` : null,
    doctor.phoneNumber ? `Contact: ${doctor.phoneNumber}` : null,
    doctor.email || null,
  ].filter((line): line is string => Boolean(line));

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-6 shadow-sm shadow-slate-900/[0.03] sm:px-8 sm:py-7">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-[30px] font-bold leading-none tracking-tight sm:text-[38px] lg:text-[42px]">
            <span className="text-[#153E75]">ProScript</span>{" "}
            <span className="text-[#155EEF]">MD</span>
          </p>
          <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#64748B] sm:text-[14px] sm:tracking-[2.2px] lg:text-[18px] lg:tracking-[2.8px]">
            Medical Management System
          </p>

          <h1 className="mt-5 break-words text-[24px] font-bold uppercase leading-tight tracking-tight text-[#153E75] sm:text-[30px] lg:text-[34px]">
            {fullName}
          </h1>

          {credentials ? (
            <p className="mt-2 text-[15px] font-semibold leading-6 text-[#153E75] sm:text-[17px] lg:text-[19px]">
              {credentials}
            </p>
          ) : null}

          {doctor.registrationNumber ? (
            <p className="mt-1.5 text-[14px] font-medium leading-6 text-[#536273] sm:text-[15px] lg:text-[16px]">
              Reg. No. {doctor.registrationNumber}
            </p>
          ) : null}
        </div>

        {contactLines.length > 0 ? (
          <div className="shrink-0 space-y-1 text-left text-[14px] leading-6 text-[#536273] sm:text-[15px] lg:max-w-xs lg:text-right lg:text-[16px]">
            {contactLines.map((line) => (
              <p key={line} className="break-words">
                {line}
              </p>
            ))}
          </div>
        ) : null}
      </div>

      <div
        aria-hidden="true"
        className="mt-6 h-[3px] w-full rounded-full bg-[#153E75]"
      />
    </section>
  );
}
