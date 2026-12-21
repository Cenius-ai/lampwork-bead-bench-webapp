/**
 * The request handler.
 *
 * Hand-rolled routing over a static table, no framework: the handler built here
 * is what main.ts hands to Deno.serve and what the tests call directly with
 * `new Request(...)`, so route behaviour is exercised without a socket.
 */

import {
  currentUser,
  htmlResponse,
  isSameOrigin,
  textResponse,
  withSecurityHeaders,
} from "./http.ts";
import type { PublicHandler } from "./http.ts";
import { notFoundPage } from "./pages/notFound.ts";
import { renderPage } from "./views/layout.ts";
import {
  loginPageHandler,
  loginSubmit,
  logout,
  signupPageHandler,
  signupSubmit,
} from "./routes/auth.ts";
import {
  batchDeleteRoute,
  batchEditRoute,
  batchesListRoute,
  batchNewRoute,
  batchSaveRoute,
} from "./routes/batches.ts";
import {
  commissionDeleteRoute,
  commissionEditRoute,
  commissionNewRoute,
  commissionSaveRoute,
  commissionsListRoute,
} from "./routes/commissions.ts";
import { dashboardRoute } from "./routes/dashboard.ts";
import {
  rodDeleteRoute,
  rodEditRoute,
  rodNewRoute,
  rodSaveRoute,
  rodsListRoute,
} from "./routes/rods.ts";
import type { Store } from "./store.ts";

interface Route {
  method: "GET" | "POST";
  path: string;
  handler: PublicHandler;
}

const ROUTES: Route[] = [
  { method: "GET", path: "/", handler: dashboardRoute },
  { method: "GET", path: "/login", handler: loginPageHandler },
  { method: "POST", path: "/api/auth/login", handler: loginSubmit },
  { method: "GET", path: "/signup", handler: signupPageHandler },
  { method: "POST", path: "/api/auth/signup", handler: signupSubmit },
  { method: "POST", path: "/api/auth/logout", handler: logout },

  { method: "GET", path: "/rods", handler: rodsListRoute },
  { method: "GET", path: "/rods/new", handler: rodNewRoute },
  { method: "GET", path: "/rods/:id/edit", handler: rodEditRoute },
  { method: "POST", path: "/api/rods", handler: rodSaveRoute },
  { method: "POST", path: "/api/rods/:id/delete", handler: rodDeleteRoute },

  { method: "GET", path: "/batches", handler: batchesListRoute },
  { method: "GET", path: "/batches/new", handler: batchNewRoute },
  { method: "GET", path: "/batches/:id/edit", handler: batchEditRoute },
  { method: "POST", path: "/api/batches", handler: batchSaveRoute },
  { method: "POST", path: "/api/batches/:id/delete", handler: batchDeleteRoute },

  { method: "GET", path: "/commissions", handler: commissionsListRoute },
  { method: "GET", path: "/commissions/new", handler: commissionNewRoute },
  { method: "GET", path: "/commissions/:id/edit", handler: commissionEditRoute },
  { method: "POST", path: "/api/commissions", handler: commissionSaveRoute },
  { method: "POST", path: "/api/commissions/:id/delete", handler: commissionDeleteRoute },
];

/** Static files live in public/ and are served at the root path plus their name. */
const STATIC_FILES: Record<string, { file: string; type: string }> = {
  "/styles.css": { file: "public/styles.css", type: "text/css; charset=utf-8" },
  "/app.js": { file: "public/app.js", type: "application/javascript; charset=utf-8" },
  "/favicon.svg": { file: "public/favicon.svg", type: "image/svg+xml" },
};

export function matchPath(pattern: string, pathname: string): Record<string, string> | null {
  const patternParts = pattern.split("/");
  const pathParts = pathname.split("/");
  if (patternParts.length !== pathParts.length) return null;
  const params: Record<string, string> = {};
  for (let index = 0; index < patternParts.length; index += 1) {
    const expected = patternParts[index];
    const actual = pathParts[index];
    if (expected.startsWith(":")) {
      if (actual === "") return null;
      params[expected.slice(1)] = decodeURIComponent(actual);
    } else if (expected !== actual) {
      return null;
    }
  }
  return params;
}

async function serveStatic(pathname: string): Promise<Response | null> {
  const entry = STATIC_FILES[pathname];
  if (!entry) return null;
  const headers = withSecurityHeaders(new Headers());
  headers.set("content-type", entry.type);
  headers.set("cache-control", "public, max-age=300");
  try {
    const body = await Deno.readTextFile(new URL(`../${entry.file}`, import.meta.url));
    return new Response(body, { status: 200, headers });
  } catch (error) {
    console.error(`static asset ${entry.file} could not be read`, error);
    return new Response("Not found", { status: 404, headers });
  }
}

function serverErrorPage(): string {
  return renderPage({
    title: "Something went wrong",
    user: null,
    active: "/",
    content: `<div class="page-head">
  <div class="page-head-text">
    <h1>Something went wrong</h1>
    <p class="lede">The bench hit an unexpected error. The details are in the server log.</p>
  </div>
</div>
<section class="card">
  <div class="empty-state">
    <p class="empty-title">Nothing was saved</p>
    <p class="empty-note">Reload the page and try again.</p>
    <a class="btn btn-primary" href="/">Back to the bench</a>
  </div>
</section>`,
  });
}

export function createHandler(store: Store): (req: Request) => Promise<Response> {
  return async (req) => {
    const url = new URL(req.url);
    try {
      const asset = await serveStatic(url.pathname);
      if (asset) return asset;

      if (url.pathname === "/health") return textResponse("ok");
      if (req.method !== "GET" && req.method !== "POST") {
        return textResponse("Method not allowed", 405);
      }
      if (req.method === "POST" && !isSameOrigin(req, url)) {
        return textResponse("Cross-origin form submissions are rejected", 403);
      }

      for (const route of ROUTES) {
        if (route.method !== req.method) continue;
        const params = matchPath(route.path, url.pathname);
        if (!params) continue;
        return await route.handler({ req, url, store, params });
      }

      const signedIn = await currentUser(store, req);
      return htmlResponse(notFoundPage({ user: signedIn?.user ?? null }), 404);
    } catch (error) {
      // Full detail stays in the log; the client only sees a generic page.
      console.error(`unhandled error for ${req.method} ${req.url}`, error);
      return htmlResponse(serverErrorPage(), 500);
    }
  };
}
