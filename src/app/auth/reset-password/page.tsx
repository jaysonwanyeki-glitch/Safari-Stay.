"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Logo from "@/components/Logo";

function ResetContent() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  // Derive the "missing token" case instead of setting it in an effect —
  // a null token is known at first render, so no state dance is needed.
  const [tokenStatus, setTokenStatus] = useState<
    "loading" | "valid" | "invalid"
  >(token ? "loading" : "invalid");

  // Validate token on mount (skipped entirely when there is no token —
  // the initial state above is already "invalid").
  useEffect(() => {
    if (!token) return;
    // Quick server-side validation
    fetch(`/api/auth/validate-reset-token?token=${token}`)
      .then((res) => {
        setTokenStatus(res.ok ? "valid" : "invalid");
      })
      .catch(() => setTokenStatus("invalid"));
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords don't match. Please try again.");
      return;
    }

    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError("Password must be at least 8 characters with a letter and a number.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to reset password. Please try again.");
        return;
      }

      setSuccess(true);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  // Token is being validated
  if (tokenStatus === "loading") {
    return (
      <div className="py-12 text-center text-sand-500">
        <div className="mb-3 text-2xl">⏳</div>
        <p>Validating your reset link…</p>
      </div>
    );
  }

  // Invalid or expired token
  if (tokenStatus === "invalid") {
    return (
      <div className="text-center">
        <div className="mb-4 text-6xl">⏰</div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Link expired or invalid
        </h1>
        <p className="mt-3 text-sand-600">
          This password reset link has expired or is invalid. Reset links are
          valid for 1 hour.
        </p>
        <Link
          href="/auth/forgot-password"
          className="mt-6 inline-block brand-bg rounded-full px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:shadow-xl"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  // Success
  if (success) {
    return (
      <div className="text-center">
        <div className="mb-4 text-6xl">✅</div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Password updated!
        </h1>
        <p className="mt-3 text-sand-600">
          Your password has been changed successfully. You can now sign in with
          your new password.
        </p>
        <Link
          href="/auth/signin"
          className="mt-6 inline-block brand-bg rounded-full px-8 py-3.5 text-sm font-bold text-white shadow-lg transition hover:shadow-xl"
        >
          Sign in →
        </Link>
      </div>
    );
  }

  // Form
  return (
    <div>
      <div className="mb-4 text-center">
        <div className="text-4xl">🔑</div>
        <h1 className="font-display mt-3 text-2xl font-bold text-ink">
          Set a new password
        </h1>
        <p className="mt-1 text-sm text-sand-600">
          Choose a strong password for your SafariStay account.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="newPassword"
            className="mb-1 block text-sm font-semibold text-ink"
          >
            New password
          </label>
          <div className="relative">
            <input
              id="newPassword"
              type={showPassword ? "text" : "password"}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min. 8 characters with a letter & number"
              minLength={8}
              className="w-full rounded-xl border border-sand-300 px-4 py-3 pr-12 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-500 hover:text-ink text-sm"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="mb-1 block text-sm font-semibold text-ink"
          >
            Confirm new password
          </label>
          <input
            id="confirmPassword"
            type={showPassword ? "text" : "password"}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            minLength={8}
            className="w-full rounded-xl border border-sand-300 px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
          {confirmPassword && newPassword !== confirmPassword && (
            <p className="mt-1 text-xs text-red-600">Passwords don&apos;t match</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full brand-bg rounded-full py-3.5 text-sm font-bold text-white shadow-lg transition hover:shadow-xl disabled:opacity-60"
        >
          {loading ? "Updating password…" : "Update password"}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <Logo className="h-10 w-10 text-brand" />
            <span className="font-display text-2xl font-extrabold tracking-tight">
              Safari<span className="brand-gradient">Stay</span>
            </span>
          </Link>
        </div>

        <div className="rounded-3xl border border-sand-200 bg-white p-8 shadow-lg">
          <Suspense
            fallback={
              <div className="py-12 text-center text-sand-500">Loading…</div>
            }
          >
            <ResetContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
