/** Sign in, sign up and sign out. */

import { currentUser, htmlResponse, readForm, redirect, safeNextPath } from "../http.ts";
import type { BaseContext } from "../http.ts";
import { loginPage } from "../pages/login.ts";
import { signupPage } from "../pages/signup.ts";
import { createUser, findUserByEmail, normaliseEmail, verifyCredentials } from "../repos/users.ts";
import { clearedSessionCookie, endSession, sessionCookie, startSession } from "../session.ts";
import type { FieldErrors } from "../validate.ts";

const WRONG_CREDENTIALS = "That email or password did not match an account.";

/** GET /login — a signed-in visitor is sent straight to the bench. */
export async function loginPageHandler(ctx: BaseContext): Promise<Response> {
  const signedIn = await currentUser(ctx.store, ctx.req);
  if (signedIn) return redirect("/");
  const next = safeNextPath(ctx.url.searchParams.get("next"));
  return htmlResponse(loginPage({ next }));
}

/** POST /api/auth/login */
export async function loginSubmit(ctx: BaseContext): Promise<Response> {
  const values = await readForm(ctx.req);
  const identifier = (values.email ?? "").trim();
  const password = values.password ?? "";
  const next = safeNextPath(values.next) ?? "/";

  const errors: FieldErrors = {};
  if (identifier === "") errors.email = "Enter your email address or username.";
  if (password === "") errors.password = "Enter your password.";

  if (Object.keys(errors).length > 0) {
    return htmlResponse(
      loginPage({ values: { email: identifier }, errors, next }),
      400,
    );
  }

  const user = await verifyCredentials(ctx.store, identifier, password);
  if (!user) {
    // One message for an unknown account and a wrong password alike.
    return htmlResponse(
      loginPage({ values: { email: identifier }, formError: WRONG_CREDENTIALS, next }),
      401,
    );
  }

  const session = await startSession(ctx.store, user.id);
  return redirect(next, [sessionCookie(session.id)]);
}

/** GET /signup */
export async function signupPageHandler(ctx: BaseContext): Promise<Response> {
  const signedIn = await currentUser(ctx.store, ctx.req);
  if (signedIn) return redirect("/");
  return htmlResponse(signupPage());
}

/** POST /api/auth/signup */
export async function signupSubmit(ctx: BaseContext): Promise<Response> {
  const values = await readForm(ctx.req);
  const displayName = (values.displayName ?? "").trim();
  const email = normaliseEmail(values.email ?? "");
  const password = values.password ?? "";

  const errors: FieldErrors = {};
  if (displayName === "") errors.displayName = "Your name is required.";
  if (email === "") {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "That does not look like an email address.";
  } else if (findUserByEmail(ctx.store, email)) {
    errors.email = "An account with that email already exists.";
  }
  if (password.length < 8) errors.password = "Use at least 8 characters.";

  const preserved = { displayName, email };
  if (Object.keys(errors).length > 0) {
    return htmlResponse(signupPage({ values: preserved, errors }), 400);
  }

  const user = await createUser(ctx.store, { email, displayName, password });
  const session = await startSession(ctx.store, user.id);
  return redirect("/", [sessionCookie(session.id)]);
}

/** POST /api/auth/logout */
export async function logout(ctx: BaseContext): Promise<Response> {
  const signedIn = await currentUser(ctx.store, ctx.req);
  if (signedIn) await endSession(ctx.store, signedIn.token);
  return redirect("/login", [clearedSessionCookie()]);
}
