"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Bold,
  Check,
  MoreVertical,
  Palette,
  Pencil,
  Plus,
  Underline,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";

import {
  MAX_PRESCRIPTION_STRING_ITEMS,
  MAX_PRESCRIPTION_STRING_LENGTH,
} from "../prescriptions.form";
import { PrescriptionSectionCard } from "./prescription-section-card";
import {
  RICH_TEXT_COLOR_OPTIONS,
  RichTextContent,
} from "./rich-text-content";
import {
  RichTextInput,
  type RichTextFormat,
  type RichTextInputHandle,
} from "./rich-text-input";

type SimplePrescriptionSectionProps = {
  title: string;
  icon?: ReactNode;
  items: string[];
  draft: string;
  onDraftChange: (value: string) => void;
  onAddItem: (item: string) => void;
  onUpdateItem: (index: number, item: string) => void;
  onRemoveItem: (index: number) => void;
  onClose: () => void;
  richText?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
};

export function SimplePrescriptionSection({
  title,
  icon,
  items,
  draft,
  onDraftChange,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onClose,
  richText = false,
  disabled = false,
  placeholder,
  className,
}: SimplePrescriptionSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const richTextRef = useRef<RichTextInputHandle>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hasRichSelection, setHasRichSelection] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Ignore a stale edit index if the item list shrank (e.g. a row was removed).
  const activeEditingIndex =
    editingIndex !== null && editingIndex < items.length ? editingIndex : null;
  const isEditing = activeEditingIndex !== null;
  const hasDraft = draft.trim().length > 0;

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node | null;

      if (target && menuContainerRef.current?.contains(target)) {
        return;
      }

      setMenuOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const hasSelection = richText && hasRichSelection;

  function handleDraftChange(value: string) {
    onDraftChange(value);
    setError(null);
  }

  function focusDraft() {
    if (richText) {
      window.requestAnimationFrame(() => {
        richTextRef.current?.focus();
      });
    } else {
      inputRef.current?.focus();
    }
  }

  function handleSubmitDraft() {
    const trimmed = draft.trim();

    if (!trimmed) {
      return;
    }

    if (trimmed.length > MAX_PRESCRIPTION_STRING_LENGTH) {
      setError(
        `Each item cannot exceed ${MAX_PRESCRIPTION_STRING_LENGTH} characters.`,
      );
      return;
    }

    if (activeEditingIndex !== null) {
      onUpdateItem(activeEditingIndex, trimmed);
    } else {
      if (items.length >= MAX_PRESCRIPTION_STRING_ITEMS) {
        setError(
          `You can add up to ${MAX_PRESCRIPTION_STRING_ITEMS} items per section.`,
        );
        return;
      }

      onAddItem(trimmed);
    }

    onDraftChange("");
    setEditingIndex(null);
    setHasRichSelection(false);
    setError(null);
    setMenuOpen(false);
    focusDraft();
  }

  function handleStartEdit(index: number) {
    if (disabled) return;

    setEditingIndex(index);
    handleDraftChange(items[index] ?? "");
    setHasRichSelection(false);
    setMenuOpen(false);
    focusDraft();
  }

  function handleCancelEdit() {
    setEditingIndex(null);
    handleDraftChange("");
    setHasRichSelection(false);
    setError(null);
    focusDraft();
  }

  function handleRemove(index: number) {
    if (activeEditingIndex === index) {
      setEditingIndex(null);
      onDraftChange("");
      setHasRichSelection(false);
      setError(null);
    } else if (activeEditingIndex !== null && index < activeEditingIndex) {
      setEditingIndex(activeEditingIndex - 1);
    }

    onRemoveItem(index);
  }

  function handleFormat(format: RichTextFormat, color?: string) {
    richTextRef.current?.format(format, color);
    setMenuOpen(false);
  }

  const formattingMenu = richText && !disabled ? (
    <div ref={menuContainerRef} className="relative">
      <button
        type="button"
        aria-label={`Formatting options for ${title}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        title="Formatting options"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setMenuOpen((current) => !current)}
        className={cn(
          "rounded-md p-1.5 text-[#64748B] transition hover:bg-[#F4F7FD] hover:text-[#155EEF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30",
          menuOpen && "bg-[#F4F7FD] text-[#155EEF]",
        )}
      >
        <MoreVertical className="size-4" aria-hidden="true" />
      </button>

      {menuOpen ? (
        <div
          role="menu"
          aria-label={`${title} formatting`}
          className="absolute right-0 top-full z-30 mt-1 w-56 rounded-lg border border-[#E5E7EB] bg-white p-1.5 shadow-xl shadow-slate-900/10"
        >
          <p className="px-2 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#94A3B8]">
            Format selected text
          </p>

          <button
            type="button"
            role="menuitem"
            disabled={!hasSelection}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => handleFormat("bold")}
            className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] font-medium text-[#172B4D] transition hover:bg-[#F4F7FD] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="flex items-center gap-2">
              <Bold className="size-3.5" aria-hidden="true" />
              Bold
            </span>
            <span className="text-[10px] font-normal text-[#94A3B8]">
              Ctrl+B
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            disabled={!hasSelection}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => handleFormat("underline")}
            className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] font-medium text-[#172B4D] transition hover:bg-[#F4F7FD] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="flex items-center gap-2">
              <Underline className="size-3.5" aria-hidden="true" />
              Underline
            </span>
            <span className="text-[10px] font-normal text-[#94A3B8]">
              Ctrl+U
            </span>
          </button>

          <div className="my-1 border-t border-[#E5E7EB]" />

          <p className="flex items-center gap-1.5 px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#94A3B8]">
            <Palette className="size-3" aria-hidden="true" />
            Text colour
          </p>

          <div className="grid grid-cols-6 gap-1.5 px-2 pb-1">
            {RICH_TEXT_COLOR_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="menuitem"
                disabled={!hasSelection}
                aria-label={`Text colour ${option.label}`}
                title={option.label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleFormat("color", option.value)}
                className="flex size-6 items-center justify-center rounded-full border border-[#E5E7EB] transition hover:border-[#155EEF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span
                  aria-hidden="true"
                  className="size-3.5 rounded-full"
                  style={{ backgroundColor: option.value }}
                />
              </button>
            ))}
          </div>

          {!hasSelection ? (
            <p className="px-2 pb-1 pt-1 text-[11px] leading-4 text-[#64748B]">
              Select text in the field to format.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  ) : undefined;

  return (
    <PrescriptionSectionCard
      title={title}
      icon={icon}
      menu={formattingMenu}
      onClose={onClose}
      closeLabel={`Remove ${title} section`}
      className={className}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          {richText ? (
            <RichTextInput
              ref={richTextRef}
              value={draft}
              onChange={handleDraftChange}
              onAdd={handleSubmitDraft}
              onError={setError}
              onSelectionChange={setHasRichSelection}
              disabled={disabled}
              placeholder={placeholder}
              ariaLabel={isEditing ? `Update ${title} entry` : `Add ${title} entry`}
              maxLength={MAX_PRESCRIPTION_STRING_LENGTH}
            />
          ) : (
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(event) => handleDraftChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleSubmitDraft();
                }
              }}
              placeholder={placeholder}
              maxLength={MAX_PRESCRIPTION_STRING_LENGTH}
              disabled={disabled}
              autoComplete="off"
              aria-label={isEditing ? `Update ${title} entry` : `Add ${title} entry`}
              className={cn(
                "h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-[14px] text-[#172B4D] outline-none transition placeholder:text-[#94A3B8] focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/10 disabled:cursor-not-allowed disabled:bg-slate-50",
                isEditing && "border-[#155EEF] ring-2 ring-[#155EEF]/10",
              )}
            />
          )}
          {error ? (
            <p role="alert" className="mt-1.5 text-[12px] leading-4 text-rose-600">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isEditing ? (
            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={disabled}
              aria-label={`Cancel editing ${title} entry`}
              title="Cancel edit"
              className="inline-flex h-10 items-center justify-center rounded-[5px] border border-[#E5E7EB] bg-white px-3 text-[13px] font-medium text-[#64748B] transition hover:border-[#94A3B8] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleSubmitDraft}
            disabled={disabled || !hasDraft}
            className={cn(
              "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[5px] px-4 text-[13px] font-semibold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-60",
              hasDraft
                ? "bg-[#155EEF] shadow-sm shadow-[#155EEF]/30 hover:bg-[#004EEB] focus-visible:bg-[#004EEB]"
                : "bg-[#93C5FD] hover:bg-[#155EEF] focus-visible:bg-[#155EEF]",
            )}
          >
            {isEditing ? (
              <Check className="size-3.5" aria-hidden="true" />
            ) : (
              <Plus className="size-3.5" aria-hidden="true" />
            )}
            {isEditing ? "Update" : "Add"}
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="mt-3 text-[13px] italic text-[#64748B]">
          No items added yet.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item, index) => (
            <li
              key={`${index}-${item.slice(0, 24)}`}
              className={cn(
                "flex items-start justify-between gap-3 rounded-md border bg-[#F8FAFC] px-3 py-2",
                activeEditingIndex === index
                  ? "border-[#155EEF] bg-[#EEF4FF] ring-1 ring-[#155EEF]/20"
                  : "border-[#E5E7EB]",
              )}
            >
              <span className="min-w-0 flex-1 break-words text-[13.5px] leading-6 text-[#172B4D]">
                {richText ? <RichTextContent value={item} /> : item}
              </span>
              <div className="mt-0.5 flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => handleStartEdit(index)}
                  disabled={disabled}
                  aria-label={`Edit ${title} item ${index + 1}`}
                  title="Edit item"
                  aria-pressed={activeEditingIndex === index}
                  className={cn(
                    "rounded p-1 text-[#64748B] transition hover:bg-[#EEF4FF] hover:text-[#155EEF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-50",
                    activeEditingIndex === index && "bg-[#EEF4FF] text-[#155EEF]",
                  )}
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  disabled={disabled}
                  aria-label={`Remove ${title} item ${index + 1}`}
                  title="Remove item"
                  className="rounded p-1 text-[#94A3B8] transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PrescriptionSectionCard>
  );
}
