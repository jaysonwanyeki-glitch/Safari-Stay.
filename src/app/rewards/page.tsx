import Link from "next/link";
import { T } from "@/components/Localized";
import { TIERS, type TierKey } from "@/lib/rewards";
import { getSession } from "@/lib/auth";
import { getUserLoyaltySummary, getRewardsCatalog } from "@/lib/rewards";
import RewardsClient from "./RewardsClient";

export const dynamic = "force-dynamic";

const TIER_ORDER: TierKey[] = ["explorer", "scout", "guide", "legend"];

export default async function RewardsPage() {
  const session = await getSession();
  let summary = null;
  let catalog: Awaited<ReturnType<typeof getRewardsCatalog>> = [];

  if (session) {
    summary = await getUserLoyaltySummary(session.userId);
  }

  catalog = await getRewardsCatalog();

  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      {/* Hero */}
      <section className="mb-12 rounded-3xl bg-gradient-to-br from-amber-600 via-amber-500 to-orange-500 p-8 text-white sm:p-12">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-amber-200">
          SafariRewards
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold sm:text-5xl">
          <T k="rewards.title" />
        </h1>
        <p className="mt-4 max-w-xl text-lg text-white/90">
          <T k="rewards.sub" />
        </p>

        {session && summary && (
          <div className="mt-8 flex flex-wrap gap-6">
            <div className="rounded-2xl bg-white/20 p-6 backdrop-blur-sm">
              <p className="text-sm text-amber-200">
                <T k="rewards.yourTier" />
              </p>
              <p className="mt-1 text-3xl font-extrabold">
                {TIERS[summary.tier].icon} {TIERS[summary.tier].name}
              </p>
            </div>
            <div className="rounded-2xl bg-white/20 p-6 backdrop-blur-sm">
              <p className="text-sm text-amber-200">
                <T k="rewards.yourPoints" />
              </p>
              <p className="mt-1 text-3xl font-extrabold">
                {summary.points.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-white/20 p-6 backdrop-blur-sm">
              <p className="text-sm text-amber-200">
                <T k="rewards.nightsStayed" />
              </p>
              <p className="mt-1 text-3xl font-extrabold">
                {summary.totalNights}
              </p>
            </div>
          </div>
        )}

        {!session && (
          <div className="mt-8">
            <Link
              href="/auth/signup"
              className="inline-block rounded-full bg-white px-7 py-3.5 text-sm font-bold text-amber-700 shadow-xl transition hover:bg-amber-50"
            >
              <T k="rewards.joinFree" />
            </Link>
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="mb-12">
        <h2 className="mb-6 font-display text-2xl font-bold sm:text-3xl">
          <T k="rewards.howItWorks" />
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {[
            { icon: "🏠", t: "rewards.step1t" as const, b: "rewards.step1b" as const },
            { icon: "⭐", t: "rewards.step2t" as const, b: "rewards.step2b" as const },
            { icon: "🎁", t: "rewards.step3t" as const, b: "rewards.step3b" as const },
          ].map((step) => (
            <div
              key={step.t}
              className="rounded-2xl border border-sand-200 bg-white/90 p-6 shadow-sm"
            >
              <div className="text-3xl">{step.icon}</div>
              <h3 className="mt-3 font-bold">
                <T k={step.t} />
              </h3>
              <p className="mt-1 text-sm text-sand-700">
                <T k={step.b} />
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Tiers */}
      <section className="mb-12">
        <h2 className="mb-6 font-display text-2xl font-bold sm:text-3xl">
          <T k="rewards.tiersTitle" />
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TIER_ORDER.map((tierKey) => {
            const tier = TIERS[tierKey];
            const isCurrentTier = summary?.tier === tierKey;
            return (
              <div
                key={tierKey}
                className={`rounded-2xl border-2 p-6 transition ${
                  isCurrentTier
                    ? "border-amber-500 bg-amber-50 shadow-lg"
                    : "border-sand-200 bg-white/90 shadow-sm hover:shadow-md"
                }`}
              >
                {isCurrentTier && (
                  <span className="mb-3 inline-block rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white">
                    <T k="rewards.currentTier" />
                  </span>
                )}
                <div className="text-4xl">{tier.icon}</div>
                <h3 className="mt-3 text-xl font-bold" style={{ color: tier.color }}>
                  {tier.name}
                </h3>
                <p className="mt-1 text-sm text-sand-600">
                  {tier.minPoints.toLocaleString()} <T k="rewards.pointsRequired" />
                </p>
                {tier.bonusPct > 0 && (
                  <p className="mt-2 text-sm font-semibold text-amber-600">
                    +{tier.bonusPct}% <T k="rewards.bonusEarning" />
                  </p>
                )}
                <ul className="mt-4 space-y-2">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2 text-sm text-sand-700">
                      <span className="mt-0.5 text-amber-500">✓</span>
                      {perk}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Points earning */}
      <section className="mb-12 rounded-2xl border border-sand-200 bg-white/90 p-8 shadow-sm">
        <h2 className="mb-4 font-display text-2xl font-bold sm:text-3xl">
          <T k="rewards.earnTitle" />
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <h3 className="font-bold text-amber-600">
              <T k="rewards.baseRate" />
            </h3>
            <p className="mt-1 text-sm text-sand-700">
              <T k="rewards.baseRateDesc" />
            </p>
          </div>
          <div>
            <h3 className="font-bold text-amber-600">
              <T k="rewards.peakBonus" />
            </h3>
            <p className="mt-1 text-sm text-sand-700">
              <T k="rewards.peakBonusDesc" />
            </p>
          </div>
          <div>
            <h3 className="font-bold text-amber-600">
              <T k="rewards.memberPricing" />
            </h3>
            <p className="mt-1 text-sm text-sand-700">
              <T k="rewards.memberPricingDesc" />
            </p>
          </div>
          <div>
            <h3 className="font-bold text-amber-600">
              <T k="rewards.tierBonus" />
            </h3>
            <p className="mt-1 text-sm text-sand-700">
              <T k="rewards.tierBonusDesc" />
            </p>
          </div>
        </div>
      </section>

      {/* Redeem */}
      {catalog.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-6 font-display text-2xl font-bold sm:text-3xl">
            <T k="rewards.redeemTitle" />
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.map((reward) => (
              <div
                key={reward.id}
                className="rounded-2xl border border-sand-200 bg-white/90 p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold">{reward.name}</h3>
                    <p className="mt-1 text-sm text-sand-600">{reward.description}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-700">
                    {reward.pointsCost.toLocaleString()} pts
                  </span>
                </div>
                {reward.valueKes && (
                  <p className="mt-3 text-sm text-sand-500">
                    ≈ KES {reward.valueKes.toLocaleString()} value
                  </p>
                )}
                <p className="mt-1 text-xs text-sand-400">
                  <T k="rewards.minTier" />: {TIERS[reward.minTier as TierKey]?.name || reward.minTier}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Client-side interactive components */}
      {session && summary && (
        <RewardsClient summary={summary} catalog={catalog} />
      )}

      {/* CTA */}
      {!session && (
        <section className="rounded-3xl bg-gradient-to-br from-amber-600 to-orange-500 p-8 text-center text-white sm:p-12">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">
            <T k="rewards.ctaTitle" />
          </h2>
          <p className="mt-2 text-white/90">
            <T k="rewards.ctaSub" />
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Link
              href="/auth/signup"
              className="rounded-full bg-white px-7 py-3.5 text-sm font-bold text-amber-700 shadow-xl transition hover:bg-amber-50"
            >
              <T k="rewards.joinFree" />
            </Link>
            <Link
              href="/listings"
              className="rounded-full border border-white/60 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
            >
              <T k="rewards.exploreStays" />
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
