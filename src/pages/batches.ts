/** Anneal batches: the kiln run cards and the shared create/edit form. */

import { formatNumber, formatSchedule } from "../format.ts";
import { esc, field, orDash, textareaField } from "../html.ts";
import type { AnnealBatch, User } from "../models.ts";
import type { FieldErrors, FormValues } from "../validate.ts";
import { addButton, type FlashMessage, pageHead, renderPage } from "../views/layout.ts";

export function batchesListPage(options: {
  user: User;
  batches: AnnealBatch[];
  flash?: FlashMessage | null;
}): string {
  const cards = options.batches.length > 0
    ? `<ul class="card-list">
      ${
      options.batches.map((batch) =>
        `<li class="card batch-card">
        <div class="batch-head">
          <h2>${esc(batch.batchName)}</h2>
          <p class="batch-count"><span class="num">${formatNumber(batch.beadCount)}</span> beads</p>
        </div>
        <p class="schedule">${esc(formatSchedule(batch))}</p>
        <dl class="fact-list">
          <div><dt>Colour codes</dt><dd>${esc(orDash(batch.glassColourCodes))}</dd></div>
          <div><dt>Recorded</dt><dd>${esc(batch.createdAt.slice(0, 10))}</dd></div>
        </dl>
        ${batch.notes ? `<p class="batch-notes">${esc(batch.notes)}</p>` : ""}
        <div class="row-actions">
          <a class="btn btn-secondary btn-small" href="/batches/${esc(batch.id)}/edit">Edit</a>
          <form method="post" action="/api/batches/${esc(batch.id)}/delete" class="inline-form"
            data-confirm="Delete the batch &quot;${
          esc(batch.batchName)
        }&quot;? This cannot be undone.">
            <button type="submit" class="btn btn-danger btn-small">Delete</button>
          </form>
        </div>
      </li>`
      ).join("\n      ")
    }
    </ul>`
    : `<div class="empty-state">
    <p class="empty-title">No anneal batches recorded</p>
    <p class="empty-note">Record your first anneal batch and the ramp, hold and cool schedule is kept with it.</p>
    <a class="btn btn-primary" href="/batches/new">Record an anneal batch</a>
  </div>`;

  const content = `${
    pageHead(
      "Anneal batches",
      "One kiln run per card, with the schedule that produced the beads.",
      addButton("/batches/new", "Record anneal batch"),
    )
  }
<section class="section-stack">
  ${cards}
</section>`;

  return renderPage({
    title: "Anneal batches",
    user: options.user,
    active: "/batches",
    flash: options.flash,
    content,
  });
}

export interface BatchFormOptions {
  user: User;
  mode: "create" | "edit";
  values: FormValues;
  errors: FieldErrors;
  batchId?: string;
  flash?: FlashMessage | null;
}

export function batchFormPage(options: BatchFormOptions): string {
  const values = options.values;
  const errors = options.errors;
  const isEdit = options.mode === "edit";

  const content = `${
    pageHead(
      isEdit ? "Edit anneal batch" : "Record anneal batch",
      isEdit
        ? "Correct the schedule or the bead count for this kiln run."
        : "A new batch starts from the borosilicate schedule: ramp 200 \u00b0C/h, hold 520 \u00b0C for 90 min, cool 100 \u00b0C/h.",
    )
  }
<section class="card card-form">
  <form method="post" action="/api/batches" class="stack" data-guard novalidate>
    ${
    isEdit && options.batchId
      ? `<input type="hidden" name="id" value="${esc(options.batchId)}">`
      : ""
  }
    ${
    field({
      name: "batchName",
      label: "Batch name",
      value: values.batchName ?? "",
      error: errors.batchName,
      required: true,
      hint: "Something you will recognise later, for example Midsummer earrings, run A.",
      attrs: "autofocus",
    })
  }
    <div class="field-row">
      ${
    field({
      name: "beadCount",
      label: "Bead count",
      value: values.beadCount ?? "",
      type: "number",
      error: errors.beadCount,
      inputmode: "numeric",
      attrs: 'step="1" min="0"',
      hint: "Whole beads, 0 or more.",
    })
  }
      ${
    field({
      name: "glassColourCodes",
      label: "Colour codes used",
      value: values.glassColourCodes ?? "",
      error: errors.glassColourCodes,
      hint: "Comma separated, matching the shelf codes.",
    })
  }
    </div>
    <fieldset class="fieldset">
      <legend>Kiln schedule</legend>
      <div class="field-row">
        ${
    field({
      name: "rampRateCPerHour",
      label: "Ramp rate (\u00b0C/h)",
      value: values.rampRateCPerHour ?? "",
      type: "number",
      error: errors.rampRateCPerHour,
      inputmode: "decimal",
      attrs: 'step="1" min="1"',
      hint: "Leave blank for an unrecorded ramp.",
    })
  }
        ${
    field({
      name: "holdTempC",
      label: "Hold temperature (\u00b0C)",
      value: values.holdTempC ?? "",
      type: "number",
      error: errors.holdTempC,
      inputmode: "decimal",
      required: true,
      attrs: 'step="1" min="100" max="1000"',
      hint: "Between 100 and 1000 \u00b0C.",
    })
  }
        ${
    field({
      name: "holdMinutes",
      label: "Hold minutes",
      value: values.holdMinutes ?? "",
      type: "number",
      error: errors.holdMinutes,
      inputmode: "decimal",
      required: true,
      attrs: 'step="1" min="1"',
      hint: "Greater than 0.",
    })
  }
        ${
    field({
      name: "coolRateCPerHour",
      label: "Cool rate (\u00b0C/h)",
      value: values.coolRateCPerHour ?? "",
      type: "number",
      error: errors.coolRateCPerHour,
      inputmode: "decimal",
      attrs: 'step="1" min="1"',
      hint: "Leave blank for an unrecorded cool.",
    })
  }
      </div>
    </fieldset>
    ${
    textareaField({
      name: "notes",
      label: "Run notes",
      value: values.notes ?? "",
      error: errors.notes,
      hint: "How the beads came out, cracks, or a schedule change worth repeating.",
    })
  }
    <div class="form-actions">
      <button type="submit" class="btn btn-primary" data-busy-label="Saving\u2026">${
    isEdit ? "Save batch" : "Record batch"
  }</button>
      <a class="btn btn-ghost" href="/batches">Cancel</a>
    </div>
  </form>
</section>`;

  return renderPage({
    title: isEdit ? "Edit anneal batch" : "Record anneal batch",
    user: options.user,
    active: "/batches",
    flash: options.flash,
    content,
  });
}
