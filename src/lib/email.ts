import { Resend } from "resend";

// Resend client — initialised lazily so the build never fails
// when the API key isn't set (e.g. during `next build`).
let _resend: Resend | null = null;

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!_resend) _resend = new Resend(key);
  return _resend;
}

const FROM_NAME = "SafariStay";
const FROM_EMAIL =
  process.env.EMAIL_FROM || "SafariStay <no-reply@resend.dev>";

// --------------- helpers ---------------

/** Base URL for the live site (used in verification links). */
export function getBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

// --------------- emails ---------------

/** Send the email-verification link to a newly signed-up user. */
export async function sendVerificationEmail({
  name,
  email,
  token,
}: {
  name: string;
  email: string;
  token: string;
}): Promise<{ ok: boolean; error?: string }> {
  const baseUrl = getBaseUrl();
  const verifyUrl = `${baseUrl}/auth/verify-email?token=${token}`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;font-family:Inter,system-ui,sans-serif;background:#fbf7ee;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
        <tr><td style="background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);padding:32px 40px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;">🦁 SafariStay</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="margin:0 0 12px;color:#2a2118;font-size:22px;font-weight:700;">Verify your email</h2>
          <p style="margin:0 0 8px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            Hi ${name},
          </p>
          <p style="margin:0 0 24px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            Thanks for signing up! Click the button below to verify your email address and activate your SafariStay account.
          </p>
          <a href="${verifyUrl}" style="display:inline-block;background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:50px;font-weight:700;font-size:15px;">
            Verify my email →
          </a>
          <p style="margin:24px 0 0;color:#8a7950;font-size:13px;line-height:1.5;">
            This link expires in 24 hours. If you didn't create an account, you can safely ignore this email.
          </p>
        </td></tr>
        <tr><td style="padding:20px 40px;background:#f5eddc;text-align:center;">
          <p style="margin:0;color:#8a7950;font-size:12px;">© ${new Date().getFullYear()} SafariStay — Real stays. Real rates. Real Kenya.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const resend = getResend();
  if (!resend) {
    // Dev mode — log instead of sending
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("📧 EMAIL VERIFICATION (dev mode)");
    console.log(`   To: ${email}`);
    console.log(`   Verify link: ${verifyUrl}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    return { ok: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [email],
      subject: `Verify your SafariStay email, ${name}`,
      html,
    });

    if (error) {
      console.error("[email] Resend error:", error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Send error:", err);
    return { ok: false, error: "Failed to send email" };
  }
}

/** Resend a verification email (e.g. user clicks "resend"). */
export async function resendVerificationEmail({
  name,
  email,
  token,
}: {
  name: string;
  email: string;
  token: string;
}): Promise<{ ok: boolean; error?: string }> {
  return sendVerificationEmail({ name, email, token });
}

// --------------- password reset email ---------------

/** Send a password-reset link. */
export async function sendPasswordResetEmail({
  name,
  email,
  token,
}: {
  name: string;
  email: string;
  token: string;
}): Promise<{ ok: boolean; error?: string }> {
  const baseUrl = getBaseUrl();
  const resetUrl = `${baseUrl}/auth/reset-password?token=${token}`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;font-family:Inter,system-ui,sans-serif;background:#fbf7ee;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
        <tr><td style="background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);padding:32px 40px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;">🦁 SafariStay</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="margin:0 0 12px;color:#2a2118;font-size:22px;font-weight:700;">Reset your password</h2>
          <p style="margin:0 0 8px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            Hi ${name},
          </p>
          <p style="margin:0 0 24px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            We received a request to reset your SafariStay password. Click the button below to choose a new password. This link expires in <strong>1 hour</strong>.
          </p>
          <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:50px;font-weight:700;font-size:15px;">
            Reset my password →
          </a>
          <p style="margin:24px 0 0;color:#8a7950;font-size:13px;line-height:1.5;">
            If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.
          </p>
        </td></tr>
        <tr><td style="padding:20px 40px;background:#f5eddc;text-align:center;">
          <p style="margin:0;color:#8a7950;font-size:12px;">© ${new Date().getFullYear()} SafariStay — Real stays. Real rates. Real Kenya.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const resend = getResend();
  if (!resend) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("📧 PASSWORD RESET (dev mode)");
    console.log(`   To: ${email}`);
    console.log(`   Reset link: ${resetUrl}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    return { ok: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [email],
      subject: `Reset your SafariStay password`,
      html,
    });

    if (error) {
      console.error("[email] Resend error:", error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Send error:", err);
    return { ok: false, error: "Failed to send email" };
  }
}

// --------------- booking confirmation emails ---------------

type BookingEmailData = {
  guestName: string;
  guestEmail: string;
  ref: string;
  listingTitle: string;
  listingLocation: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalKes: number;
  paymentMethod: string;
  hostName?: string;
};

function bookingConfirmHtml(b: BookingEmailData): string {
  const baseUrl = getBaseUrl();
  const bookingUrl = `${baseUrl}/bookings`;
  const isConfirmed = b.paymentMethod === "property";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;font-family:Inter,system-ui,sans-serif;background:#fbf7ee;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
        <tr><td style="background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);padding:32px 40px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;">🦁 SafariStay</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="margin:0 0 12px;color:#2a2118;font-size:22px;font-weight:700;">${isConfirmed ? "Booking confirmed! 🎉" : "Booking received — awaiting M-Pesa 💳"}</h2>
          <p style="margin:0 0 8px;color:#6e5f3e;font-size:15px;line-height:1.6;">Hi ${b.guestName},</p>
          <p style="margin:0 0 24px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            ${isConfirmed
              ? `Your stay at <strong>${b.listingTitle}</strong> in ${b.listingLocation} is confirmed! Here are your details:`
              : `We've received your booking for <strong>${b.listingTitle}</strong> in ${b.listingLocation}. Once your M-Pesa payment is confirmed, we'll send you a confirmation email.`
            }
          </p>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5eddc;border-radius:16px;padding:24px;margin-bottom:24px;">
            <tr><td style="padding:12px 0;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Reference</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.ref}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Stay</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.listingTitle}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Location</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.listingLocation}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Check-in</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.checkIn}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Check-out</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.checkOut}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Duration</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.nights} night${b.nights > 1 ? "s" : ""}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Guests</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.guests}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Total</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:14px;font-weight:800;text-align:right;">KES ${b.totalKes.toLocaleString()}</td>
                </tr>
              </table>
            </td></tr>
          </table>

          <a href="${bookingUrl}" style="display:inline-block;background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:50px;font-weight:700;font-size:15px;">
            View my booking →
          </a>

          ${b.hostName ? `<p style="margin:24px 0 0;color:#6e5f3e;font-size:14px;line-height:1.5;">Your host <strong>${b.hostName}</strong> will be in touch with check-in details.</p>` : ""}
        </td></tr>
        <tr><td style="padding:20px 40px;background:#f5eddc;text-align:center;">
          <p style="margin:0;color:#8a7950;font-size:12px;">© ${new Date().getFullYear()} SafariStay — Real stays. Real rates. Real Kenya.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Send booking confirmation email (or "awaiting payment" for M-Pesa). */
export async function sendBookingConfirmationEmail(
  data: BookingEmailData,
): Promise<{ ok: boolean; error?: string }> {
  const isConfirmed = data.paymentMethod === "property";
  const subject = isConfirmed
    ? `Booking confirmed! ${data.listingTitle} — ${data.ref}`
    : `Booking received — ${data.listingTitle} — ${data.ref}`;

  const resend = getResend();
  if (!resend) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`📧 BOOKING CONFIRMATION (dev mode)`);
    console.log(`   To: ${data.guestEmail}`);
    console.log(`   Ref: ${data.ref}`);
    console.log(`   Stay: ${data.listingTitle}`);
    console.log(`   Dates: ${data.checkIn} → ${data.checkOut} (${data.nights} nights)`);
    console.log(`   Total: KES ${data.totalKes.toLocaleString()}`);
    console.log(`   Status: ${isConfirmed ? "confirmed" : "awaiting M-Pesa"}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    return { ok: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [data.guestEmail],
      subject,
      html: bookingConfirmHtml(data),
    });
    if (error) {
      console.error("[email] Booking confirmation error:", error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Booking confirmation send error:", err);
    return { ok: false, error: "Failed to send email" };
  }
}

// --------------- payment confirmed (M-Pesa → confirmed) ---------------

type PaymentConfirmedData = {
  guestName: string;
  guestEmail: string;
  ref: string;
  listingTitle: string;
  listingLocation: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalKes: number;
};

function paymentConfirmedHtml(b: PaymentConfirmedData): string {
  const baseUrl = getBaseUrl();
  const bookingUrl = `${baseUrl}/bookings`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;font-family:Inter,system-ui,sans-serif;background:#fbf7ee;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
        <tr><td style="background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);padding:32px 40px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;">🦁 SafariStay</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="margin:0 0 12px;color:#2a2118;font-size:22px;font-weight:700;">Payment confirmed! 🎉</h2>
          <p style="margin:0 0 8px;color:#6e5f3e;font-size:15px;line-height:1.6;">Hi ${b.guestName},</p>
          <p style="margin:0 0 24px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            Your M-Pesa payment of <strong>KES ${b.totalKes.toLocaleString()}</strong> for <strong>${b.listingTitle}</strong> in ${b.listingLocation} has been confirmed. Your booking is now fully confirmed!
          </p>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:16px;padding:24px;margin-bottom:24px;">
            <tr><td>
              <p style="margin:0 0 8px;color:#166534;font-size:14px;font-weight:700;">✅ Payment received</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Reference</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.ref}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Stay</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.listingTitle}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Check-in</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.checkIn}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Check-out</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.checkOut}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Duration</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.nights} night${b.nights > 1 ? "s" : ""}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Amount paid</td>
                  <td style="padding:4px 0;color:#166534;font-size:14px;font-weight:800;text-align:right;">KES ${b.totalKes.toLocaleString()}</td>
                </tr>
              </table>
            </td></tr>
          </table>

          <a href="${bookingUrl}" style="display:inline-block;background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:50px;font-weight:700;font-size:15px;">
            View my booking →
          </a>
        </td></tr>
        <tr><td style="padding:20px 40px;background:#f5eddc;text-align:center;">
          <p style="margin:0;color:#8a7950;font-size:12px;">© ${new Date().getFullYear()} SafariStay — Real stays. Real rates. Real Kenya.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Send a "payment confirmed" email after M-Pesa webhook succeeds. */
export async function sendPaymentConfirmedEmail(
  data: PaymentConfirmedData,
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend();
  if (!resend) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`📧 PAYMENT CONFIRMED (dev mode)`);
    console.log(`   To: ${data.guestEmail}`);
    console.log(`   Ref: ${data.ref}`);
    console.log(`   Amount: KES ${data.totalKes.toLocaleString()}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    return { ok: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [data.guestEmail],
      subject: `Payment confirmed! ${data.listingTitle} — ${data.ref}`,
      html: paymentConfirmedHtml(data),
    });
    if (error) {
      console.error("[email] Payment confirmed error:", error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Payment confirmed send error:", err);
    return { ok: false, error: "Failed to send email" };
  }
}

// --------------- booking cancellation email ---------------

type BookingCancelledData = {
  guestName: string;
  guestEmail: string;
  ref: string;
  listingTitle: string;
  checkIn: string;
  checkOut: string;
  totalKes: number;
  paymentMethod: string;
};

function bookingCancelledHtml(b: BookingCancelledData): string {
  const baseUrl = getBaseUrl();
  const staysUrl = `${baseUrl}/listings`;
  const isMpesa = b.paymentMethod === "mpesa";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;font-family:Inter,system-ui,sans-serif;background:#fbf7ee;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
        <tr><td style="background:#2a2118;padding:32px 40px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;">🦁 SafariStay</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="margin:0 0 12px;color:#2a2118;font-size:22px;font-weight:700;">Booking cancelled</h2>
          <p style="margin:0 0 8px;color:#6e5f3e;font-size:15px;line-height:1.6;">Hi ${b.guestName},</p>
          <p style="margin:0 0 24px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            Your booking for <strong>${b.listingTitle}</strong> (${b.checkIn} → ${b.checkOut}) has been cancelled.
          </p>

          ${isMpesa ? `<p style="margin:0 0 24px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            Your refund of <strong>KES ${b.totalKes.toLocaleString()}</strong> will be processed back to your M-Pesa within 3–5 business days.
          </p>` : ""}

          <a href="${staysUrl}" style="display:inline-block;background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:50px;font-weight:700;font-size:15px;">
            Browse other stays →
          </a>
        </td></tr>
        <tr><td style="padding:20px 40px;background:#f5eddc;text-align:center;">
          <p style="margin:0;color:#8a7950;font-size:12px;">© ${new Date().getFullYear()} SafariStay — Real stays. Real rates. Real Kenya.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Send a cancellation confirmation email. */
export async function sendBookingCancelledEmail(
  data: BookingCancelledData,
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend();
  if (!resend) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`📧 BOOKING CANCELLED (dev mode)`);
    console.log(`   To: ${data.guestEmail}`);
    console.log(`   Ref: ${data.ref}`);
    console.log(`   Stay: ${data.listingTitle}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    return { ok: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [data.guestEmail],
      subject: `Booking cancelled — ${data.listingTitle} — ${data.ref}`,
      html: bookingCancelledHtml(data),
    });
    if (error) {
      console.error("[email] Booking cancelled error:", error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Booking cancelled send error:", err);
    return { ok: false, error: "Failed to send email" };
  }
}

// --------------- check-in reminder (24h before arrival) ---------------

type CheckInReminderData = {
  guestName: string;
  guestEmail: string;
  ref: string;
  listingTitle: string;
  listingLocation: string;
  listingRegion: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  hostName: string;
  hostPhone: string | null;
  checkInTime: string;
  checkOutTime: string;
  powerBackup: string;
  waterSource: string;
  wifiType: string;
};

const POWER_LABELS: Record<string, string> = {
  generator: "⚡ Generator backup",
  solar: "☀️ Solar-powered",
  grid: "🔌 Grid power only",
};
const WATER_LABELS: Record<string, string> = {
  borehole: "💧 Borehole water",
  municipal: "🚰 Municipal supply",
  treated: "🧪 Treated water",
};
const WIFI_LABELS: Record<string, string> = {
  fibre: "📶 Fibre Wi-Fi",
  starlink: "🛰️ Starlink Wi-Fi",
  hotspot: "📱 Mobile hotspot",
  none: "📴 No Wi-Fi",
};

function checkInReminderHtml(b: CheckInReminderData): string {
  const baseUrl = getBaseUrl();
  const bookingUrl = `${baseUrl}/bookings`;
  const waLink = b.hostPhone
    ? `https://wa.me/${b.hostPhone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`Habari! I'm checking in tomorrow at ${b.listingTitle} on SafariStay — looking forward to it!`)}`
    : null;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;font-family:Inter,system-ui,sans-serif;background:#fbf7ee;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
        <tr><td style="background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);padding:32px 40px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;">🦁 SafariStay</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="margin:0 0 12px;color:#2a2118;font-size:22px;font-weight:700;">You're checking in tomorrow! 🎒</h2>
          <p style="margin:0 0 8px;color:#6e5f3e;font-size:15px;line-height:1.6;">Hi ${b.guestName},</p>
          <p style="margin:0 0 24px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            Just a friendly reminder that you're checking in at <strong>${b.listingTitle}</strong> in ${b.listingLocation} tomorrow. Here's everything you need to know:
          </p>

          <!-- Booking summary -->
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5eddc;border-radius:16px;padding:24px;margin-bottom:20px;">
            <tr><td>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Reference</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.ref}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Stay</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.listingTitle}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Location</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.listingLocation}, ${b.listingRegion}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Check-in</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.checkIn} from ${b.checkInTime}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Check-out</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.checkOut} by ${b.checkOutTime}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Duration</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.nights} night${b.nights > 1 ? "s" : ""}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#8a7950;font-size:13px;">Guests</td>
                  <td style="padding:4px 0;color:#2a2118;font-size:13px;font-weight:700;text-align:right;">${b.guests}</td>
                </tr>
              </table>
            </td></tr>
          </table>

          <!-- Stima & Maji -->
          <p style="margin:0 0 8px;color:#2a2118;font-size:14px;font-weight:700;">🔌 Stima & Maji — what to expect</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:16px;margin-bottom:20px;">
            <tr><td>
              <p style="margin:0 0 4px;color:#2a2118;font-size:13px;">${POWER_LABELS[b.powerBackup] ?? "🔌 Power info unavailable"}</p>
              <p style="margin:0 0 4px;color:#2a2118;font-size:13px;">${WATER_LABELS[b.waterSource] ?? "🚰 Water info unavailable"}</p>
              <p style="margin:0;color:#2a2118;font-size:13px;">${WIFI_LABELS[b.wifiType] ?? "📶 Wi-Fi info unavailable"}</p>
            </td></tr>
          </table>

          <!-- Host -->
          <p style="margin:0 0 8px;color:#2a2118;font-size:14px;font-weight:700;">👤 Your host</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px;margin-bottom:24px;">
            <tr><td>
              <p style="margin:0 0 4px;color:#2a2118;font-size:13px;"><strong>${b.hostName}</strong> will meet you at check-in.</p>
              ${waLink ? `<p style="margin:0;"><a href="${waLink}" style="color:#16a34a;font-size:13px;font-weight:700;text-decoration:none;">💬 Message on WhatsApp →</a></p>` : ""}
            </td></tr>
          </table>

          <!-- CTA -->
          <a href="${bookingUrl}" style="display:inline-block;background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:50px;font-weight:700;font-size:15px;">
            View my booking →
          </a>

          <p style="margin:24px 0 0;color:#8a7950;font-size:13px;line-height:1.5;">
            Karibu! Have a wonderful stay. 🌍
          </p>
        </td></tr>
        <tr><td style="padding:20px 40px;background:#f5eddc;text-align:center;">
          <p style="margin:0;color:#8a7950;font-size:12px;">© ${new Date().getFullYear()} SafariStay — Real stays. Real rates. Real Kenya.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Send a check-in reminder email (24h before arrival). */
