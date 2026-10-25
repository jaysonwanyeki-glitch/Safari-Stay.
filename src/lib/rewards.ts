/**
 * SafariRewards — loyalty program inspired by Wyndham Rewards.
 *
 * Tiers:
 *   Explorer  → 0 pts baseline (free to join)
 *   Scout     → 5,000 pts  (10% bonus on all earnings)
 *   Guide     → 15,000 pts (15% bonus + free upgrades)
 *   Legend    → 50,000 pts (20% bonus + VIP perks)
 *
 * Points: 1 pt per KES 10 spent on bookings (≈ 10 pts per dollar)
 * Bonus:  2x points on peak-season bookings, 1.5x on off-peak
 * Redemption: free nights, discounts, experiences
 */
import { getModels } from "@/db/models";

// ---------- Tier definitions ----------

export const TIERS = {
  explorer: {
    name: "Explorer",
    minPoints: 0,
    bonusPct: 0,
    perks: ["Earn points on every stay", "Member-only pricing (10% off)", "Free Wi-Fi at partner stays"],
    icon: "🌍",
    color: "#78716c", // stone-500
  },
  scout: {
    name: "Scout",
    minPoints: 5000,
    bonusPct: 10,
    perks: ["10% bonus on all point earnings", "Priority booking windows", "Early access to deals", "Member-only pricing (10% off)"],
    icon: "🧭",
    color: "#D97706", // amber-600
  },
  guide: {
    name: "Guide",
    minPoints: 15000,
    bonusPct: 15,
    perks: ["15% bonus on all earnings", "Free room upgrades (subject to availability)", "Complimentary airport transfer (1x/year)", "Dedicated support line"],
    icon: "🗺️",
    color: "#059669", // emerald-600
  },
  legend: {
    name: "Legend",
    minPoints: 50000,
    bonusPct: 20,
    perks: ["20% bonus on all earnings", "VIP lounge access", "Free night every 5th stay", "Personal safari concierge", "Complimentary transfers"],
    icon: "👑",
    color: "#7C3AED", // violet-600
  },
} as const;

export type TierKey = keyof typeof TIERS;

// ---------- Points earning ----------

/** Points earned per KES spent (base rate). */
const BASE_POINTS_PER_KES = 10; // 10 pts per KES 10 spent

/** Multipliers for different booking types. */
const PEAK_MULTIPLIER = 2;
const OFFPEAK_MULTIPLIER = 1.5;

/**
 * Calculate points earned for a booking.
 * @param totalKes - Total booking amount in KES
 * @param tier - Current user tier
 * @param isPeakSeason - Whether booking is during peak season
 * @returns Points to award (rounded down)
 */
export function calculatePointsEarned(
  totalKes: number,
  tier: TierKey,
  isPeakSeason: boolean = false,
): number {
  const basePoints = Math.floor(totalKes / 10);
  const tierBonus = 1 + TIERS[tier].bonusPct / 100;
  const seasonMultiplier = isPeakSeason ? PEAK_MULTIPLIER : OFFPEAK_MULTIPLIER;
  return Math.floor(basePoints * tierBonus * seasonMultiplier);
}

/**
 * Determine tier based on total points.
 */
export function getTierForPoints(points: number): TierKey {
  if (points >= TIERS.legend.minPoints) return "legend";
  if (points >= TIERS.guide.minPoints) return "guide";
  if (points >= TIERS.scout.minPoints) return "scout";
  return "explorer";
}

/**
 * Calculate how many more points needed for the next tier.
 */
export function pointsToNextTier(currentPoints: number): {
  nextTier: TierKey | null;
  pointsNeeded: number;
  progressPct: number;
} {
  const current = getTierForPoints(currentPoints);
  const tiers: TierKey[] = ["explorer", "scout", "guide", "legend"];
  const currentIdx = tiers.indexOf(current);

  if (currentIdx >= tiers.length - 1) {
    return { nextTier: null, pointsNeeded: 0, progressPct: 100 };
  }

  const next = tiers[currentIdx + 1];
  const nextMin = TIERS[next].minPoints;
  const currentMin = TIERS[current].minPoints;
  const pointsNeeded = nextMin - currentPoints;
  const range = nextMin - currentMin;
  const progressPct = Math.min(100, Math.floor(((currentPoints - currentMin) / range) * 100));

  return { nextTier: next, pointsNeeded, progressPct };
}

// ---------- Database helpers ----------

/**
 * Award points for a completed booking.
 */
