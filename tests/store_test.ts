/** Data layer: the JSON store persists, degrades safely and writes atomically. */

import { assertEquals, assertExists, assertStringIncludes } from "./asserts.ts";
import { makeBench } from "./helpers.ts";
import { readDb, Store, writeDb } from "../src/store.ts";
import { emptyDb, type GlassRod } from "../src/models.ts";

function sampleRod(): GlassRod {
  const timestamp = new Date().toISOString();
  return {
    id: "rod-1",
    colourCode: "GA-Cobalt 1",
    colourName: "Cobalt Blue",
    coe: 33,
    diameterMm: 7,
    rodsInStock: 18,
    location: "Rack A",
    notes: "",
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

Deno.test("store: a written record survives a reopen of the data file", async () => {
  const bench = await makeBench({ seed: false });
  try {
    bench.store.db.rods.push(sampleRod());
    await bench.store.persist();

    const reopened = await Store.open(bench.store.path);
    const rods = reopened.db.rods;
    assertEquals(rods.length, 1, "one rod after reopen");
    assertEquals(rods[0].colourCode, "GA-Cobalt 1", "the colour code persisted");
    assertEquals(rods[0].rodsInStock, 18, "the stock count persisted");
  } finally {
    await bench.dispose();
  }
});

Deno.test("store: a missing data file yields empty collections instead of throwing", async () => {
  const directory = await Deno.makeTempDir({ prefix: "lampwork-missing-" });
  try {
    const db = await readDb(`${directory}/does-not-exist.json`);
    assertEquals(db, emptyDb(), "every collection is present and empty");
  } finally {
    await Deno.remove(directory, { recursive: true }).catch(() => {});
  }
});

Deno.test("store: a malformed data file degrades to an empty store", async () => {
  const directory = await Deno.makeTempDir({ prefix: "lampwork-broken-" });
  try {
    const path = `${directory}/db.json`;
    await Deno.writeTextFile(path, "{ this is not json ");
    const db = await readDb(path);
    assertEquals(db.users.length, 0, "no users parsed from broken json");
    assertEquals(db.rods.length, 0, "no rods parsed from broken json");
  } finally {
    await Deno.remove(directory, { recursive: true }).catch(() => {});
  }
});

Deno.test("store: writes are atomic and leave no temporary files behind", async () => {
  const directory = await Deno.makeTempDir({ prefix: "lampwork-atomic-" });
  try {
    const path = `${directory}/db.json`;
    const db = await readDb(path);
    db.rods.push(sampleRod());
    await writeDb(path, db);

    const entries: string[] = [];
    for await (const entry of Deno.readDir(directory)) entries.push(entry.name);
    assertEquals(entries, ["db.json"], "only the data file remains");
    const written = await Deno.readTextFile(path);
    assertStringIncludes(written, "GA-Cobalt 1", "the record is on disk");
    assertExists(JSON.parse(written).rods, "the document keeps its shape");
  } finally {
    await Deno.remove(directory, { recursive: true }).catch(() => {});
  }
});