export async function sendCheckInReminderEmail(
  data: CheckInReminderData,
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend();
  if (!resend) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`📧 CHECK-IN REMINDER (dev mode)`);
    console.log(`   To: ${data.guestEmail}`);
    console.log(`   Ref: ${data.ref}`);
    console.log(`   Stay: ${data.listingTitle}`);
    console.log(`   Check-in: ${data.checkIn} from ${data.checkInTime}`);
    console.log(`   Host: ${data.hostName}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    return { ok: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [data.guestEmail],
      subject: `Tomorrow: check-in at ${data.listingTitle} 🎒`,
      html: checkInReminderHtml(data),
    });
    if (error) {
      console.error("[email] Check-in reminder error:", error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Check-in reminder send error:", err);
    return { ok: false, error: "Failed to send email" };
  }
}

// --------------- review reminder (2 days after checkout) ---------------

type ReviewReminderData = {
  guestName: string;
  guestEmail: string;
  ref: string;
  listingTitle: string;
  listingLocation: string;
  listingSlug: string;
  checkOut: string;
  nights: number;
};

function reviewReminderHtml(b: ReviewReminderData): string {
  const baseUrl = getBaseUrl();
  const reviewUrl = `${baseUrl}/listings/${b.listingSlug}`;
  const staysUrl = `${baseUrl}/listings`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;font-family:Inter,system-ui,sans-serif;background:#fbf7ee;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
        <tr><td style="background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);padding:32px 40px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;">🦁 SafariStay</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="margin:0 0 12px;color:#2a2118;font-size:22px;font-weight:700;">How was your stay? ⭐</h2>
          <p style="margin:0 0 8px;color:#6e5f3e;font-size:15px;line-height:1.6;">Hi ${b.guestName},</p>
          <p style="margin:0 0 24px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            You checked out of <strong>${b.listingTitle}</strong> in ${b.listingLocation} a couple of days ago. We hope you had an amazing time!
          </p>
          <p style="margin:0 0 24px;color:#6e5f3e;font-size:15px;line-height:1.6;">
            Your review helps other Kenyan travellers discover the best stays. It only takes a minute — and it means a lot to the host who welcomed you.
          </p>

          <!-- Stars visual -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
            <tr><td align="center" style="padding:16px 0;font-size:32px;letter-spacing:4px;">⭐ ⭐ ⭐ ⭐ ⭐</td></tr>
          </table>

          <!-- CTA -->
          <a href="${reviewUrl}" style="display:inline-block;background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:50px;font-weight:700;font-size:15px;">
            Leave a review →
          </a>

          <p style="margin:28px 0 0;color:#8a7950;font-size:13px;line-height:1.5;">
            Reviews are public and help the whole SafariStay community. Thank you for travelling with us! 🌍
          </p>
        </td></tr>
        <tr><td style="padding:20px 40px;background:#f5eddc;text-align:center;">
          <p style="margin:0 0 8px;color:#8a7950;font-size:12px;">© ${new Date().getFullYear()} SafariStay — Real stays. Real rates. Real Kenya.</p>
          <p style="margin:0;"><a href="${staysUrl}" style="color:#c4572e;font-size:12px;text-decoration:underline;">Explore more stays →</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Send a review reminder email (2 days after checkout). */
export async function sendReviewReminderEmail(
  data: ReviewReminderData,
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend();
  if (!resend) {
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`📧 REVIEW REMINDER (dev mode)`);
    console.log(`   To: ${data.guestEmail}`);
    console.log(`   Ref: ${data.ref}`);
    console.log(`   Stay: ${data.listingTitle}`);
    console.log(`   Checked out: ${data.checkOut}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    return { ok: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [data.guestEmail],
      subject: `How was your stay at ${data.listingTitle}? ⭐`,
      html: reviewReminderHtml(data),
    });
    if (error) {
      console.error("[email] Review reminder error:", error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Review reminder send error:", err);
    return { ok: false, error: "Failed to send email" };
  }
}

