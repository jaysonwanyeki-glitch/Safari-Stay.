/**
 * Curated travel collections — inspired by Wyndham's hotel collections.
 * Each collection groups stays by experience type.
 */
import { getModels } from "@/db/models";

export interface Collection {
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
}

/**
 * Get all collections.
 */
export async function getAllCollections(): Promise<Collection[]> {
  const { Collection: CollectionModel } = await getModels();
  return CollectionModel.find().lean();
}

/**
 * Get a collection by slug.
 */
export async function getCollectionBySlug(slug: string): Promise<Collection | null> {
  const { Collection: CollectionModel } = await getModels();
  return CollectionModel.findOne({ slug }).lean();
}

/**
 * Get listings for a collection.
 */
export async function getCollectionListings(collectionId: number) {
  const { Collection: CollectionModel, Listing } = await getModels();
  const col = await CollectionModel.findOne({ id: collectionId }).lean();
  if (!col || col.listingIds.length === 0) return [];

  return Listing.find({ id: { $in: col.listingIds } }).lean();
}

/**
 * Get tours for a collection.
 */
export async function getCollectionTours(collectionId: number) {
  const { Collection: CollectionModel, Tour } = await getModels();
  const col = await CollectionModel.findOne({ id: collectionId }).lean();
  if (!col || !col.tourIds || col.tourIds.length === 0) return [];

  return Tour.find({ id: { $in: col.tourIds } }).lean();
}

/**
 * Get featured collections.
 */
export async function getFeaturedCollections(): Promise<Collection[]> {
  const { Collection: CollectionModel } = await getModels();
  return CollectionModel.find({ featured: true }).lean();
}

/**
 * Seed default collections if none exist.
 */
export async function seedCollections(): Promise<void> {
  const { Collection: CollectionModel } = await getModels();
  const existing = await CollectionModel.findOne().lean();
  if (existing) return;

  const defaultCollections: Omit<Collection, "id">[] = [
    {
      slug: "safari-adventures",
      name: "Safari Adventures",
      description: "Tented camps and lodges beside Kenya's greatest wildlife reserves — wake to lions, fall asleep to the bush.",
      icon: "🦁",
      imageUrl: "https://images.pexels.com/photos/18960157/pexels-photo-18960157.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=800&h=600",
      color: "#D97706",
      listingIds: [],
      tourIds: [],
      featured: true,
    },
    {
      slug: "coastal-escapes",
      name: "Coastal Escapes",
      description: "Beach villas, coral-island cottages and Diani resorts — sand, sea and Swahili charm.",
      icon: "🏖️",
      imageUrl: "https://images.pexels.com/photos/27742235/pexels-photo-27742235.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=800&h=600",
      color: "#0EA5E9",
      listingIds: [],
      tourIds: [],
      featured: true,
    },
    {
      slug: "mountain-retreats",
      name: "Mountain Retreats",
      description: "Forest cottages, mountain lodges and hiking bases — from Aberdares to Mount Kenya.",
      icon: "🏔️",
      imageUrl: "https://images.pexels.com/photos/20975726/pexels-photo-20975726.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=800&h=600",
      color: "#059669",
      listingIds: [],
      tourIds: [],
      featured: true,
    },
    {
      slug: "budget-adventures",
      name: "Budget Adventures",
      description: "Backpackers, campsites and guesthouses under KES 5,000 — explore Kenya without breaking the bank.",
      icon: "🎒",
      imageUrl: "https://images.pexels.com/photos/20335122/pexels-photo-20335122.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=800&h=600",
      color: "#7C3AED",
      listingIds: [],
      tourIds: [],
      featured: true,
    },
    {
      slug: "luxury-wilderness",
      name: "Luxury Wilderness",
      description: "Private conservancies, luxury tented camps and exclusive safari villas — the ultimate Kenyan experience.",
      icon: "👑",
      imageUrl: "https://images.pexels.com/photos/35717988/pexels-photo-35717988.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=800&h=600",
      color: "#B45309",
      listingIds: [],
      tourIds: [],
      featured: true,
    },
    {
      slug: "family-friendly",
      name: "Family Friendly",
      description: "Spacious stays with kid-friendly amenities — safari camps, beach houses and farm stays for the whole family.",
      icon: "👨‍👩‍👧‍👦",
      imageUrl: "https://images.pexels.com/photos/33473218/pexels-photo-33473218.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=800&h=600",
      color: "#EC4899",
      listingIds: [],
      tourIds: [],
      featured: true,
    },
  ];

  for (const col of defaultCollections) {
    await CollectionModel.create(col);
  }
}
