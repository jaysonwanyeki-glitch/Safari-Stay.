import mongoose from "mongoose";
import type { Model } from "mongoose";

// ---------------------------------------------------------------- Connection
// The client is created lazily so importing this module never throws — even
// when MONGODB_URI is not set (e.g. during `next build`). The connection is
// only opened the first time a query actually runs.
//
// MONGODB_URI points at whatever MongoDB you run:
//   • MongoDB Atlas  → mongodb+srv://user:pass@cluster.mongodb.net/safaristay
//   • Local Docker   → mongodb://127.0.0.1:27017/safaristay
//   • Nothing set    → an in-memory MongoDB is started automatically so
//                      `npm run dev` works with zero configuration.

const MONGODB_URI = process.env.MONGODB_URI?.trim();

const globalForDb = globalThis as typeof globalThis & {
  __safariMongo?: Promise<typeof mongoose>;
  __safariMongoServer?: { stop: () => Promise<boolean> } | null;
};

/** The resolved connection string (exposed for diagnostics). */
export function mongoUri(): string {
  return MONGODB_URI ?? "mongodb://127.0.0.1:27017/safaristay";
}

/** True when real MONGODB_URI credentials are configured. */
export function mongoConfigured(): boolean {
  return Boolean(MONGODB_URI);
}

/** True once the in-memory fallback server has started its URI is readable.
 * May return a Promise-wrapped URI — callers should await the result. */
export async function inMemoryUri(): Promise<string | undefined> {
  if (globalForDb.__safariMongoServer) {
    try {
      // The stored server is the MongoMemoryServer instance returned by
      // `MongoMemoryServer.create()`. Its `getUri()` is synchronous once
      // start() has run, which `create()` already calls.
      const s = globalForDb.__safariMongoServer as unknown as {
        getUri: (dbName?: string) => string | Promise<string>;
      } | null;
      if (s && typeof s.getUri === "function") {
        const raw = s.getUri("safaristay");
        const resolved = raw instanceof Promise ? (await raw) : raw;
        return resolved;
      }
    } catch { /* not a MongoMemoryServer instance */ }
  }
  return undefined;
}

/** When using the in-memory fallback, writes the live URI to a file so
 * sibling processes (e.g. the seeder run from a separate terminal) can reach
 * the same database. Best-effort — silently ignores if the path can't be written.
 */
function writeInMemoryUri(uri: string) {
  try {
    const fs = require("fs");
    const pathMod = require("path");
    fs.mkdirSync(".tmp", { recursive: true });
    fs.writeFileSync(pathMod.join(".tmp", "mongo-uri.txt"), uri, "utf8");
  } catch { /* the file is a convenience, never required */ }
}

/** Reads a shared in-memory MongoDB URI written by the dev server (if any).
 * Returns `undefined` when no shared server is available.
 */
export function sharedInMemoryUri(): string | undefined {
  if (MONGODB_URI) return undefined;
  try {
    const fs = require("fs");
    const pathMod = require("path");
    const candidate = pathMod.resolve(".tmp", "mongo-uri.txt");
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, "utf8").trim();
    }
  } catch { /* no-op */ }
  return undefined;
}

async function connect(): Promise<typeof mongoose> {
  mongoose.set("strictQuery", true);

  if (MONGODB_URI) {
    await mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10_000,
    });
    return mongoose;
  }

  // ---- Zero-config fallback: an ephemeral in-memory MongoDB -----------------
  // Dev-only convenience so the app boots before anyone has wired a database
  // up. Data lives only as long as the dev server does.
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "MONGODB_URI is not set. Add it to your .env file (see .env.example) " +
        "or your platform's environment variables.",
    );
  }

  // Allow opting out of the in-memory server (e.g. on Windows boxes where it
  // won't start because the VC++ redistributable is missing).
  if (process.env.SAFARI_SKIP_MONGO_MEMORY === "1") {
    const err = new Error(
      "MONGODB_URI is not set and SAFARI_SKIP_MONGO_MEMORY=1, so the in-memory " +
        "MongoDB fallback is disabled. Add MONGODB_URI to .env to run the app.",
    );
    (err as Error & { code?: string }).code = "DB_UNAVAILABLE";
    throw err;
  }

  try {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    const server = await MongoMemoryServer.create();
    globalForDb.__safariMongoServer = server;
    const uri = server.getUri("safaristay");
    await mongoose.connect(uri);
    writeInMemoryUri(uri);
    console.warn(
      "[db] MONGODB_URI is not set — using a temporary in-memory MongoDB. " +
        "Your data will be lost when the dev server stops. Add MONGODB_URI to .env to persist it.",
    );
    return mongoose;
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "unknown error starting in-memory MongoDB";
    const err2 = new Error(
      `In-memory MongoDB unavailable: ${msg}. Set MONGODB_URI in .env or ` +
        `run with SAFARI_SKIP_MONGO_MEMORY=1 to fail fast with a clear message.`,
    );
    (err2 as Error & { code?: string }).code = "DB_UNAVAILABLE";
    throw err2;
  }
}

/** Open (or reuse) the MongoDB connection. */
export function connectDb(): Promise<typeof mongoose> {
  if (!globalForDb.__safariMongo) {
    globalForDb.__safariMongo = connect();
  }
  return globalForDb.__safariMongo;
}

/** True once a connection has been established. */
export function dbConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

/**
 * The live Mongoose instance.
 *
 * Usage is always `await getDb()` from a Server Component, route handler or
 * server action — never at module scope, because that would run during
 * `next build` when no database is reachable.
 */
export async function getDb(): Promise<typeof mongoose> {
  // In dev with an in-memory server, the first connection can take a while
  // (binary download + startup). Retry briefly instead of failing the request.
  let lastErr: unknown;
  for (let i = 0; i < 6; i++) {
    try {
      await connectDb();
      return mongoose;
    } catch (err) {
      lastErr = err;
      if (i < 5) {
        const wait = 1500 * (i + 1);
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  }
  throw lastErr;
}

// Models are registered lazily too, so `next build` can import this module
// (and therefore the models) without a live connection.
export async function getModel<T>(name: string, factory: () => Model<T>): Promise<Model<T>> {
  await getDb();
  return factory();
}
