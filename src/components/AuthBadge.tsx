"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type User = { id: number; name: string; email: string } | null;

/**
 * Client component that shows "Sign in / Sign up" links or the user's
 * name + profile link. Fetches auth state from /api/auth/me on mount.
 */
export default function AuthBadge() {
  const [user, setUser] = useState<User>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        setUser(data.user ?? null);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  // Don't render anything until we know the auth state
  if (!loaded) return null;

  if (!user) {
    return (
      <nav className="hidden items-center gap-2 text-sm font-semibold md:flex">
        <Link
          href="/auth/signin"
          className="rounded-full px-4 py-2 text-ink/80 transition hover:bg-sand-100"
        >
          Sign in
        </Link>
        <Link
          href="/auth/signup"
          className="rounded-full bg-ink px-4 py-2 text-white transition hover:bg-ink/80"
        >
          Sign up
        </Link>
      </nav>
    );
  }

  return (
    <nav className="hidden items-center gap-2 text-sm font-semibold md:flex">
      <Link
        href="/profile"
        className="flex items-center gap-2 rounded-full px-3 py-2 transition hover:bg-sand-100"
      >
        <span className="brand-bg grid h-8 w-8 place-items-center rounded-full text-xs font-bold text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="text-ink/80">{user.name.split(" ")[0]}</span>
      </Link>
    </nav>
  );
}
