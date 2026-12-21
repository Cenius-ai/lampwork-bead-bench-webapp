/**
 * Escaping and the small form controls reused by every page.
 *
 * All rendering goes through esc()/field(): user-supplied text is escaped for
 * the HTML text and attribute contexts it lands in, and nothing is ever pushed
 * through a raw-HTML sink.
 */

export function esc(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Show the value, or an em dash when a record field is empty. */
export function orDash(value: unknown): string {
  const text = String(value ?? "").trim();
  return text === "" ? "\u2014" : text;
}

export function fieldId(name: string): string {
  return `field-${name}`;
}

export interface FieldOptions {
  name: string;
  label: string;
  value: string;
  type?: "text" | "number" | "email" | "date" | "password";
  error?: string;
  hint?: string;
  required?: boolean;
  attrs?: string;
  autocomplete?: string;
  inputmode?: "text" | "decimal" | "numeric" | "email";
}

export function field(options: FieldOptions): string {
  const id = fieldId(options.name);
  const describedBy: string[] = [];
  if (options.hint) describedBy.push(`${id}-hint`);
  if (options.error) describedBy.push(`${id}-error`);
  const attributes = [
    `id="${id}"`,
    `name="${esc(options.name)}"`,
    `type="${options.type ?? "text"}"`,
    `value="${esc(options.value)}"`,
    options.required ? "required" : "",
    options.autocomplete ? `autocomplete="${esc(options.autocomplete)}"` : "",
    options.inputmode ? `inputmode="${options.inputmode}"` : "",
    options.error ? 'aria-invalid="true"' : "",
    describedBy.length > 0 ? `aria-describedby="${describedBy.join(" ")}"` : "",
    options.attrs ?? "",
  ].filter(Boolean).join(" ");
  return `<div class="field">
  <label for="${id}">${esc(options.label)}${
    options.required ? "" : ' <span class="optional">optional</span>'
  }</label>
  <input ${attributes}>
  ${options.hint ? `<p class="field-hint" id="${id}-hint">${esc(options.hint)}</p>` : ""}
  ${options.error ? `<p class="field-error" id="${id}-error">${esc(options.error)}</p>` : ""}
</div>`;
}

export interface TextareaOptions {
  name: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  rows?: number;
}

export function textareaField(options: TextareaOptions): string {
  const id = fieldId(options.name);
  const describedBy: string[] = [];
  if (options.hint) describedBy.push(`${id}-hint`);
  if (options.error) describedBy.push(`${id}-error`);
  return `<div class="field">
  <label for="${id}">${esc(options.label)} <span class="optional">optional</span></label>
  <textarea id="${id}" name="${esc(options.name)}" rows="${options.rows ?? 3}"${
    options.error ? ' aria-invalid="true"' : ""
  }${describedBy.length > 0 ? ` aria-describedby="${describedBy.join(" ")}"` : ""}>${
    esc(options.value)
  }</textarea>
  ${options.hint ? `<p class="field-hint" id="${id}-hint">${esc(options.hint)}</p>` : ""}
  ${options.error ? `<p class="field-error" id="${id}-error">${esc(options.error)}</p>` : ""}
</div>`;
}

export interface SelectOptions {
  name: string;
  label: string;
  value: string;
  choices: { value: string; label: string }[];
  error?: string;
  hint?: string;
  required?: boolean;
}

export function selectField(options: SelectOptions): string {
  const id = fieldId(options.name);
  const describedBy: string[] = [];
  if (options.hint) describedBy.push(`${id}-hint`);
  if (options.error) describedBy.push(`${id}-error`);
  const choices = options.choices.map((choice) =>
    `<option value="${esc(choice.value)}"${choice.value === options.value ? " selected" : ""}>${
      esc(choice.label)
    }</option>`
  ).join("\n    ");
  return `<div class="field">
  <label for="${id}">${esc(options.label)}${
    options.required ? "" : ' <span class="optional">optional</span>'
  }</label>
  <select id="${id}" name="${esc(options.name)}"${options.error ? ' aria-invalid="true"' : ""}${
    describedBy.length > 0 ? ` aria-describedby="${describedBy.join(" ")}"` : ""
  }>
    ${choices}
  </select>
  ${options.hint ? `<p class="field-hint" id="${id}-hint">${esc(options.hint)}</p>` : ""}
  ${options.error ? `<p class="field-error" id="${id}-error">${esc(options.error)}</p>` : ""}
</div>`;
}

/** The hanging icon treatment: the glyph sits in the left margin, text stays flush. */
export function hangingIcon(svg: string): string {
  return `<span class="hang-icon" aria-hidden="true">${svg}</span>`;
}

export const ICONS = {
  rod:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 21 21 3"/><path d="M14 3h7v7"/></svg>',
  kiln:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 8h14v11H5z"/><path d="M8 8a4 4 0 0 1 8 0"/><path d="M9 14h6"/></svg>',
  commission:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7"/><path d="M9 16h5"/></svg>',
  clock:
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
  plus:
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
} as const;
