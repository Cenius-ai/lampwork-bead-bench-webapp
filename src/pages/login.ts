/** The sign-in screen, including the demo credential printed on the card. */

import { field } from "../html.ts";
import type { FieldErrors, FormValues } from "../validate.ts";
import { renderPage } from "../views/layout.ts";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../seed.ts";

export interface LoginPageOptions {
  values?: FormValues;
  errors?: FieldErrors;
  /** Message shown above the form after a failed attempt. */
  formError?: string | null;
  next?: string | null;
}

const DEMO_HINT = `Demo: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`;

export function loginPage(options: LoginPageOptions = {}): string {
  const values = options.values ?? {};
  const errors = options.errors ?? {};
  const next = options.next ?? "";

  const content = `<div class="auth-shell">
  <section class="card auth-card">
    <h1>Sign in to the bench</h1>
    <p class="lede">Rod stock, kiln schedules and the commission book for one glass studio.</p>
${options.formError ? `<div class="flash flash-error" role="alert">${options.formError}</div>` : ""}
    <form method="post" action="/api/auth/login" class="stack" data-guard>
      <input type="hidden" name="next" value="${next}">
      ${
    field({
      name: "email",
      label: "Email or username",
      value: values.email ?? "",
      type: "text",
      error: errors.email,
      required: true,
      autocomplete: "username",
      attrs: "autofocus",
    })
  }
      ${
    field({
      name: "password",
      label: "Password",
      value: "",
      type: "password",
      error: errors.password,
      required: true,
      autocomplete: "current-password",
    })
  }
      <div class="row-between">
        <button type="submit" class="btn btn-primary" data-busy-label="Signing in\u2026">Sign in</button>
        <button type="button" class="btn btn-ghost" data-toggle-password="password" aria-pressed="false" hidden>Show password</button>
      </div>
    </form>
    <div class="demo-credential">
      <p class="demo-credential-title">Seeded demo account</p>
      <p class="demo-credential-value">${DEMO_HINT}</p>
      <p class="demo-credential-note">Use it to look around the studio records. Remove demo accounts before a production deploy.</p>
    </div>
    <p class="auth-alt">No account yet? <a href="/signup">Create one</a>.</p>
  </section>
</div>`;

  return renderPage({ title: "Sign in", active: "/login", content });
}
