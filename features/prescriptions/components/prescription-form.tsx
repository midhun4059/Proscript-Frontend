"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";

import {
  createEmptyMedicineRow,
  createEmptyPrescriptionDrafts,
  createEmptyPrescriptionFormValues,
  createMedicineRowFromMedicine,
  getConsultationFeeOptions,
  MAX_PRESCRIPTION_MEDICINE_ROWS,
  PRESCRIPTION_SECTION_KEYS,
  PRESCRIPTION_SECTION_META,
  validatePrescriptionFormValues,
  type MedicineRowDraft,
  type MedicineTableSectionKey,
  type PrescriptionDrafts,
  type PrescriptionDoctorHeaderData,
  type PrescriptionFormValues,
  type PrescriptionPatientDetailsData,
  type PrescriptionSectionKey,
  type ResolvedMedicinePackage,
  type SelectedMedicineOption,
  type SimplePrescriptionSectionKey,
  type TableRowErrorState,
} from "../prescriptions.form";
import type { ConsultationFeeConfig } from "../prescriptions.types";
import { DoctorHeader } from "./doctor-header";
import { MedicineTable } from "./medicine-table";
import { PatientDetailsCard } from "./patient-details-card";
import { PrescriptionActionBar } from "./prescription-action-bar";
import { PrescriptionConsultationFee } from "./prescription-consultation-fee";
import { PrescriptionSectionIcon } from "./prescription-section-icon";
import { SimplePrescriptionSection } from "./simple-prescription-section";

type PrescriptionFormProps = {
  mode: "create" | "edit";
  doctor: PrescriptionDoctorHeaderData;
  patient: PrescriptionPatientDetailsData;
  consultationFeeConfig?: ConsultationFeeConfig | null;
  prescriptionDate: string;
  initialValues?: PrescriptionFormValues;
  submitting: boolean;
  disabled?: boolean;
  submitError?: string | null;
  onDirtyChange?: (dirty: boolean) => void;
  onSubmit: (values: PrescriptionFormValues) => Promise<void> | void;
  onCancel: () => void;
};

