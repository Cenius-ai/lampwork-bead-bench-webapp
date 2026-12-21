/** Shared fixtures for the suite: a throwaway store, requests and a sign-in. */

import { createHandler } from "../src/app.ts";
import { DEMO_EMAIL, DEMO_PASSWORD, seedDemoData } from "../src/seed.ts";
import { Store } from "../src/store.ts";

export interface TestBench {
  store: Store;
  handler: (req: Request) => Promise<Response>;
  directory: string;
  dispose: () => Promise<void>;
}

/** A store in a fresh temporary directory, seeded with the demo bench by default. */
export async function makeBench(options: { seed?: boolean } = {}): Promise<TestBench> {
  const directory = await Deno.makeTempDir({ prefix: "lampwork-bench-test-" });
  const store = await Store.open(`${directory}/db.json`);
  if (options.seed !== false) await seedDemoData(store);
  return {
    store,
    handler: createHandler(store),
    directory,
    dispose: async () => {
      await Deno.remove(directory, { recursive: true }).catch(() => {});
    },
  };
}

export function getRequest(path: string, cookie?: string): Request {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  return new Request(`http://localhost${path}`, { headers });
}

export function formRequest(
  path: string,
  values: Record<string, string>,
  options: { cookie?: string; method?: string; origin?: string } = {},
): Request {
  const headers: Record<string, string> = {
    "content-type": "application/x-www-form-urlencoded",
  };
  if (options.cookie) headers.cookie = options.cookie;
  if (options.origin) headers.origin = options.origin;
  return new Request(`http://localhost${path}`, {
    method: options.method ?? "POST",
    headers,
    body: new URLSearchParams(values).toString(),
  });
}

/** Sign in through the real handler and return the session cookie header value. */
export async function signInAsDemo(bench: TestBench): Promise<string> {
  const response = await bench.handler(
    formRequest("/api/auth/login", { email: DEMO_EMAIL, password: DEMO_PASSWORD }),
  );
  const cookie = response.headers.get("set-cookie");
  if (!cookie) throw new Error("sign-in did not set a session cookie");
  return cookie.split(";")[0];
}
