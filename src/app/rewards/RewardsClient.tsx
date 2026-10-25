"use client";

import { useState } from "react";
import { T } from "@/components/Localized";

interface Transaction {
  id: number;
  points: number;
  type: string;
  description: string;
  createdAt: Date | string;
}

interface Summary {
  tier: string;
  tierInfo: {
    name: string;
    icon: string;
    color: string;
    bonusPct: number;
    perks: readonly string[];
  };
  points: number;
  totalNights: number;
  memberSince: Date | string;
  progress: {
    nextTier: string | null;
    pointsNeeded: number;
    progressPct: number;
  };
  recentTransactions: Transaction[];
}

interface Reward {
  id: number;
  name: string;
  description: string;
  pointsCost: number;
  category: string;
  valueKes: number | null;
  minTier: string;
  active: boolean;
}

export default function RewardsClient({
  summary,
  catalog,
}: {
  summary: Summary;
  catalog: Reward[];
}) {
  const [redeeming, setRedeeming] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleRedeem = async (rewardId: number) => {
    setRedeeming(rewardId);
    setMessage(null);

    try {
      const res = await fetch("/api/rewards/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rewardId }),
      });
      const data = await res.json();

      if (res.ok) {
        setMessage(`✅ ${data.message}`);
      } else {
        setMessage(`❌ ${data.error}`);
      }
    } catch {
      setMessage("❌ Something went wrong. Please try again.");
    } finally {
      setRedeeming(null);
    }
  };

  return (
    <>
      {/* Progress bar */}
      {summary.progress.nextTier && (
        <section className="mb-12">
          <h2 className="mb-4 font-display text-2xl font-bold sm:text-3xl">
            <T k="rewards.yourProgress" />
          </h2>
          <div className="rounded-2xl border border-sand-200 bg-white/90 p-6 shadow-sm">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">
                {summary.tierInfo.icon} {summary.tierInfo.name}
              </span>
              <span className="text-sand-600">
                {summary.progress.pointsNeeded.toLocaleString()} <T k="rewards.pointsToNext" />
              </span>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-sand-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
                style={{ width: `${summary.progress.progressPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-sand-500">
              {summary.progress.progressPct}% <T k="rewards.toNextTier" />
            </p>
          </div>
        </section>
      )}

      {/* Recent transactions */}
      {summary.recentTransactions.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-4 font-display text-2xl font-bold sm:text-3xl">
            <T k="rewards.recentActivity" />
          </h2>
          <div className="rounded-2xl border border-sand-200 bg-white/90 shadow-sm">
            <div className="divide-y divide-sand-100">
              {summary.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between px-6 py-4"
                >
                  <div>
                    <p className="text-sm font-medium">{tx.description}</p>
                    <p className="text-xs text-sand-500">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`font-bold ${
                      tx.points > 0 ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {tx.points > 0 ? "+" : ""}
                    {tx.points.toLocaleString()} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Redemption section */}
      {message && (
        <div className="mb-6 rounded-2xl bg-sand-50 p-4 text-center text-sm">
          {message}
        </div>
      )}

      {/* Member pricing banner */}
      <section className="mb-12 rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div className="text-4xl">🏷️</div>
          <div className="flex-1">
            <h3 className="font-bold text-amber-800">
              <T k="rewards.memberPricingActive" />
            </h3>
            <p className="mt-1 text-sm text-amber-700">
              <T k="rewards.memberPricingActiveDesc" />
            </p>
          </div>
          <span className="rounded-full bg-amber-600 px-4 py-2 text-sm font-bold text-white">
            10% <T k="rewards.off" />
          </span>
        </div>
      </section>
    </>
  );
}
