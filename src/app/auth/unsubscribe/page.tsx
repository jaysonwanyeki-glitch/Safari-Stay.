"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Logo from "@/components/Logo";

function UnsubscribeContent() {
  const params = useSearchParams();
  const status = params.get("status");

  if (status === "unsubscribed") {
    return (
      <div className="text-center">
        <div className="mb-4 text-5xl">📭</div>
        <h1 className="font-display text-2xl font-bold text-ink">
          You&apos;ve been unsubscribed
        </h1>
        <p className="mt-3 text-sand-600">
          You won&apos;t receive any more monthly newsletters from SafariStay.
          You can still use the platform normally — browse stays, book, and
          manage your account.
        </p>
        <p className="mt-2 text-sm text-sand-500">
          Changed your mind? You can always resubscribe from your profile.
        </p>
        <Link
          href="/profile"
          className="mt-6 inline-block brand-bg rounded-full px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:shadow-xl"
        >
          Go to my profile →
        </Link>
      </div>
    );
  }

  if (status === "resubscribed") {
    return (
      <div className="text-center">
        <div className="mb-4 text-5xl">📬</div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Welcome back!
        </h1>
        <p className="mt-3 text-sand-600">
          You&apos;re now subscribed to the SafariStay monthly newsletter.
          We&apos;ll send you new listings, deals, and top picks on the 1st of
          each month.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block brand-bg rounded-full px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:shadow-xl"
        >
          Explore stays →
        </Link>
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <div className="text-center">
        <div className="mb-4 text-5xl">❓</div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Invalid link
        </h1>
        <p className="mt-3 text-sand-600">
          This unsubscribe link is invalid or has already been used.
        </p>
        <Link
          href="/profile"
          className="mt-6 inline-block text-sm font-semibold text-brand hover:underline"
        >
          Go to profile →
        </Link>
      </div>
    );
  }

  // Default / error
  return (
    <div className="text-center">
      <div className="mb-4 text-5xl">⚠️</div>
      <h1 className="font-display text-2xl font-bold text-ink">
        Something went wrong
      </h1>
      <p className="mt-3 text-sand-600">
        We couldn&apos;t process your request. Please try again or manage your
        preferences from your profile.
      </p>
      <Link
        href="/profile"
        className="mt-6 inline-block text-sm font-semibold text-brand hover:underline"
      >
        Go to profile →
      </Link>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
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
            <UnsubscribeContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
