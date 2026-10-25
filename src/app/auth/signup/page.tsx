"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Logo from "@/components/Logo";
import GoogleSignInButton from "@/components/GoogleSignInButton";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      setSuccess(true);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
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
              Check your inbox!
            </h1>
            <p className="mt-3 text-sand-600">
              We sent a verification link to <strong>{email}</strong>.
              Click the link in the email to activate your account.
            </p>
            <p className="mt-2 text-sm text-sand-500">
              The link expires in 24 hours. Check your spam folder if you don&apos;t see it.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                href="/auth/verify-email"
                className="brand-bg rounded-full px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:shadow-xl"
              >
                I verified — continue →
              </Link>
              <Link
                href="/"
                className="rounded-full border border-sand-300 px-6 py-3 text-sm font-bold text-ink transition hover:border-brand hover:text-brand"
              >
                Continue browsing stays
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
            Create your account
          </h1>
          <p className="mt-2 text-sand-600">
            Join thousands of travellers exploring Kenya&apos;s best stays.
          </p>
        </div>

        {/* Sign-up form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-sand-200 bg-white p-8 shadow-lg"
        >
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {/* Name */}
            <div>
              <label
                htmlFor="name"
                className="mb-1 block text-sm font-semibold text-ink"
              >
                Full name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Wanjiku Kamau"
                className="w-full rounded-xl border border-sand-300 px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
              />
            </div>

            {/* Email */}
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
                className="w-full rounded-xl border border-sand-300 px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
              />
            </div>

            {/* Phone */}
            <div>
              <label
                htmlFor="phone"
                className="mb-1 block text-sm font-semibold text-ink"
              >
                Phone number{" "}
                <span className="text-sand-500 font-normal">(optional)</span>
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+254 712 345 678"
                className="w-full rounded-xl border border-sand-300 px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-sm font-semibold text-ink"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
              <p className="mt-1 text-xs text-sand-500">
                Must be at least 8 characters with a letter and a number.
              </p>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full brand-bg rounded-full py-3.5 text-sm font-bold text-white shadow-lg transition hover:shadow-xl disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Create account"}
          </button>

          {/* Google sign-in */}
          <div className="mt-4">
            <GoogleSignInButton />
          </div>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-sand-200" />
            <span className="text-xs text-sand-500">or continue with email</span>
            <div className="h-px flex-1 bg-sand-200" />
          </div>

          {/* Sign in link */}
          <p className="text-center text-sm text-sand-600">
            Already have an account?{" "}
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
            <span className="text-xl">🛡️</span>
            <div>
              <p className="text-sm font-semibold text-ink">Your data is safe</p>
              <p className="mt-0.5 text-xs leading-relaxed text-sand-600">
                Passwords are encrypted and never stored in plain text. Sessions
                use secure HttpOnly cookies. We never sell or share your personal
                information.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
