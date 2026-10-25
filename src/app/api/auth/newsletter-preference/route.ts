import { NextResponse } from "next/server";
import { getSession, setNewsletterOptIn } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    }

    const body = await req.json();
    const { optIn } = body;

    if (typeof optIn !== "boolean") {
      return NextResponse.json(
        { error: "Invalid preference value." },
        { status: 400 },
      );
    }

    await setNewsletterOptIn(session.userId, optIn);

    return NextResponse.json({
      message: optIn ? "Subscribed to newsletter" : "Unsubscribed from newsletter",
      optIn,
    });
  } catch (err) {
    console.error("[newsletter-preference]", err);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 },
    );
  }
}
