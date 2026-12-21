/** Glass rod stock: the shelf list and the shared create/edit form. */

import { formatMm, formatNumber } from "../format.ts";
import { esc, field, orDash, textareaField } from "../html.ts";
import type { GlassRod, User } from "../models.ts";
import type { FieldErrors, FormValues } from "../validate.ts";
import { addButton, type FlashMessage, pageHead, renderPage } from "../views/layout.ts";

export function rodsListPage(options: {
  user: User;
  rods: GlassRod[];
  flash?: FlashMessage | null;
}): string {
  const table = options.rods.length > 0
    ? `<div class="table-wrap">
    <table class="data-table">
      <caption class="sr-only">Glass rods currently on the shelf</caption>
      <thead>
        <tr>
          <th scope="col">Colour code</th>
          <th scope="col">Colour name</th>
          <th scope="col" class="num">COE</th>
          <th scope="col" class="num">Diameter</th>
          <th scope="col" class="num">In stock</th>
          <th scope="col">Location</th>
          <th scope="col" class="actions-head">Actions</th>
        </tr>
      </thead>
      <tbody>
      ${
      options.rods.map((rod) =>
        `<tr>
          <th scope="row" class="code" data-label="Colour code">${esc(rod.colourCode)}</th>
          <td data-label="Colour name">${esc(orDash(rod.colourName))}</td>
          <td class="num" data-label="COE"><span class="chip chip-coe">${
          formatNumber(rod.coe)
        }</span></td>
          <td class="num" data-label="Diameter">${formatMm(rod.diameterMm)}</td>
          <td class="num" data-label="In stock">${formatNumber(rod.rodsInStock)}</td>
          <td data-label="Location">${esc(orDash(rod.location))}</td>
          <td class="actions" data-label="Actions">
            <a class="btn btn-ghost btn-small" href="/rods/${esc(rod.id)}/edit">Edit</a>
            <form method="post" action="/api/rods/${esc(rod.id)}/delete" class="inline-form"
              data-confirm="Remove ${esc(rod.colourCode)} from the shelf? This cannot be undone.">
              <button type="submit" class="btn btn-danger btn-small">Delete</button>
            </form>
          </td>
        </tr>`
      ).join("\n      ")
    }
      </tbody>
    </table>
  </div>`
    : `<div class="empty-state">
    <p class="empty-title">No rods on the shelf yet</p>
    <p class="empty-note">Add your first colour and the shelf list will show its COE, diameter and rod count.</p>
    <a class="btn btn-primary" href="/rods/new">Add glass rod</a>
  </div>`;

  const content = `${
    pageHead(
      "Glass rod stock",
      "Every rod on the shelf, tracked by colour code and coefficient of expansion.",
      addButton("/rods/new", "Add glass rod"),
    )
  }
<section class="card">
${
    options.rods.length > 0
      ? `<p class="card-note">${formatNumber(options.rods.length)} colours on the shelf, ${
        formatNumber(options.rods.reduce((total, rod) => total + rod.rodsInStock, 0))
      } rods in total.</p>`
      : ""
  }
  ${table}
</section>`;

  return renderPage({
    title: "Glass rods",
    user: options.user,
    active: "/rods",
    flash: options.flash,
    content,
  });
}

export interface RodFormOptions {
  user: User;
  mode: "create" | "edit";
  values: FormValues;
  errors: FieldErrors;
  rodId?: string;
  flash?: FlashMessage | null;
}

export function rodFormPage(options: RodFormOptions): string {
  const values = options.values;
  const errors = options.errors;
  const isEdit = options.mode === "edit";

  const content = `${
    pageHead(
      isEdit ? "Edit glass rod" : "Add glass rod",
      isEdit
        ? "Update the shelf record. COE defaults to 33 for borosilicate."
        : "Record a colour on the shelf. COE is prefilled to 33, the borosilicate standard.",
    )
  }
<section class="card card-form">
  <form method="post" action="/api/rods" class="stack" data-guard novalidate>
    ${
    isEdit && options.rodId ? `<input type="hidden" name="id" value="${esc(options.rodId)}">` : ""
  }
    ${
    field({
      name: "colourCode",
      label: "Colour code",
      value: values.colourCode ?? "",
      error: errors.colourCode,
      required: true,
      hint: "The manufacturer code as written on the rod, for example NS-013 Star White.",
      attrs: "autofocus",
    })
  }
    ${
    field({
      name: "colourName",
      label: "Colour name",
      value: values.colourName ?? "",
      error: errors.colourName,
    })
  }
    <div class="field-row">
      ${
    field({
      name: "coe",
      label: "COE",
      value: values.coe ?? "",
      type: "number",
      error: errors.coe,
      inputmode: "decimal",
      attrs: 'step="0.1" min="1" max="200"',
      hint: "33 borosilicate, 96 or 104 soft glass. Between 1 and 200.",
    })
  }
      ${
    field({
      name: "diameterMm",
      label: "Diameter (mm)",
      value: values.diameterMm ?? "",
      type: "number",
      error: errors.diameterMm,
      inputmode: "decimal",
      required: true,
      attrs: 'step="0.1" min="0.1"',
    })
  }
      ${
    field({
      name: "rodsInStock",
      label: "Rods in stock",
      value: values.rodsInStock ?? "",
      type: "number",
      error: errors.rodsInStock,
      inputmode: "numeric",
      attrs: 'step="1" min="0"',
      hint: "Whole rods, 0 or more.",
    })
  }
    </div>
    ${
    field({
      name: "location",
      label: "Storage location",
      value: values.location ?? "",
      error: errors.location,
      hint: "Rack, tube or shelf so the rod can be found again.",
    })
  }
    ${
    textareaField({
      name: "notes",
      label: "Working notes",
      value: values.notes ?? "",
      error: errors.notes,
      hint: "Flame behaviour, striking temperature, or anything to remember for the next run.",
    })
  }
    <div class="form-actions">
      <button type="submit" class="btn btn-primary" data-busy-label="Saving\u2026">${
    isEdit ? "Save glass rod" : "Add glass rod"
  }</button>
      <a class="btn btn-ghost" href="/rods">Cancel</a>
    </div>
  </form>
</section>`;

  return renderPage({
    title: isEdit ? "Edit glass rod" : "Add glass rod",
    user: options.user,
    active: "/rods",
    flash: options.flash,
    content,
  });
}
