/**
 * Persisted record shapes for Lampwork Bead Bench.
 *
 * Every record carries a string id and ISO-8601 timestamps; the whole document
 * lives in a single JSON file managed by src/store.ts.
 */

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

export interface Session {
  id: string;
  userId: string;
  createdAt: string;
  /** ISO 8601, createdAt plus seven days. Past this instant the session is revoked. */
  expiresAt: string;
}

export interface GlassRod {
  id: string;
  colourCode: string;
  colourName: string;
  /** Coefficient of expansion: 33 for borosilicate, 96/104 for the soft glasses kept on the bench. */
  coe: number;
  diameterMm: number;
  rodsInStock: number;
  location: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnnealBatch {
  id: string;
  batchName: string;
  beadCount: number;
  /** Comma-separated colour codes used in the batch (soft reference to GlassRod). */
  glassColourCodes: string;
  rampRateCPerHour: number;
  holdTempC: number;
  holdMinutes: number;
  coolRateCPerHour: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export const COMMISSION_STATUSES = ["open", "in-progress", "complete", "cancelled"] as const;

export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];

export const COMMISSION_STATUS_LABEL: Record<CommissionStatus, string> = {
  "open": "Open",
  "in-progress": "In progress",
  "complete": "Complete",
  "cancelled": "Cancelled",
};

export interface Commission {
  id: string;
  title: string;
  customerName: string;
  customerEmail: string;
  beadDescription: string;
  mandrelSizeMm: number;
  quantity: number;
  /** Calendar date in YYYY-MM-DD form. */
  dueDate: string;
  status: CommissionStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Db {
  users: User[];
  sessions: Session[];
  rods: GlassRod[];
  batches: AnnealBatch[];
  commissions: Commission[];
}

export function emptyDb(): Db {
  return { users: [], sessions: [], rods: [], batches: [], commissions: [] };
}

/** True for a status that still needs bench time: anything but complete or cancelled. */
export function isOpenCommission(commission: Commission): boolean {
  return commission.status !== "complete" && commission.status !== "cancelled";
}

function rows<T>(value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is T =>
    typeof row === "object" && row !== null && typeof (row as { id?: unknown }).id === "string"
  );
}

/**
 * Coerce an unknown parsed JSON value into a Db, keeping only entries that carry
 * an id. A malformed or partial store therefore degrades to empty collections
 * instead of throwing on first read.
 */
export function asDb(value: unknown): Db {
  if (typeof value !== "object" || value === null) return emptyDb();
  const raw = value as Record<string, unknown>;
  return {
    users: rows<User>(raw.users),
    sessions: rows<Session>(raw.sessions),
    rods: rows<GlassRod>(raw.rods),
    batches: rows<AnnealBatch>(raw.batches),
    commissions: rows<Commission>(raw.commissions),
  };
}
