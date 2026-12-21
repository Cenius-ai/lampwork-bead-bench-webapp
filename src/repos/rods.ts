/** Glass rod collection reads and writes. */

import type { GlassRod } from "../models.ts";
import type { Store } from "../store.ts";
import { nowIso } from "../util.ts";
import type { RodData } from "../validate.ts";

export function listRods(store: Store): GlassRod[] {
  return [...store.db.rods].sort((left, right) =>
    left.colourCode.localeCompare(right.colourCode) ||
    left.colourName.localeCompare(right.colourName)
  );
}

export function findRod(store: Store, id: string): GlassRod | null {
  return store.db.rods.find((rod) => rod.id === id) ?? null;
}

export async function createRod(store: Store, data: RodData): Promise<GlassRod> {
  const timestamp = nowIso();
  const rod: GlassRod = {
    id: crypto.randomUUID(),
    ...data,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  store.db.rods.push(rod);
  await store.persist();
  return rod;
}

export async function updateRod(
  store: Store,
  id: string,
  data: RodData,
): Promise<GlassRod | null> {
  const existing = findRod(store, id);
  if (!existing) return null;
  Object.assign(existing, data, { updatedAt: nowIso() });
  await store.persist();
  return existing;
}

export async function deleteRod(store: Store, id: string): Promise<boolean> {
  const before = store.db.rods.length;
  store.db.rods = store.db.rods.filter((rod) => rod.id !== id);
  const removed = store.db.rods.length !== before;
  if (removed) await store.persist();
  return removed;
}
