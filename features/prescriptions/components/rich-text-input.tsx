"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";

import { cn } from "@/lib/utils/cn";

import {
  buildRichTextDom,
  escapeRichTextText,
  normalizeRichTextColor,
} from "./rich-text-content";

export type RichTextFormat = "bold" | "underline" | "color";

export type RichTextInputHandle = {
  format: (format: RichTextFormat, color?: string) => void;
  focus: () => void;
};

type RichTextInputProps = {
  value: string;
  onChange: (value: string) => void;
  onAdd?: () => void;
  onError?: (message: string) => void;
  onSelectionChange?: (hasSelection: boolean) => void;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  maxLength?: number;
};

type ActiveFormat = {
  bold: boolean;
  underline: boolean;
  color?: string;
};

type SerializeContext = {
  endedWithSpace: boolean;
  hasVisibleText: boolean;
};

const BLOCK_TAGS = new Set(["div", "p", "li", "tr"]);

function appendSerializedText(
  piece: string,
  context: SerializeContext,
): string {
  let normalized = piece.replace(/\u00A0/g, " ").replace(/\s+/g, " ");

  if (!normalized) {
    return "";
  }

  if (context.endedWithSpace) {
    normalized = normalized.replace(/^ +/, "");
  }

  if (!normalized) {
    return "";
  }

  context.endedWithSpace = normalized.endsWith(" ");

  if (normalized.trim().length > 0) {
    context.hasVisibleText = true;
  }

  return escapeRichTextText(normalized);
}

function resolveActiveFormat(
  element: HTMLElement,
  tag: string,
  active: ActiveFormat,
): ActiveFormat {
  let bold = active.bold;
  let underline = active.underline;
  let color = active.color;

  if (tag === "b" || tag === "strong") {
    bold = true;
  }

  if (tag === "u" || tag === "ins") {
    underline = true;
  }

  const style = element.style;
  const weight = (style.fontWeight || "").trim().toLowerCase();

  if (
    weight === "bold" ||
    weight === "bolder" ||
    (/^\d+$/.test(weight) && Number(weight) >= 600)
  ) {
    bold = true;
  }

  const decoration = `${style.textDecorationLine} ${style.textDecoration}`.toLowerCase();

  if (decoration.includes("underline")) {
    underline = true;
  }

  const rawColor =
    tag === "font"
      ? element.getAttribute("color") || style.color
      : style.color;

  if (rawColor) {
    const normalized = normalizeRichTextColor(rawColor);

    if (normalized) {
      color = normalized;
    }
  }

  return { bold, underline, color };
}

function wrapWithFormatting(
  inner: string,
  active: ActiveFormat,
  next: ActiveFormat,
): string {
  let output = inner;

  if (next.color && next.color !== active.color) {
    output = `<span style="color:${next.color}">${output}</span>`;
  }

  if (next.underline && !active.underline) {
    output = `<u>${output}</u>`;
  }

  if (next.bold && !active.bold) {
    output = `<b>${output}</b>`;
  }

  return output;
}

function serializeChildren(
  node: Node,
  active: ActiveFormat,
  context: SerializeContext,
): string {
  let output = "";

  node.childNodes.forEach((child) => {
    output += serializeNode(child, active, context);
  });

  return output;
}

function serializeNode(
  node: Node,
  active: ActiveFormat,
  context: SerializeContext,
): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return appendSerializedText(node.nodeValue ?? "", context);
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return "";
  }

  const element = node as HTMLElement;
  const tag = element.tagName.toLowerCase();

  if (tag === "script" || tag === "style" || tag === "noscript") {
    return "";
  }

  if (tag === "br") {
    return appendSerializedText(" ", context);
  }

  const isBlock = BLOCK_TAGS.has(tag);
  let output = "";

  if (isBlock) {
    output += appendSerializedText(" ", context);
  }

  const nextActive = resolveActiveFormat(element, tag, active);
  output += serializeChildren(element, nextActive, context);

  if (isBlock) {
    output += appendSerializedText(" ", context);
  }

  if (!output) {
    return "";
  }

  return wrapWithFormatting(output, active, nextActive);
}

/**
 * Converts the contentEditable DOM into the safe tag subset stored by the
 * backend (`<b>`, `<u>`, `<span style="color:...">`). Browser-generated markup
 * such as `<div>`, `<br>`, `<font>` or styled spans is normalized here.
 */
function serializeEditor(root: HTMLElement): string {
  const context: SerializeContext = {
    endedWithSpace: true,
    hasVisibleText: false,
  };
  const serialized = serializeChildren(
    root,
    { bold: false, underline: false },
    context,
  );

  if (!context.hasVisibleText) {
    return "";
  }

  return serialized.trimEnd();
}

