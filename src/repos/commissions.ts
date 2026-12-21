/** Commission collection reads and writes. */

import type { Commission } from "../models.ts";
import type { Store } from "../store.ts";
import { nowIso } from "../util.ts";
import type { CommissionData } from "../validate.ts";

export function listCommissions(store: Store): Commission[] {
  return [...store.db.commissions].sort((left, right) =>
    left.dueDate.localeCompare(right.dueDate) || left.title.localeCompare(right.title)
  );
}

export function findCommission(store: Store, id: string): Commission | null {
  return store.db.commissions.find((commission) => commission.id === id) ?? null;
}

export async function createCommission(
  store: Store,
  data: CommissionData,
): Promise<Commission> {
  const timestamp = nowIso();
  const commission: Commission = {
    id: crypto.randomUUID(),
    ...data,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  store.db.commissions.push(commission);
  await store.persist();
  return commission;
}

export async function updateCommission(
  store: Store,
  id: string,
  data: CommissionData,
): Promise<Commission | null> {
  const existing = findCommission(store, id);
  if (!existing) return null;
  Object.assign(existing, data, { updatedAt: nowIso() });
  await store.persist();
  return existing;
}

export async function deleteCommission(store: Store, id: string): Promise<boolean> {
  const before = store.db.commissions.length;
  store.db.commissions = store.db.commissions.filter((commission) => commission.id !== id);
  const removed = store.db.commissions.length !== before;
  if (removed) await store.persist();
  return removed;
}
