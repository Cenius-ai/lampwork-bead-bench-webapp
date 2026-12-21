/** Anneal batch routes: list, create/edit form and delete. */

import { authed } from "../guard.ts";
import { htmlResponse, readForm, redirect } from "../http.ts";
import { batchesListPage, batchFormPage } from "../pages/batches.ts";
import { notFoundPage } from "../pages/notFound.ts";
import { createBatch, deleteBatch, findBatch, listBatches, updateBatch } from "../repos/batches.ts";
import { DEFAULT_SCHEDULE, validateBatch } from "../validate.ts";

const NEW_BATCH_VALUES = {
  batchName: "",
  beadCount: "",
  glassColourCodes: "",
  ...DEFAULT_SCHEDULE,
  notes: "",
};

export const batchesListRoute = authed((ctx) => {
  return htmlResponse(batchesListPage({ user: ctx.user, batches: listBatches(ctx.store) }));
});

export const batchNewRoute = authed((ctx) => {
  return htmlResponse(batchFormPage({
    user: ctx.user,
    mode: "create",
    values: NEW_BATCH_VALUES,
    errors: {},
  }));
});

export const batchEditRoute = authed((ctx) => {
  const batch = findBatch(ctx.store, ctx.params.id);
  if (!batch) {
    return htmlResponse(
      notFoundPage({ user: ctx.user, message: "That anneal batch is no longer recorded." }),
      404,
    );
  }
  return htmlResponse(batchFormPage({
    user: ctx.user,
    mode: "edit",
    batchId: batch.id,
    values: {
      batchName: batch.batchName,
      beadCount: `${batch.beadCount}`,
      glassColourCodes: batch.glassColourCodes,
      rampRateCPerHour: `${batch.rampRateCPerHour}`,
      holdTempC: `${batch.holdTempC}`,
      holdMinutes: `${batch.holdMinutes}`,
      coolRateCPerHour: `${batch.coolRateCPerHour}`,
      notes: batch.notes,
    },
    errors: {},
  }));
});

export const batchSaveRoute = authed(async (ctx) => {
  const values = await readForm(ctx.req);
  const result = validateBatch(values);
  const targetId = (values.id ?? "").trim();

  if (result.data === null) {
    return htmlResponse(
      batchFormPage({
        user: ctx.user,
        mode: targetId === "" ? "create" : "edit",
        batchId: targetId === "" ? undefined : targetId,
        values: result.values,
        errors: result.errors,
      }),
      400,
    );
  }

  if (targetId === "") {
    await createBatch(ctx.store, result.data);
  } else {
    const updated = await updateBatch(ctx.store, targetId, result.data);
    if (!updated) {
      return htmlResponse(
        notFoundPage({ user: ctx.user, message: "That anneal batch is no longer recorded." }),
        404,
      );
    }
  }
  return redirect("/batches");
});

export const batchDeleteRoute = authed(async (ctx) => {
  const removed = await deleteBatch(ctx.store, ctx.params.id);
  if (!removed) {
    return htmlResponse(
      batchesListPage({
        user: ctx.user,
        batches: listBatches(ctx.store),
        flash: { kind: "error", message: "That batch was already deleted." },
      }),
      404,
    );
  }
  return redirect("/batches");
});
