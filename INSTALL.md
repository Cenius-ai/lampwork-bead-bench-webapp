# Install — Lampwork Bead Bench

The app runs on Deno 2 alone. There is no package manager step, no database
server to start, no build step and no bundler, and the app never reaches the
network — not at install time and not at run time.

## 1. Install Deno 2

Deno is the only prerequisite. Install it from the signed release or the
official installer at <https://deno.com/#install>, or with a package manager
(Homebrew, Chocolatey, scoop). Confirm:

```sh
deno --version      # expect deno 2.x
```

## 2. Install the app (one command)

```sh
sh install.sh
```

That script runs as an unprivileged user and only ever touches this project
directory. It:

1. checks that Deno is on `PATH`,
2. type-checks the app, the seed entry point and the tests (`deno check`),
3. creates `data/db.json` and seeds the demo bench if the store has no accounts,
4. prints the start command and **exits** — it never starts the server.

It is safe to re-run: seeding is idempotent and skips a store that already has
accounts.

There is nothing to configure. `.env.example` lists the optional environment
variables (`PORT`, `HOST`, `LAMPWORK_DB_PATH`); every one has a working default,
so the app boots with no `.env` file at all.

## 3. Create the data file and demo data (explicit step)

`install.sh` already does this; run it directly if you want to seed again:

```sh
deno task seed
```

It writes the demo account (`cenius@cenius.ai` / `cenius`) plus eight glass rod
colours, three anneal batches and five commissions whose due dates are generated
relative to today. The seed entry point never starts the HTTP server, so it can
never hold the app port.

## 4. Run in dev

```sh
deno task start      # or: deno run --allow-net --allow-read --allow-write --allow-env main.ts
```

The server binds `0.0.0.0` on `$PORT`, defaulting to `8000`, and prints
`Lampwork Bead Bench listening on http://0.0.0.0:8000`. Open that address and
sign in with the demo credential shown on the login card.

## 5. Test

```sh
deno task test       # deno test --allow-read --allow-write --allow-env tests/
deno task check      # deno check over main.ts, the seed entry point and the tests
```

The suite has no dependencies beyond Deno itself, uses temporary directories for
its fixtures, and makes no network calls.

## Tasks

| Task              | What it does                                             |
| ----------------- | -------------------------------------------------------- |
| `deno task start` | Serve the app on `0.0.0.0:${PORT:-8000}`                  |
| `deno task dev`   | Same as start                                             |
| `deno task seed`  | Create/seeds `data/db.json`; exits, never serves          |
| `deno task test`  | Run the Deno test suite                                   |
| `deno task check` | Type-check the app, the seed entry point and the tests    |

## Uninstall / reset

Delete `data/db.json` to start over (the next boot reseeds the demo bench).
Delete the project directory to remove everything else; nothing is written
outside it.
