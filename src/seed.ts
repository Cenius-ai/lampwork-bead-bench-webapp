/**
 * First-boot demo data.
 *
 * Runs only when the store holds no users, so a restart never duplicates rows.
 * Parents (the demo user) are written before the records that reference them,
 * and due dates are generated relative to today so the commissions screen is
 * always current.
 */

import type { AnnealBatch, Commission, Db, GlassRod } from "./models.ts";
import type { Store } from "./store.ts";
import { createUser } from "./repos/users.ts";
import { dateOffset } from "./util.ts";

export const DEMO_EMAIL = "cenius@cenius.ai";
export const DEMO_USERNAME = "cenius";
export const DEMO_PASSWORD = "cenius";

interface RodSeed {
  colourCode: string;
  colourName: string;
  coe: number;
  diameterMm: number;
  rodsInStock: number;
  location: string;
  notes: string;
}

const ROD_SEED: RodSeed[] = [
  {
    colourCode: "NS-013 Star White",
    colourName: "Star White",
    coe: 33,
    diameterMm: 7,
    rodsInStock: 42,
    location: "Rack A, tube 1",
    notes: "Workhorse opal. Keep the garage flame short so it does not boil.",
  },
  {
    colourCode: "GA-Cobalt 1",
    colourName: "Cobalt Blue",
    coe: 33,
    diameterMm: 7,
    rodsInStock: 18,
    location: "Rack A, tube 2",
    notes: "Deep transparent blue; over-reducing brings grey streaks.",
  },
  {
    colourCode: "NS-077 Ruby Slippers",
    colourName: "Ruby Red",
    coe: 33,
    diameterMm: 8,
    rodsInStock: 6,
    location: "Rack B, tube 1",
    notes: "Striking colour. Reorder before the midsummer commission run.",
  },
  {
    colourCode: "GA-Amber Purple",
    colourName: "Amber Purple",
    coe: 33,
    diameterMm: 7,
    rodsInStock: 24,
    location: "Rack B, tube 2",
    notes: "Kiln-strikes purple when held at 560 \u00b0C.",
  },
  {
    colourCode: "GA-Teal Sparkle",
    colourName: "Teal Sparkle",
    coe: 33,
    diameterMm: 7,
    rodsInStock: 15,
    location: "Rack B, tube 3",
    notes: "Sparkle frit settles low in the gather; encase before shaping.",
  },
  {
    colourCode: "EFF-204 Opaque White",
    colourName: "Opaque White",
    coe: 104,
    diameterMm: 5,
    rodsInStock: 31,
    location: "Soft glass shelf",
    notes: "Soft glass kept for the teaching bench, never mixed with the 33 COE basket.",
  },
  {
    colourCode: "EFF-076 Pastel Yellow",
    colourName: "Pastel Yellow",
    coe: 104,
    diameterMm: 5,
    rodsInStock: 12,
    location: "Soft glass shelf",
    notes: "Kept for beginner classes.",
  },
  {
    colourCode: "BS-092 Silver Mist",
    colourName: "Silver Mist",
    coe: 96,
    diameterMm: 6,
    rodsInStock: 9,
    location: "Soft glass shelf",
    notes: "Frit blends only; too stiff for the small mandrels.",
  },
];

interface BatchSeed {
  batchName: string;
  beadCount: number;
  glassColourCodes: string;
  rampRateCPerHour: number;
  holdTempC: number;
  holdMinutes: number;
  coolRateCPerHour: number;
  notes: string;
}

const BATCH_SEED: BatchSeed[] = [
  {
    batchName: "Midsummer earrings, run A",
    beadCount: 48,
    glassColourCodes: "GA-Cobalt 1, NS-013 Star White",
    rampRateCPerHour: 200,
    holdTempC: 510,
    holdMinutes: 60,
    coolRateCPerHour: 90,
    notes: "Cobalt swirls over a white core; came out clear with no chill marks.",
  },
  {
    batchName: "Amber purple colour test",
    beadCount: 12,
    glassColourCodes: "GA-Amber Purple",
    rampRateCPerHour: 220,
    holdTempC: 560,
    holdMinutes: 45,
    coolRateCPerHour: 120,
    notes: "Longer hold at 560 \u00b0C developed the purple; hold at 45 min is the keeper.",
  },
  {
    batchName: "Studio open day demonstration beads",
    beadCount: 63,
    glassColourCodes: "EFF-204 Opaque White, EFF-076 Pastel Yellow",
    rampRateCPerHour: 180,
    holdTempC: 520,
    holdMinutes: 90,
    coolRateCPerHour: 100,
    notes: "Soft glass batch. Slow ramp, no cracks across the whole run.",
  },
];

