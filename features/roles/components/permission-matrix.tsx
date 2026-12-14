"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Layers3, Minus, ShieldCheck } from "lucide-react";

import { ModuleIcon } from "@/components/ui/module-icon";
import { cn } from "@/lib/utils/cn";

import type {
  PermissionMatrixMenu,
  PermissionMenuNode,
  PermissionSelection,
} from "../roles.types";
import {
  buildPermissionTree,
  getMenuSelectionState,
} from "../roles.utils";

type PermissionMatrixProps = {
  menus: PermissionMatrixMenu[];
  selection: PermissionSelection;
  disabled?: boolean;
  readOnly?: boolean;
  onToggleComponents?: (componentIds: string[], enabled: boolean) => void;
  onToggleComponent?: (componentId: string) => void;
};

type PermissionSwitchProps = {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  label: string;
  size?: "sm" | "md";
  onToggle: () => void;
};

function PermissionSwitch({
  checked,
  indeterminate = false,
  disabled = false,
  label,
  size = "md",
  onToggle,
}: PermissionSwitchProps) {
  const large = size === "md";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full transition",
        large ? "h-6 w-11" : "h-5 w-9",
        checked
          ? "bg-teal-600"
          : indeterminate
            ? "bg-teal-200"
            : "bg-slate-200",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex items-center justify-center rounded-full bg-white shadow transition-transform",
          large ? "size-5" : "size-4",
          checked
            ? large
              ? "translate-x-[1.375rem]"
              : "translate-x-[1.125rem]"
            : "translate-x-0.5",
        )}
      >
        {indeterminate ? (
          <Minus
            className={cn("text-teal-700", large ? "size-3.5" : "size-3")}
          />
        ) : null}
      </span>
    </button>
  );
}

type PermissionValueBadgeProps = {
  enabled: boolean;
};

function PermissionValueBadge({ enabled }: PermissionValueBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
        enabled
          ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
          : "bg-slate-100 text-slate-500 ring-slate-200",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          enabled ? "bg-emerald-500" : "bg-slate-400",
        )}
      />
      {enabled ? "On" : "Off"}
    </span>
  );
}

type MenuPermissionBlockProps = {
  node: PermissionMenuNode;
  depth: number;
  selection: PermissionSelection;
  disabled: boolean;
  readOnly: boolean;
  onToggleComponents?: (componentIds: string[], enabled: boolean) => void;
  onToggleComponent?: (componentId: string) => void;
};