export function PrescriptionForm({
  mode,
  doctor,
  patient,
  consultationFeeConfig,
  prescriptionDate,
  initialValues,
  submitting,
  disabled = false,
  submitError,
  onDirtyChange,
  onSubmit,
  onCancel,
}: PrescriptionFormProps) {
  const [activeSections, setActiveSections] = useState<
    Set<PrescriptionSectionKey>
  >(() => new Set(PRESCRIPTION_SECTION_KEYS));
  const [values, setValues] = useState<PrescriptionFormValues>(
    () => initialValues ?? createEmptyPrescriptionFormValues(),
  );
  const consultationOptions = useMemo(
    () => getConsultationFeeOptions(consultationFeeConfig),
    [consultationFeeConfig],
  );
  const [drafts, setDrafts] = useState<PrescriptionDrafts>(
    createEmptyPrescriptionDrafts,
  );
  const [rowErrors, setRowErrors] = useState<TableRowErrorState>({
    medications: {},
    supplements: {},
  });
  const [pendingCloseKey, setPendingCloseKey] =
    useState<PrescriptionSectionKey | null>(null);
  const [showSectionPicker, setShowSectionPicker] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const sectionPickerRef = useRef<HTMLDivElement>(null);
  const submitLockRef = useRef(false);

  const baselineValues = useMemo(
    () => initialValues ?? createEmptyPrescriptionFormValues(),
    [initialValues],
  );
  const valuesDirty = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(baselineValues),
    [baselineValues, values],
  );
  const draftsDirty = Object.values(drafts).some(
    (value) => value.trim().length > 0,
  );
  const isDirty = valuesDirty || draftsDirty;
  const isLocked = submitting || disabled;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (!showSectionPicker) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node | null;

      if (target && sectionPickerRef.current?.contains(target)) {
        return;
      }

      setShowSectionPicker(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowSectionPicker(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showSectionPicker]);

  function hasSectionData(key: PrescriptionSectionKey): boolean {
    if (key === "medications" || key === "supplements") {
      return values[key].length > 0;
    }

    return values[key].length > 0 || drafts[key].trim().length > 0;
  }

  function clearSection(key: PrescriptionSectionKey) {
    if (key === "medications" || key === "supplements") {
      setValues((current) => ({ ...current, [key]: [] }));
      setRowErrors((current) => ({ ...current, [key]: {} }));
      return;
    }

    setValues((current) => ({ ...current, [key]: [] }));
    setDrafts((current) => ({ ...current, [key]: "" }));
  }

  function removeSection(key: PrescriptionSectionKey) {
    clearSection(key);
    setActiveSections((current) => {
      const next = new Set(current);
      next.delete(key);
      return next;
    });
    setPendingCloseKey(null);
    setLocalError(null);
  }

  function requestCloseSection(key: PrescriptionSectionKey) {
    if (hasSectionData(key)) {
      setPendingCloseKey(key);
      return;
    }

    removeSection(key);
  }

  function handleAddSection(key: PrescriptionSectionKey) {
    setActiveSections((current) => {
      if (current.has(key)) return current;

      const next = new Set(current);
      next.add(key);
      return next;
    });
    setShowSectionPicker(false);
  }

  function handleDraftChange(
    key: SimplePrescriptionSectionKey,
    value: string,
  ) {
    setDrafts((current) => ({ ...current, [key]: value }));
    setLocalError(null);
  }

  function handleAddItem(key: SimplePrescriptionSectionKey, item: string) {
    setValues((current) => ({ ...current, [key]: [...current[key], item] }));
    setLocalError(null);
  }

  function handleUpdateItem(
    key: SimplePrescriptionSectionKey,
    index: number,
    item: string,
  ) {
    setValues((current) => ({
      ...current,
      [key]: current[key].map((existing, itemIndex) =>
        itemIndex === index ? item : existing,
      ),
    }));
    setLocalError(null);
  }

  function handleRemoveItem(key: SimplePrescriptionSectionKey, index: number) {
    setValues((current) => ({
      ...current,
      [key]: current[key].filter((_, itemIndex) => itemIndex !== index),
    }));
    setLocalError(null);
  }

  function updateMedicineRows(
    section: MedicineTableSectionKey,
    updater: (rows: MedicineRowDraft[]) => MedicineRowDraft[],
  ) {
    setValues((current) => ({
      ...current,
      [section]: updater(current[section]),
    }));
    setLocalError(null);
  }

  function clearRowError(section: MedicineTableSectionKey, rowKey: string) {
    setRowErrors((current) => {
      if (!current[section][rowKey]) return current;

      const nextSection = { ...current[section] };
      delete nextSection[rowKey];

      return { ...current, [section]: nextSection };
    });
  }

  function handleConsultationTypeChange(value: PrescriptionFormValues["consultationType"]) {
    setValues((current) =>
      current.consultationType === value
        ? current
        : { ...current, consultationType: value },
    );
    setLocalError(null);
  }

  function handleAddRow(section: MedicineTableSectionKey) {
    updateMedicineRows(section, (rows) =>
      rows.length >= MAX_PRESCRIPTION_MEDICINE_ROWS
        ? rows
        : [...rows, createEmptyMedicineRow()],
    );
  }

  function handleSelectMedicine(
    section: MedicineTableSectionKey,
    rowKey: string,
    medicine: SelectedMedicineOption,
  ) {
    updateMedicineRows(section, (rows) =>
      rows.map((row) =>
        row.key === rowKey
          ? {
              ...row,
              medicineId: medicine._id,
              medicineName: medicine.medicineName?.trim() || "Medicine",
              medicineMeta: [
                medicine.medicineType?.trim(),
                medicine.route?.trim(),
              ]
                .filter(Boolean)
                .join(" · "),
            }
          : row,
      ),
    );
    clearRowError(section, rowKey);
  }

  function handleSelectPackage(
    section: MedicineTableSectionKey,
    rowKey: string,
    pkg: ResolvedMedicinePackage,
  ) {
    const newRows = pkg.medicines.map(createMedicineRowFromMedicine);

    if (newRows.length === 0) {
      return;
    }

    updateMedicineRows(section, (rows) => {
      const index = rows.findIndex((row) => row.key === rowKey);

      if (index === -1) {
        return [...rows, ...newRows].slice(0, MAX_PRESCRIPTION_MEDICINE_ROWS);
      }

      const target = rows[index];
      const isEmpty =
        !target.medicineId &&
        !target.doseAmount.trim() &&
        !target.doseUnit &&
        !target.frequency.trim() &&
        !target.durationDays.trim() &&
        !target.remarks.trim();
      const combined = isEmpty
        ? [...rows.slice(0, index), ...newRows, ...rows.slice(index + 1)]
        : [
            ...rows.slice(0, index + 1),
            ...newRows,
            ...rows.slice(index + 1),
          ];

      return combined.slice(0, MAX_PRESCRIPTION_MEDICINE_ROWS);
    });
    clearRowError(section, rowKey);
  }

  function handleChangeRow(
    section: MedicineTableSectionKey,
    rowKey: string,
    patch: Partial<MedicineRowDraft>,
  ) {
    updateMedicineRows(section, (rows) =>
      rows.map((row) => (row.key === rowKey ? { ...row, ...patch } : row)),
    );
    clearRowError(section, rowKey);
  }

  function handleRemoveRow(
    section: MedicineTableSectionKey,
    rowKey: string,
  ) {
    updateMedicineRows(section, (rows) =>
      rows.filter((row) => row.key !== rowKey),
    );
    clearRowError(section, rowKey);
  }

  async function handleSubmit() {
    if (isLocked || submitLockRef.current) {
      return;
    }

    const validation = validatePrescriptionFormValues(
      values,
      consultationOptions,
    );
    setRowErrors(validation.rowErrors);

    if (!validation.valid) {
      setLocalError(
        validation.message ?? "Please complete the prescription details.",
      );
      return;
    }

    setLocalError(null);
    submitLockRef.current = true;

    try {
      await onSubmit(values);
    } catch {
      // The parent view surfaces submission errors in the action bar.
    } finally {
      submitLockRef.current = false;
    }
  }

  const orderedActiveSections = PRESCRIPTION_SECTION_KEYS.filter((key) =>
    activeSections.has(key),
  );
  const availableSections = PRESCRIPTION_SECTION_KEYS.filter(
    (key) => !activeSections.has(key),
  );
  const formError = localError ?? submitError ?? null;
  const pendingLabel = pendingCloseKey
    ? PRESCRIPTION_SECTION_META[pendingCloseKey].label
    : "";
  const pendingDescription =
    pendingCloseKey === "medications" || pendingCloseKey === "supplements"
      ? `The ${pendingLabel} section contains medicine rows that have not been saved. Removing it will discard those rows from this prescription.`
      : `The ${pendingLabel} section contains entered information. Removing it will discard those entries from this prescription.`;

  return (
    <div className="space-y-4 lg:space-y-5">
      <DoctorHeader doctor={doctor} />
      <PatientDetailsCard
        patient={patient}
        prescriptionDate={prescriptionDate}
      />
      <PrescriptionConsultationFee
        options={consultationOptions}
        value={values.consultationType}
        disabled={isLocked}
        onChange={handleConsultationTypeChange}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
        {orderedActiveSections.map((key) => {
          const meta = PRESCRIPTION_SECTION_META[key];
          const fullWidthClass = meta.fullWidth ? "lg:col-span-2" : "";

          if (key === "medications" || key === "supplements") {
            return (
              <MedicineTable
                key={key}
                sectionKey={key}
                title={meta.label}
                rows={values[key]}
                errors={rowErrors[key]}
                disabled={isLocked}
                className={fullWidthClass}
                onAddRow={() => handleAddRow(key)}
                onSelectMedicine={(rowKey, medicine) =>
                  handleSelectMedicine(key, rowKey, medicine)
                }
                onSelectPackage={(rowKey, pkg) =>
                  handleSelectPackage(key, rowKey, pkg)
                }
                onChangeRow={(rowKey, patch) =>
                  handleChangeRow(key, rowKey, patch)
                }
                onRemoveRow={(rowKey) => handleRemoveRow(key, rowKey)}
                onClose={() => requestCloseSection(key)}
              />
            );
          }

          return (
            <SimplePrescriptionSection
              key={key}
              title={meta.label}
              icon={<PrescriptionSectionIcon sectionKey={key} />}
              items={values[key]}
              draft={drafts[key]}
              richText={meta.kind === "rich"}
              disabled={isLocked}
              placeholder={meta.placeholder}
              className={fullWidthClass}
              onDraftChange={(value) => handleDraftChange(key, value)}
              onAddItem={(item) => handleAddItem(key, item)}
              onUpdateItem={(index, item) => handleUpdateItem(key, index, item)}
              onRemoveItem={(index) => handleRemoveItem(key, index)}
              onClose={() => requestCloseSection(key)}
            />
          );
        })}

        <div ref={sectionPickerRef} className="relative lg:col-span-2">
          <button
            type="button"
            onClick={() => setShowSectionPicker((current) => !current)}
            disabled={isLocked}
            aria-expanded={showSectionPicker}
            aria-haspopup="menu"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#93B4F5] bg-[#F8FAFF] px-4 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#155EEF] transition hover:border-[#155EEF] hover:bg-[#EEF4FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add New Section
          </button>

          {showSectionPicker ? (
            <div
              role="menu"
              aria-label="Available prescription sections"
              className="absolute bottom-full left-0 z-30 mb-2 w-full rounded-xl border border-[#E5E7EB] bg-white p-2 shadow-xl shadow-slate-900/10 sm:left-1/2 sm:w-[420px] sm:-translate-x-1/2"
            >
              {availableSections.length > 0 ? (
                <>
                  <p className="px-2 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#94A3B8]">
                    Available sections
                  </p>
                  <div className="grid max-h-64 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
                    {availableSections.map((key) => (
                      <button
                        key={key}
                        type="button"
                        role="menuitem"
                        onClick={() => handleAddSection(key)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-[#172B4D] transition hover:bg-[#F4F7FD] hover:text-[#155EEF] focus-visible:bg-[#F4F7FD] focus-visible:outline-none"
                      >
                        <PrescriptionSectionIcon sectionKey={key} />
                        {PRESCRIPTION_SECTION_META[key].label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="px-2.5 py-2 text-[13px] text-[#64748B]">
                  All sections are already added.
                </p>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <PrescriptionActionBar
        mode={mode}
        submitting={submitting}
        disabled={disabled}
        error={formError}
        onCancel={onCancel}
        onSubmit={() => void handleSubmit()}
      />

      <ConfirmDialog
        open={pendingCloseKey !== null}
        title={pendingCloseKey ? `Remove ${pendingLabel}?` : "Remove section?"}
        description={pendingCloseKey ? pendingDescription : ""}
        confirmLabel="Remove section"
        cancelLabel="Keep section"
        tone="danger"
        onConfirm={() => {
          if (pendingCloseKey) {
            removeSection(pendingCloseKey);
          }
        }}
        onClose={() => setPendingCloseKey(null)}
      />
    </div>
  );
}
