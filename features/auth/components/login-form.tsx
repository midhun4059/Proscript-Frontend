"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Users,
} from "lucide-react";

import { BrandMark } from "@/components/ui/brand-mark";
import { FullPageLoader } from "@/components/ui/full-page-loader";
import { getApiErrorMessage } from "@/lib/api/errors";
import { getLandingPath } from "@/features/permissions/permissions.utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { loginUser } from "../auth.actions";
import {
  selectAuthError,
  selectAuthStatus,
  selectPermissions,
} from "../auth.selectors";
import { loginSchema, type LoginFormValues } from "../auth.validation";

export function LoginForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const status = useAppSelector(selectAuthStatus);
  const permissions = useAppSelector(selectPermissions);
  const authError = useAppSelector(selectAuthError);
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(getLandingPath(permissions) as Route);
    }
  }, [permissions, router, status]);

  if (status === "booting" || status === "authenticated") {
    return <FullPageLoader message="Restoring your secure session..." />;
  }

  async function onSubmit(values: LoginFormValues) {
    setSubmitError(null);

    try {
      const nextPermissions = await loginUser(dispatch, values);
      router.replace(getLandingPath(nextPermissions) as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    }
  }

  const message = submitError ?? (status === "error" ? authError : null);

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-slate-950 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(20,184,166,0.28),transparent_28rem),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.18),transparent_24rem)]" />
        <div
          aria-hidden="true"
          className="absolute -right-24 top-24 size-80 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -right-10 top-40 size-56 rounded-full border border-white/10"
        />

        <div className="relative z-10 p-12 xl:p-16">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="text-lg font-semibold tracking-tight text-white">
                ProScript
              </p>
              <p className="text-sm text-slate-400">Clinic operations</p>
            </div>
          </div>

          <div className="mt-24 max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/10 px-3 py-1 text-xs font-medium text-teal-200">
              <Activity className="size-3.5" />
              Built for careful care teams
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-white xl:text-5xl">
              One secure workspace for every role in the clinic.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-400">
              ProScript keeps access aligned with responsibility. Your role
              decides which modules and actions are available after sign-in.
            </p>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4 border-t border-white/10 p-12 xl:p-16">
          <div className="space-y-2">
            <ShieldCheck className="size-5 text-teal-300" />
            <p className="text-sm font-medium text-white">Role-aware access</p>
            <p className="text-xs leading-5 text-slate-500">
              Permissions are checked before a module opens.
            </p>
          </div>
          <div className="space-y-2">
            <Users className="size-5 text-teal-300" />
            <p className="text-sm font-medium text-white">Team-first</p>
            <p className="text-xs leading-5 text-slate-500">
              A shared shell for doctors, front office, and pharmacy.
            </p>
          </div>
          <div className="space-y-2">
            <LockKeyhole className="size-5 text-teal-300" />
            <p className="text-sm font-medium text-white">Secure by default</p>
            <p className="text-xs leading-5 text-slate-500">
              Short-lived access tokens stay out of browser storage.
            </p>
          </div>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <BrandMark />
            <div>
              <p className="text-lg font-semibold tracking-tight text-slate-950">
                ProScript
              </p>
              <p className="text-sm text-slate-500">Clinic operations</p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                Welcome back
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                Sign in to your workspace
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Use the account your clinic administrator created for you.
              </p>
            </div>

            {message ? (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
              >
                {message}
              </div>
            ) : null}

            <form className="mt-7 space-y-5" onSubmit={handleSubmit(onSubmit)}>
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
                    placeholder="you@clinic.com"
                    aria-invalid={errors.email ? "true" : "false"}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    {...register("email")}
                  />
                </div>
                {errors.email ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-4">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Password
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
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    aria-invalid={errors.password ? "true" : "false"}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute right-2 top-1/2 rounded-lg p-2 text-slate-400 transition -translate-y-1/2 hover:bg-slate-100 hover:text-slate-700"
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

              <button
                type="submit"
                disabled={isSubmitting || status === "authenticating"}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white shadow-lg shadow-slate-950/10 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting || status === "authenticating" ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-xs leading-5 text-slate-400">
              Access is limited to the modules enabled for your role. If you
              need access, contact your ProScript administrator.
            </p>
          </div>

          <p className="mt-8 text-center text-xs text-slate-400">
            ProScript keeps patient operations private and permission-aware.
          </p>
        </div>
      </section>
    </main>
  );
}
