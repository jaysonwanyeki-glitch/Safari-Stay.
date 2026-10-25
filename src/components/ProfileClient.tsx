"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type User = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  emailVerified: boolean;
  newsletterOptIn: boolean;
  prefBookingEmails: boolean;
  prefCheckInReminders: boolean;
  prefReviewReminders: boolean;
  provider: string | null;
  createdAt: Date;
};

function PrefToggle({
  label,
  description,
  enabled,
  onChange,
  locked,
}: {
  label: string;
  description: string;
  enabled: boolean;
  onChange: () => void;
  locked?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex-1 pr-4">
        <p className="text-sm font-semibold text-ink">{label}</p>
        <p className="text-xs text-sand-600 mt-0.5">{description}</p>
      </div>
      <button
        onClick={onChange}
        disabled={locked}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
          enabled ? "bg-brand" : "bg-sand-300"
        }`}
        role="switch"
        aria-checked={enabled}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            enabled ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

function EmailPreferences({ user }: { user: User }) {
  const [prefs, setPrefs] = useState({
    newsletterOptIn: user.newsletterOptIn,
    prefBookingEmails: user.prefBookingEmails,
    prefCheckInReminders: user.prefCheckInReminders,
    prefReviewReminders: user.prefReviewReminders,
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function updatePref(key: keyof typeof prefs) {
    const newVal = !prefs[key];
    setPrefs((p) => ({ ...p, [key]: newVal }));
    setMsg("");
    setSaving(true);
    try {
      const res = await fetch("/api/auth/email-preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: newVal }),
      });
      if (!res.ok) {
        // Revert on failure
        setPrefs((p) => ({ ...p, [key]: !newVal }));
        setMsg("Failed to update. Please try again.");
      } else {
        setMsg("Preference saved!");
      }
    } catch {
      setPrefs((p) => ({ ...p, [key]: !newVal }));
      setMsg("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-3xl border border-sand-200 bg-white p-6 shadow-sm">
      <h2 className="mb-1 text-lg font-bold text-ink">📬 Email preferences</h2>
      <p className="mb-4 text-sm text-sand-600">
        Choose which emails you want to receive from SafariStay.
      </p>

      <div className="divide-y divide-sand-200">
        <PrefToggle
          label="Booking confirmations"
          description="Confirmation when you make a booking, payment receipt, and cancellation notices."
          enabled={prefs.prefBookingEmails}
          onChange={() => updatePref("prefBookingEmails")}
        />
        <PrefToggle
          label="Check-in reminders"
          description="A reminder 24 hours before your check-in with stay details, host info, and utilities."
          enabled={prefs.prefCheckInReminders}
          onChange={() => updatePref("prefCheckInReminders")}
        />
        <PrefToggle
          label="Review reminders"
          description="A friendly nudge 2 days after checkout to leave a review for your stay."
          enabled={prefs.prefReviewReminders}
          onChange={() => updatePref("prefReviewReminders")}
        />
        <PrefToggle
          label="Monthly newsletter"
          description="New listings, deals, and top-rated stays across Kenya — sent on the 1st of each month."
          enabled={prefs.newsletterOptIn}
          onChange={() => updatePref("newsletterOptIn")}
        />
      </div>

      {msg && <p className="mt-3 text-sm text-sand-600">{msg}</p>}
      {saving && <p className="mt-1 text-xs text-sand-400">Saving…</p>}
    </section>
  );
}

function VerificationBadge({ verified, email }: { verified: boolean; email: string }) {
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState("");

  if (verified) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700 border border-green-200">
        ✅ Email verified
      </span>
    );
  }

  async function handleResend() {
    setResending(true);
    setResendMsg("");
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setResendMsg(data.message || data.error || "Done!");
    } catch {
      setResendMsg("Network error.");
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-200">
        ⚠️ Email not verified
      </span>
      <button
        onClick={handleResend}
        disabled={resending}
        className="text-xs font-semibold text-brand hover:underline disabled:opacity-60"
      >
        {resending ? "Sending…" : "Resend verification email"}
      </button>
      {resendMsg && <span className="text-xs text-sand-600">{resendMsg}</span>}
    </div>
  );
}

export default function ProfileClient({ user }: { user: User }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErrMsg("");
    setSaving(true);

    try {
      const res = await fetch("/api/auth/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrMsg(data.error || "Failed to update profile.");
        return;
      }
      setMsg("Profile updated successfully!");
      router.refresh();
    } catch {
      setErrMsg("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErrMsg("");
    setChangingPw(true);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrMsg(data.error || "Failed to change password.");
        return;
      }
      setMsg("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
    } catch {
      setErrMsg("Network error. Please try again.");
    } finally {
      setChangingPw(false);
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/"
          className="text-sm font-semibold text-brand hover:underline"
        >
          ← Back to SafariStay
        </Link>
        <h1 className="font-display mt-3 text-3xl font-bold text-ink">
          Your account
        </h1>
        <p className="mt-1 text-sand-600">
          Manage your profile and keep your account secure.
        </p>
      </div>

      {/* Status messages */}
      {msg && (
        <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          ✅ {msg}
        </div>
      )}
      {errMsg && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errMsg}
        </div>
      )}

      {/* Profile info */}
      <section className="rounded-3xl border border-sand-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-ink">Profile details</h2>
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <label className="text-sm font-semibold text-ink">
                Email
              </label>
              <VerificationBadge verified={user.emailVerified} email={user.email} />
            </div>
            <input
              type="email"
              value={user.email}
              disabled
              className="w-full rounded-xl border border-sand-200 bg-sand-50 px-4 py-3 text-sm text-sand-600"
            />
            <p className="mt-1 text-xs text-sand-500">
              Email cannot be changed. Contact support if needed.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-ink">
              Full name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-xl border border-sand-300 px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-ink">
              Phone number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+254 712 345 678"
              className="w-full rounded-xl border border-sand-300 px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="brand-bg rounded-full px-6 py-2.5 text-sm font-bold text-white shadow-lg transition hover:shadow-xl disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </section>

      {/* Change password */}
      <section className="mt-6 rounded-3xl border border-sand-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-ink">Change password</h2>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold text-ink">
              Current password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full rounded-xl border border-sand-300 px-4 py-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-ink">
              New password
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-xl border border-sand-300 px-4 py-3 pr-12 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/10"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sand-500 hover:text-ink text-sm"
              >
                {showNewPassword ? "Hide" : "Show"}
              </button>
            </div>
            <p className="mt-1 text-xs text-sand-500">
              Min. 8 characters with a letter and a number.
            </p>
          </div>

          <button
            type="submit"
            disabled={changingPw}
            className="rounded-full border border-sand-300 px-6 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand disabled:opacity-60"
          >
            {changingPw ? "Updating…" : "Update password"}
          </button>
        </form>
      </section>

      {/* Security info */}
      <section className="mt-6 rounded-3xl border border-sand-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-ink">🛡️ Security</h2>
        <ul className="space-y-3 text-sm text-sand-700">
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-600">✓</span>
            <span>Passwords are hashed with bcrypt (12 salt rounds)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-600">✓</span>
            <span>Sessions use HttpOnly, Secure, SameSite=Lax cookies</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-600">✓</span>
            <span>SQL injection prevented by Drizzle ORM parameterized queries</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-600">✓</span>
            <span>CSRF protection via SameSite cookie policy</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-600">✓</span>
            <span>Rate limiting on sign-in and sign-up endpoints</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-600">✓</span>
            <span>Input validation and sanitization on all forms</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-green-600">✓</span>
            <span>Security headers (CSP, X-Frame-Options, etc.) via middleware</span>
          </li>
        </ul>
      </section>

      {/* Email preferences */}
      <EmailPreferences user={user} />

      {/* Sign out */}
      <div className="mt-8 flex justify-center">
        <button
          onClick={handleSignOut}
          className="rounded-full border border-red-300 px-6 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
