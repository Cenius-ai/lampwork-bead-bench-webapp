/**
 * Opaque server-side sessions.
 *
 * The cookie carries 32 random bytes of hex; the only authority is the session
 * record in the store, so logout and expiry really revoke access. The stored
 * `expiresAt` and the cookie's Max-Age are derived from the same constant.
 */

import type { Session } from "./models.ts";
import type { Store } from "./store.ts";

export const SESSION_COOKIE = "lbb_session";
export const SESSION_TTL_SECONDS = 604_800; // seven days
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;

export function newSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function clearedSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function readSessionToken(req: Request): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE && rest.length > 0) return rest.join("=");
  }
  return null;
}

export async function startSession(
  store: Store,
  userId: string,
  clock: Date = new Date(),
): Promise<Session> {
  const session: Session = {
    id: newSessionToken(),
    userId,
    createdAt: clock.toISOString(),
    expiresAt: new Date(clock.getTime() + SESSION_TTL_MS).toISOString(),
  };
  store.db.sessions.push(session);
  await store.persist();
  return session;
}

export function isExpired(session: Session, clock: Date = new Date()): boolean {
  const expiresAt = Date.parse(session.expiresAt);
  return Number.isNaN(expiresAt) || expiresAt <= clock.getTime();
}

/**
 * Resolve a cookie token to a live session. An expired session is deleted from
 * the store as it is rejected, so a stale cookie cannot be replayed.
 */
export async function resolveSession(
  store: Store,
  token: string | null,
  clock: Date = new Date(),
): Promise<Session | null> {
  if (!token) return null;
  const session = store.db.sessions.find((row) => row.id === token) ?? null;
  if (!session) return null;
  if (isExpired(session, clock)) {
    store.db.sessions = store.db.sessions.filter((row) => row.id !== session.id);
    await store.persist();
    return null;
  }
  return session;
}

export async function endSession(store: Store, token: string | null): Promise<void> {
  if (!token) return;
  const before = store.db.sessions.length;
  store.db.sessions = store.db.sessions.filter((row) => row.id !== token);
  if (store.db.sessions.length !== before) await store.persist();
}

/** Expires every session for a user; used when an account is removed or reset. */
export async function endAllSessions(store: Store, userId: string): Promise<void> {
  const before = store.db.sessions.length;
  store.db.sessions = store.db.sessions.filter((row) => row.userId !== userId);
  if (store.db.sessions.length !== before) await store.persist();
}
