"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LoaderCircle, Package, Pill, Search } from "lucide-react";

import { getApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { getMedicinesList } from "@/features/medicines/medicines.api";
import {
  getPackageById,
  getPackagesList,
} from "@/features/packages/packages.api";
import type {
  MedicinePackage,
  PackageMedicineRef,
} from "@/features/packages/packages.types";

import type {
  ResolvedMedicinePackage,
  SelectedMedicineOption,
} from "../prescriptions.form";

type MedicineSearchDropdownProps = {
  medicineId: string;
  medicineName: string;
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  onSelectMedicine: (medicine: SelectedMedicineOption) => void;
  onSelectPackage: (pkg: ResolvedMedicinePackage) => void;
};

type DropdownPosition = {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
};

const DROPDOWN_MARGIN = 8;
const DROPDOWN_DESIRED_MAX_HEIGHT = 330;

function computeDropdownPosition(input: HTMLInputElement): DropdownPosition {
  const rect = input.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const maxAvailableWidth = Math.max(220, viewportWidth - DROPDOWN_MARGIN * 2);
  const width = Math.min(
    Math.max(rect.width, 320),
    420,
    maxAvailableWidth,
  );
  let left = rect.left;

  if (left + width > viewportWidth - DROPDOWN_MARGIN) {
    left = viewportWidth - width - DROPDOWN_MARGIN;
  }

  if (left < DROPDOWN_MARGIN) {
    left = DROPDOWN_MARGIN;
  }

  const spaceBelow = viewportHeight - rect.bottom - DROPDOWN_MARGIN * 2;
  const spaceAbove = rect.top - DROPDOWN_MARGIN * 2;

  if (spaceBelow < 220 && spaceAbove > spaceBelow) {
    return {
      left,
      width,
      bottom: viewportHeight - rect.top + 4,
      maxHeight: Math.max(160, Math.min(DROPDOWN_DESIRED_MAX_HEIGHT, spaceAbove)),
    };
  }

  return {
    left,
    width,
    top: rect.bottom + 4,
    maxHeight: Math.max(160, Math.min(DROPDOWN_DESIRED_MAX_HEIGHT, spaceBelow)),
  };
}

function isPopulatedPackageMedicine(
  value: PackageMedicineRef | string,
): value is PackageMedicineRef {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof value._id === "string"
  );
}

function resolvePackageMedicines(
  pkg: MedicinePackage,
): SelectedMedicineOption[] | null {
  const entries = Array.isArray(pkg.medicineIds) ? pkg.medicineIds : [];

  if (entries.length === 0) {
    return [];
  }

  const resolved: SelectedMedicineOption[] = [];

  for (const entry of entries) {
    if (!isPopulatedPackageMedicine(entry)) {
      return null;
    }

    if (entry.isActive === false) {
      continue;
    }

    resolved.push({
      _id: entry._id,
      medicineName: entry.medicineName,
      medicineType: entry.medicineType,
      route: entry.route,
    });
  }

  return resolved;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();

  if (!trimmed) {
    return <>{text}</>;
  }

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "ig"));

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark
            key={`${index}-${part}`}
            className="rounded bg-amber-100 px-0.5 text-inherit"
          >
            {part}
          </mark>
        ) : (
          <span key={`${index}-${part}`}>{part}</span>
        ),
      )}
    </>
  );
}

