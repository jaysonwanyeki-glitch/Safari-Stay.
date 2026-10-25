import { NextRequest } from "next/server";
import { getAllCollections, getCollectionListings } from "@/lib/collections";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const collections = await getAllCollections();
  return Response.json(collections);
}
