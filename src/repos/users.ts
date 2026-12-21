/** User accounts: creation with a salted hash, and credential verification. */

import type { User } from "../models.ts";
import { hashPassword, newSalt, verifyPassword } from "../password.ts";
import type { Store } from "../store.ts";
import { nowIso } from "../util.ts";

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function findUserByEmail(store: Store, email: string): User | null {
  const wanted = normaliseEmail(email);
  return store.db.users.find((user) => user.email === wanted) ?? null;
}

export function findUserById(store: Store, id: string): User | null {
  return store.db.users.find((user) => user.id === id) ?? null;
}

/**
 * Sign-in accepts either the email address or the username, so the demo
 * credential can be typed exactly as the login card prints it.
 */
export function findUserByIdentifier(store: Store, identifier: string): User | null {
  const wanted = identifier.trim().toLowerCase();
  if (wanted === "") return null;
  return store.db.users.find((user) =>
    user.email === wanted || user.username.toLowerCase() === wanted
  ) ?? null;
}

function uniqueUsername(store: Store, base: string): string {
  const cleaned = base.replace(/[^a-z0-9._-]/g, "").slice(0, 24) || "maker";
  let candidate = cleaned;
  let suffix = 2;
  while (store.db.users.some((user) => user.username.toLowerCase() === candidate)) {
    candidate = `${cleaned}${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export interface NewUser {
  email: string;
  displayName: string;
  password: string;
  username?: string;
}

export async function createUser(store: Store, input: NewUser): Promise<User> {
  const email = normaliseEmail(input.email);
  const salt = newSalt();
  const user: User = {
    id: crypto.randomUUID(),
    email,
    username: uniqueUsername(store, input.username ?? email.split("@")[0]),
    displayName: input.displayName.trim() || email.split("@")[0],
    passwordSalt: salt,
    passwordHash: await hashPassword(input.password, salt),
    createdAt: nowIso(),
  };
  store.db.users.push(user);
  await store.persist();
  return user;
}

/**
 * Verify a sign-in attempt. Returns null for both an unknown identifier and a
 * wrong password, so callers can show one non-enumerating message.
 */
export async function verifyCredentials(
  store: Store,
  identifier: string,
  password: string,
): Promise<User | null> {
  const user = findUserByIdentifier(store, identifier);
  if (!user) return null;
  const matches = await verifyPassword(password, user.passwordSalt, user.passwordHash);
  return matches ? user : null;
}
