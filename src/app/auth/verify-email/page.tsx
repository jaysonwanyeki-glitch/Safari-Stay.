"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Logo from "@/components/Logo";

function VerifyContent() {
  const params = useSearchParams();
  const status = params.get("status"); // "success" | "expired" | "invalid" | "error" | null
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState("");
  const [resendEmail, setResendEmail] = useState("");

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    setResending(true);
    setResendMsg("");

    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resendEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResendMsg(data.error || "Failed to resend. Try again.");
      } else {
        setResendMsg("✅ Verification email sent! Check your inbox.");
      }
    } catch {
      setResendMsg("Network error. Please try again.");
    } finally {
      setResending(false);
    }
  }

  // Success state
  if (status === "success") {
    return (
      <div className="text-center">
        <div className="mb-6 text-6xl">✅</div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Email verified!
        </h1>
        <p className="mt-3 text-sand-600">
          Your SafariStay account is now active. You can access all features.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block brand-bg rounded-full px-8 py-3.5 text-sm font-bold text-white shadow-lg transition hover:shadow-xl"
        >
          Start exploring stays →
        </Link>
      </div>
    );
  }

  // Expired or invalid token
  if (status === "expired" || status === "invalid") {
    return (
      <div className="text-center">
        <div className="mb-6 text-6xl">⏰</div>
        <h1 className="font-display text-3xl font-bold text-ink">
          {status === "expired" ? "Link expired" : "Invalid link"}
        </h1>
        <p className="mt-3 text-sand-600">
          {status === "expired"
            ? "Your verification link has expired (valid for 24 hours). Enter your email below to get a new one."
            : "This verification link is invalid. Enter your email below to get a new one."}
        </p>

        <form onSubmit={handleResend} className="mt-8 max-w-sm mx-auto">
          <label className="mb-2 block text-sm font-semibold text-left text-ink">
            Your email address
          </label>
          <input
            type="email"
            required
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-sand-300 px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
          <button
            type="submit"
            disabled={resending}
            className="mt-4 w-full brand-bg rounded-full py-3 text-sm font-bold text-white shadow-lg transition hover:shadow-xl disabled:opacity-60"
          >
            {resending ? "Sending…" : "Resend verification email"}
          </button>
          {resendMsg && (
            <p className="mt-3 text-sm text-sand-700">{resendMsg}</p>
          )}
        </form>

        <Link
          href="/auth/signin"
          className="mt-6 inline-block text-sm font-semibold text-brand hover:underline"
        >
          ← Back to sign in
        </Link>
      </div>
    );
  }

  // Error state
  if (status === "error") {
    return (
      <div className="text-center">
        <div className="mb-6 text-6xl">❌</div>
        <h1 className="font-display text-3xl font-bold text-ink">
          Something went wrong
        </h1>
        <p className="mt-3 text-sand-600">
          We couldn&apos;t verify your email. Please try the link again or
          request a new one.
        </p>
        <Link
          href="/auth/signin"
          className="mt-8 inline-block text-sm font-semibold text-brand hover:underline"
        >
          ← Back to sign in
        </Link>
      </div>
    );
  }

  // Default: pending / instruction page
  return (
    <div className="text-center">
      <div className="mb-6 text-6xl">📧</div>
      <h1 className="font-display text-3xl font-bold text-ink">
        Check your inbox
      </h1>
      <p className="mt-3 max-w-md mx-auto text-sand-600">
        We sent a verification link to your email address. Click the link in the
        email to verify your account. The link expires in 24 hours.
      </p>

      <div className="mt-6 rounded-2xl border border-sand-200 bg-sand-50 p-5 text-left max-w-md mx-auto">
        <p className="text-sm font-semibold text-ink">Didn&apos;t get the email?</p>
        <ul className="mt-2 space-y-1 text-sm text-sand-600">
          <li>• Check your spam / junk folder</li>
          <li>• Make sure you entered the right email</li>
          <li>• Wait a few minutes — it can take a moment</li>
        </ul>

        <form onSubmit={handleResend} className="mt-4">
          <input
            type="email"
            required
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            placeholder="Enter your email to resend"
            className="w-full rounded-xl border border-sand-300 px-4 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
          <button
            type="submit"
            disabled={resending}
            className="mt-3 w-full rounded-full border border-sand-300 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand disabled:opacity-60"
          >
            {resending ? "Sending…" : "Resend verification email"}
          </button>
          {resendMsg && (
            <p className="mt-2 text-sm text-sand-700">{resendMsg}</p>
          )}
        </form>
      </div>

      <Link
        href="/"
        className="mt-8 inline-block text-sm font-semibold text-brand hover:underline"
      >
        Continue browsing stays →
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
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
            <VerifyContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
