"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useAppDispatch } from "@/store/hooks";

import { createMenu, getMenus } from "../menus.api";
import type { ManagedMenu } from "../menus.types";
import { toMenuPayload } from "../menus.utils";
import type { MenuFormValues } from "../menus.validation";
import { MenuForm } from "./menu-form";

export function MenuCreateView() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const canCreate = useHasComponentPermission("menu_management", "add_menu");

  const [menus, setMenus] = useState<ManagedMenu[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const applyMenus = useCallback(
    (result: PromiseSettledResult<ManagedMenu[]>) => {
      if (result.status === "fulfilled") {
        setMenus(result.value);
        setLoadError(null);
      } else {
        setMenus([]);
        setLoadError(getApiErrorMessage(result.reason));
      }

      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    if (!canCreate) {
      return;
    }

    let cancelled = false;

    void Promise.allSettled([getMenus()]).then(([result]) => {
      if (!cancelled) {
        applyMenus(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [applyMenus, canCreate]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);

    void Promise.allSettled([getMenus()]).then(([result]) => {
      applyMenus(result);
    });
  }

  async function handleSubmit(values: MenuFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      await createMenu(toMenuPayload(values));
      void refreshPermissions(dispatch);
      router.push("/menus" as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function handleCancel() {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push("/menus" as Route);
  }

  if (!canCreate) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Administration"
          title="Add menu"
          description="Create a primary menu or a sub menu and define its components."
        />
        <AccessDeniedCard
          title="Creating menus is not enabled for your role"
          description="Your role does not include the add-menu component permission."
          backHref="/menus"
          backLabel="Back to menus"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={"/menus" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to menus
      </Link>

      <PageHeader
        eyebrow="Administration"
        title="Add menu"
        description="Create a primary menu, a sub menu inside it, and the components that make up the screen."
      />

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <section>
          {loading ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
              <LoaderCircle className="size-5 animate-spin text-teal-600" />
              Loading menus...
            </div>
          ) : loadError ? (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
              >
                <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
                <div className="flex-1">{loadError}</div>
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              >
                Try again
              </button>
            </div>
          ) : (
            <MenuForm
              mode="create"
              menus={menus}
              submitting={submitting}
              error={submitError}
              onSubmit={handleSubmit}
              onCancel={handleCancel}
            />
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-950">
              How menus fit together
            </h2>
            <ul className="mt-3 space-y-3 text-sm leading-6 text-slate-500">
              <li className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal-500" />
                A primary menu is a top-level item in the sidebar.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal-500" />
                A sub menu lives inside a primary menu and needs a parent.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal-500" />
                Components are the table, cards, add buttons, or actions inside a
                menu.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal-500" />
                Menu orders must be unique under the same parent.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm leading-6 text-slate-500 shadow-sm">
            Role permissions control which components are enabled for each role.
            A menu stays hidden until the role has at least one enabled component
            in it.
          </div>
        </aside>
      </div>
    </div>
  );
}