function MenuPermissionBlock({
  node,
  depth,
  selection,
  disabled,
  readOnly,
  onToggleComponents,
  onToggleComponent,
}: MenuPermissionBlockProps) {
  const [expanded, setExpanded] = useState(true);
  const state = getMenuSelectionState(node.toggleComponentIds, selection);
  const topLevel = depth === 0;
  const hasContent =
    node.components.length > 0 || node.children.length > 0;

  return (
    <div
      className={cn(
        topLevel
          ? "rounded-2xl border border-slate-200 bg-white"
          : "rounded-xl border border-slate-100 bg-slate-50/50",
      )}
    >
      <div
        className={cn(
          "flex items-start gap-3",
          topLevel ? "p-4 sm:p-5" : "p-3.5",
        )}
      >
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600",
            topLevel ? "size-9" : "size-8",
          )}
        >
          <ModuleIcon
            name={node.moduleIcon}
            className={topLevel ? "size-4.5" : "size-4"}
          />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p
              className={cn(
                "min-w-0 truncate font-semibold text-slate-900",
                topLevel ? "text-sm" : "text-[13px]",
              )}
            >
              {node.moduleName}
            </p>

            {hasContent ? (
              <button
                type="button"
                onClick={() => setExpanded((current) => !current)}
                aria-expanded={expanded}
                aria-label={
                  expanded
                    ? `Hide components in ${node.moduleName}`
                    : `Show components in ${node.moduleName}`
                }
                title={
                  expanded ? "Hide components" : "Show components"
                }
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "size-4 transition-transform",
                    expanded ? "" : "-rotate-90",
                  )}
                />
              </button>
            ) : null}

            {node.children.length > 0 ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                {node.children.length} sub menu
                {node.children.length === 1 ? "" : "s"}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {state.enabled} of {state.total} component
            {state.total === 1 ? "" : "s"} enabled
          </p>
        </div>

        {!readOnly && state.total > 0 ? (
          <PermissionSwitch
            checked={state.all}
            indeterminate={state.some}
            disabled={disabled}
            label={
              state.all
                ? `Disable every component in ${node.moduleName}`
                : `Enable every component in ${node.moduleName}`
            }
            onToggle={() =>
              onToggleComponents?.(node.toggleComponentIds, !state.all)
            }
          />
        ) : null}
      </div>

      {expanded && node.components.length > 0 ? (
        <div
          className={cn(
            "border-t border-slate-100",
            topLevel ? "px-4 pb-4 pt-3 sm:px-5" : "px-3.5 pb-3.5 pt-3",
          )}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {node.components.map((component) => {
              const enabled = selection[component._id] === true;

              return (
                <div
                  key={component._id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-white px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-700">
                      {component.componentName}
                    </p>
                  </div>

                  {readOnly ? (
                    <PermissionValueBadge enabled={enabled} />
                  ) : (
                    <PermissionSwitch
                      size="sm"
                      checked={enabled}
                      disabled={disabled}
                      label={`${enabled ? "Disable" : "Enable"} ${
                        component.componentName
                      }`}
                      onToggle={() => onToggleComponent?.(component._id)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {expanded && node.children.length > 0 ? (
        <div className="space-y-2 border-t border-slate-100 p-3 sm:p-4">
          {node.children.map((child) => (
            <MenuPermissionBlock
              key={child._id}
              node={child}
              depth={depth + 1}
              selection={selection}
              disabled={disabled}
              readOnly={readOnly}
              onToggleComponents={onToggleComponents}
              onToggleComponent={onToggleComponent}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function PermissionMatrix({
  menus,
  selection,
  disabled = false,
  readOnly = false,
  onToggleComponents,
  onToggleComponent,
}: PermissionMatrixProps) {
  const tree = useMemo(() => buildPermissionTree(menus), [menus]);

  const allComponentIds = useMemo(
    () =>
      menus.flatMap((menu) =>
        menu.components.map((component) => component._id),
      ),
    [menus],
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 size-4.5 text-teal-700" />
          <div>
            <h2 className="text-sm font-semibold text-slate-950">
              Permissions
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {readOnly
                ? "Component permissions saved for this role. On means the role can use that component in the application."
                : "Toggle a menu to control every component inside it. A menu stays hidden from the sidebar until at least one of its components is enabled."}
            </p>
          </div>
        </div>

        {!disabled && !readOnly && menus.length > 0 ? (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleComponents?.(allComponentIds, true)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            >
              Enable all
            </button>
            <button
              type="button"
              onClick={() => onToggleComponents?.(allComponentIds, false)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
            >
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {menus.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-8 text-center text-sm text-slate-500">
          <Layers3 className="mx-auto size-6 text-slate-400" />
          <p className="mt-3 font-medium text-slate-700">
            No active menus to {readOnly ? "show" : "configure"}
          </p>
          <p className="mt-1 text-xs">
            {readOnly
              ? "There are no active menus available for this role yet."
              : "Create at least one active menu before assigning permissions."}
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {tree.map((node) => (
            <MenuPermissionBlock
              key={node._id}
              node={node}
              depth={0}
              selection={selection}
              disabled={disabled}
              readOnly={readOnly}
              onToggleComponents={onToggleComponents}
              onToggleComponent={onToggleComponent}
            />
          ))}
        </div>
      )}
    </section>
  );
}
