import mongoose, { Schema, type Model } from "mongoose";

// ---------------------------------------------------------------- Id counter
// Every collection exposes a plain numeric `id` (matching the shape the rest of
// the app already uses — `listingId: number`, `PublicListing.id: number`, …).
// MongoDB's native `_id` stays as the primary key; `id` is an indexed unique
// integer assigned from a counters collection, so existing code and foreign
// keys keep working unchanged.

type CounterDoc = { _id: string; seq: number };

async function nextId(name: string): Promise<number> {
  const doc = await mongoose.connection
    .collection<CounterDoc>("counters")
    .findOneAndUpdate(
      { _id: name },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: "after" },
    );
  return doc?.seq ?? 1;
}

/**
 * Give a schema an auto-assigned numeric `id` on insert.
 * Leaves any explicitly-provided id alone (the seeder sets its own).
 */
function withNumericId<T extends { id?: number }>(schema: Schema<T>, counter: string) {
  schema.index({ id: 1 }, { unique: true });
  schema.pre("validate", async function (this: { id?: number }) {
    if (this.id == null) this.id = await nextId(counter);
  });
}

// ================================================================ User accounts
const UserSchema = new Schema(
  {
    id: { type: Number },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: null },
    passwordHash: { type: String, required: true },
    avatar: { type: String, default: null },
    emailVerified: { type: Boolean, default: false },
    verificationToken: { type: String, default: null },
    verificationExpires: { type: Date, default: null },
    resetToken: { type: String, default: null },
    resetExpires: { type: Date, default: null },
    newsletterOptIn: { type: Boolean, default: true },
    prefBookingEmails: { type: Boolean, default: true },
    prefCheckInReminders: { type: Boolean, default: true },
    prefReviewReminders: { type: Boolean, default: true },
    provider: { type: String, default: "email" }, // email | google
    providerId: { type: String, default: null },
    unsubscribeToken: { type: String, default: null },
    loyaltyTier: { type: String, default: "explorer" },
    loyaltyPoints: { type: Number, default: 0 },
    totalNightsStayed: { type: Number, default: 0 },
    memberSince: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ verificationToken: 1 }, { sparse: true });
UserSchema.index({ resetToken: 1 }, { sparse: true });
UserSchema.index({ unsubscribeToken: 1 }, { sparse: true });
withNumericId(UserSchema, "users");

export type UserDoc = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  passwordHash: string;
  avatar: string | null;
  emailVerified: boolean;
  verificationToken: string | null;
  verificationExpires: Date | null;
  resetToken: string | null;
  resetExpires: Date | null;
  newsletterOptIn: boolean;
  prefBookingEmails: boolean;
  prefCheckInReminders: boolean;
  prefReviewReminders: boolean;
  provider: string;
  providerId: string | null;
  unsubscribeToken: string | null;
  loyaltyTier: string;
  loyaltyPoints: number;
  totalNightsStayed: number;
  memberSince: Date;
  createdAt: Date;
  updatedAt: Date;
};

