import type { PrescriptionPatientDetailsData } from "../prescriptions.form";

type PatientDetailsCardProps = {
  patient: PrescriptionPatientDetailsData;
  prescriptionDate: string;
};

function DetailField({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-[13px] font-medium text-[#536273]">{label}</p>
      <div className="mt-1.5 flex min-h-10 items-center rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2 text-[14px] font-medium text-[#172B4D]">
        <span className="break-words">{value.trim() || "—"}</span>
      </div>
    </div>
  );
}

export function PatientDetailsCard({
  patient,
  prescriptionDate,
}: PatientDetailsCardProps) {
  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-7">
      <h2 className="text-[24px] font-bold tracking-tight text-[#153E75] sm:text-[27px]">
        Patient Details
      </h2>
      <div className="mt-3 border-b border-[#E5E7EB]" />

      <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        <DetailField
          label="Full Name"
          value={patient.fullName}
          className="lg:col-span-2"
        />
        <DetailField label="Phone" value={patient.phoneNumber} />
        <DetailField label="Age" value={patient.age} />
        <DetailField label="Sex / Gender" value={patient.gender} />
        <DetailField label="Prescription Date" value={prescriptionDate} />
      </div>
    </section>
  );
}
