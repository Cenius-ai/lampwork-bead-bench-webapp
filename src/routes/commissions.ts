/** Commission routes: list, create/edit form and delete. */

import { authed } from "../guard.ts";
import { htmlResponse, readForm, redirect } from "../http.ts";
import { notFoundPage } from "../pages/notFound.ts";
import {
  commissionFormPage,
  commissionsListPage,
  commissionToValues,
  emptyCommissionValues,
} from "../pages/commissions.ts";
import {
  createCommission,
  deleteCommission,
  findCommission,
  listCommissions,
  updateCommission,
} from "../repos/commissions.ts";
import { validateCommission } from "../validate.ts";

export const commissionsListRoute = authed((ctx) => {
  return htmlResponse(
    commissionsListPage({ user: ctx.user, commissions: listCommissions(ctx.store) }),
  );
});

export const commissionNewRoute = authed((ctx) => {
  return htmlResponse(commissionFormPage({
    user: ctx.user,
    mode: "create",
    values: emptyCommissionValues(),
    errors: {},
  }));
});

export const commissionEditRoute = authed((ctx) => {
  const commission = findCommission(ctx.store, ctx.params.id);
  if (!commission) {
    return htmlResponse(
      notFoundPage({ user: ctx.user, message: "That commission is no longer in the book." }),
      404,
    );
  }
  return htmlResponse(commissionFormPage({
    user: ctx.user,
    mode: "edit",
    commissionId: commission.id,
    values: commissionToValues(commission),
    errors: {},
  }));
});

export const commissionSaveRoute = authed(async (ctx) => {
  const values = await readForm(ctx.req);
  const result = validateCommission(values);
  const targetId = (values.id ?? "").trim();

  if (result.data === null) {
    return htmlResponse(
      commissionFormPage({
        user: ctx.user,
        mode: targetId === "" ? "create" : "edit",
        commissionId: targetId === "" ? undefined : targetId,
        values: result.values,
        errors: result.errors,
      }),
      400,
    );
  }

  if (targetId === "") {
    await createCommission(ctx.store, result.data);
  } else {
    const updated = await updateCommission(ctx.store, targetId, result.data);
    if (!updated) {
      return htmlResponse(
        notFoundPage({ user: ctx.user, message: "That commission is no longer in the book." }),
        404,
      );
    }
  }
  return redirect("/commissions");
});

export const commissionDeleteRoute = authed(async (ctx) => {
  const removed = await deleteCommission(ctx.store, ctx.params.id);
  if (!removed) {
    return htmlResponse(
      commissionsListPage({
        user: ctx.user,
        commissions: listCommissions(ctx.store),
        flash: { kind: "error", message: "That commission was already deleted." },
      }),
      404,
    );
  }
  return redirect("/commissions");
});
