import { Fragment, type ReactNode } from "react";

export const RICH_TEXT_COLOR_OPTIONS = [
  { label: "Default", value: "#172B4D" },
  { label: "Blue", value: "#155EEF" },
  { label: "Red", value: "#DC2626" },
  { label: "Green", value: "#15803D" },
  { label: "Purple", value: "#7E22CE" },
  { label: "Orange", value: "#C2410C" },
] as const;

export type RichTextNode =
  | { type: "text"; text: string }
  | {
      type: "element";
      tag: "b" | "u" | "span";
      color?: string;
      children: RichTextNode[];
    };

type OpenTag = {
  tag: "b" | "u" | "span";
  children: RichTextNode[];
};

const RICH_TEXT_TAG_PATTERN = /<\/?(b|strong|u|span)(?:\s+[^<>]*)?>/gi;
const COLOR_STYLE_PATTERN = /color\s*:\s*([^;"']+)/i;
const SAFE_COLOR_PATTERN =
  /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|[a-zA-Z]{3,20})$/;
const NON_COLOR_KEYWORDS = new Set([
  "inherit",
  "initial",
  "unset",
  "currentcolor",
  "transparent",
  "revert",
]);

function normalizeTag(tag: string): "b" | "u" | "span" {
  const lower = tag.toLowerCase();

  if (lower === "u") return "u";
  if (lower === "span") return "span";

  return "b";
}

export function decodeRichTextEntities(text: string): string {
  const namedEntities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };

  return text.replace(
    /&(?:#x([0-9a-fA-F]+)|#(\d+)|(amp|lt|gt|quot|apos|nbsp));/g,
    (match, hex: string | undefined, decimal: string | undefined, named: string | undefined) => {
      if (hex) {
        const codePoint = Number.parseInt(hex, 16);

        return Number.isFinite(codePoint) && codePoint > 0
          ? String.fromCodePoint(codePoint)
          : match;
      }

      if (decimal) {
        const codePoint = Number.parseInt(decimal, 10);

        return Number.isFinite(codePoint) && codePoint > 0
          ? String.fromCodePoint(codePoint)
          : match;
      }

      return named ? namedEntities[named] : match;
    },
  );
}

export function escapeRichTextText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function normalizeRichTextColor(
  value: string | null | undefined,
): string | undefined {
  const trimmed = value?.trim();

  if (!trimmed) {
    return undefined;
  }

  const rgbMatch =
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(
      trimmed,
    );

  if (rgbMatch) {
    const red = Math.min(255, Number(rgbMatch[1]));
    const green = Math.min(255, Number(rgbMatch[2]));
    const blue = Math.min(255, Number(rgbMatch[3]));
    const alpha = rgbMatch[4] === undefined ? 1 : Number(rgbMatch[4]);

    if (!Number.isFinite(alpha) || alpha <= 0) {
      return undefined;
    }

    if (alpha < 1) {
      return `rgba(${red}, ${green}, ${blue}, ${Number(alpha.toFixed(3))})`;
    }

    const toHex = (channel: number) => channel.toString(16).padStart(2, "0");

    return `#${toHex(red)}${toHex(green)}${toHex(blue)}`;
  }

  if (
    SAFE_COLOR_PATTERN.test(trimmed) &&
    !NON_COLOR_KEYWORDS.has(trimmed.toLowerCase())
  ) {
    return trimmed.toLowerCase();
  }

  return undefined;
}

function extractSpanColor(tagText: string): string | undefined {
  const styleMatch = /style\s*=\s*["']([^"']*)["']/i.exec(tagText);
  const colorMatch = styleMatch
    ? COLOR_STYLE_PATTERN.exec(styleMatch[1])
    : null;

  return normalizeRichTextColor(colorMatch?.[1]);
}

/**
 * Parses the small HTML subset produced by the rich text input
 * (`<b>`, `<u>`, `<span style="color:...">`). Unknown markup stays plain text
 * so nothing is rendered through dangerouslySetInnerHTML.
 */
export function parseRichText(value: string): RichTextNode[] {
  const root: RichTextNode[] = [];
  const stack: OpenTag[] = [];
  const pattern = new RegExp(RICH_TEXT_TAG_PATTERN.source, "gi");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  function currentChildren(): RichTextNode[] {
    return stack.length > 0 ? stack[stack.length - 1].children : root;
  }

  while ((match = pattern.exec(value)) !== null) {
    if (match.index > lastIndex) {
      currentChildren().push({
        type: "text",
        text: decodeRichTextEntities(value.slice(lastIndex, match.index)),
      });
    }

    const fullTag = match[0];
    const tag = normalizeTag(match[1]);
    const isClosing = fullTag.startsWith("</");

    if (isClosing) {
      for (let index = stack.length - 1; index >= 0; index -= 1) {
        if (stack[index].tag === tag) {
          stack.length = index;
          break;
        }
      }
    } else {
      const node: RichTextNode = {
        type: "element",
        tag,
        ...(tag === "span" ? { color: extractSpanColor(fullTag) } : {}),
        children: [],
      };

      currentChildren().push(node);
      stack.push({ tag, children: node.children });
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < value.length) {
    currentChildren().push({
      type: "text",
      text: decodeRichTextEntities(value.slice(lastIndex)),
    });
  }

  return root;
}

function appendRichTextNodesToDom(
  parent: Node,
  nodes: RichTextNode[],
): void {
  nodes.forEach((node) => {
    if (node.type === "text") {
      parent.appendChild(document.createTextNode(node.text));
      return;
    }

    if (node.tag === "b") {
      const element = document.createElement("b");
      appendRichTextNodesToDom(element, node.children);
      parent.appendChild(element);
      return;
    }

    if (node.tag === "u") {
      const element = document.createElement("u");
      appendRichTextNodesToDom(element, node.children);
      parent.appendChild(element);
      return;
    }

    const element = document.createElement("span");

    if (node.color) {
      element.style.color = node.color;
    }

    appendRichTextNodesToDom(element, node.children);
    parent.appendChild(element);
  });
}

/**
 * Builds safe DOM nodes for the contentEditable rich text field from the
 * stored tag format, so editing shows formatted text instead of raw tags.
 */
export function buildRichTextDom(value: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  appendRichTextNodesToDom(fragment, parseRichText(value));

  return fragment;
}

function renderRichTextNodes(
  nodes: RichTextNode[],
  keyPrefix: string,
): ReactNode {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;

    if (node.type === "text") {
      return <Fragment key={key}>{node.text}</Fragment>;
    }

    if (node.tag === "b") {
      return (
        <strong key={key} className="font-bold">
          {renderRichTextNodes(node.children, key)}
        </strong>
      );
    }

    if (node.tag === "u") {
      return (
        <u key={key} className="underline underline-offset-2">
          {renderRichTextNodes(node.children, key)}
        </u>
      );
    }

    return (
      <span
        key={key}
        style={node.color ? { color: node.color } : undefined}
      >
        {renderRichTextNodes(node.children, key)}
      </span>
    );
  });
}

export function RichTextContent({ value }: { value: string }) {
  return <>{renderRichTextNodes(parseRichText(value), "rich")}</>;
}
