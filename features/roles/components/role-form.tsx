"use client";

import { useMemo, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ChevronDown, KeyRound, LoaderCircle, Lock } from "lucide-react";

import {
  createRoleFormSchema,
  type RoleFormValues,
} from "../roles.validation";

type RoleFormProps = {
  mode: "create" | "edit";
  defaultValues: Partial<RoleFormValues>;
  defaultPageOptions: { value: string; label: string }[];
  systemRole?: boolean;
  submitting: boolean;
  error: string | null;
  onSubmit: (values: RoleFormValues) => Promise<void>;
  onCancel: () => void;
  children: ReactNode;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";

const selectClassName =
  "h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-950 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";

export function RoleForm({
  mode,
  defaultValues,
  defaultPageOptions,
  systemRole = false,
  submitting,
  error,
  onSubmit,
  onCancel,
  children,
}: RoleFormProps) {
  const schema = useMemo(() => createRoleFormSchema(), []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      roleName: defaultValues.roleName ?? "",
      description: defaultValues.description ?? "",
      defaultPageModuleId: defaultValues.defaultPageModuleId ?? "",
    },
  });

  return (
    <form
      className="space-y-5"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values);
      })}
      noValidate
    >
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
        >
          {error}
        </div>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="size-4.5 text-teal-700" />
          <h2 className="text-sm font-semibold text-slate-950">
            Role details
          </h2>
        </div>

        <div className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="roleName"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Role name
              </label>

              {systemRole ? (
                <>
                  <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-600">
                    <Lock className="size-4 text-slate-400" />
                    <input
                      id="roleName"
                      type="text"
                      readOnly
                      className="w-full bg-transparent outline-none"
                      {...register("roleName")}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    System role names cannot be changed.
                  </p>
                </>
              ) : (
                <input
                  id="roleName"
                  type="text"
                  placeholder="e.g. Reception Supervisor"
                  aria-invalid={errors.roleName ? "true" : "false"}
                  className={inputClassName}
                  {...register("roleName")}
                />
              )}

              {errors.roleName ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.roleName.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="defaultPageModuleId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Default page
              </label>
              <div className="relative">
                <select
                  id="defaultPageModuleId"
                  className={selectClassName}
                  {...register("defaultPageModuleId")}
                >
                  <option value="">No default page</option>
                  {defaultPageOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                The first page this role opens after signing in, when it has
                access to that menu.
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="description"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="description"
              rows={3}
              placeholder="What is this role responsible for?"
              aria-invalid={errors.description ? "true" : "false"}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              {...register("description")}
            />
            {errors.description ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.description.message}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                Optional. Maximum 250 characters.
              </p>
            )}
          </div>
        </div>
      </section>

      {children}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {submitting
            ? "Saving..."
            : mode === "create"
              ? "Create role & permissions"
              : "Save role & permissions"}
        </button>
      </div>
    </form>
  );
}
