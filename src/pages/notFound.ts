/** 404 inside the app shell, so a missing record still shows the navigation. */

import { esc } from "../html.ts";
import type { User } from "../models.ts";
import { renderPage } from "../views/layout.ts";

export function notFoundPage(options: { user: User | null; message?: string }): string {
  const content = `<div class="page-head">
  <div class="page-head-text">
    <h1>Not found</h1>
    <p class="lede">${esc(options.message ?? "That page is not part of the bench.")}</p>
  </div>
</div>
<section class="card">
  <div class="empty-state">
    <p class="empty-title">Nothing here</p>
    <p class="empty-note">The record may have been deleted, or the link may be mistyped.</p>
    <a class="btn btn-primary" href="${options.user ? "/" : "/login"}">${
    options.user ? "Back to the bench" : "Go to sign in"
  }</a>
  </div>
</section>`;

  return renderPage({
    title: "Not found",
    user: options.user,
    active: "/",
    content,
  });
}