export function MedicineSearchDropdown({
  medicineId,
  medicineName,
  disabled = false,
  invalid = false,
  placeholder = "Search medicine or package",
  ariaLabel = "Search medicine or package",
  onSelectMedicine,
  onSelectPackage,
}: MedicineSearchDropdownProps) {
  const listboxId = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [medicines, setMedicines] = useState<SelectedMedicineOption[]>([]);
  const [packages, setPackages] = useState<MedicinePackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolvingPackageId, setResolvingPackageId] = useState<string | null>(
    null,
  );
  const [position, setPosition] = useState<DropdownPosition | null>(null);

  const fetchResults = useCallback(async (searchValue: string) => {
    const requestId = ++requestIdRef.current;
    const trimmed = searchValue.trim();

    setLoading(true);
    setError(null);

    try {
      const [medicinesResult, packagesResult] = await Promise.all([
        getMedicinesList({
          page: 1,
          limit: 10,
          search: trimmed || undefined,
          isActive: true,
        }),
        getPackagesList({
          page: 1,
          limit: 4,
          search: trimmed || undefined,
          isActive: true,
        }),
      ]);

      if (requestId !== requestIdRef.current) return;

      setMedicines(
        (medicinesResult.medicines ?? []).map((medicine) => ({
          _id: medicine._id,
          medicineName: medicine.medicineName,
          medicineType: medicine.medicineType,
          route: medicine.route,
        })),
      );
      setPackages(packagesResult.packages ?? []);
      setLoaded(true);
    } catch (reason) {
      if (requestId !== requestIdRef.current) return;

      setMedicines([]);
      setPackages([]);
      setError(getApiErrorMessage(reason));
      setLoaded(true);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const closeDropdown = useCallback(() => {
    requestIdRef.current += 1;
    setOpen(false);
    setQuery("");
    setPosition(null);
    setResolvingPackageId(null);
    setLoading(false);
  }, []);

  function openDropdown() {
    if (disabled || open) return;

    const input = inputRef.current;

    if (input) {
      setPosition(computeDropdownPosition(input));
    }

    setQuery("");
    setError(null);
    setLoaded(false);
    setLoading(true);
    setOpen(true);
  }

  // Load the default results immediately on open and debounce typed searches.
  useEffect(() => {
    if (!open) return;

    const delay = query.trim() === "" ? 0 : 300;
    const timer = window.setTimeout(() => {
      void fetchResults(query);
    }, delay);

    return () => {
      window.clearTimeout(timer);
      requestIdRef.current += 1;
    };
  }, [fetchResults, open, query]);

  // Keep the fixed-position dropdown aligned while the page scrolls or resizes.
  useEffect(() => {
    if (!open) return;

    function updatePosition() {
      const input = inputRef.current;
      if (!input) return;

      setPosition(computeDropdownPosition(input));
    }

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node | null;

      if (!target) return;
      if (anchorRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;

      closeDropdown();
    }

    document.addEventListener("pointerdown", handlePointerDown, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [closeDropdown, open]);

  function handleInputChange(value: string) {
    if (!open) {
      openDropdown();
    }

    setQuery(value);
  }

  function handleSelectMedicine(medicine: SelectedMedicineOption) {
    onSelectMedicine(medicine);
    closeDropdown();
  }

  async function handleSelectPackage(pkg: MedicinePackage) {
    if (resolvingPackageId) return;

    setResolvingPackageId(pkg._id);
    setError(null);

    try {
      let source = pkg;
      let resolvedMedicines = resolvePackageMedicines(source);

      if (resolvedMedicines === null) {
        source = await getPackageById(pkg._id);
        resolvedMedicines = resolvePackageMedicines(source) ?? [];
      }

      if (resolvedMedicines.length === 0) {
        setError("This package has no active medicines to add.");
        return;
      }

      onSelectPackage({
        packageId: source._id,
        packageName: source.packageName,
        medicines: resolvedMedicines,
      });
      closeDropdown();
    } catch (reason) {
      setError(getApiErrorMessage(reason));
    } finally {
      setResolvingPackageId(null);
    }
  }

  const hasResults = medicines.length > 0 || packages.length > 0;
  const showEmpty =
    !loading && !error && loaded && !hasResults;

  return (
    <div ref={anchorRef} className="relative w-full">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]"
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-label={ariaLabel}
          autoComplete="off"
          disabled={disabled}
          value={open ? query : medicineName}
          placeholder={
            open
              ? loading
                ? "Searching..."
                : "Search medicine or package..."
              : placeholder
          }
          onFocus={openDropdown}
          onClick={() => {
            if (!open) openDropdown();
          }}
          onChange={(event) => handleInputChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              closeDropdown();
            }

            if (event.key === "Tab") {
              closeDropdown();
            }
          }}
          className={cn(
            "h-9 w-full rounded-[5px] border bg-white pl-8 pr-2.5 text-[13px] text-[#172B4D] outline-none transition placeholder:text-[#94A3B8] focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/10 disabled:cursor-not-allowed disabled:bg-slate-50",
            invalid ? "border-rose-400" : "border-[#E5E7EB]",
            open && !invalid && "border-[#155EEF]",
          )}
        />
      </div>

      {open && position && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={dropdownRef}
              id={listboxId}
              role="listbox"
              aria-label="Medicine and package results"
              style={{
                position: "fixed",
                left: position.left,
                width: position.width,
                top: position.top,
                bottom: position.bottom,
                maxHeight: position.maxHeight,
                zIndex: 90,
              }}
              className="flex flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-xl shadow-slate-900/15"
            >
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
                {loading ? (
                  <div className="flex items-center gap-2 px-2.5 py-2 text-[11px] text-[#64748B]">
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-3.5 animate-spin text-[#155EEF]"
                    />
                    Searching medicines and packages...
                  </div>
                ) : null}

                {error ? (
                  <div className="flex flex-col items-start gap-1.5 px-2.5 py-3 text-[12px] leading-5 text-rose-600">
                    <span>{error}</span>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => void fetchResults(query)}
                      className="rounded-md border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      Try again
                    </button>
                  </div>
                ) : null}

                {showEmpty ? (
                  <p className="px-2.5 py-4 text-center text-[12px] text-[#64748B]">
                    No medicines or packages found
                    {query.trim() ? ` for “${query.trim()}”.` : "."}
                  </p>
                ) : null}

                {medicines.length > 0 ? (
                  <div>
                    <p className="px-2 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#94A3B8]">
                      Medicines
                    </p>
                    {medicines.map((medicine) => {
                      const meta = [medicine.medicineType, medicine.route]
                        .map((value) => value?.trim())
                        .filter(Boolean)
                        .join(" · ");

                      return (
                        <button
                          key={medicine._id}
                          type="button"
                          role="option"
                          aria-selected={medicineId === medicine._id}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => handleSelectMedicine(medicine)}
                          className={cn(
                            "flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition hover:bg-[#F4F7FD] focus-visible:bg-[#F4F7FD] focus-visible:outline-none",
                            medicineId === medicine._id && "bg-[#F4F7FD]",
                          )}
                        >
                          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-sky-50 text-[#155EEF]">
                            <Pill className="size-3.5" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-[#172B4D]">
                              <HighlightMatch
                                text={medicine.medicineName?.trim() || "Medicine"}
                                query={query}
                              />
                            </span>
                            {meta ? (
                              <span className="mt-0.5 block truncate text-[11px] text-[#64748B]">
                                {meta}
                              </span>
                            ) : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {packages.length > 0 ? (
                  <div className={medicines.length > 0 ? "mt-1 border-t border-[#F1F5F9] pt-1" : ""}>
                    <p className="px-2 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#94A3B8]">
                      Packages
                    </p>
                    {packages.map((pkg) => {
                      const count = pkg.medicineIds?.length ?? 0;
                      const meta =
                        pkg.description?.trim() ||
                        `${count} medicine${count === 1 ? "" : "s"}`;
                      const isResolving = resolvingPackageId === pkg._id;

                      return (
                        <button
                          key={pkg._id}
                          type="button"
                          role="option"
                          aria-selected={false}
                          disabled={resolvingPackageId !== null}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => void handleSelectPackage(pkg)}
                          className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition hover:bg-[#F4F7FD] focus-visible:bg-[#F4F7FD] focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
                        >
                          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-600">
                            {isResolving ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-3.5 animate-spin"
                              />
                            ) : (
                              <Package className="size-3.5" aria-hidden="true" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-[13px] font-medium text-[#172B4D]">
                                <HighlightMatch
                                  text={pkg.packageName?.trim() || "Package"}
                                  query={query}
                                />
                              </span>
                              <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-700">
                                Package
                              </span>
                            </span>
                            {meta ? (
                              <span className="mt-0.5 block truncate text-[11px] text-[#64748B]">
                                {meta}
                              </span>
                            ) : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
