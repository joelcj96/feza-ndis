import { MongoClient } from "mongodb";

type MongoCache = {
  clientPromise?: Promise<MongoClient>;
  uri?: string;
};

declare global {
  var __fezaMongoCache: MongoCache | undefined;
}

function getMongoConfiguration() {
  const uri = process.env.MONGODB_URI;
  const databaseName = process.env.MONGODB_DB_NAME?.trim() || "fezaWebsite";

  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  return { uri, databaseName };
}

export async function getMongoDatabase() {
  const { uri, databaseName } = getMongoConfiguration();

  if (!globalThis.__fezaMongoCache || globalThis.__fezaMongoCache.uri !== uri) {
    globalThis.__fezaMongoCache = {
      uri,
      clientPromise: new MongoClient(uri, {
        maxPoolSize: 10,
        minPoolSize: 1,
        retryWrites: true,
      }).connect(),
    };
  }

  const clientPromise = globalThis.__fezaMongoCache.clientPromise;

  if (!clientPromise) {
    throw new Error("MongoDB client could not be initialized.");
  }

  const client = await clientPromise;
  return client.db(databaseName);
}