/**
 * HTTP plumbing shared by every route: security headers, HTML/redirect
 * responses, form reading and the same-origin check that protects state-changing
 * requests from cross-site posts.
 */

import type { User } from "./models.ts";
import type { Store } from "./store.ts";
import { readSessionToken, resolveSession } from "./session.ts";

/** What every handler receives after the router has matched a path. */
export interface BaseContext {
  req: Request;
  url: URL;
  store: Store;
  params: Record<string, string>;
}

/** BaseContext once the session guard has resolved a signed-in user. */
export interface AuthedContext extends BaseContext {
  user: User;
  token: string | null;
}

export type HandlerResult = Response | Promise<Response>;

export type PublicHandler = (ctx: BaseContext) => HandlerResult;

const SECURITY_HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  // Every script and stylesheet is a same-origin file and no page uses inline
  // JavaScript, so 'self' is sufficient and no nonce is needed.
  "content-security-policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};

export function withSecurityHeaders(headers: Headers): Headers {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  return headers;
}

export function htmlResponse(body: string, status = 200, extra?: HeadersInit): Response {
  const headers = withSecurityHeaders(new Headers(extra));
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "no-store");
  return new Response(body, { status, headers });
}

export function textResponse(
  body: string,
  status = 200,
  contentType = "text/plain; charset=utf-8",
): Response {
  const headers = withSecurityHeaders(new Headers());
  headers.set("content-type", contentType);
  return new Response(body, { status, headers });
}

export function redirect(location: string, cookies: string[] = []): Response {
  const headers = withSecurityHeaders(new Headers());
  headers.set("location", location);
  headers.set("cache-control", "no-store");
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
}

/**
 * Read a urlencoded or multipart form body. A body that is not a form (or is
 * unreadable) yields an empty value map, and validation then reports the missing
 * fields to the user rather than throwing.
 */
export async function readForm(req: Request): Promise<Record<string, string>> {
  const contentType = req.headers.get("content-type") ?? "";
  const isForm = contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data");
  if (!isForm) return {};
  try {
    const form = await req.formData();
    const values: Record<string, string> = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") values[key] = value;
    }
    return values;
  } catch (error) {
    console.error("could not read form body", error);
    return {};
  }
}

/** Only paths inside this app are acceptable as a post-login destination. */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

/**
 * Reject a state-changing request whose Origin header names another host.
 * Browsers always send Origin on cross-site form posts, so this closes the CSRF
 * gap SameSite=Lax leaves open. Non-browser callers (tests, curl) send no Origin.
 */
export function isSameOrigin(req: Request, url: URL): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === url.host;
  } catch {
    return false;
  }
}

export interface AuthenticatedRequest {
  user: User;
  token: string | null;
}

/** Resolve the signed-in user for a request, honouring session expiry. */
export async function currentUser(
  store: Store,
  req: Request,
): Promise<AuthenticatedRequest | null> {
  const token = readSessionToken(req);
  const session = await resolveSession(store, token);
  if (!session) return null;
  const user = store.db.users.find((row) => row.id === session.userId);
  if (!user) return null;
  return { user, token };
}
