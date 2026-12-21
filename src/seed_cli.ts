/**
 * Seed entry point: `deno task seed`.
 *
 * Opens the store, writes the demo bench when it is empty, and exits. It never
 * starts the HTTP server, so it can run in its own phase without holding the
 * app port.
 */

import { DEMO_EMAIL, seedIfEmpty } from "./seed.ts";
import { Store } from "./store.ts";

if (import.meta.main) {
  const store = await Store.open();
  const seeded = await seedIfEmpty(store);
  const counts =
    `${store.db.users.length} users, ${store.db.rods.length} rods, ${store.db.batches.length} batches, ` +
    `${store.db.commissions.length} commissions`;
  if (seeded) {
    console.log(`Seeded the demo bench in ${store.path}: ${counts}`);
    console.log(`Sign in with the account printed on the login card (${DEMO_EMAIL}).`);
  } else {
    console.log(`Store ${store.path} already seeded, nothing to do: ${counts}`);
  }
}
