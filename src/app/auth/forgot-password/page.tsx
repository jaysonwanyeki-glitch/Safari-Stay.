"use client";

import Link from "next/link";
import { useState } from "react";
import Logo from "@/components/Logo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      setSubmitted(true);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  // Success / confirmation state
  if (submitted) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
        <div className="w-full max-w-md text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <Logo className="h-10 w-10 text-brand" />
            <span className="font-display text-2xl font-extrabold tracking-tight">
              Safari<span className="brand-gradient">Stay</span>
            </span>
          </Link>
          <div className="mt-8 rounded-3xl border border-sand-200 bg-white p-8 shadow-lg">
            <div className="mb-4 text-6xl">📧</div>
            <h1 className="font-display text-2xl font-bold text-ink">
              Check your inbox
            </h1>
            <p className="mt-3 text-sand-600">
              If an account exists with <strong>{email}</strong>, we sent a
              password reset link. The link expires in 1 hour.
            </p>
            <p className="mt-2 text-sm text-sand-500">
              Didn&apos;t get the email? Check your spam folder, or try again.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                onClick={() => {
                  setSubmitted(false);
                  setEmail("");
                }}
                className="rounded-full border border-sand-300 px-6 py-3 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
              >
                Try another email
              </button>
              <Link
                href="/auth/signin"
                className="text-sm font-semibold text-brand hover:underline"
              >
                ← Back to sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <Logo className="h-10 w-10 text-brand" />
            <span className="font-display text-2xl font-extrabold tracking-tight">
              Safari<span className="brand-gradient">Stay</span>
            </span>
          </Link>
          <h1 className="font-display mt-4 text-3xl font-bold text-ink">
            Forgot your password?
          </h1>
          <p className="mt-2 text-sand-600">
            Enter your email and we&apos;ll send you a link to reset it.
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-sand-200 bg-white p-8 shadow-lg"
        >
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full rounded-xl border border-sand-300 px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full brand-bg rounded-full py-3.5 text-sm font-bold text-white shadow-lg transition hover:shadow-xl disabled:opacity-60"
          >
            {loading ? "Sending reset link…" : "Send reset link"}
          </button>

          <p className="mt-4 text-center text-sm text-sand-600">
            Remember your password?{" "}
            <Link
              href="/auth/signin"
              className="font-semibold text-brand hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>

        {/* Security note */}
        <div className="mt-6 rounded-2xl border border-sand-200 bg-sand-50 p-4">
          <div className="flex items-start gap-3">
            <span className="text-xl">🔐</span>
            <div>
              <p className="text-sm font-semibold text-ink">Secure reset</p>
              <p className="mt-0.5 text-xs leading-relaxed text-sand-600">
                The reset link expires in 1 hour and can only be used once. If
                you didn&apos;t request this, your account is safe — just ignore
                the email.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
