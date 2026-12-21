/** Glass rod routes: list, create/edit form and delete. */

import { validateRod } from "../validate.ts";
import { authed } from "../guard.ts";
import { htmlResponse, readForm, redirect } from "../http.ts";
import { notFoundPage } from "../pages/notFound.ts";
import { rodFormPage, rodsListPage } from "../pages/rods.ts";
import { createRod, deleteRod, findRod, listRods, updateRod } from "../repos/rods.ts";

const NEW_ROD_VALUES = {
  colourCode: "",
  colourName: "",
  coe: "33",
  diameterMm: "",
  rodsInStock: "0",
  location: "",
  notes: "",
};

export const rodsListRoute = authed((ctx) => {
  return htmlResponse(rodsListPage({ user: ctx.user, rods: listRods(ctx.store) }));
});

export const rodNewRoute = authed((ctx) => {
  return htmlResponse(rodFormPage({
    user: ctx.user,
    mode: "create",
    values: NEW_ROD_VALUES,
    errors: {},
  }));
});

export const rodEditRoute = authed((ctx) => {
  const rod = findRod(ctx.store, ctx.params.id);
  if (!rod) {
    return htmlResponse(
      notFoundPage({ user: ctx.user, message: "That glass rod is no longer on the shelf." }),
      404,
    );
  }
  return htmlResponse(rodFormPage({
    user: ctx.user,
    mode: "edit",
    rodId: rod.id,
    values: {
      colourCode: rod.colourCode,
      colourName: rod.colourName,
      coe: `${rod.coe}`,
      diameterMm: `${rod.diameterMm}`,
      rodsInStock: `${rod.rodsInStock}`,
      location: rod.location,
      notes: rod.notes,
    },
    errors: {},
  }));
});

export const rodSaveRoute = authed(async (ctx) => {
  const values = await readForm(ctx.req);
  const result = validateRod(values);
  const targetId = (values.id ?? "").trim();

  if (result.data === null) {
    return htmlResponse(
      rodFormPage({
        user: ctx.user,
        mode: targetId === "" ? "create" : "edit",
        rodId: targetId === "" ? undefined : targetId,
        values: result.values,
        errors: result.errors,
      }),
      400,
    );
  }

  if (targetId === "") {
    await createRod(ctx.store, result.data);
  } else {
    const updated = await updateRod(ctx.store, targetId, result.data);
    if (!updated) {
      return htmlResponse(
        notFoundPage({ user: ctx.user, message: "That glass rod is no longer on the shelf." }),
        404,
      );
    }
  }
  return redirect("/rods");
});

export const rodDeleteRoute = authed(async (ctx) => {
  const removed = await deleteRod(ctx.store, ctx.params.id);
  if (!removed) {
    return htmlResponse(
      rodsListPage({
        user: ctx.user,
        rods: listRods(ctx.store),
        flash: { kind: "error", message: "That rod was already removed from the shelf." },
      }),
      404,
    );
  }
  return redirect("/rods");
});
