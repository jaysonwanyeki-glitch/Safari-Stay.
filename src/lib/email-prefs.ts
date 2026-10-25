import { getModels } from "@/db/models";

type EmailType = "booking" | "checkin_reminder" | "review_reminder" | "newsletter";

const PREF_FIELD = {
  booking: "prefBookingEmails",
  checkin_reminder: "prefCheckInReminders",
  review_reminder: "prefReviewReminders",
  newsletter: "newsletterOptIn",
} as const;

const PREF_FIELDS = [
  "prefBookingEmails",
  "prefCheckInReminders",
  "prefReviewReminders",
  "newsletterOptIn",
] as const;

/**
 * Check if a user has opted in to a specific email type.
 * Returns true by default if the user doesn't exist or the field is unset
 * (backward compatibility with older accounts).
 */
export async function hasEmailPref(
  userId: number,
  type: EmailType,
): Promise<boolean> {
  const { User } = await getModels();
  const user = await User.findOne({ id: userId }).select(PREF_FIELDS.join(" ")).lean();
  if (!user) return true; // unknown user — don't block

  const r = user as Record<string, unknown>;
  return (r[PREF_FIELD[type]] as boolean | undefined) ?? true;
}

/**
 * Check if a user has opted in to a specific email type by email address.
 * Used by the cron routes which only have the email, not the user ID.
 */
export async function hasEmailPrefByEmail(
  email: string,
): Promise<{ optedIn: boolean; userId: number } | null>;
export async function hasEmailPrefByEmail(
  email: string,
  type: EmailType,
): Promise<{ optedIn: boolean; userId: number } | null>;
export async function hasEmailPrefByEmail(
  email: string,
  type: EmailType = "booking",
): Promise<{ optedIn: boolean; userId: number } | null> {
  const { User } = await getModels();
  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select("id " + PREF_FIELDS.join(" "))
    .lean();
  if (!user) return null;

  const r = user as Record<string, unknown>;
  return {
    optedIn: (r[PREF_FIELD[type]] as boolean | undefined) ?? true,
    userId: user.id,
  };
}
