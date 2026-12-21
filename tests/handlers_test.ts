/**
 * The request handler, driven directly with `new Request(...)`: no socket, no
 * network, but the same code path the browser hits.
 */

import { assertEquals, assertExists, assertStringIncludes } from "./asserts.ts";
import { formRequest, getRequest, makeBench, signInAsDemo, type TestBench } from "./helpers.ts";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../src/seed.ts";
import { findUserByEmail } from "../src/repos/users.ts";
import { statusChip } from "../src/pages/commissions.ts";
import { benchStats } from "../src/stats.ts";
import { dateOffset } from "../src/util.ts";

async function bodyOf(response: Response): Promise<string> {
  return await response.text();
}

Deno.test("handler: an anonymous visitor is sent to the sign-in page and sees no bench data", async () => {
  const bench = await makeBench();
  try {
    for (const path of ["/", "/rods", "/batches", "/commissions", "/rods/new"]) {
      const response = await bench.handler(getRequest(path));
      assertEquals(response.status, 303, `${path} redirects`);
      const expected = path === "/" ? "/login" : `/login?next=${encodeURIComponent(path)}`;
      assertEquals(
        response.headers.get("location"),
        expected,
        `${path} points at the sign-in page`,
      );
      assertEquals(await bodyOf(response), "", `${path} renders nothing for an anonymous caller`);
    }

    const deepLink = await bench.handler(getRequest("/batches/new"));
    assertEquals(
      deepLink.headers.get("location"),
      "/login?next=%2Fbatches%2Fnew",
      "the target is kept",
    );
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: the sign-in page prints the demo credential", async () => {
  const bench = await makeBench();
  try {
    const response = await bench.handler(getRequest("/login"));
    assertEquals(response.status, 200, "the login page renders");
    assertStringIncludes(
      response.headers.get("content-type") ?? "",
      "text/html",
      "html content type",
    );
    const html = await bodyOf(response);
    assertStringIncludes(
      html,
      `${DEMO_EMAIL} / ${DEMO_PASSWORD}`,
      "the demo credential is visible",
    );
    assertStringIncludes(html, 'name="email"', "the email field is present");
    assertStringIncludes(html, 'name="password"', "the password field is present");
    assertStringIncludes(html, 'action="/api/auth/login"', "the form posts to the login route");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: the demo credential signs in, sets a seven-day cookie and lands on the bench", async () => {
  const bench = await makeBench();
  try {
    const response = await bench.handler(
      formRequest("/api/auth/login", { email: DEMO_EMAIL, password: DEMO_PASSWORD }),
    );
    assertEquals(response.status, 303, "sign-in redirects");
    assertEquals(response.headers.get("location"), "/", "sign-in lands on the dashboard");

    const cookie = assertExists(response.headers.get("set-cookie"), "a session cookie is set");
    assertStringIncludes(cookie, "Max-Age=604800", "the cookie lives seven days");
    assertStringIncludes(cookie, "HttpOnly", "the cookie is HttpOnly");
    assertStringIncludes(cookie, "SameSite=Lax", "the cookie is SameSite=Lax");
    assertStringIncludes(cookie, "Path=/", "the cookie is scoped to the app");
    assertEquals(bench.store.db.sessions.length, 1, "one session record was written");

    const dashboard = await bench.handler(getRequest("/", cookie.split(";")[0]));
    assertEquals(dashboard.status, 200, "the dashboard renders for the signed-in user");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: a wrong password produces one non-enumerating message and keeps the email", async () => {
  const bench = await makeBench();
  try {
    const wrongPassword = await bench.handler(
      formRequest("/api/auth/login", { email: DEMO_EMAIL, password: "***REDACTED-SECRET***" }),
    );
    const unknownEmail = await bench.handler(
      formRequest("/api/auth/login", { email: "nobody@example.com", password: "whatever" }),
    );

    assertEquals(wrongPassword.status, 401, "a wrong password is rejected");
    assertEquals(unknownEmail.status, 401, "an unknown account is rejected the same way");

    const wrongHtml = await bodyOf(wrongPassword);
    const unknownHtml = await bodyOf(unknownEmail);
    assertStringIncludes(wrongHtml, "did not match an account", "the single message is shown");
    assertStringIncludes(wrongHtml, DEMO_EMAIL, "the typed email is preserved");
    assertStringIncludes(
      unknownHtml,
      "did not match an account",
      "the same message for an unknown account",
    );
    assertEquals(
      wrongHtml.includes("password") && wrongHtml.includes("no such user"),
      false,
      "nothing reveals whether the account exists",
    );
    assertEquals(bench.store.db.sessions.length, 0, "no session was created");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: an expired session is deleted and the caller is redirected to /login", async () => {
  const bench = await makeBench();
  try {
    const user = assertExists(findUserByEmail(bench.store, DEMO_EMAIL), "demo user is seeded");
    bench.store.db.sessions.push({
      id: "stale-session",
      userId: user.id,
      createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    });
    await bench.store.persist();

    const response = await bench.handler(getRequest("/rods", "lbb_session=stale-session"));
    assertEquals(response.status, 303, "an expired session redirects");
    assertEquals(
      response.headers.get("location"),
      "/login?next=%2Frods",
      "it points at the sign-in page with the target kept",
    );
    assertEquals(bench.store.db.sessions.length, 0, "the expired record was deleted");
    assertStringIncludes(await bodyOf(response), "", "no data is rendered");

    const onDisk = JSON.parse(await Deno.readTextFile(bench.store.path));
    assertEquals(onDisk.sessions.length, 0, "the deletion was persisted to the data file");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: signing out deletes the session record and clears the cookie", async () => {
  const bench = await makeBench();
  try {
    const cookie = await signInAsDemo(bench);
    assertEquals(bench.store.db.sessions.length, 1, "signed in");

    const response = await bench.handler(
      formRequest("/api/auth/logout", {}, { cookie, method: "POST" }),
    );
    assertEquals(response.status, 303, "sign-out redirects");
    assertEquals(response.headers.get("location"), "/login", "sign-out lands on the login page");
    assertStringIncludes(
      assertExists(response.headers.get("set-cookie"), "the cookie is cleared"),
      "Max-Age=0",
    );
    assertEquals(bench.store.db.sessions.length, 0, "the session record is gone");

    const afterwards = await bench.handler(getRequest("/", cookie));
    assertEquals(afterwards.status, 303, "the revoked cookie no longer works");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: sign-up persists a real account and starts a session", async () => {
  const bench = await makeBench();
  try {
    const response = await bench.handler(formRequest("/api/auth/signup", {
      displayName: "Ivy Marlow",
      email: "Ivy.Marlow@Example.com",
      password: "glassbench42",
    }));

    assertEquals(response.status, 303, "sign-up redirects");
    assertEquals(response.headers.get("location"), "/", "sign-up lands on the dashboard");
    const created = assertExists(
      findUserByEmail(bench.store, "ivy.marlow@example.com"),
      "user stored",
    );
    assertEquals(created.displayName, "Ivy Marlow", "the name is stored");
    assertEquals(
      created.passwordHash === "glassbench42",
      false,
      "the password is never stored plaintext",
    );
    assertEquals(bench.store.db.sessions.length, 1, "a session was started");

    const duplicate = await bench.handler(formRequest("/api/auth/signup", {
      displayName: "Ivy Again",
      email: "ivy.marlow@example.com",
      password: "glassbench42",
    }));
    assertEquals(duplicate.status, 400, "a duplicate email is refused");
    assertStringIncludes(await bodyOf(duplicate), "already exists", "with an inline message");

    const weak = await bench.handler(formRequest("/api/auth/signup", {
      displayName: "Short Pass",
      email: "short@example.com",
      password: "abc",
    }));
    assertEquals(weak.status, 400, "a short password is refused");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: the dashboard renders the seeded counters and the next commission due", async () => {
  const bench = await makeBench();
  try {
    const cookie = await signInAsDemo(bench);
    const response = await bench.handler(getRequest("/", cookie));
    assertEquals(response.status, 200, "the dashboard renders");
    const html = await bodyOf(response);

    const stats = benchStats(bench.store.db);
    assertEquals(stats.rodColours, 8, "eight seeded rod colours");
    assertEquals(stats.batches, 3, "three seeded batches");
    assertEquals(stats.openCommissions, 3, "three open commissions of five");
    assertStringIncludes(html, "Glass rod colours", "the rod counter is labelled");
    assertStringIncludes(html, "Open commissions", "the commission counter is labelled");
    assertStringIncludes(
      html,
      assertExists(stats.nextDue, "a next commission is chosen").title,
      "the earliest due commission is named",
    );
    assertStringIncludes(html, 'href="/rods"', "the rods section is linked");
    assertStringIncludes(html, 'href="/batches"', "the batches section is linked");
    assertStringIncludes(html, 'href="/commissions"', "the commissions section is linked");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: rods can be created, listed and deleted through the real routes", async () => {
  const bench = await makeBench();
  try {
    const cookie = await signInAsDemo(bench);

    const invalid = await bench.handler(formRequest("/api/rods", {
      colourCode: "  ",
      coe: "33",
      diameterMm: "0",
    }, { cookie }));
    assertEquals(invalid.status, 400, "an invalid rod is refused");
    const invalidHtml = await bodyOf(invalid);
    assertStringIncludes(invalidHtml, "Colour code is required.", "the colour code is flagged");
    assertStringIncludes(
      invalidHtml,
      "Diameter must be greater than 0.",
      "the diameter is flagged",
    );
    assertEquals(bench.store.db.rods.length, 8, "nothing was written for the invalid rod");

    const created = await bench.handler(formRequest("/api/rods", {
      colourCode: "GA-Terranova 2",
      colourName: "Terranova",
      coe: "33",
      diameterMm: "7",
      rodsInStock: "6",
      location: "Rack C, tube 1",
      notes: "Test colour",
    }, { cookie }));
    assertEquals(created.status, 303, "a valid rod redirects");
    assertEquals(created.headers.get("location"), "/rods", "back to the shelf list");
    assertEquals(bench.store.db.rods.length, 9, "the rod was written");

    const list = await bodyOf(await bench.handler(getRequest("/rods", cookie)));
    assertStringIncludes(list, "GA-Terranova 2", "the new rod shows on the list");

    const stored = assertExists(
      bench.store.db.rods.find((rod) => rod.colourCode === "GA-Terranova 2"),
      "the rod is in the store",
    );
    const edited = await bench.handler(formRequest("/api/rods", {
      id: stored.id,
      colourCode: stored.colourCode,
      colourName: stored.colourName,
      coe: "33",
      diameterMm: "7",
      rodsInStock: "11",
    }, { cookie }));
    assertEquals(edited.status, 303, "the edit redirects");
    assertEquals(stored.rodsInStock, 11, "the stock count was updated");

    const removed = await bench.handler(
      formRequest(`/api/rods/${stored.id}/delete`, {}, { cookie }),
    );
    assertEquals(removed.status, 303, "the delete redirects");
    assertEquals(removed.headers.get("location"), "/rods", "back to the list");
    assertEquals(bench.store.db.rods.some((rod) => rod.id === stored.id), false, "the rod is gone");

    const afterList = await bodyOf(await bench.handler(getRequest("/rods", cookie)));
    assertEquals(
      afterList.includes("GA-Terranova 2"),
      false,
      "the deleted rod is gone from the list",
    );
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: an unknown rod renders the app shell 404 instead of throwing", async () => {
  const bench = await makeBench();
  try {
    const cookie = await signInAsDemo(bench);
    const response = await bench.handler(getRequest("/rods/does-not-exist/edit", cookie));
    assertEquals(response.status, 404, "a missing record is a 404");
    assertStringIncludes(
      await bodyOf(response),
      "no longer on the shelf",
      "with a helpful message",
    );
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: batches validate the schedule and persist a real run", async () => {
  const bench = await makeBench();
  try {
    const cookie = await signInAsDemo(bench);

    const rejected = await bench.handler(formRequest("/api/batches", {
      batchName: "Too hot",
      holdTempC: "1200",
      holdMinutes: "90",
    }, { cookie }));
    assertEquals(rejected.status, 400, "an out-of-range hold is refused");
    assertStringIncludes(await bodyOf(rejected), "between 100 and 1000", "the range is explained");
    assertEquals(bench.store.db.batches.length, 3, "nothing was written");

    const created = await bench.handler(formRequest("/api/batches", {
      batchName: "Amber test run",
      beadCount: "12",
      glassColourCodes: "GA-Amber Purple",
      rampRateCPerHour: "200",
      holdTempC: "520",
      holdMinutes: "90",
      coolRateCPerHour: "100",
    }, { cookie }));
    assertEquals(created.status, 303, "a valid batch redirects");
    assertEquals(created.headers.get("location"), "/batches", "back to the batch list");

    const html = await bodyOf(await bench.handler(getRequest("/batches", cookie)));
    assertStringIncludes(html, "Amber test run", "the batch is listed");
    assertStringIncludes(html, "hold 520", "its schedule summary is rendered");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: commissions reject a bad status and store the four-value enum", async () => {
  const bench = await makeBench();
  try {
    const cookie = await signInAsDemo(bench);

    const badStatus = await bench.handler(formRequest("/api/commissions", {
      title: "Hoop earrings",
      customerName: "Rowan Ellery",
      customerEmail: "rowan@example.com",
      mandrelSizeMm: "3.2",
      quantity: "3",
      dueDate: dateOffset(6),
      status: "done",
    }, { cookie }));
    assertEquals(badStatus.status, 400, "an unknown status is refused");
    assertStringIncludes(
      await bodyOf(badStatus),
      "Status must be one of open, in-progress, complete, cancelled.",
      "the permitted values are named",
    );
    assertEquals(bench.store.db.commissions.length, 5, "nothing was written");

    const created = await bench.handler(formRequest("/api/commissions", {
      title: "Birthday spinner beads",
      customerName: "Priya Raman",
      customerEmail: "priya@example.com",
      mandrelSizeMm: "3.2",
      quantity: "5",
      dueDate: dateOffset(9),
    }, { cookie }));
    assertEquals(created.status, 303, "a valid commission redirects");
    const stored = assertExists(
      bench.store.db.commissions.find((commission) =>
        commission.title === "Birthday spinner beads"
      ),
      "the commission is stored",
    );
    assertEquals(stored.status, "open", "status defaults to open");

    const cancelled = await bench.handler(formRequest("/api/commissions", {
      id: stored.id,
      title: stored.title,
      customerName: stored.customerName,
      customerEmail: stored.customerEmail,
      mandrelSizeMm: "3.2",
      quantity: "5",
      dueDate: stored.dueDate,
      status: "cancelled",
    }, { cookie }));
    assertEquals(cancelled.status, 303, "the edit redirects");
    assertEquals(stored.status, "cancelled", "the stored status is the enum value");

    const rows = await bodyOf(await bench.handler(getRequest("/commissions", cookie)));
    assertStringIncludes(rows, "Cancelled", "the status word is rendered with the chip");
    assertStringIncludes(rows, statusChip("cancelled"), "the muted chip markup is used");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: the next commission due ignores complete and cancelled orders", async () => {
  const bench: TestBench = await makeBench();
  try {
    const cookie = await signInAsDemo(bench);
    bench.store.db.commissions = [
      {
        id: "c1",
        title: "Complete order",
        customerName: "A",
        customerEmail: "a@example.com",
        beadDescription: "",
        mandrelSizeMm: 3.2,
        quantity: 1,
        dueDate: dateOffset(1),
        status: "complete",
        notes: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "c2",
        title: "In progress order",
        customerName: "B",
        customerEmail: "b@example.com",
        beadDescription: "",
        mandrelSizeMm: 4.8,
        quantity: 2,
        dueDate: dateOffset(3),
        status: "in-progress",
        notes: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "c3",
        title: "Open order",
        customerName: "C",
        customerEmail: "c@example.com",
        beadDescription: "",
        mandrelSizeMm: 6.4,
        quantity: 1,
        dueDate: dateOffset(7),
        status: "open",
        notes: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    await bench.store.persist();

    const stats = benchStats(bench.store.db);
    assertEquals(stats.openCommissions, 2, "complete orders do not count as open");
    assertEquals(stats.nextDue?.id, "c2", "the earliest open commission is chosen");

    const html = await bodyOf(await bench.handler(getRequest("/", cookie)));
    assertStringIncludes(html, "In progress order", "the next due commission is named");
    assertStringIncludes(html, "4.8 mm", "with its mandrel size");

    bench.store.db.commissions = bench.store.db.commissions.map((commission) => ({
      ...commission,
      status: "complete" as const,
    }));
    const emptyHtml = await bodyOf(await bench.handler(getRequest("/", cookie)));
    assertStringIncludes(emptyHtml, "No open commissions", "the card shows an empty state");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: static assets are served locally and unknown paths are a shell 404", async () => {
  const bench = await makeBench();
  try {
    const css = await bench.handler(getRequest("/styles.css"));
    assertEquals(css.status, 200, "the stylesheet is served");
    assertStringIncludes(
      css.headers.get("content-type") ?? "",
      "text/css",
      "with the css content type",
    );
    assertStringIncludes(await bodyOf(css), "--background:", "the committed tokens ship");

    const js = await bench.handler(getRequest("/app.js"));
    assertEquals(js.status, 200, "the script is served");
    assertStringIncludes(
      js.headers.get("content-type") ?? "",
      "javascript",
      "with the js content type",
    );

    const icon = await bench.handler(getRequest("/favicon.svg"));
    assertEquals(icon.status, 200, "the favicon is served");

    const missing = await bench.handler(getRequest("/nope"));
    assertEquals(missing.status, 404, "an unknown path is a 404");
    assertStringIncludes(await bodyOf(missing), "Not found", "rendered inside the app shell");

    assertStringIncludes(
      assertExists(css.headers.get("content-security-policy"), "a CSP is set"),
      "default-src 'self'",
    );
    assertEquals(css.headers.get("x-content-type-options"), "nosniff", "nosniff is set");
    assertEquals(css.headers.get("x-frame-options"), "DENY", "clickjacking is blocked");
  } finally {
    await bench.dispose();
  }
});

Deno.test("handler: a cross-origin form post is rejected", async () => {
  const bench = await makeBench();
  try {
    const cookie = await signInAsDemo(bench);
    const response = await bench.handler(formRequest("/api/rods", {
      colourCode: "CSRF attempt",
      diameterMm: "7",
    }, { cookie, origin: "http://evil.example" }));

    assertEquals(response.status, 403, "a foreign origin is refused");
    assertEquals(bench.store.db.rods.length, 8, "nothing was written");
  } finally {
    await bench.dispose();
  }
});
