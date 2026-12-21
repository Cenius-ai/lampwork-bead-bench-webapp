/**
 * The whole datastore: one JSON document behind an in-process cache.
 *
 * Reads are served from memory; every mutation calls persist(), which writes a
 * temp file next to the target and renames it into place, so a crash can never
 * leave a half-written data file. A missing or malformed file degrades to empty
 * collections rather than throwing on boot.
 */

import { asDb, type Db, emptyDb } from "./models.ts";

/** Resolved relative to this module so the app finds its data from any cwd. */
export const DB_PATH = Deno.env.get("LAMPWORK_DB_PATH") ??
  decodeURIComponent(new URL("../data/db.json", import.meta.url).pathname);

export async function readDb(path: string): Promise<Db> {
  let text: string;
  try {
    text = await Deno.readTextFile(path);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return emptyDb();
    console.error(`store: could not read ${path}; starting from an empty store`, error);
    return emptyDb();
  }
  try {
    return asDb(JSON.parse(text));
  } catch (error) {
    console.error(`store: ${path} is not valid JSON; starting from an empty store`, error);
    return emptyDb();
  }
}

export async function writeDb(path: string, db: Db): Promise<void> {
  const directory = path.slice(0, Math.max(path.lastIndexOf("/"), 0)) || ".";
  await Deno.mkdir(directory, { recursive: true });
  const tempPath = `${path}.${crypto.randomUUID()}.tmp`;
  try {
    await Deno.writeTextFile(tempPath, `${JSON.stringify(db, null, 2)}\n`);
    await Deno.rename(tempPath, path);
  } catch (error) {
    await Deno.remove(tempPath).catch(() => {});
    throw error;
  }
}

export class Store {
  #path: string;
  db: Db;

  private constructor(path: string, db: Db) {
    this.#path = path;
    this.db = db;
  }

  static async open(path: string = DB_PATH): Promise<Store> {
    return new Store(path, await readDb(path));
  }

  get path(): string {
    return this.#path;
  }

  /** Flush the in-memory document to disk atomically. */
  async persist(): Promise<void> {
    await writeDb(this.#path, this.db);
  }
}