function getRangeInsideEditor(editor: HTMLElement): Range | null {
  const selection = window.getSelection();

  if (!selection || selection.rangeCount === 0) {
    return null;
  }

  const range = selection.getRangeAt(0);

  if (!editor.contains(range.commonAncestorContainer)) {
    return null;
  }

  return range;
}

function applyManualFormat(
  range: Range,
  format: RichTextFormat,
  color?: string,
): boolean {
  try {
    const wrapperTag =
      format === "bold" ? "b" : format === "underline" ? "u" : "span";
    const wrapper = document.createElement(wrapperTag);

    if (format === "color") {
      if (!color) {
        return false;
      }

      wrapper.style.color = color;
    }

    const fragment = range.extractContents();
    wrapper.appendChild(fragment);
    range.insertNode(wrapper);

    const selection = window.getSelection();

    if (selection) {
      const nextRange = document.createRange();
      nextRange.selectNodeContents(wrapper);
      selection.removeAllRanges();
      selection.addRange(nextRange);
    }

    return true;
  } catch {
    return false;
  }
}

export const RichTextInput = forwardRef<RichTextInputHandle, RichTextInputProps>(
  function RichTextInput(
    {
      value,
      onChange,
      onAdd,
      onError,
      onSelectionChange,
      disabled = false,
      placeholder,
      ariaLabel,
      maxLength,
    },
    ref,
  ) {
    const editorRef = useRef<HTMLDivElement>(null);
    const lastValueRef = useRef<string | null>(null);
    const savedRangeRef = useRef<Range | null>(null);
    const lastSelectionRef = useRef(false);
    const onSelectionChangeRef = useRef(onSelectionChange);
    const onErrorRef = useRef(onError);
    const maxLengthRef = useRef(maxLength);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
      onSelectionChangeRef.current = onSelectionChange;
      onErrorRef.current = onError;
      maxLengthRef.current = maxLength;
      onChangeRef.current = onChange;
    });

    const notifySelectionState = useCallback(() => {
      const editor = editorRef.current;

      if (!editor) {
        return;
      }

      const selection = window.getSelection();
      const inside = Boolean(
        selection &&
          selection.rangeCount > 0 &&
          selection.anchorNode &&
          selection.focusNode &&
          editor.contains(selection.anchorNode) &&
          editor.contains(selection.focusNode),
      );
      const hasSelection = Boolean(
        inside && selection && !selection.isCollapsed,
      );

      if (hasSelection && selection && selection.rangeCount > 0) {
        savedRangeRef.current = selection.getRangeAt(0).cloneRange();
      }

      if (lastSelectionRef.current !== hasSelection) {
        lastSelectionRef.current = hasSelection;
        onSelectionChangeRef.current?.(hasSelection);
      }
    }, []);

    useEffect(() => {
      document.addEventListener("selectionchange", notifySelectionState);

      return () => {
        document.removeEventListener("selectionchange", notifySelectionState);
      };
    }, [notifySelectionState]);

    // Only rebuild the editable DOM for external value changes (initial load,
    // reset after Add or form reset). Typing keeps the browser's own DOM/caret.
    useEffect(() => {
      const editor = editorRef.current;

      if (!editor) {
        return;
      }

      if (value === lastValueRef.current) {
        return;
      }

      editor.replaceChildren(buildRichTextDom(value));
      lastValueRef.current = value;
      savedRangeRef.current = null;
    }, [value]);

    const restoreEditor = useCallback(
      (editor: HTMLDivElement, nextValue: string) => {
        editor.replaceChildren(buildRichTextDom(nextValue));
        lastValueRef.current = nextValue;

        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);

        if (selection) {
          selection.removeAllRanges();
          selection.addRange(range);
        }

        savedRangeRef.current = range.cloneRange();
        notifySelectionState();
      },
      [notifySelectionState],
    );

    const syncFromDom = useCallback(
      (editor: HTMLDivElement) => {
        const serialized = serializeEditor(editor);
        const limit = maxLengthRef.current;

        if (limit !== undefined && serialized.length > limit) {
          restoreEditor(editor, lastValueRef.current ?? "");
          onErrorRef.current?.(
            `Text cannot exceed ${limit} characters including formatting.`,
          );
          return false;
        }

        lastValueRef.current = serialized;
        onChangeRef.current(serialized);

        return true;
      },
      [restoreEditor],
    );

    const applyFormat = useCallback(
      (format: RichTextFormat, color?: string) => {
        if (disabled) {
          return;
        }

        const editor = editorRef.current;

        if (!editor) {
          return;
        }

        editor.focus({ preventScroll: true });
        let range = getRangeInsideEditor(editor);

        if (!range || range.collapsed) {
          const saved = savedRangeRef.current;

          if (
            saved &&
            editor.contains(saved.commonAncestorContainer) &&
            !saved.collapsed
          ) {
            const selection = window.getSelection();

            if (selection) {
              selection.removeAllRanges();
              selection.addRange(saved.cloneRange());
            }

            range = getRangeInsideEditor(editor);
          }
        }

        if (!range || range.collapsed) {
          onErrorRef.current?.("Select text in the field to format.");
          return;
        }

        const previousValue = lastValueRef.current ?? serializeEditor(editor);
        let applied = false;

        try {
          if (format === "bold") {
            document.execCommand("styleWithCSS", false, "false");
            applied = document.execCommand("bold");
          } else if (format === "underline") {
            document.execCommand("styleWithCSS", false, "false");
            applied = document.execCommand("underline");
          } else if (color) {
            document.execCommand("styleWithCSS", false, "true");
            applied = document.execCommand("foreColor", false, color);
          }
        } catch {
          applied = false;
        }

        if (!applied) {
          const fallbackRange = getRangeInsideEditor(editor) ?? range;

          if (!applyManualFormat(fallbackRange, format, color)) {
            onErrorRef.current?.(
              "This formatting could not be applied to the selected text.",
            );
            return;
          }
        }

        const serialized = serializeEditor(editor);
        const limit = maxLengthRef.current;

        if (limit !== undefined && serialized.length > limit) {
          restoreEditor(editor, previousValue);
          onErrorRef.current?.(
            `Formatted text cannot exceed ${limit} characters.`,
          );
          return;
        }

        lastValueRef.current = serialized;
        onChangeRef.current(serialized);
        notifySelectionState();
      },
      [disabled, notifySelectionState, restoreEditor],
    );

    useImperativeHandle(
      ref,
      () => ({
        format: applyFormat,
        focus: () => {
          editorRef.current?.focus();
        },
      }),
      [applyFormat],
    );

    function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
      event.preventDefault();

      if (disabled) {
        return;
      }

      const editor = editorRef.current;

      if (!editor) {
        return;
      }

      const plainText = event.clipboardData
        .getData("text/plain")
        .replace(/\s+/g, " ");

      if (!plainText) {
        return;
      }

      editor.focus({ preventScroll: true });
      let range = getRangeInsideEditor(editor);

      if (!range) {
        const endRange = document.createRange();
        endRange.selectNodeContents(editor);
        endRange.collapse(false);

        const selection = window.getSelection();

        if (selection) {
          selection.removeAllRanges();
          selection.addRange(endRange);
        }

        range = endRange;
      }

      range.deleteContents();

      const textNode = document.createTextNode(plainText);
      range.insertNode(textNode);
      range.setStartAfter(textNode);
      range.collapse(true);

      const selection = window.getSelection();

      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }

      savedRangeRef.current = range.cloneRange();
      syncFromDom(editor);
      notifySelectionState();
    }

    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      if (event.key === "Enter") {
        event.preventDefault();

        if (!disabled) {
          onAdd?.();
        }

        return;
      }

      if (disabled) {
        return;
      }

      const modifier = event.ctrlKey || event.metaKey;

      if (!modifier || event.altKey) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === "b") {
        event.preventDefault();
        applyFormat("bold");
      } else if (key === "u") {
        event.preventDefault();
        applyFormat("underline");
      }
    }

    const showPlaceholder = value.length === 0 && Boolean(placeholder);

    return (
      <div className="relative w-full">
        <div
          ref={editorRef}
          contentEditable={!disabled}
          suppressContentEditableWarning
          role="textbox"
          aria-multiline={false}
          aria-label={ariaLabel}
          aria-disabled={disabled || undefined}
          data-rich-text-input="true"
          spellCheck
          onInput={(event) => {
            syncFromDom(event.currentTarget);
          }}
          onPaste={handlePaste}
          onDrop={(event) => event.preventDefault()}
          onKeyDown={handleKeyDown}
          onKeyUp={notifySelectionState}
          onMouseUp={notifySelectionState}
          onFocus={notifySelectionState}
          className={cn(
            "min-h-10 w-full whitespace-pre-wrap break-words rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-[14px] leading-6 text-[#172B4D] outline-none transition focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/10 [&_b]:font-bold [&_u]:underline [&_u]:underline-offset-2",
            disabled && "cursor-not-allowed bg-slate-50 opacity-60",
          )}
        />

        {showPlaceholder ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-2 select-none text-[14px] leading-6 text-[#94A3B8]"
          >
            {placeholder}
          </span>
        ) : null}
      </div>
    );
  },
);

RichTextInput.displayName = "RichTextInput";
