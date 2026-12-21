/** Sessions and credentials: expiry, revocation and the seeded demo sign-in. */

import { assertEquals, assertExists, assertStringIncludes } from "./asserts.ts";
import { makeBench, signInAsDemo } from "./helpers.ts";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../src/seed.ts";
import { findUserByEmail, verifyCredentials } from "../src/repos/users.ts";
import {
  clearedSessionCookie,
  endSession,
  isExpired,
  readSessionToken,
  resolveSession,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  SESSION_TTL_SECONDS,
  sessionCookie,
  startSession,
} from "../src/session.ts";

Deno.test("session: a new session lives seven days and the cookie mirrors the record", async () => {
  const bench = await makeBench();
  try {
    const user = assertExists(findUserByEmail(bench.store, DEMO_EMAIL), "demo user is seeded");
    const session = await startSession(bench.store, user.id);

    const lifetime = Date.parse(session.expiresAt) - Date.parse(session.createdAt);
    assertEquals(lifetime, SESSION_TTL_MS, "the record expires in seven days");
    assertEquals(SESSION_TTL_SECONDS, 604_800, "seven days in seconds");

    const cookie = sessionCookie(session.id);
    assertStringIncludes(cookie, `${SESSION_COOKIE}=${session.id}`, "the cookie carries the token");
    assertStringIncludes(cookie, "Max-Age=604800", "the browser expiry matches the record");
    assertStringIncludes(cookie, "HttpOnly", "the cookie is not readable from scripts");
    assertStringIncludes(cookie, "SameSite=Lax", "the cookie is not sent cross-site");
    assertEquals(isExpired(session), false, "a fresh session is live");
  } finally {
    await bench.dispose();
  }
});

Deno.test("session: an expired session is rejected and deleted from the store", async () => {
  const bench = await makeBench();
  try {
    const user = assertExists(findUserByEmail(bench.store, DEMO_EMAIL), "demo user is seeded");
    bench.store.db.sessions.push({
      id: "expired-token",
      userId: user.id,
      createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    });

    const resolved = await resolveSession(bench.store, "expired-token");
    assertEquals(resolved, null, "the expired session does not resolve");
    assertEquals(bench.store.db.sessions.length, 0, "the record is gone from the live store");

    const onDisk = JSON.parse(await Deno.readTextFile(bench.store.path));
    assertEquals(onDisk.sessions.length, 0, "the deletion was persisted");
  } finally {
    await bench.dispose();
  }
});

Deno.test("session: logout revokes the record and the browser cookie is cleared", async () => {
  const bench = await makeBench();
  try {
    const cookie = await signInAsDemo(bench);
    const token = cookie.split("=")[1];
    assertEquals(bench.store.db.sessions.length, 1, "one session after sign-in");

    await endSession(bench.store, token);
    assertEquals(bench.store.db.sessions.length, 0, "logout removes the session");
    assertEquals(await resolveSession(bench.store, token), null, "the token no longer resolves");
    assertStringIncludes(
      clearedSessionCookie(),
      "Max-Age=0",
      "the clear cookie expires immediately",
    );
  } finally {
    await bench.dispose();
  }
});

Deno.test("session: the token is read from the cookie header and nothing else", () => {
  const withSession = new Request("http://localhost/rods", {
    headers: { cookie: `theme=dark; ${SESSION_COOKIE}=abc123; other=1` },
  });
  assertEquals(readSessionToken(withSession), "abc123", "the session value is parsed");

  const withoutSession = new Request("http://localhost/rods", {
    headers: { cookie: "theme=dark" },
  });
  assertEquals(readSessionToken(withoutSession), null, "no session cookie means no token");
  assertEquals(
    readSessionToken(new Request("http://localhost/rods")),
    null,
    "absent header is safe",
  );
});

Deno.test("credentials: the seeded demo account signs in and a wrong password does not", async () => {
  const bench = await makeBench();
  try {
    const user = assertExists(findUserByEmail(bench.store, DEMO_EMAIL), "demo user is seeded");
    assertEquals(user.username, "cenius", "the demo username is stored");
    assertEquals(user.passwordHash.length > 20, true, "the hash is stored, never the password");

    const byEmail = await verifyCredentials(bench.store, DEMO_EMAIL, DEMO_PASSWORD);
    assertExists(byEmail, "signing in by email works");
    const byUsername = await verifyCredentials(bench.store, "cenius", DEMO_PASSWORD);
    assertExists(byUsername, "signing in by username works");

    assertEquals(
      await verifyCredentials(bench.store, DEMO_EMAIL, "wrong"),
      null,
      "wrong password fails",
    );
    assertEquals(
      await verifyCredentials(bench.store, "nobody@example.com", DEMO_PASSWORD),
      null,
      "unknown email fails",
    );
  } finally {
    await bench.dispose();
  }
});
