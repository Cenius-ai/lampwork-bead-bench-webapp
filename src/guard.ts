/**
 * The single access decision for protected routes.
 *
 * `authed()` wraps a handler: it resolves the session cookie, and any session
 * whose stored `expiresAt` has passed is deleted from the store (see
 * resolveSession) before the caller is sent to /login. Anonymous visitors never
 * reach a handler, so no data is rendered for them.
 */

import {
  type AuthedContext,
  currentUser,
  type HandlerResult,
  type PublicHandler,
  redirect,
} from "./http.ts";
import type { User } from "./models.ts";
import type { Store } from "./store.ts";

export interface GuardResult {
  user: User;
  token: string | null;
}

export async function requireUser(store: Store, req: Request): Promise<GuardResult | null> {
  return await currentUser(store, req);
}

export function loginRedirectPath(target: URL): string {
  const next = `${target.pathname}${target.search}`;
  if (next === "/" || next === "") return "/login";
  return `/login?next=${encodeURIComponent(next)}`;
}

export function authed(handler: (ctx: AuthedContext) => HandlerResult): PublicHandler {
  return async (ctx) => {
    const guard = await requireUser(ctx.store, ctx.req);
    if (!guard) return redirect(loginRedirectPath(ctx.url));
    return await handler({ ...ctx, user: guard.user, token: guard.token });
  };
}
