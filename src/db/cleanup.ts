import { lt } from "drizzle-orm";
import { getDb } from "./index";
import { leads } from "./schema";

export const LEAD_RETENTION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export function getLeadCutoffDate(): Date {
  return new Date(Date.now() - LEAD_RETENTION_DAYS * DAY_MS);
}

/**
 * Deletes leads older than 30 days using a parameterized query.
 * Safe to run concurrently and idempotent.
 */
export async function purgeExpiredLeads(): Promise<number> {
  const db = getDb();
  const cutoff = getLeadCutoffDate();
  const deleted = await db
    .delete(leads)
    .where(lt(leads.createdAt, cutoff))
    .returning({ id: leads.id });
  return deleted.length;
}
