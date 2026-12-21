/**
 * Bench aggregations used by the dashboard. Counts and the next-due pick are
 * derived from the store on every render, never from a drifting client counter.
 */

import { type AnnealBatch, type Commission, type Db, isOpenCommission } from "./models.ts";

export interface BenchStats {
  rodColours: number;
  rodsInStock: number;
  batches: number;
  beadsAnnealed: number;
  openCommissions: number;
  totalCommissions: number;
  nextDue: Commission | null;
  recentBatches: AnnealBatch[];
}

/** Open commissions, earliest due first, ties broken by title so a render is stable. */
export function openCommissionsDueFirst(db: Db): Commission[] {
  return db.commissions
    .filter(isOpenCommission)
    .sort((left, right) =>
      left.dueDate === right.dueDate
        ? left.title.localeCompare(right.title)
        : left.dueDate.localeCompare(right.dueDate)
    );
}

export function benchStats(db: Db): BenchStats {
  const rodsInStock = db.rods.reduce((total, rod) => total + rod.rodsInStock, 0);
  const beadsAnnealed = db.batches.reduce((total, batch) => total + batch.beadCount, 0);
  const open = openCommissionsDueFirst(db);
  const recentBatches = [...db.batches]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 4);

  return {
    rodColours: db.rods.length,
    rodsInStock,
    batches: db.batches.length,
    beadsAnnealed,
    openCommissions: open.length,
    totalCommissions: db.commissions.length,
    nextDue: open[0] ?? null,
    recentBatches,
  };
}
