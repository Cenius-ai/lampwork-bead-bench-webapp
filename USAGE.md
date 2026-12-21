# Using Lampwork Bead Bench

A walkthrough of the features that actually ship. Start with `sh install.sh`
then `deno task start`, and open <http://localhost:8000>.

## Signing in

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

## The bench dashboard (`/`)

Five counters read straight from the store:

- **Glass rod colours** — distinct colour codes on the shelf.
- **Rods in stock** — individual rods summed across every colour.
- **Anneal batches** and **Beads annealed** — kiln runs recorded and the beads
  they produced.
- **Open commissions** — commissions whose status is neither `complete` nor
  `cancelled`, with the total recorded underneath.

Beside them, **Next commission due** names the earliest-due open commission with
its customer, mandrel size, quantity, due date and status. Ties on the due date
are broken by title, so the same commission is chosen on every render. Below it,
**Latest anneal runs** lists the most recent batches with their schedule line. If
a section is empty, its card says so and invites the first record instead of
showing a blank panel.

## Glass rod stock (`/rods`)

The shelf table shows colour code, colour name, COE (as a chip), diameter, rods
in stock and storage location, sorted by colour code. **Add glass rod** opens the
editor.

The editor is the same form for create and edit:

| Field                | Rule                                                        |
| -------------------- | ----------------------------------------------------------- |
| Colour code          | required, non-empty                                         |
| COE                  | a number between 1 and 200, prefilled to 33 (borosilicate)  |
| Diameter (mm)        | greater than 0                                              |
| Rods in stock        | a whole number of 0 or more, prefilled to 0                 |
| Colour name, location, notes | optional free text                                  |

Submitting something invalid (an empty colour code, a diameter of 0, a COE of
`abc`) re-renders the same form with your values still in it and a message under
each offending field; nothing is written. A valid save returns to the list with
the new row visible, and the row survives a reload because it is on disk.

**Delete** asks for confirmation first (`data-confirm`), and the row only
disappears after you accept. Deleting a rod that is already gone returns to the
list with a banner rather than an error page.

## Anneal batches (`/batches`)

Each batch is a card: name, bead count, the colour codes used, the schedule
summary (`ramp 200 °C/h, hold 520 °C for 90 min, cool 100 °C/h`), the date it was
recorded and your run notes.

The editor covers the batch name, bead count, colour codes and one ramp/hold/cool
schedule:

| Field                 | Rule                                                     |
| --------------------- | -------------------------------------------------------- |
| Batch name            | required, non-empty                                      |
| Bead count            | a whole number of 0 or more                              |
| Hold temperature (°C) | required, between 100 and 1000                           |
| Hold minutes          | required, greater than 0                                 |
| Ramp/cool rate (°C/h) | greater than 0 when supplied; leave blank for unrecorded |

A new batch is prefilled with the borosilicate house schedule: ramp `200`,
hold `520` for `90` minutes, cool `100`. A blank ramp or cool rate is recorded as
unset and the summary reads `ramp not set` rather than inventing a number.

## Commissions (`/commissions`)

The order book table shows the commission title, customer (with email), mandrel
size in millimetres, quantity, due date (with a humanised "due in 4 days"),
and a status chip. Rows whose status is `complete` or `cancelled` are visually
muted; open and in-progress rows stay at full contrast.

The editor covers the title, customer name and email, a bead description, the
mandrel size, quantity, due date and status:

| Field          | Rule                                                                 |
| -------------- | -------------------------------------------------------------------- |
| Title          | required, non-empty                                                   |
| Customer name  | required, non-empty                                                   |
| Customer email | required; stored lowercased                                          |
| Mandrel size   | greater than 0                                                        |
| Quantity       | a whole number of 1 or more, prefilled to 1                          |
| Due date       | a real calendar date; the date picker defaults to two weeks out       |
| Status         | exactly `open`, `in-progress`, `complete` or `cancelled`, default `open` |

Status is restricted on create **and** edit: posting `done` (or anything else)
re-renders the form with *Status must be one of open, in-progress, complete,
cancelled.* and stores nothing. Editing an open commission to `complete` takes it
off the dashboard's open count and out of the next-due pick; setting it back to
`open` puts it straight back.

## Keyboard, focus and small screens

Every control is a real `<button>`, `<a>`, `<input>`, `<select>` or `<textarea>`
with a label, reachable by keyboard, with a visible 2px focus ring. Skip-link at
the top of the page jumps to the main region, the page has one `<h1>` and a
`<nav>` with `aria-current="page"` on the section you are in. Tables collapse
into labelled label/value cards below 640px, so nothing scrolls sideways on a
phone, and every tap target is at least 44px tall.

## Data and reset

All records live in `data/db.json`. Delete that file and restart the app to get
the pristine demo bench back — the boot path creates and seeds the store when it
has no accounts.
