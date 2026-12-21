/** Commissions: the order book table and the shared create/edit form. */

import { dueLabel, formatDate, formatNumber } from "../format.ts";
import { esc, field, selectField, textareaField } from "../html.ts";
import {
  type Commission,
  COMMISSION_STATUS_LABEL,
  COMMISSION_STATUSES,
  type User,
} from "../models.ts";
import type { FieldErrors, FormValues } from "../validate.ts";
import { dateOffset } from "../util.ts";
import { addButton, type FlashMessage, pageHead, renderPage } from "../views/layout.ts";

const STATUS_CHOICES = COMMISSION_STATUSES.map((status) => ({
  value: status,
  label: COMMISSION_STATUS_LABEL[status],
}));

export function statusChip(status: Commission["status"]): string {
  return `<span class="chip chip-${esc(status)}">${esc(COMMISSION_STATUS_LABEL[status])}</span>`;
}

export function commissionsListPage(options: {
  user: User;
  commissions: Commission[];
  flash?: FlashMessage | null;
}): string {
  const table = options.commissions.length > 0
    ? `<div class="table-wrap">
    <table class="data-table">
      <caption class="sr-only">Commissions in the order book</caption>
      <thead>
        <tr>
          <th scope="col">Commission</th>
          <th scope="col">Customer</th>
          <th scope="col" class="num">Mandrel</th>
          <th scope="col" class="num">Qty</th>
          <th scope="col">Due</th>
          <th scope="col">Status</th>
          <th scope="col" class="actions-head">Actions</th>
        </tr>
      </thead>
      <tbody>
      ${
      options.commissions.map((commission) =>
        `<tr class="${
          commission.status === "complete" || commission.status === "cancelled" ? "row-muted" : ""
        }">
          <th scope="row" data-label="Commission"><a href="/commissions/${
          esc(commission.id)
        }/edit">${esc(commission.title)}</a></th>
          <td data-label="Customer">${esc(commission.customerName)}<span class="sub">${
          esc(commission.customerEmail)
        }</span></td>
          <td class="num" data-label="Mandrel">${formatNumber(commission.mandrelSizeMm, 1)} mm</td>
          <td class="num" data-label="Qty">${formatNumber(commission.quantity)}</td>
          <td data-label="Due"><time datetime="${esc(commission.dueDate)}">${
          esc(formatDate(commission.dueDate))
        }</time><span class="sub">${esc(dueLabel(commission.dueDate))}</span></td>
          <td data-label="Status">${statusChip(commission.status)}</td>
          <td class="actions" data-label="Actions">
            <a class="btn btn-ghost btn-small" href="/commissions/${
          esc(commission.id)
        }/edit">Edit</a>
            <form method="post" action="/api/commissions/${
          esc(commission.id)
        }/delete" class="inline-form"
              data-confirm="Delete the commission &quot;${
          esc(commission.title)
        }&quot;? This cannot be undone.">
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
    <p class="empty-title">No commissions yet</p>
    <p class="empty-note">Add the first bead order and its mandrel size and due date will show up here.</p>
    <a class="btn btn-primary" href="/commissions/new">Add commission</a>
  </div>`;

  const openCount =
    options.commissions.filter((commission) =>
      commission.status !== "complete" && commission.status !== "cancelled"
    ).length;

  const content = `${
    pageHead(
      "Commissions",
      "Custom bead orders with mandrel size, due date and status.",
      addButton("/commissions/new", "Add commission"),
    )
  }
<section class="card">
${
    options.commissions.length > 0
      ? `<p class="card-note">${formatNumber(openCount)} open of ${
        formatNumber(options.commissions.length)
      } recorded. Open means any status other than complete or cancelled.</p>`
      : ""
  }
  ${table}
</section>`;

  return renderPage({
    title: "Commissions",
    user: options.user,
    active: "/commissions",
    flash: options.flash,
    content,
  });
}

export interface CommissionFormOptions {
  user: User;
  mode: "create" | "edit";
  values: FormValues;
  errors: FieldErrors;
  commissionId?: string;
  flash?: FlashMessage | null;
}

export function commissionFormPage(options: CommissionFormOptions): string {
  const values = options.values;
  const errors = options.errors;
  const isEdit = options.mode === "edit";

  const content = `${
    pageHead(
      isEdit ? "Edit commission" : "Add commission",
      isEdit
        ? "Update the order details or move it through its status."
        : "Record a custom bead order: who it is for, the mandrel size and when it is due.",
    )
  }