export async function awardBookingPoints(
  userId: number,
  bookingId: number,
  totalKes: number,
  isPeakSeason: boolean = false,
): Promise<{ points: number; tier: TierKey }> {
  // Get current user tier
  const { User, LoyaltyTransaction } = await getModels();
  const user = await User.findOne({ id: userId })
    .select("loyaltyTier loyaltyPoints")
    .lean();

  if (!user) {
    throw new Error("User not found");
  }

  const tier = (user.loyaltyTier || "explorer") as TierKey;
  const points = calculatePointsEarned(totalKes, tier, isPeakSeason);
  const newTotal = (user.loyaltyPoints || 0) + points;
  const newTier = getTierForPoints(newTotal);

  // Update user points and tier
  await User.updateOne(
    { id: userId },
    {
      $set: {
        loyaltyPoints: newTotal,
        loyaltyTier: newTier,
        updatedAt: new Date(),
      },
      $inc: { totalNightsStayed: 1 },
    },
  );

  // Record transaction
  await LoyaltyTransaction.create({
    userId,
    bookingId,
    points,
    type: "booking",
    description: `Earned ${points} points for booking #${bookingId}`,
  });

  return { points, tier: newTier };
}

/**
 * Get user's loyalty summary.
 */
export async function getUserLoyaltySummary(userId: number) {
  const { User, LoyaltyTransaction } = await getModels();
  const user = await User.findOne({ id: userId })
    .select("loyaltyTier loyaltyPoints totalNightsStayed memberSince")
    .lean();

  if (!user) return null;

  const tier = (user.loyaltyTier || "explorer") as TierKey;
  const tierInfo = TIERS[tier];
  const progress = pointsToNextTier(user.loyaltyPoints || 0);

  // Get recent transactions
  const recentTransactions = await LoyaltyTransaction.find({ userId })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  return {
    tier,
    tierInfo,
    points: user.loyaltyPoints || 0,
    totalNights: user.totalNightsStayed || 0,
    memberSince: user.memberSince,
    progress,
    recentTransactions,
  };
}

/**
 * Get all available rewards from the catalog.
 */
export async function getRewardsCatalog() {
  const { RewardsCatalog } = await getModels();
  return RewardsCatalog.find({ active: true }).lean();
}

/**
 * Redeem a reward.
 */
export async function redeemReward(
  userId: number,
  rewardId: number,
): Promise<{ success: boolean; message: string }> {
  const { User, RewardsCatalog } = await getModels();

  // Get user points and tier
  const user = await User.findOne({ id: userId })
    .select("loyaltyPoints loyaltyTier")
    .lean();

  if (!user) {
    return { success: false, message: "User not found" };
  }

  const userPoints = user.loyaltyPoints || 0;
  const userTier = (user.loyaltyTier || "explorer") as TierKey;

  // Get reward details
  const reward = await RewardsCatalog.findOne({ id: rewardId }).lean();

  if (!reward) {
    return { success: false, message: "Reward not found" };
  }

  // Check tier requirement
  const tierOrder: TierKey[] = ["explorer", "scout", "guide", "legend"];
  if (tierOrder.indexOf(userTier) < tierOrder.indexOf(reward.minTier as TierKey)) {
    return { success: false, message: `Requires ${TIERS[reward.minTier as TierKey].name} tier or higher` };
  }

  // Check points balance
  if (userPoints < reward.pointsCost) {
    return { success: false, message: `Not enough points. You have ${userPoints}, need ${reward.pointsCost}` };
  }

  // Deduct points
  await User.updateOne(
    { id: userId },
    {
      $set: { loyaltyPoints: userPoints - reward.pointsCost, updatedAt: new Date() },
    },
  );

  // Record redemption
  const { LoyaltyTransaction } = await getModels();
  await LoyaltyTransaction.create({
    userId,
    points: -reward.pointsCost,
    type: "redemption",
    description: `Redeemed: ${reward.name}`,
  });

  return { success: true, message: `Successfully redeemed: ${reward.name}` };
}

/**
 * Get user's total points and tier (lightweight, for header display).
 */
export async function getUserPointsSummary(userId: number) {
  const { User } = await getModels();
  const user = await User.findOne({ id: userId })
    .select("loyaltyPoints loyaltyTier")
    .lean();

  if (!user) return null;

  return {
    points: user.loyaltyPoints || 0,
    tier: (user.loyaltyTier || "explorer") as TierKey,
  };
}
