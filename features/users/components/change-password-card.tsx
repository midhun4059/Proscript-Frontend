"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import { getApiErrorMessage } from "@/lib/api/errors";

import { changeUserPassword, verifyUserPassword } from "../users.api";
import {
  currentPasswordFormSchema,
  newPasswordFormSchema,
  type CurrentPasswordFormValues,
  type NewPasswordFormValues,
} from "../users.validation";

type ChangePasswordCardProps = {
  userId: string;
  onPasswordChanged?: () => void;
};

export function ChangePasswordCard({
  userId,
  onPasswordChanged,
}: ChangePasswordCardProps) {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [verifySubmitting, setVerifySubmitting] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifiedPassword, setVerifiedPassword] = useState<string | null>(null);
  const [passwordChanged, setPasswordChanged] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CurrentPasswordFormValues>({
    resolver: zodResolver(currentPasswordFormSchema),
    defaultValues: { currentPassword: "" },
  });

  const currentPasswordInputId = `current-password-${userId}`;

  async function handleVerify(values: CurrentPasswordFormValues) {
    setVerifySubmitting(true);
    setVerifyError(null);
    setPasswordChanged(false);

    try {
      await verifyUserPassword(userId, { password: values.currentPassword });
      reset();
      setVerifiedPassword(values.currentPassword);
    } catch (error) {
      setVerifyError(getApiErrorMessage(error));
    } finally {
      setVerifySubmitting(false);
    }
  }

  function handlePasswordChanged() {
    setVerifiedPassword(null);
    setPasswordChanged(true);
    reset();
    onPasswordChanged?.();
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <KeyRound className="size-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-950">
            Change password
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Verify the current password before choosing a new one.
          </p>
        </div>
      </div>

      {passwordChanged ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs leading-5 text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            Password updated successfully. Use the new password the next time
            you sign in.
          </span>
        </div>
      ) : null}

      <form
        className="mt-4 space-y-4"
        onSubmit={handleSubmit(handleVerify)}
        noValidate
      >
        <div>
          <label
            htmlFor={currentPasswordInputId}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Current password
          </label>
          <div className="relative">
            <LockKeyhole
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
            />
            <input
              id={currentPasswordInputId}
              type={showCurrentPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter the current password"
              aria-invalid={errors.currentPassword ? "true" : "false"}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              {...register("currentPassword")}
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword((current) => !current)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label={
                showCurrentPassword
                  ? "Hide current password"
                  : "Show current password"
              }
            >
              {showCurrentPassword ? (
                <EyeOff className="size-4.5" />
              ) : (
                <Eye className="size-4.5" />
              )}
            </button>
          </div>
          {errors.currentPassword ? (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.currentPassword.message}
            </p>
          ) : null}
        </div>

        {verifyError ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-5 text-rose-700"
          >
            {verifyError}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={verifySubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {verifySubmitting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <ShieldCheck className="size-4" aria-hidden="true" />
          )}
          {verifySubmitting ? "Verifying..." : "Verify"}
        </button>
      </form>

      {verifiedPassword !== null ? (
        <NewPasswordDialog
          userId={userId}
          currentPassword={verifiedPassword}
          onClose={() => setVerifiedPassword(null)}
          onSuccess={handlePasswordChanged}
        />
      ) : null}
    </section>
  );
}

type NewPasswordDialogProps = {
  userId: string;
  currentPassword: string;
  onClose: () => void;
  onSuccess: () => void;
};

function NewPasswordDialog({
  userId,
  currentPassword,
  onClose,
  onSuccess,
}: NewPasswordDialogProps) {
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const onCloseRef = useRef(onClose);
  const submittingRef = useRef(submitting);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      document.getElementById("new-password")?.focus();
    }, 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submittingRef.current) {
        onCloseRef.current();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const schema = useMemo(
    () => newPasswordFormSchema(currentPassword),
    [currentPassword],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NewPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  async function handleSubmitNewPassword(values: NewPasswordFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      await changeUserPassword(userId, {
        currentPassword,
        newPassword: values.newPassword,
      });
      onSuccess();
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
        onClick={submitting ? undefined : onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-password-dialog-title"
        aria-describedby="new-password-dialog-description"
        className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/20 sm:p-7"
      >
        <h2
          id="new-password-dialog-title"
          className="text-lg font-semibold tracking-tight text-slate-950"
        >
          Set a new password
        </h2>
        <p
          id="new-password-dialog-description"
          className="mt-2 text-sm leading-6 text-slate-500"
        >
          Enter the new password twice to confirm it. It must contain at least
          8 characters.
        </p>

        <form
          className="mt-5 space-y-4"
          onSubmit={handleSubmit(handleSubmitNewPassword)}
          noValidate
        >
          {submitError ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-5 text-rose-700"
            >
              {submitError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="new-password"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              New password
            </label>
            <div className="relative">
              <LockKeyhole
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
              />
              <input
                id="new-password"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Enter a new password"
                aria-invalid={errors.newPassword ? "true" : "false"}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                {...register("newPassword")}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((current) => !current)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label={
                  showNewPassword ? "Hide new password" : "Show new password"
                }
              >
                {showNewPassword ? (
                  <EyeOff className="size-4.5" />
                ) : (
                  <Eye className="size-4.5" />
                )}
              </button>
            </div>
            {errors.newPassword ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.newPassword.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Confirm new password
            </label>
            <div className="relative">
              <LockKeyhole
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
              />
              <input
                id="confirm-new-password"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter the new password"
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
                    ? "Hide confirmed password"
                    : "Show confirmed password"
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

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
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
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {submitting ? "Saving..." : "Update password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