// ============================================= Listings: stays, lodges & villas
const ListingSchema = new Schema(
  {
    id: { type: Number },
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    propertyType: { type: String, required: true },
    roomType: { type: String, required: true, default: "entire" },
    hostName: { type: String, required: true },
    hostSince: { type: Number, required: true },
    hostBio: { type: String, default: null },
    superhost: { type: Boolean, default: false },
    hostPhone: { type: String, default: null },
    powerBackup: { type: String, required: true, default: "grid" },
    waterSource: { type: String, required: true, default: "municipal" },
    wifiType: { type: String, required: true, default: "fibre" },
    monthlyDiscountPct: { type: Number, required: true, default: 0 },
    groupDiscountPct: { type: Number, required: true, default: 0 },
    airportTransferKes: { type: Number, required: true, default: 0 },
    pricePerNight: { type: Number, required: true },
    peakPricePerNight: { type: Number, required: true, default: 0 },
    cleaningFee: { type: Number, default: 0 },
    checkInTime: { type: String, default: "2:00 PM" },
    checkOutTime: { type: String, default: "10:00 AM" },
    website: { type: String, default: null },
    locationName: { type: String, required: true },
    region: { type: String, required: true },
    county: { type: String, default: null },
    landmark: { type: String, default: null },
    priceTier: { type: String, required: true, default: "mid" },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    bedrooms: { type: Number, required: true },
    beds: { type: Number, required: true },
    bathrooms: { type: Number, required: true },
    maxGuests: { type: Number, required: true },
    amenities: { type: [String], default: [] },
    highlights: { type: [String], default: null },
    imageUrls: { type: [String], default: [] },
    rating: { type: Number, required: true, default: 0 },
    reviewsCount: { type: Number, required: true, default: 0 },
    featured: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
ListingSchema.index({ region: 1 });
ListingSchema.index({ propertyType: 1 });
ListingSchema.index({ priceTier: 1 });
ListingSchema.index({ pricePerNight: 1 });
withNumericId(ListingSchema, "listings");

// ==================================================== Tours (bookable experiences)
const TourSchema = new Schema(
  {
    id: { type: Number },
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    tagline: { type: String, default: null },
    description: { type: String, required: true },
    /** safari | wildlife | beach | cultural | adventure | hiking | birding | wellness */
    category: { type: String, required: true, default: "safari" },
    /** Difficulty: easy | moderate | challenging */
    difficulty: { type: String, required: true, default: "easy" },
    locationName: { type: String, required: true },
    region: { type: String, required: true },
    county: { type: String, default: null },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    durationHours: { type: Number, required: true, default: 8 },
    /** Per-person price in KES. */
    priceKes: { type: Number, required: true },
    /** Peak-season per-person price in KES. */
    peakPriceKes: { type: Number, default: 0 },
    /** What the fee covers — shown in the "what's included" list. */
    included: { type: [String], default: [] },
    excluded: { type: [String], default: [] },
    /** Day-by-day / stop-by-stop itinerary entries. */
    itinerary: {
      type: [
        new Schema(
          { title: { type: String, required: true }, detail: { type: String, default: "" } },
          { _id: false },
        ),
      ],
      default: [],
    },
    highlights: { type: [String], default: [] },
    imageUrls: { type: [String], default: [] },
    maxGuests: { type: Number, required: true, default: 14 },
    minAge: { type: Number, default: 0 },
    /** Fixed departure days, e.g. ["Mon","Thu"]. Empty = daily. */
    schedule: { type: [String], default: [] },
    /** Published departures with explicit dates and remaining capacity. */
    departures: {
      type: [
        new Schema(
          {
            date: { type: String, required: true }, // YYYY-MM-DD
            capacity: { type: Number, required: true, default: 14 },
            booked: { type: Number, default: 0 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    guideName: { type: String, default: null },
    guideBio: { type: String, default: null },
    guideLanguages: { type: [String], default: [] },
    meetingPoint: { type: String, default: null },
    /** mpesa | card | both — which rails this operator takes. */
    paymentOptions: { type: [String], default: ["mpesa", "card"] },
    priceTier: { type: String, default: "mid" },
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
TourSchema.index({ category: 1 });
TourSchema.index({ region: 1 });
TourSchema.index({ priceKes: 1 });
TourSchema.index({ rating: -1 });
withNumericId(TourSchema, "tours");

export type TourDoc = {
  id: number;
  title: string;
  slug: string;
  tagline: string | null;
  description: string;
  category: string;
  difficulty: string;
  locationName: string;
  region: string;
  county: string | null;
  latitude: number | null;
  longitude: number | null;
  durationHours: number;
  priceKes: number;
  peakPriceKes: number;
  included: string[];
  excluded: string[];
  itinerary: { title: string; detail: string }[];
  highlights: string[];
  imageUrls: string[];
  maxGuests: number;
  minAge: number;
  schedule: string[];
  departures: { date: string; capacity: number; booked: number }[];
  guideName: string | null;
  guideBio: string | null;
  guideLanguages: string[];
  meetingPoint: string | null;
  paymentOptions: string[];
  priceTier: string;
  rating: number;
  reviewsCount: number;
  featured: boolean;
  active: boolean;
  createdAt: Date;
};

// ================================================= Guest reviews (legacy, stays)
const ReviewSchema = new Schema(
  {
    id: { type: Number },
    listingId: { type: Number, required: true },
    guestName: { type: String, required: true },
    avatar: { type: String, default: null },
    photo: { type: String, default: null },
    rating: { type: Number, required: true },
    comment: { type: String, required: true },
    stayedOn: { type: String, required: true },
  },
  { versionKey: false },
);
ReviewSchema.index({ listingId: 1 });
withNumericId(ReviewSchema, "reviews");

// ============================== Tour reviews — written by signed-in bookers
const TourReviewSchema = new Schema(
  {
    id: { type: Number },
    tourId: { type: Number, required: true },
    userId: { type: Number, required: true },
    /** Denormalised so a review still reads correctly if the user is deleted. */
    authorName: { type: String, required: true },
    authorAvatar: { type: String, default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: null },
    comment: { type: String, required: true },
    /** Set once the reviewer's booking for this tour is complete. */
    verifiedBooking: { type: Boolean, default: false },
    /** Booking this review came from. */
    bookingId: { type: Number, default: null },
    helpfulCount: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
// One review per user per tour — the basis of "edit or delete your own review".
TourReviewSchema.index({ tourId: 1, userId: 1 }, { unique: true });
TourReviewSchema.index({ tourId: 1, createdAt: -1 });
withNumericId(TourReviewSchema, "tourReviews");

export type TourReviewDoc = {
  id: number;
  tourId: number;
  userId: number;
  authorName: string;
  authorAvatar: string | null;
  rating: number;
  title: string | null;
  comment: string;
  verifiedBooking: boolean;
  bookingId: number | null;
  helpfulCount: number;
  createdAt: Date;
  updatedAt: Date;
};

// ================================================================ Tour bookings
const TourBookingSchema = new Schema(
  {
    id: { type: Number },
    /** Human reference: TT-00012 */
    ref: { type: String, default: null },
    tourId: { type: Number, required: true },
    userId: { type: Number, default: null },
    guestName: { type: String, required: true },
    guestEmail: { type: String, required: true, lowercase: true },
    guestPhone: { type: String, default: null },
    /** Departure date (YYYY-MM-DD) — tours are day trips, not date ranges. */
    travelDate: { type: String, required: true },
    guests: { type: Number, required: true, default: 1 },
    /** guests × price, in KES. */
    subtotalKes: { type: Number, required: true, default: 0 },
    serviceFeeKes: { type: Number, required: true, default: 0 },
    totalKes: { type: Number, required: true, default: 0 },
    /** mpesa | airtel | equitel | card | cash */
    paymentMethod: { type: String, required: true, default: "mpesa" },
    /** pending | confirmed | failed | cancelled | refunded */
    status: { type: String, required: true, default: "pending" },
    /** Provider-side IDs for reconciliation. */
    stripeSessionId: { type: String, default: null },
    stripePaymentIntentId: { type: String, default: null },
    intasendInvoiceId: { type: String, default: null },
    /** Reference we send to the mobile-money provider (echoed back on webhook). */
    paymentReference: { type: String, default: null },
    paidAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    specialRequests: { type: String, default: null },
    /** Counts toward SafariRewards once the tour has been taken. */
    pointsEarned: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
TourBookingSchema.index({ tourId: 1, travelDate: 1 });
TourBookingSchema.index({ userId: 1, createdAt: -1 });
TourBookingSchema.index({ email: 1, createdAt: -1 });
TourBookingSchema.index({ stripeSessionId: 1 }, { sparse: true });
TourBookingSchema.index({ intasendInvoiceId: 1 }, { sparse: true });
TourBookingSchema.index({ paymentReference: 1 }, { sparse: true });
withNumericId(TourBookingSchema, "tourBookings");

export type TourBookingDoc = {
  id: number;
  ref: string | null;
  tourId: number;
  userId: number | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string | null;
  travelDate: string;
  guests: number;
  subtotalKes: number;
  serviceFeeKes: number;
  totalKes: number;
  paymentMethod: string;
  status: string;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  intasendInvoiceId: string | null;
  paymentReference: string | null;
  paidAt: Date | null;
  cancelledAt: Date | null;
  specialRequests: string | null;
  pointsEarned: number;
  createdAt: Date;
  updatedAt: Date;
};

// ============================================== Reservations (stay booking flow)
const BookingSchema = new Schema(
  {
    id: { type: Number },
    listingId: { type: Number, required: true },
    userId: { type: Number, default: null },
    guestName: { type: String, required: true },
    guestEmail: { type: String, required: true, lowercase: true },
    guestPhone: { type: String, default: null },
    guestVerified: { type: Boolean, default: false },
    checkIn: { type: String, required: true },
    checkOut: { type: String, required: true },
    guests: { type: Number, required: true },
    nights: { type: Number, required: true },
    totalKes: { type: Number, required: true },
    paymentMethod: { type: String, required: true, default: "property" },
    status: { type: String, required: true, default: "confirmed" },
    transferRequested: { type: Boolean, default: false },
    transferFee: { type: Number, default: 0 },
    itineraryRef: { type: String, default: null },
    tripName: { type: String, default: null },
    pointsEarned: { type: Number, default: 0 },
    memberDiscountPct: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
BookingSchema.index({ listingId: 1, checkIn: 1 });
BookingSchema.index({ itineraryRef: 1 }, { sparse: true });
BookingSchema.index({ guestEmail: 1 });
withNumericId(BookingSchema, "bookings");

// ============================================================ SafariRewards
const LoyaltyTransactionSchema = new Schema(
  {
    id: { type: Number },
    userId: { type: Number, required: true },
    bookingId: { type: Number, default: null },
    points: { type: Number, required: true },
    type: { type: String, required: true },
    description: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
LoyaltyTransactionSchema.index({ userId: 1, createdAt: -1 });
withNumericId(LoyaltyTransactionSchema, "loyaltyTransactions");

const RewardsCatalogSchema = new Schema(
  {
    id: { type: Number },
    name: { type: String, required: true },
    description: { type: String, required: true },
    pointsCost: { type: Number, required: true },
    category: { type: String, required: true },
    valueKes: { type: Number, default: null },
    minTier: { type: String, default: "explorer" },
    active: { type: Boolean, default: true },
    imageUrl: { type: String, default: null },
  },
  { versionKey: false },
);
withNumericId(RewardsCatalogSchema, "rewardsCatalog");

// ============================================================== Collections
const CollectionSchema = new Schema(
  {
    id: { type: Number },
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    icon: { type: String, required: true },
    imageUrl: { type: String, required: true },
    color: { type: String, default: "#D97706" },
    listingIds: { type: [Number], default: [] },
    tourIds: { type: [Number], default: [] },
    featured: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
withNumericId(CollectionSchema, "collections");

// ============================================================ Model registry
// `mongoose.models` is the hot-reload-safe registry Next.js relies on; reusing
// an already-compiled model prevents the "OverwriteModelError" that otherwise
// fires every time the dev server recompiles a route.

const registry = {
  User: (): Model<UserDoc> => (mongoose.models.User as Model<UserDoc>) ?? mongoose.model<UserDoc>("User", UserSchema),
  Listing: (): Model<ListingDoc> =>
    (mongoose.models.Listing as Model<ListingDoc>) ?? mongoose.model<ListingDoc>("Listing", ListingSchema),
  Tour: (): Model<TourDoc> => (mongoose.models.Tour as Model<TourDoc>) ?? mongoose.model<TourDoc>("Tour", TourSchema),
  Review: (): Model<ReviewDoc> =>
    (mongoose.models.Review as Model<ReviewDoc>) ?? mongoose.model<ReviewDoc>("Review", ReviewSchema),
  TourReview: (): Model<TourReviewDoc> =>
    (mongoose.models.TourReview as Model<TourReviewDoc>) ??
    mongoose.model<TourReviewDoc>("TourReview", TourReviewSchema),
  TourBooking: (): Model<TourBookingDoc> =>
    (mongoose.models.TourBooking as Model<TourBookingDoc>) ??
    mongoose.model<TourBookingDoc>("TourBooking", TourBookingSchema),
  Booking: (): Model<BookingDoc> =>
    (mongoose.models.Booking as Model<BookingDoc>) ?? mongoose.model<BookingDoc>("Booking", BookingSchema),
  LoyaltyTransaction: (): Model<LoyaltyTransactionDoc> =>
    (mongoose.models.LoyaltyTransaction as Model<LoyaltyTransactionDoc>) ??
    mongoose.model<LoyaltyTransactionDoc>("LoyaltyTransaction", LoyaltyTransactionSchema),
  RewardsCatalog: (): Model<RewardsCatalogDoc> =>
    (mongoose.models.RewardsCatalog as Model<RewardsCatalogDoc>) ??
    mongoose.model<RewardsCatalogDoc>("RewardsCatalog", RewardsCatalogSchema),
  Collection: (): Model<CollectionDoc> =>
    (mongoose.models.Collection as Model<CollectionDoc>) ??
    mongoose.model<CollectionDoc>("Collection", CollectionSchema),
};

type Registry = { [K in keyof typeof registry]: ReturnType<(typeof registry)[K]> };
export type Models = Registry;

/**
 * Get the full model registry, connecting to MongoDB first if needed.
 *
 *   const { Tour, TourReview } = await getModels();
 *   const tours = await Tour.find({ active: true });
 */
export async function getModels(): Promise<Models> {
  // Awaits the connection so indexes and query buffering behave.
  if (mongoose.connection.readyState !== 1) {
    const { getDb } = await import("@/db");
    await getDb();
  }
  return {
    User: registry.User(),
    Listing: registry.Listing(),
    Tour: registry.Tour(),
    Review: registry.Review(),
    TourReview: registry.TourReview(),
    TourBooking: registry.TourBooking(),
    Booking: registry.Booking(),
    LoyaltyTransaction: registry.LoyaltyTransaction(),
    RewardsCatalog: registry.RewardsCatalog(),
    Collection: registry.Collection(),
  };
}

// Remaining document shapes (declared here so the model registry above can
// reference them; the important ones — UserDoc, TourDoc, TourReviewDoc,
// TourBookingDoc — are declared next to their schemas).
export type ListingDoc = {
  id: number;
  title: string;
  slug: string;
  description: string;
  propertyType: string;
  roomType: string;
  priceTier: string;
  landmark: string | null;
  hostName: string;
  hostSince: number;
  hostBio: string | null;
  superhost: boolean;
  hostPhone: string | null;
  powerBackup: string;
  waterSource: string;
  wifiType: string;
  monthlyDiscountPct: number;
  groupDiscountPct: number;
  airportTransferKes: number;
  pricePerNight: number;
  peakPricePerNight: number;
  cleaningFee: number;
  checkInTime: string;
  checkOutTime: string;
  website: string | null;
  locationName: string;
  region: string;
  county: string | null;
  latitude: number;
  longitude: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  maxGuests: number;
  amenities: string[];
  highlights: string[] | null;
  imageUrls: string[];
  rating: number;
  reviewsCount: number;
  featured: boolean;
  createdAt: Date;
  distanceKm?: number;
};

export type ReviewDoc = {
  id: number;
  listingId: number;
  guestName: string;
  avatar: string | null;
  photo: string | null;
  rating: number;
  comment: string;
  stayedOn: string;
};

export type BookingDoc = {
  id: number;
  listingId: number;
  userId: number | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string | null;
  guestVerified: boolean;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  totalKes: number;
  paymentMethod: string;
  status: string;
  transferRequested: boolean;
  transferFee: number;
  itineraryRef: string | null;
  tripName: string | null;
  pointsEarned: number;
  memberDiscountPct: number;
  createdAt: Date;
};

export type LoyaltyTransactionDoc = {
  id: number;
  userId: number;
  bookingId: number | null;
  points: number;
  type: string;
  description: string;
  createdAt: Date;
};

export type RewardsCatalogDoc = {
  id: number;
  name: string;
  description: string;
  pointsCost: number;
  category: string;
  valueKes: number | null;
  minTier: string;
  active: boolean;
  imageUrl: string | null;
};

export type CollectionDoc = {
  id: number;
  slug: string;
  name: string;
  description: string;
  icon: string;
  imageUrl: string;
  color: string;
  listingIds: number[];
  tourIds: number[];
  featured: boolean;
  createdAt: Date;
};