// --------------- monthly newsletter ---------------

type NewsletterListing = {
  title: string;
  slug: string;
  locationName: string;
  region: string;
  pricePerNight: number;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  discount?: string; // e.g. "15% off monthly stays"
};

type NewsletterData = {
  month: string; // e.g. "August 2026"
  newListings: NewsletterListing[];
  deals: NewsletterListing[];
  featured: NewsletterListing[];
  totalListings: number;
  totalRegions: number;
  unsubscribeUrl: string; // per-user unsubscribe link
};

function newsletterHtml(d: NewsletterData): string {
  const baseUrl = getBaseUrl();
  const listingsUrl = `${baseUrl}/listings`;

  function listingCard(l: NewsletterListing): string {
    return `
    <td style="padding:0 6px 16px 0;vertical-align:top;width:250px;">
      <a href="${baseUrl}/listings/${l.slug}" style="text-decoration:none;color:inherit;">
        <table width="250" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #eadfc6;">
          <tr><td style="height:150px;overflow:hidden;">
            <img src="${l.imageUrl}" alt="${l.title}" width="250" height="150" style="display:block;object-fit:cover;width:250px;height:150px;" />
          </td></tr>
          <tr><td style="padding:12px 14px;">
            <p style="margin:0 0 2px;color:#2a2118;font-size:13px;font-weight:700;line-height:1.3;">${l.title}</p>
            <p style="margin:0 0 6px;color:#8a7950;font-size:12px;">📍 ${l.locationName}, ${l.region}</p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="color:#c4572e;font-size:13px;font-weight:800;">KES ${l.pricePerNight.toLocaleString()}<span style="color:#8a7950;font-weight:400;font-size:11px;"> /night</span></td>
                <td style="text-align:right;color:#2a2118;font-size:12px;">⭐ ${l.rating.toFixed(1)} <span style="color:#8a7950;">(${l.reviewsCount})</span></td>
              </tr>
            </table>
            ${l.discount ? `<p style="margin:6px 0 0;background:#fef2f2;color:#c4572e;font-size:11px;font-weight:700;display:inline-block;padding:2px 8px;border-radius:6px;">🏷️ ${l.discount}</p>` : ""}
          </td></tr>
        </table>
      </a>
    </td>`;
  }

  function listingRow(items: NewsletterListing[]): string {
    return `<tr>${items.map(listingCard).join("")}</tr>`;
  }

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;font-family:Inter,system-ui,sans-serif;background:#fbf7ee;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">

        <!-- Header -->
        <tr><td style="background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);padding:32px 40px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;">🦁 SafariStay</h1>
          <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:14px;">${d.month} Newsletter</p>
        </td></tr>

        <!-- Stats -->
        <tr><td style="padding:28px 40px 0;text-align:center;">
          <p style="margin:0;color:#6e5f3e;font-size:14px;line-height:1.6;">
            We now feature <strong>${d.totalListings}+ stays</strong> across <strong>${d.totalRegions} regions</strong> of Kenya.
            Here&apos;s what&apos;s new this month.
          </p>
        </td></tr>

        ${d.newListings.length > 0 ? `
        <!-- New listings -->
        <tr><td style="padding:28px 40px 0;">
          <h2 style="margin:0 0 4px;color:#2a2118;font-size:18px;font-weight:700;">🆕 New this month</h2>
          <p style="margin:0 0 16px;color:#8a7950;font-size:13px;">Fresh stays just added to SafariStay.</p>
        </td></tr>
        <tr><td style="padding:0 40px;">
          <table cellpadding="0" cellspacing="0">
            ${d.newListings.length <= 2
              ? listingRow(d.newListings)
              : [listingRow(d.newListings.slice(0, 2)), listingRow(d.newListings.slice(2, 4))].join("")
            }
          </table>
        </td></tr>` : ""}

        ${d.deals.length > 0 ? `
        <!-- Deals -->
        <tr><td style="padding:28px 40px 0;">
          <h2 style="margin:0 0 4px;color:#2a2118;font-size:18px;font-weight:700;">💸 Deals & discounts</h2>
          <p style="margin:0 0 16px;color:#8a7950;font-size:13px;">Stays with monthly or group discounts active right now.</p>
        </td></tr>
        <tr><td style="padding:0 40px;">
          <table cellpadding="0" cellspacing="0">
            ${d.deals.length <= 2
              ? listingRow(d.deals)
              : [listingRow(d.deals.slice(0, 2)), listingRow(d.deals.slice(2, 4))].join("")
            }
          </table>
        </td></tr>` : ""}

        ${d.featured.length > 0 ? `
        <!-- Featured -->
        <tr><td style="padding:28px 40px 0;">
          <h2 style="margin:0 0 4px;color:#2a2118;font-size:18px;font-weight:700;">⭐ Editor&apos;s picks</h2>
          <p style="margin:0 0 16px;color:#8a7950;font-size:13px;">Top-rated stays our travellers love.</p>
        </td></tr>
        <tr><td style="padding:0 40px;">
          <table cellpadding="0" cellspacing="0">
            ${listingRow(d.featured.slice(0, 2))}
          </table>
        </td></tr>` : ""}

        <!-- CTA -->
        <tr><td style="padding:28px 40px;text-align:center;">
          <a href="${listingsUrl}" style="display:inline-block;background:linear-gradient(135deg,#c4572e 0%,#a3431f 55%,#82341a 100%);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:50px;font-weight:700;font-size:15px;">
            Explore all stays →
          </a>
        </td></tr>

        <!-- Footer -->
        <tr><td style="padding:20px 40px;background:#f5eddc;text-align:center;">
          <p style="margin:0 0 4px;color:#8a7950;font-size:12px;">© ${new Date().getFullYear()} SafariStay — Real stays. Real rates. Real Kenya.</p>
          <p style="margin:0 0 4px;color:#8a7950;font-size:11px;">You&apos; receiving this because you have a SafariStay account.</p>
          <p style="margin:0;"><a href="${d.unsubscribeUrl}" style="color:#c4572e;font-size:11px;text-decoration:underline;">Unsubscribe from newsletters</a></p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Send the monthly newsletter to a single user. */
export async function sendNewsletterEmail(
  to: string,
  data: NewsletterData,
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend();
  if (!resend) {
    // In dev, only log the first one to avoid spamming the console
    return { ok: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject: `🦁 SafariStay ${data.month} — new stays, deals & top picks`,
      html: newsletterHtml(data),
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Newsletter send error:", err);
    return { ok: false, error: "Failed to send email" };
  }
}
