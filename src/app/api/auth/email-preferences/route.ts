import { NextResponse } from "next/server";
import { getModels } from "@/db/models";
import { getSession } from "@/lib/auth";

const PREF_FIELDS = [
  "newsletterOptIn",
  "prefBookingEmails",
  "prefCheckInReminders",
  "prefReviewReminders",
] as const;

/** GET — return current email preferences. */
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    }

    const { User } = await getModels();
    const user = await User.findOne({ id: session.userId })
      .select(PREF_FIELDS.join(" "))
      .lean();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (err) {
    console.error("[email-preferences] GET", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

/** PATCH — update email preferences. */
export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    }

    const body = await req.json();
    const updates: Record<string, boolean> = {};

    for (const field of PREF_FIELDS) {
      if (typeof body[field] === "boolean") updates[field] = body[field];
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid preferences provided" }, { status: 400 });
    }

    const { User } = await getModels();
    await User.updateOne(
      { id: session.userId },
      { $set: { ...updates, updatedAt: new Date() } },
    );

    return NextResponse.json({ message: "Preferences updated", ...updates });
  } catch (err) {
    console.error("[email-preferences] PATCH", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
