"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";

import { createUser, getRoleOptions } from "../users.api";
import type { RoleOption } from "../users.types";
import type { UserFormValues } from "../users.validation";
import { UserForm } from "./user-form";

export function UserCreateView() {
  const router = useRouter();
  const canCreate = useHasComponentPermission("user_management", "add_user");

  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const applyRoles = useCallback(
    (result: PromiseSettledResult<RoleOption[]>) => {
      if (result.status === "fulfilled") {
        setRoles(result.value);
        setRolesError(null);
      } else {
        setRoles([]);
        setRolesError(getApiErrorMessage(result.reason));
      }

      setRolesLoading(false);
    },
    [],
  );

  useEffect(() => {
    if (!canCreate) {
      return;
    }

    let cancelled = false;

    void Promise.allSettled([getRoleOptions()]).then(([result]) => {
      if (!cancelled) {
        applyRoles(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [applyRoles, canCreate]);

  function handleRetryRoles() {
    setRolesLoading(true);
    setRolesError(null);

    void Promise.allSettled([getRoleOptions()]).then(([result]) => {
      applyRoles(result);
    });
  }

  async function handleSubmit(values: UserFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      await createUser({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        roleId: values.roleId,
      });

      router.push("/users" as Route);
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

    router.push("/users" as Route);
  }

  if (!canCreate) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Access control"
          title="Add user"
          description="Create a new ProScript account and assign its role."
        />
        <AccessDeniedCard
          title="Creating users is not enabled for your role"
          description="Your role does not include the add-user component permission."
          backHref="/users"
          backLabel="Back to users"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={"/users" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to users
      </Link>

      <PageHeader
        eyebrow="Access control"
        title="Add user"
        description="Create the account first. You can review or edit it after saving."
      />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {rolesLoading ? (
            <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-500">
              <LoaderCircle className="size-5 animate-spin text-teal-600" />
              Loading roles...
            </div>
          ) : rolesError ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
              >
                <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
                <div className="flex-1">{rolesError}</div>
              </div>
              <button
                type="button"
                onClick={handleRetryRoles}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              >
                Try again
              </button>
            </div>
          ) : (
            <UserForm
              mode="create"
              roles={roles}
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
              Before you save
            </h2>
            <ul className="mt-3 space-y-3 text-sm leading-6 text-slate-500">
              <li className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal-500" />
                The email must be unique across all ProScript accounts.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal-500" />
                The temporary password must be at least 8 characters.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal-500" />
                The role decides which modules and actions the user can see.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm leading-6 text-slate-500 shadow-sm">
            Doctor accounts can be created here with the Doctor role, then linked
            to a doctor profile in the Doctor module once that screen is added.
          </div>
        </aside>
      </div>
    </div>
  );
}
