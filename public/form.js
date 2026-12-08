// The add / edit dialog, generated from the fields in schema.js.

import { app, fields } from "./schema.js";
import { emptyItem, validate } from "./types.js";
import { el, icon, button } from "./parts.js";
import { addItem, updateItems } from "./actions.js";

const PILL_LIMIT = 4; // required selects with this many options or fewer show as pills
const asPills = (f) => f.type === "select" && f.required && f.options.length <= PILL_LIMIT;

// The input for one field.
function control(f, value, id) {
  const base = { id, name: f.name, placeholder: f.placeholder, "aria-describedby": `${id}-err` };
  if (f.type === "checkbox") return el("input.tick", { ...base, type: "checkbox", checked: !!value });
  if (asPills(f)) {
    return el("div.pills", { role: "radiogroup", "aria-labelledby": `${id}-label` },
      ...f.options.map((o, i) => el("label", { "data-tone": f.tones?.[i] ?? "gray" },
        el("input", { type: "radio", name: f.name, value: o, checked: o === value }), el("span", o))));
  }
  if (f.type === "select" || f.type === "textarea") {
    const input = f.type === "textarea" ? el("textarea.input", { ...base, rows: 3 })
      : el("select.input", base, !f.required && el("option", { value: "" }, "None"), ...f.options.map((o) => el("option", o)));
    input.value = value ?? "";
    return input;
  }
  return el("input.input", { ...base, type: f.type, value: value ?? "", min: f.min, step: f.currency && "0.01" });
}

function readValues(form) {
  const values = {};
  for (const f of fields) {
    const input = form.elements[f.name];
    if (f.type === "checkbox") values[f.name] = input.checked;
    else if (f.type === "number") values[f.name] = input.value === "" ? "" : Number(input.value);
    else values[f.name] = input.value.trim();
  }
  return values;
}

// Shows the messages from validate() and returns the first field with a problem.
function showErrors(form, errors) {
  for (const f of fields) {
    const message = form.querySelector(`#f-${f.name}-err`);
    message.hidden = !errors[f.name];
    message.lastChild.textContent = errors[f.name] ?? "";
    form.querySelectorAll(`[name="${f.name}"]`).forEach((input) => input.setAttribute("aria-invalid", !!errors[f.name]));
  }
  return fields.find((f) => errors[f.name]);
}

export function openForm(ctx, existing) {
  const draft = existing ?? emptyItem(fields);
  const half = (f) => ["number", "date"].includes(f.type) || (f.type === "select" && !asPills(f)); // two to a row

  const rows = fields.map((f) => {
    const id = `f-${f.name}`;
    const unit = f.unit ?? f.currency;
    return el(`div.field.field-${f.type}${half(f) ? "" : ".span"}`,
      el("label", { id: `${id}-label`, for: id }, f.label, unit && el("span.muted", ` (${unit})`), f.required && el("span.req", { "aria-hidden": "true" }, " *")),
      control(f, draft[f.name], id),
      el("p.error", { id: `${id}-err`, hidden: true }, icon("alert"), ""));
  });

  const dialog = el("dialog", { "aria-labelledby": "dlg-title" });
  const close = () => dialog.close();
  const form = el("form", { novalidate: true },
    el("header.dlg-head", el("h2", { id: "dlg-title" }, `${existing ? "Edit" : "New"} ${app.item}`),
      button("ghost icon-only", "close", "", close, "Close")),
    el("div.dlg-body", ...rows),
    el("footer.dlg-foot", button("", "", "Cancel", close),
      el("button.btn.primary", existing ? "Save changes" : `Add ${app.item}`)));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const values = readValues(form);
    const firstBad = showErrors(form, validate(fields, values));
    if (firstBad) return form.querySelector(`[name="${firstBad.name}"]`).focus();
    close();
    if (existing) updateItems(ctx, [existing.id], values);
    else addItem(ctx, values);
  });

  dialog.append(form);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal(); // native modal: traps focus, Escape closes
}
