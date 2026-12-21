/** Dashboard route: counts, the next commission due and the latest anneal runs. */

import { authed } from "../guard.ts";
import { htmlResponse } from "../http.ts";
import { dashboardPage } from "../pages/dashboard.ts";
import { benchStats } from "../stats.ts";

export const dashboardRoute = authed((ctx) => {
  return htmlResponse(dashboardPage({ user: ctx.user, stats: benchStats(ctx.store.db) }));
});