interface CommissionSeed {
  title: string;
  customerName: string;
  customerEmail: string;
  beadDescription: string;
  mandrelSizeMm: number;
  quantity: number;
  dueInDays: number;
  status: Commission["status"];
  notes: string;
}

const COMMISSION_SEED: CommissionSeed[] = [
  {
    title: "Midsummer hoop earrings, set of three",
    customerName: "Rowan Ellery",
    customerEmail: "rowan.ellery@example.com",
    beadDescription: "Three cobalt and white swirl hoops, 20 mm, matched pairs.",
    mandrelSizeMm: 3.2,
    quantity: 3,
    dueInDays: 4,
    status: "open",
    notes: "Customer collects from the studio on the Saturday.",
  },
  {
    title: "Wedding gift paperweight",
    customerName: "Nadia Brant",
    customerEmail: "nadia.brant@example.com",
    beadDescription: "One 40 mm paperweight with an amber purple core under clear.",
    mandrelSizeMm: 6.4,
    quantity: 1,
    dueInDays: 12,
    status: "in-progress",
    notes: "Core marvered and ready for the second encasement pass.",
  },
  {
    title: "Teal sparkle bracelet beads",
    customerName: "Marta Oyelaran",
    customerEmail: "marta.oyelaran@example.com",
    beadDescription: "Twenty four spacer beads, 10 mm, teal sparkle with silver frit.",
    mandrelSizeMm: 2.4,
    quantity: 24,
    dueInDays: 19,
    status: "open",
    notes: "Waiting on the resupply of silver mist frit.",
  },
  {
    title: "Teaching studio sample set",
    customerName: "Harbour Glass Studio",
    customerEmail: "studio@harbourglass.example",
    beadDescription: "Twelve demonstration beads for the beginner class display board.",
    mandrelSizeMm: 4.8,
    quantity: 12,
    dueInDays: -3,
    status: "complete",
    notes: "Delivered and pinned to the class board.",
  },
  {
    title: "Market keyring fobs, bulk",
    customerName: "Cove Market",
    customerEmail: "orders@covemarket.example",
    beadDescription: "Forty keyring fobs with a small round bead on a wire loop.",
    mandrelSizeMm: 3.2,
    quantity: 40,
    dueInDays: 7,
    status: "cancelled",
    notes: "Market stall cancelled; customer will rebook for the winter fair.",
  },
];

function rodFromSeed(seed: RodSeed, timestamp: string): GlassRod {
  return { id: crypto.randomUUID(), ...seed, createdAt: timestamp, updatedAt: timestamp };
}

function batchFromSeed(seed: BatchSeed, timestamp: string, index: number): AnnealBatch {
  const created = new Date(Date.parse(timestamp) - (index + 1) * 36 * 60 * 60 * 1000).toISOString();
  return { id: crypto.randomUUID(), ...seed, createdAt: created, updatedAt: created };
}

function commissionFromSeed(seed: CommissionSeed, timestamp: string): Commission {
  const { dueInDays, ...rest } = seed;
  return {
    id: crypto.randomUUID(),
    ...rest,
    dueDate: dateOffset(dueInDays),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

/** Write the demo bench: one account plus rods, batches and commissions. */
export async function seedDemoData(store: Store, clock: Date = new Date()): Promise<void> {
  if (store.db.users.length === 0) {
    await createUser(store, {
      email: DEMO_EMAIL,
      username: DEMO_USERNAME,
      displayName: "Cenius Demo",
      password: DEMO_PASSWORD,
    });
  }

  const timestamp = clock.toISOString();
  if (store.db.rods.length === 0) {
    store.db.rods.push(
      ...ROD_SEED.map((seed, index) =>
        rodFromSeed(
          seed,
          new Date(Date.parse(timestamp) - (index + 1) * 12 * 60 * 60 * 1000).toISOString(),
        )
      ),
    );
  }
  if (store.db.batches.length === 0) {
    store.db.batches.push(
      ...BATCH_SEED.map((seed, index) => batchFromSeed(seed, timestamp, index)),
    );
  }
  if (store.db.commissions.length === 0) {
    store.db.commissions.push(
      ...COMMISSION_SEED.map((seed) => commissionFromSeed(seed, timestamp)),
    );
  }

  await store.persist();
}

/** Seed only when the store has no accounts yet; safe to call on every boot. */
export async function seedIfEmpty(store: Store, clock: Date = new Date()): Promise<boolean> {
  if (store.db.users.length > 0) return false;
  await seedDemoData(store, clock);
  return true;
}

/** True when the document looks freshly created (no users, no bench records). */
export function isEmptyDb(db: Db): boolean {
  return db.users.length === 0 && db.rods.length === 0 && db.batches.length === 0 &&
    db.commissions.length === 0;
}
