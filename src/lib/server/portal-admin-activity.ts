import "server-only";

import { type Collection, ObjectId } from "mongodb";

import type { PortalAdminActivityItem } from "@/lib/portal-types";
import { getMongoDatabase } from "@/lib/server/mongodb";
import { getRecentPortalRequestActivities } from "@/lib/server/portal-requests";
import { getRecentPortalStaffActivities } from "@/lib/server/portal-staff";

type PortalAdminActivityDocument = {
  _id?: ObjectId;
  kind: PortalAdminActivityItem["kind"];
  title: string;
  description: string;
  createdAt: Date;
};

let portalAdminActivityIndexesPromise: Promise<void> | null = null;

async function getPortalAdminActivityCollection() {
  const database = await getMongoDatabase();
  const collection = database.collection<PortalAdminActivityDocument>("portalAdminActivities");
  await ensurePortalAdminActivityIndexes(collection);
  return collection;
}

async function ensurePortalAdminActivityIndexes(collection: Collection<PortalAdminActivityDocument>) {
  if (!portalAdminActivityIndexesPromise) {
    portalAdminActivityIndexesPromise = collection.createIndex({ createdAt: -1 })
      .then(() => undefined)
      .catch((error) => {
        portalAdminActivityIndexesPromise = null;
        throw error;
      });
  }

  return portalAdminActivityIndexesPromise;
}

function toActivityItem(document: PortalAdminActivityDocument): PortalAdminActivityItem {
  return {
    id: document._id?.toHexString() ?? `${document.kind}:${document.createdAt.toISOString()}`,
    kind: document.kind,
    title: document.title,
    description: document.description,
    createdAt: document.createdAt.toISOString(),
  };
}

export async function recordPortalAdminActivity({
  kind,
  title,
  description,
}: {
  kind: PortalAdminActivityItem["kind"];
  title: string;
  description: string;
}) {
  const collection = await getPortalAdminActivityCollection();
  await collection.insertOne({
    kind,
    title,
    description,
    createdAt: new Date(),
  });
}

async function getRecentLoggedPortalAdminActivities(limit: number): Promise<PortalAdminActivityItem[]> {
  const collection = await getPortalAdminActivityCollection();
  const documents = await collection.find({}).sort({ createdAt: -1 }).limit(limit).toArray();
  return documents.map(toActivityItem);
}

export async function getRecentPortalAdminActivities(limit = 24): Promise<PortalAdminActivityItem[]> {
  const sourceLimit = Math.max(limit, 12);
  const [loggedActivities, requestActivities, staffActivities] = await Promise.all([
    getRecentLoggedPortalAdminActivities(sourceLimit),
    getRecentPortalRequestActivities(sourceLimit),
    getRecentPortalStaffActivities(sourceLimit * 2),
  ]);

  return [...loggedActivities, ...requestActivities, ...staffActivities]
    .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
    .slice(0, limit);
}