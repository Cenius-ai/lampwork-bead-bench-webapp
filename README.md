# Lampwork Bead Bench — complete Full-stack app admin panel example app

This repository contains the complete source for **Lampwork Bead Bench**, an open-source admin panel built with Full-stack app. Lampwork Bead Bench is a single-studio, server-rendered web app built on Deno 2 with no remote imports at all, so it runs fully offline. Everything Lampwork Bead Bench needs to run is here — code, seed data, install scripts. Apache-2.0-licensed — use Lampwork Bead Bench commercially, self-host it, or [remix Lampwork Bead Bench on cenius.ai](https://cenius.ai/marketplace/p/lampwork-bead-bench?ref=gh&utm_campaign=lampwork-bead-bench-webapp) to make it yours.


[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE) ![Stack](https://img.shields.io/badge/Stack-Full--stack%20app-3b82f6) [![Built with cenius.ai](https://img.shields.io/badge/Built%20with-cenius.ai-8b5cf6)](https://cenius.ai)

[![Open in cenius.ai](https://img.shields.io/badge/▶%20Open%20%26%20edit%20in-cenius.ai-8b5cf6?style=for-the-badge)](https://cenius.ai/marketplace/p/lampwork-bead-bench?ref=gh&utm_campaign=lampwork-bead-bench-webapp)

> **▶ [Open & edit in cenius.ai](https://cenius.ai/marketplace/p/lampwork-bead-bench?ref=gh&utm_campaign=lampwork-bead-bench-webapp)** — one click to an editable workspace: describe changes in plain English, get an instant preview, one-click deploy and host. Modifications made on the platform come with full rebrand & relicense rights.

_Local clone? See [Quick start](#quick-start) below. cenius.ai is the zero-setup path._

## Demo

![Lampwork Bead Bench — admin panel](.github/media/poster.png)

![Lampwork Bead Bench demo — admin panel built with Full-stack app](.github/media/hero_flagship.gif)

▶ **[Full demo walkthrough](https://cenius.ai/marketplace/p/lampwork-bead-bench?ref=gh&utm_campaign=lampwork-bead-bench-webapp)** — watch it on the project page · [download MP4](.github/media/demo.mp4)

## Screenshots

<img src=".github/media/shot-1.png" width="32%" alt="Lampwork Bead Bench admin panel screenshot 1"/> <img src=".github/media/shot-2.png" width="32%" alt="Lampwork Bead Bench admin panel screenshot 2"/> <img src=".github/media/shot-3.png" width="32%" alt="Lampwork Bead Bench admin panel screenshot 3"/>

## Features

- Demo login with server-side sessions
- Bench dashboard
- Glass rod stock by colour code and COE
- Kiln annealing schedules per bead batch
- Custom bead commissions with mandrel size and due date

## Quick start

```bash
./install.sh   # installs dependencies + seeds demo data
```

See [`INSTALL.md`](INSTALL.md) for full setup and usage instructions.

## Usage guide

A walkthrough of the features that actually ship. Start with `sh install.sh`
then `deno task start`, and open <http://localhost:8000>.

### Signing in

The first screen is the sign-in card. The seeded demo account is printed on it:

```
cenius@cenius.ai / cenius
```

Type either the email address or the username `cenius` in the first field. The
**Show password** button reveals what you typed so a typo is visible before you
submit; it works without JavaScript too (the browser renders the form normally,
you simply cannot toggle the field). A wrong password and an unknown account
produce the same single message, so the page never reveals whether an account
exists. If you were sent to `/login` from a page you asked for, signing in
returns you to that page.

Create additional accounts from `/signup` (name, email and an 8-character
minimum password). A new account gets a random salt and a PBKDF2 hash like the
demo account. Lampwork Bead Bench records one studio, so every account is a key
to the same bench: rods, batches and commissions are shared, which is what a
two-person studio needs and why there are no roles or permission tiers.

### The bench dashboard (`/`)

Five counters read straight from the store:

- **Glass rod colours** — distinct colour codes on the shelf.
- **Rods in stock** — individual rods summed across every colour.
- **Anneal batches** and **Beads annealed** — kiln runs recorded and the beads
  they produced.
- **Open commissions** — commissions whose status is neither `complete` nor
  `cancelled`, with the total recorded underneath.

_Full guide: [`USAGE.md`](USAGE.md)_

## Architecture

No external services required: the entire admin panel runs from this Full-stack app repo (63 files). Top-level layout: `data/`, `public/`, `src/`, `tests/`. Run `./install.sh` once to install packages and populate demo data — the app is ready to use immediately after. For environment-specific setup, see [`INSTALL.md`](INSTALL.md).

## FAQ

### How do I get Lampwork Bead Bench running locally?

Everything you need ships in this repo: clone it, run `./install.sh` to install dependencies and seed demo data, then follow [`INSTALL.md`](INSTALL.md) to start it. No external services required.

### What if I want to add features to Lampwork Bead Bench without coding?

The easiest route: [visit the project on cenius.ai](https://cenius.ai/marketplace/p/lampwork-bead-bench?ref=gh&utm_campaign=lampwork-bead-bench-webapp), tell the platform what to change, and collect the updated build. No source-editing needed.

### Is Lampwork Bead Bench free for commercial use?

Yes — it ships under the Apache-2.0 license, which permits commercial use, modification and redistribution. The full text is in [LICENSE](LICENSE).

### Can I remove the Lampwork Bead Bench name and use my own?

White-labeling is supported: fork the MIT-licensed source and rebrand it yourself, or use [cenius.ai](https://cenius.ai/marketplace/p/lampwork-bead-bench?ref=gh&utm_campaign=lampwork-bead-bench-webapp) to make changes in a guided workspace — platform modifications come with full rebrand rights.

### What technologies are in Lampwork Bead Bench's stack?

Powered by Full-stack app. This repo is the real thing — full source, seed data, and all — ready to clone and start up. Highlights include custom bead commissions with mandrel size and due date.

## License & rebranding

Released under the [Apache License 2.0](LICENSE) (© 2026 Cenius AI) — free for personal and commercial use. The Cenius name/logo are trademarks (see NOTICE).

**Need a customized version?** [Remix this app on cenius.ai](https://cenius.ai/marketplace/p/lampwork-bead-bench?ref=gh&utm_campaign=lampwork-bead-bench-webapp) — modifications made on the platform come with **full rebrand & relicense rights** over your derivative.

## Built with cenius.ai

This entire application — code, design, seeded demo data — was generated on **[cenius.ai](https://cenius.ai)** from a plain-English description.

- 🚀 [Build your own app on cenius.ai](https://cenius.ai)
- 🎛️ [Remix Lampwork Bead Bench on the marketplace](https://cenius.ai/marketplace/p/lampwork-bead-bench?ref=gh&utm_campaign=lampwork-bead-bench-webapp) — open it in a workspace, prompt for changes, and ship your own version.

More open-source apps: [the Cenius-ai catalog](https://github.com/Cenius-ai) · [showcase index](https://github.com/Cenius-ai/showcase)