<section class="card card-form">
  <form method="post" action="/api/commissions" class="stack" data-guard novalidate>
    ${
    isEdit && options.commissionId
      ? `<input type="hidden" name="id" value="${esc(options.commissionId)}">`
      : ""
  }
    ${
    field({
      name: "title",
      label: "Commission title",
      value: values.title ?? "",
      error: errors.title,
      required: true,
      hint: "What is being made, for example Midsummer hoop earrings, set of three.",
      attrs: "autofocus",
    })
  }
    <div class="field-row">
      ${
    field({
      name: "customerName",
      label: "Customer name",
      value: values.customerName ?? "",
      error: errors.customerName,
      required: true,
      autocomplete: "name",
    })
  }
      ${
    field({
      name: "customerEmail",
      label: "Customer email",
      value: values.customerEmail ?? "",
      type: "email",
      error: errors.customerEmail,
      required: true,
      inputmode: "email",
      autocomplete: "email",
    })
  }
    </div>
    ${
    textareaField({
      name: "beadDescription",
      label: "Bead description",
      value: values.beadDescription ?? "",
      error: errors.beadDescription,
      hint: "Size, colour and finish agreed with the customer.",
    })
  }
    <div class="field-row">
      ${
    field({
      name: "mandrelSizeMm",
      label: "Mandrel size (mm)",
      value: values.mandrelSizeMm ?? "",
      type: "number",
      error: errors.mandrelSizeMm,
      inputmode: "decimal",
      required: true,
      attrs: 'step="0.1" min="0.1"',
      hint: "Greater than 0.",
    })
  }
      ${
    field({
      name: "quantity",
      label: "Quantity",
      value: values.quantity ?? "",
      type: "number",
      error: errors.quantity,
      inputmode: "numeric",
      attrs: 'step="1" min="1"',
      hint: "Whole beads, 1 or more.",
    })
  }
      ${
    field({
      name: "dueDate",
      label: "Due date",
      value: values.dueDate ?? "",
      type: "date",
      error: errors.dueDate,
      required: true,
      hint: "A real calendar date.",
    })
  }
    </div>
    ${
    selectField({
      name: "status",
      label: "Status",
      value: values.status ?? "open",
      choices: STATUS_CHOICES,
      error: errors.status,
      hint: "Open or in progress keeps the order on the bench; complete and cancelled take it off.",
      required: true,
    })
  }
    ${
    textareaField({
      name: "notes",
      label: "Notes",
      value: values.notes ?? "",
      error: errors.notes,
    })
  }
    <div class="form-actions">
      <button type="submit" class="btn btn-primary" data-busy-label="Saving\u2026">${
    isEdit ? "Save commission" : "Add commission"
  }</button>
      <a class="btn btn-ghost" href="/commissions">Cancel</a>
    </div>
  </form>
</section>`;

  return renderPage({
    title: isEdit ? "Edit commission" : "Add commission",
    user: options.user,
    active: "/commissions",
    flash: options.flash,
    content,
  });
}

/** Default values for a brand new commission form. */
export function emptyCommissionValues(): FormValues {
  return {
    title: "",
    customerName: "",
    customerEmail: "",
    beadDescription: "",
    mandrelSizeMm: "",
    quantity: "1",
    dueDate: dateOffset(14),
    status: "open",
    notes: "",
  };
}

export function commissionToValues(commission: Commission): FormValues {
  return {
    title: commission.title,
    customerName: commission.customerName,
    customerEmail: commission.customerEmail,
    beadDescription: commission.beadDescription,
    mandrelSizeMm: `${commission.mandrelSizeMm}`,
    quantity: `${commission.quantity}`,
    dueDate: commission.dueDate,
    status: commission.status,
    notes: commission.notes,
  };
}
