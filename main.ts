/**
 * Lampwork Bead Bench — server entry point.
 *
 * Binds 0.0.0.0 on $PORT (8000 by default), opens the local JSON store, and
 * seeds the demo bench on first boot so the app is never empty after a fresh
 * clone. Nothing here is needed by the tests: they drive createHandler directly.
 */

import { createHandler } from "./src/app.ts";
import { seedIfEmpty } from "./src/seed.ts";
import { Store } from "./src/store.ts";
import { renderPage } from "./src/views/layout.ts";

if (import.meta.main) {
  const port = Number(Deno.env.get("PORT") ?? "8000") || 8000;
  const hostname = Deno.env.get("HOST") ?? "0.0.0.0";

  const store = await Store.open();
  const seeded = await seedIfEmpty(store);
  console.log(
    seeded
      ? `store ${store.path} was empty: seeded the demo bench (demo sign-in cenius@cenius.ai / cenius)`
      : `store ${store.path} already had data: ${store.db.users.length} users, ${store.db.rods.length} rods, ` +
        `${store.db.batches.length} batches, ${store.db.commissions.length} commissions`,
  );

  Deno.serve(
    {
      hostname,
      port,
      onListen: ({ hostname: boundHost, port: boundPort }) => {
        console.log(`Lampwork Bead Bench listening on http://${boundHost}:${boundPort}`);
      },
      onError: (error) => {
        console.error("server error", error);
        return new Response(
          renderPage({
            title: "Something went wrong",
            user: null,
            content: "<h1>Something went wrong</h1><p>The details are in the server log.</p>",
          }),
          { status: 500, headers: { "content-type": "text/html; charset=utf-8" } },
        );
      },
    },
    createHandler(store),
  );
}
