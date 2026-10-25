"use client";

import { useState, useTransition } from "react";
import { useT } from "./Localized";
import { formatKes } from "@/lib/format";
import type { PublicTour, PublicTourReview } from "@/lib/safari-tours-data";
import { StarIcon, MapPinIcon } from "./icons";
import { formatMonthYear } from "@/lib/format";

type TourDetailTour = PublicTour;
type TourDetailReview = PublicTourReview;
type TourDetailUser = { id?: number; name?: string | null; email?: string | null; avatar?: string | null } | null;

function categoryEmoji(category: string): string {
  const emoji: Record<string, string> = {
    safari: "🦁",
    wildlife: "🐘",
    beach: "🏖️",
    cultural: "🎭",
    hiking: "🥾",
    adventure: "🏎️",
    birding: "🐦",
    wellness: "🧘",
    food: "🍽️",
    cycling: "🚴",
    nightlife: "🌙",
  };
  return emoji[category] ?? "🎯";
}

function shortDate(date: string) {
  if (!date) return "";
  const [y, m, d] = date.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${+d} ${months[+(m ?? 1) - 1]} ${y}`;
}

export default function TourDetailClient({
  tour,
  reviews,
  user,
}: {
  tour: TourDetailTour;
  reviews: TourDetailReview[];
  user: TourDetailUser;
}) {
  const t = useT();
  const [reviewForm, setReviewForm] = useState<{
    mode: "none" | "new" | "edit";
    draft: { rating: number; title: string; comment: string; _rid?: number };
  }>({ mode: "none", draft: { rating: 5, title: "", comment: "", _rid: undefined } });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewResult, setReviewResult] = useState<{ kind: "saved" | "deleted"; message: string } | null>(null);
  const [bookingForm, setBookingForm] = useState({ name: "", email: "", phone: "", travelDate: "", guests: 1 });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState<{ ref: string; status: string; totalKes: number } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "property" | "card">("mpesa");

  const price = tour.peakPriceKes > 0 ? tour.peakPriceKes : tour.priceKes;
  const isOwnReview = (r: TourDetailReview) =>
    user?.id != null && r.bookingId != null && String(r.bookingId) === String(user?.id);

  async function submitReview(form: { rating: number; title: string; comment: string }) {
    if (!user) return;
    setReviewSubmitting(true);
    try {
      if (reviewForm.mode === "edit") {
        const r = await fetch("/api/tour-reviews", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ reviewId: reviewForm.draft._rid as number, ...form }),
        }).then((r) => r.json());
        if (!r.ok) throw new Error((r as any).error ?? "Could not save review");
        setReviewResult({ kind: "saved", message: t("tours.reviewSaved") });
        setReviewForm((prev) => ({ ...prev, mode: "none", draft: { rating: 5, title: "", comment: "" } }));
      } else {
        const r = await fetch("/api/tour-reviews", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ tourId: tour.id, ...form }),
        }).then((r) => r.json());
        if (!r.ok) throw new Error((r as any).error ?? "Could not post review");
        setReviewResult({ kind: "saved", message: t("tours.reviewSaved") });
        setReviewForm((prev) => ({ ...prev, mode: "none", draft: { rating: 5, title: "", comment: "" } }));
      }
    } catch (e) {
      alert((e as any)?.message ?? "Review could not be saved");
    } finally {
      setReviewSubmitting(false);
    }
  }

  async function deleteReview(reviewId: number) {
    if (!user) return;
    if (!confirm(t("tours.deleteReview") + "?")) return;
    setReviewSubmitting(true);
    try {
      const r = await fetch("/api/tour-reviews", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reviewId }),
      }).then((r) => r.json());
      if (!r.ok) throw new Error((r as any).error ?? "Could not delete review");
      setReviewResult({ kind: "deleted", message: t("tours.reviewDeleted") });
    } catch (e) {
      alert((e as any)?.message ?? "Review could not be deleted");
    } finally {
      setReviewSubmitting(false);
    }
  }

  async function submitBooking() {
    if (!bookingForm.name || !bookingForm.email || !bookingForm.phone || !bookingForm.travelDate) return;
    setBookingSubmitting(true);
    try {
      const r = await fetch("/api/tour-bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          tourId: tour.id,
          guestName: bookingForm.name,
          guestEmail: bookingForm.email,
          guestPhone: bookingForm.phone,
          travelDate: bookingForm.travelDate,
          guests: bookingForm.guests,
          paymentMethod,
          specialRequests: null,
        }),
      }).then((res) => res.json());
      if (!r.ok) throw new Error((r as any).error ?? "Booking could not be created");
      setBookingResult({ ref: (r as any).ref, status: (r as any).status, totalKes: (r as any).totalKes });
    } catch (e) {
      alert((e as any)?.message ?? "Booking could not be completed");
    } finally {
      setBookingSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6">
      {/* Hero */}
      <div className="overflow-hidden rounded-3xl bg-sand-100 sm:grid sm:grid-cols-2 sm:gap-8">
        {tour.imageUrls[0] ? (
          <div className="relative aspect-[4/3] sm:aspect-auto sm:h-full">
            <img
              src={tour.imageUrls[0]}
              alt={tour.title}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center bg-ink text-6xl">🦁</div>
        )}
        <div className="flex flex-col justify-between gap-4 p-6 sm:p-10">
          <div className="flex gap-2">
            <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold shadow-sm">
              {categoryEmoji(tour.category)} {tour.category}
            </span>
            {tour.difficulty && (
              <span className="rounded-full bg-ink/85 px-3 py-1 text-xs font-bold text-white shadow-sm">
                {tour.difficulty}
              </span>
            )}
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
              {t("tours.priceFrom")} {formatKes(price)}
            </span>
          </div>
          <p className="text-sm font-semibold text-brand capitalize">
            {tour.locationName}, {tour.region}
          </p>
          <h1 className="text-2xl font-extrabold leading-tight sm:text-4xl">{tour.title}</h1>
          {tour.tagline && <p className="text-base text-sand-600">{tour.tagline}</p>}
          <div className="flex flex-wrap items-center gap-4 text-sm text-sand-700">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              🕒 {t("tours.duration", { n: tour.durationHours })}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              👥 {tour.maxGuests} {t("tours.maxGuests")}
            </span>
            {tour.minAge > 0 && (
              <span className="text-sand-600">{t("tours.minAge")} {tour.minAge}</span>
            )}
          </div>
          <div className="flex gap-3">
            <a
              href={`tel:+254${tour.meetingPoint ? "" : ""}`}
              className="flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white transition hover:bg-ink/90"
            >
              <MapPinIcon className="h-4 w-4" />
              {t("tours.meetingPoint")}
            </a>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-12">
        <div className="sm:col-span-2 space-y-10">
          {/* Overview */}
          <section>
            <h2 className="font-display text-xl font-bold">{tour.description ? t("detail.special") : ""}</h2>
            <p className="mt-3 leading-relaxed text-sand-800">{tour.description}</p>
          </section>

          {/* Itinerary */}
          {tour.itinerary.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold">Itinerary</h2>
              <ol className="mt-4 space-y-3">
                {tour.itinerary.map((step) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 rounded-full bg-brand/10 place-items-center text-sm font-bold text-brand">
                      {tour.itinerary.indexOf(step) + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-sand-900">{step.title}</p>
                      <p className="text-sm text-sand-600">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Departures */}
          {tour.departures.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold">{t("tours.departures")}</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {tour.departures.map((d) => {
                  const left = Math.max(0, d.capacity - d.booked);
                  return (
                    <div
                      key={d.date}
                      className="rounded-xl border border-sand-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sand-900">{shortDate(d.date)}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            left > 0 ? "bg-emerald-100 text-emerald-800" : "bg-ink/10 text-ink"
                          }`}
                        >
                          {t("tours.bookedSlots", { n: d.booked, left })}
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand-200">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${Math.min(100, (d.booked / d.capacity) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Reviews */}
          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">{t("tours.reviewsTitle")}</h2>
              {reviews.length > 0 && (
                <span className="text-sm text-sand-600">
                  {tour.rating.toFixed(1)} · {tour.reviewsCount} {t("widget.reviews")}
                </span>
              )}
            </div>
            {reviews.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-sand-300 bg-sand-50 p-6 text-center text-sand-600">
                {t("tours.reviewsEmpty")}
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {reviews.map((r) => {
                  const own = isOwnReview(r);
                  return (
                    <li
                      key={r.id}
                      className="rounded-xl border border-sand-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        {r.authorAvatar ? (
                          <img alt={r.authorName} src={r.authorAvatar} className="h-9 w-9 rounded-full object-cover" />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sand-200 text-sm font-bold text-sand-700">
                            {r.authorName.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-sand-900">{r.authorName}</p>
                          {r.verifiedBooking && (
                            <p className="text-xs text-emerald-700">✅ Verified booking</p>
                          )}
                        </div>
                        <div className="ml-auto flex items-center gap-0.5">
                          <StarIcon className="h-4 w-4 text-amber-500" />
                          <span className="text-sm font-bold text-sand-900">{r.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      {r.title && <p className="mt-1 font-semibold text-sand-800">{r.title}</p>}
                      <p className="mt-1 text-sm text-sand-700">{r.comment}</p>
                      {own && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setReviewForm((prev) => ({
                                mode: "edit",
                                draft: { ...prev.draft, _rid: r.id, rating: r.rating, title: r.title ?? "", comment: r.comment },
                              }))
                            }
                            className="text-xs font-semibold underline text-brand"
                          >
                            {t("tours.editReview")}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteReview(r.id)}
                            className="text-xs font-semibold underline text-rose-700"
                          >
                            {t("tours.deleteReview")}
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Own review form */}
          {user && (
            <section className="rounded-2xl border border-sand-200 bg-sand-50 p-6">
              <h2 className="font-display text-lg font-bold">
                {reviewForm.mode === "new"
                  ? t("tours.yourReview")
                  : reviewForm.mode === "edit"
                  ? t("tours.editReview")
                  : t("tours.writeReview")}
              </h2>
              {reviewForm.mode === "none" && (
                <button
                  type="button"
                  onClick={() => setReviewForm({ mode: "new", draft: { rating: 5, title: "", comment: "", _rid: undefined } })}
                  className="mt-3 brand-bg inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand/90"
                >
                  {t("tours.writeReview")}
                </button>
              )}
              {reviewForm.mode !== "none" && (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReviewForm((prev) => ({ ...prev, draft: { ...prev.draft, rating: n } }))}
                        className={`rounded-full border px-3 py-1.5 text-sm font-bold transition ${
                          reviewForm.draft.rating === n
                            ? "border-amber-500 bg-amber-50 text-amber-800"
                            : "border-sand-300 text-sand-700"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={reviewForm.draft.title}
                    onChange={(e) => setReviewForm((prev) => ({ ...prev, draft: { ...prev.draft, title: e.target.value } }))}
                    placeholder="Review title (optional)"
                    className="w-full rounded-xl border border-sand-300 px-3 py-2 text-sm outline-none focus:border-brand"
                  />
                  <textarea
                    value={reviewForm.draft.comment}
                    onChange={(e) => setReviewForm((prev) => ({ ...prev, draft: { ...prev.draft, comment: e.target.value } }))}
                    placeholder={t("tours.reviewsEmpty")}
                    rows={4}
                    className="w-full rounded-xl border border-sand-300 px-3 py-2 text-sm outline-none focus:border-brand resize-y"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setReviewForm({ mode: "none", draft: { rating: 5, title: "", comment: "", _rid: undefined } })}
                      className="rounded-full border border-sand-300 px-4 py-2 text-sm font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={reviewSubmitting || reviewForm.draft.comment.length < 10}
                      onClick={() => submitReview({ rating: reviewForm.draft.rating, title: reviewForm.draft.title, comment: reviewForm.draft.comment })}
                      className="brand-bg rounded-full px-5 py-2 text-sm font-bold text-white transition hover:bg-brand/90 disabled:opacity-50"
                    >
                      {reviewSubmitting ? "Saving…" : t("tours.reviewSaved")}
                    </button>
                  </div>
                  {reviewResult?.kind === "saved" && (
                    <p className="text-sm text-emerald-700">{reviewResult.message}</p>
                  )}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Booking sidebar */}
        <div className="sm:col-span-1">
          <div className="sticky top-24 rounded-2xl border border-sand-200 bg-white p-6 shadow-lg">
            <div className="text-right">
              <p className="text-sm font-semibold text-brand">{t("tours.priceFrom")}</p>
              <p className="text-3xl font-extrabold text-sand-900">{formatKes(price)}</p>
              <p className="text-sm text-sand-600">{t("tours.perPax")}</p>
              {tour.peakPriceKes > 0 && (
                <p className="mt-1 text-xs text-sand-500">
                  {t("tours.peakPrice", { price: formatKes(tour.peakPriceKes) })}
                </p>
              )}
            </div>

            <div className="mt-6 space-y-3">
              <label className="text-sm font-semibold">{t("tours.guests")}</label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setBookingForm((f) => ({ ...f, guests: Math.max(1, f.guests - 1) }))}
                  className="grid h-9 w-9 place-items-center rounded-full border border-sand-300 disabled:opacity-40"
                  disabled={bookingForm.guests <= 1}
                >
                  –
                </button>
                <span className="w-8 text-center font-semibold">{bookingForm.guests}</span>
                <button
                  type="button"
                  onClick={() => setBookingForm((f) => ({ ...f, guests: Math.min(tour.maxGuests, f.guests + 1) }))}
                  className="grid h-9 w-9 place-items-center rounded-full border border-sand-300"
                >
                  +
                </button>
              </div>

              <label className="text-sm font-semibold">{t("tours.travelDate")}</label>
              <input
                type="date"
                value={bookingForm.travelDate}
                onChange={(e) => setBookingForm((f) => ({ ...f, travelDate: e.target.value }))}
                min={new Date().toISOString().slice(0, 10)}
                className="w-full rounded-xl border border-sand-300 px-3 py-2 text-sm text-sand-900 outline-none focus:border-brand"
              />

              {!user ? (
                <div className="mt-4 rounded-xl border border-dashed border-sand-300 bg-sand-50 p-4 text-sm text-sand-700">
                  <p className="font-semibold">Sign in to book this experience</p>
                  <p className="mt-1 text-sand-600">
                    Guest bookings are welcome, but signed-in members see faster M-Pesa confirmations and can also write reviews.
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-3 rounded-xl border border-sand-200 bg-sand-50 p-4 text-sm">
                  <p className="font-semibold text-sand-900">{t("tours.bookingForm")}</p>
                  <input
                    type="text"
                    value={bookingForm.name}
                    onChange={(e) => setBookingForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder={t("tours.nameRequired")}
                    className="w-full rounded-xl border border-sand-300 px-3 py-2 text-sm outline-none focus:border-brand"
                  />
                  <input
                    type="email"
                    value={bookingForm.email}
                    onChange={(e) => setBookingForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder={t("tours.emailRequired")}
                    className="w-full rounded-xl border border-sand-300 px-3 py-2 text-sm outline-none focus:border-brand"
                  />
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-sand-700">{t("widget.phone")}</label>
                    <input
                      type="tel"
                      value={bookingForm.phone}
                      onChange={(e) => setBookingForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder="07XXXXXXXX"
                      className="w-full rounded-xl border border-sand-300 px-3 py-2 text-sm outline-none focus:border-brand"
                    />
                    <p className="text-xs text-sand-500">{t("tours.phoneRequired")}</p>
                  </div>
                </div>
              )}

              <fieldset disabled={!user && !bookingForm.name} className="mt-3 space-y-2">
                <legend className="text-sm font-semibold">{t("tours.paymentOptions")}</legend>
                {(["mpesa", "property", "card"] as const).map((m) => (
                  <label
                    key={m}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${
                      paymentMethod === m
                        ? "border-brand bg-brand/5"
                        : "border-sand-200 bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === m}
                      onChange={() => setPaymentMethod(m)}
                      className="mt-0.5 h-4 w-4"
                    />
                    <span>
                      <span className="font-semibold">
                        {m === "mpesa" ? t("tours.payMpesa") : m === "property" ? t("tours.payProperty") : t("tours.payCard")}
                      </span>
                      <span className="block text-sand-600 text-xs">
                        {m === "mpesa" ? "STK push to your phone" : m === "property" ? "Pay cash or M-Pesa on arrival" : "Card via Stripe Checkout"}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>

              {user && bookingForm.travelDate && (
                <div className="mt-4 rounded-xl border border-sand-200 bg-sand-50 p-4 text-sm">
                  <p className="font-semibold text-sand-900">{t("tours.total")}</p>
                  <p className="mt-1 text-xl font-extrabold text-sand-900">
                    {formatKes(Math.round(bookingForm.guests * price * 1.05))}
                  </p>
                  <p className="text-xs text-sand-600">{t("tours.serviceFee")} 5% included</p>
                </div>
              )}

              <button
                type="button"
                disabled={bookingSubmitting || (!user && (!bookingForm.name || !bookingForm.email || !bookingForm.phone || !bookingForm.travelDate))}
                onClick={submitBooking}
                className="mt-4 w-full brand-bg rounded-full py-3 text-sm font-bold text-white transition hover:bg-brand/90 disabled:opacity-50"
              >
                {bookingSubmitting ? "Booking…" : t("tours.bookNow")}
              </button>

              {bookingResult && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
                  <p className="font-semibold text-emerald-900">{t("tours.bookingConfirmed")}</p>
                  <p className="mt-1 font-mono font-bold text-emerald-900">{t("tours.bookingRef", { ref: bookingResult.ref })}</p>
                  <p className="mt-1 text-emerald-800">{t("tours.pendingMpesa", { phone: bookingForm.phone || "" })}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
