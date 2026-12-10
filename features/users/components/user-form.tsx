"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import type { RoleOption } from "../users.types";
import {
  createUserFormSchema,
  type UserFormValues,
} from "../users.validation";

type UserFormProps = {
  mode: "create" | "edit";
  roles: RoleOption[];
  defaultValues?: Partial<UserFormValues>;
  submitting: boolean;
  error: string | null;
  submitLabel?: string;
  onSubmit: (values: UserFormValues) => Promise<void>;
  onCancel: () => void;
};

export function UserForm({
  mode,
  roles,
  defaultValues,
  submitting,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: UserFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const schema = useMemo(
    () => createUserFormSchema(mode === "create"),
    [mode],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: defaultValues?.fullName ?? "",
      email: defaultValues?.email ?? "",
      password: "",
      confirmPassword: "",
      roleId: defaultValues?.roleId ?? "",
    },
  });

  const activeRoles = roles.filter((role) => role.isActive !== false);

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

      <div>
        <label
          htmlFor="fullName"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Full name
        </label>
        <div className="relative">
          <UserRound
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
          />
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="e.g. Ayesha Khan"
            aria-invalid={errors.fullName ? "true" : "false"}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            {...register("fullName")}
          />
        </div>
        {errors.fullName ? (
          <p className="mt-2 text-xs font-medium text-rose-600">
            {errors.fullName.message}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Email address
        </label>
        <div className="relative">
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
          />
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="name@clinic.com"
            aria-invalid={errors.email ? "true" : "false"}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            {...register("email")}
          />
        </div>
        {errors.email ? (
          <p className="mt-2 text-xs font-medium text-rose-600">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      {mode === "create" ? (
        <div>
          <div className="mb-2 flex items-center justify-between gap-4">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-700"
            >
              Temporary password
            </label>
            <span className="text-xs text-slate-400">
              At least 8 characters
            </span>
          </div>
          <div className="relative">
            <LockKeyhole
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
            />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a starting password"
              aria-invalid={errors.password ? "true" : "false"}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="size-4.5" />
              ) : (
                <Eye className="size-4.5" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.password.message}
            </p>
          ) : null}
        </div>
      ) : null}

      {mode === "create" ? (
        <div>
          <div className="mb-2 flex items-center justify-between gap-4">
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium text-slate-700"
            >
              Verify password
            </label>
            <span className="text-xs text-slate-400">
              Must match the password above
            </span>
          </div>
          <div className="relative">
            <LockKeyhole
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
            />
            <input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter the password"
              aria-invalid={errors.confirmPassword ? "true" : "false"}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              {...register("confirmPassword")}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((current) => !current)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label={
                showConfirmPassword
                  ? "Hide verified password"
                  : "Show verified password"
              }
            >
              {showConfirmPassword ? (
                <EyeOff className="size-4.5" />
              ) : (
                <Eye className="size-4.5" />
              )}
            </button>
          </div>
          {errors.confirmPassword ? (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.confirmPassword.message}
            </p>
          ) : null}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="roleId"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Role
        </label>
        <div className="relative">
          <ShieldCheck
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
          />
          <select
            id="roleId"
            aria-invalid={errors.roleId ? "true" : "false"}
            className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-11 pr-10 text-sm text-slate-950 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            {...register("roleId")}
          >
            <option value="">Select a role</option>
            {activeRoles.map((role) => (
              <option key={role._id} value={role._id}>
                {role.roleName}
              </option>
            ))}
          </select>
        </div>
        {errors.roleId ? (
          <p className="mt-2 text-xs font-medium text-rose-600">
            {errors.roleId.message}
          </p>
        ) : null}
        {activeRoles.length === 0 ? (
          <p className="mt-2 text-xs leading-5 text-amber-600">
            No active roles are available. Create or activate a role before
            adding users.
          </p>
        ) : null}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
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
          disabled={submitting || activeRoles.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : null}
          {submitting
            ? "Saving..."
            : (submitLabel ??
              (mode === "create" ? "Create user" : "Save changes"))}
        </button>
      </div>
    </form>
  );
}
