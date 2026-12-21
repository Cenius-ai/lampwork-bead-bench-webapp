/**
 * The page shell: document head, header with real navigation links, main
 * landmark and footer. Every page renders through renderPage() so the chrome,
 * spacing and active-section marking are identical everywhere.
 */

import { esc } from "../html.ts";
import type { User } from "../models.ts";

export interface FlashMessage {
  kind: "error" | "success";
  message: string;
}

export interface PageOptions {
  title: string;
  /** Shown in the header when someone is signed in. */
  user?: User | null;
  /** Path of the current section, used for aria-current. */
  active?: string;
  flash?: FlashMessage | null;
  content: string;
}

const SECTIONS: { href: string; label: string }[] = [
  { href: "/", label: "Bench" },
  { href: "/rods", label: "Glass rods" },
  { href: "/batches", label: "Anneal batches" },
  { href: "/commissions", label: "Commissions" },
];

function navigation(active: string): string {
  const links = SECTIONS.map((section) => {
    const isActive = section.href === "/"
      ? active === "/"
      : active === section.href || active.startsWith(`${section.href}/`);
    return `<a href="${section.href}"${isActive ? ' aria-current="page"' : ""}>${
      esc(section.label)
    }</a>`;
  }).join("\n        ");
  return `<nav class="main-nav" aria-label="Sections">
        ${links}
      </nav>`;
}

function header(user: User | null | undefined, active: string): string {
  const account = user
    ? `<div class="account">
        <span class="account-name" title="${esc(user.email)}">${esc(user.displayName)}</span>
        <form method="post" action="/api/auth/logout" class="inline-form">
          <button type="submit" class="btn btn-ghost">Sign out</button>
        </form>
      </div>`
    : `<div class="account">
        <a class="btn btn-ghost" href="/login">Sign in</a>
      </div>`;

  return `<header class="app-header">
    <div class="container header-inner">
      <a class="brand" href="${user ? "/" : "/login"}">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 21 21 3"/><circle cx="7.5" cy="16.5" r="3"/></svg>
        </span>
        <span class="brand-text">
          <span class="brand-name">Lampwork Bead Bench</span>
          <span class="brand-tag">glass stock, kiln schedules and commissions</span>
        </span>
      </a>
      ${user ? navigation(active) : ""}
      ${account}
    </div>
  </header>`;
}

export function renderPage(options: PageOptions): string {
  const flash = options.flash
    ? `<div class="flash flash-${
      options.flash.kind === "error" ? "error" : "success"
    }" role="status">${esc(options.flash.message)}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(options.title)} \u00b7 Lampwork Bead Bench</title>
<meta name="description" content="Bench records for a home lampwork glass studio: rod stock, kiln annealing schedules and bead commissions.">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/styles.css">
<script src="/app.js" defer></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
${header(options.user, options.active ?? "/")}
<main id="main" class="container" tabindex="-1">
${flash}
${options.content}
</main>
<footer class="app-footer">
<div class="container">
<p>Lampwork Bead Bench \u00b7 a single-file bench record for one glass studio \u00b7 runs offline on Deno</p>
</div>
</footer>
</body>
</html>`;
}

/** Page heading block with an optional primary action on the right. */
export function pageHead(title: string, lede: string, action = ""): string {
  return `<div class="page-head">
  <div class="page-head-text">
    <h1>${esc(title)}</h1>
    <p class="lede">${esc(lede)}</p>
  </div>
  ${action ? `<div class="page-head-action">${action}</div>` : ""}
</div>`;
}

export function addButton(href: string, label: string): string {
  return `<a class="btn btn-primary" href="${href}">${esc(label)}</a>`;
}
