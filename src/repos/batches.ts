/** Anneal batch collection reads and writes. */

import type { AnnealBatch } from "../models.ts";
import type { Store } from "../store.ts";
import { nowIso } from "../util.ts";
import type { BatchData } from "../validate.ts";

export function listBatches(store: Store): AnnealBatch[] {
  return [...store.db.batches].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt) || left.batchName.localeCompare(right.batchName)
  );
}

export function findBatch(store: Store, id: string): AnnealBatch | null {
  return store.db.batches.find((batch) => batch.id === id) ?? null;
}

export async function createBatch(store: Store, data: BatchData): Promise<AnnealBatch> {
  const timestamp = nowIso();
  const batch: AnnealBatch = {
    id: crypto.randomUUID(),
    ...data,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  store.db.batches.push(batch);
  await store.persist();
  return batch;
}

export async function updateBatch(
  store: Store,
  id: string,
  data: BatchData,
): Promise<AnnealBatch | null> {
  const existing = findBatch(store, id);
  if (!existing) return null;
  Object.assign(existing, data, { updatedAt: nowIso() });
  await store.persist();
  return existing;
}

export async function deleteBatch(store: Store, id: string): Promise<boolean> {
  const before = store.db.batches.length;
  store.db.batches = store.db.batches.filter((batch) => batch.id !== id);
  const removed = store.db.batches.length !== before;
  if (removed) await store.persist();
  return removed;
}
