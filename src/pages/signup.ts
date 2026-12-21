/** Account creation screen. */

import { field } from "../html.ts";
import type { FieldErrors, FormValues } from "../validate.ts";
import { renderPage } from "../views/layout.ts";

export interface SignupPageOptions {
  values?: FormValues;
  errors?: FieldErrors;
  formError?: string | null;
}

export function signupPage(options: SignupPageOptions = {}): string {
  const values = options.values ?? {};
  const errors = options.errors ?? {};

  const content = `<div class="auth-shell">
  <section class="card auth-card">
    <h1>Create your studio account</h1>
    <p class="lede">One account per studio. Your records stay in the local data file on this machine.</p>
${options.formError ? `<div class="flash flash-error" role="alert">${options.formError}</div>` : ""}
    <form method="post" action="/api/auth/signup" class="stack" data-guard>
      ${
    field({
      name: "displayName",
      label: "Your name",
      value: values.displayName ?? "",
      error: errors.displayName,
      required: true,
      autocomplete: "name",
      attrs: "autofocus",
    })
  }
      ${
    field({
      name: "email",
      label: "Email",
      value: values.email ?? "",
      type: "email",
      error: errors.email,
      required: true,
      autocomplete: "email",
      inputmode: "email",
      hint: "Used to sign in, and printed on nothing else.",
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
      autocomplete: "new-password",
      hint: "At least 8 characters.",
    })
  }
      <div class="row-between">
        <button type="submit" class="btn btn-primary" data-busy-label="Creating account\u2026">Create account</button>
        <button type="button" class="btn btn-ghost" data-toggle-password="password" aria-pressed="false" hidden>Show password</button>
      </div>
    </form>
    <p class="auth-alt">Already have an account? <a href="/login">Sign in</a>.</p>
  </section>
</div>`;

  return renderPage({ title: "Create account", active: "/signup", content });
}
