// How each field type is formatted, validated and grouped.
// No DOM code and nothing about the app's subject: that lives in schema.js.

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = (day) => new Date(day + "T00:00");

export const isEmpty = (v) => v === "" || v == null;
export const today = () => iso(new Date());

export function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return iso(d);
}

// Whole days from today: 0 today, 1 tomorrow, -1 yesterday.
export const daysUntil = (day) => Math.round((toDate(day) - toDate(today())) / 864e5);

// "Today", "Tomorrow", "Friday", "3 days ago", then a short date.
export function relativeDay(day) {
  const n = daysUntil(day);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (n > 1 && n < 7) return toDate(day).toLocaleDateString(undefined, { weekday: "long" });
  if (n < 0 && n > -7) return `${-n} days ago`;
  const sameYear = day.slice(0, 4) === today().slice(0, 4);
  return toDate(day).toLocaleDateString(undefined, { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" });
}

// Plain text for a value.
export function display(f, v) {
  if (f.type === "checkbox") return v ? "Yes" : "No";
  if (isEmpty(v)) return "";
  if (f.type === "date") return relativeDay(v);
  if (f.type === "number") {
    if (f.currency) return Number(v).toLocaleString(undefined, { style: "currency", currency: f.currency });
    return Number(v).toLocaleString() + (f.unit ? ` ${f.unit}` : "");
  }
  return String(v);
}

export function emptyItem(fields) {
  const item = {};
  for (const f of fields) item[f.name] = f.default ?? (f.type === "checkbox" ? false : "");
  return item;
}

// Returns { fieldName: "message" } (empty object when valid).
export function validate(fields, item) {
  const errors = {};
  for (const f of fields) {
    const v = item[f.name];
    if (isEmpty(v)) {
      if (f.required) errors[f.name] = `${f.label} is required`;
    } else if (f.type === "number") {
      if (Number.isNaN(Number(v))) errors[f.name] = `${f.label} must be a number`;
      else if (f.min != null && v < f.min) errors[f.name] = `${f.label} must be ${f.min} or more`;
    } else if (f.type === "select" && !f.options.includes(v)) errors[f.name] = `Pick a ${f.label.toLowerCase()}`;
  }
  return errors;
}

// Which section of a grouped list a value belongs to: [order, heading].
export function groupOf(f, v) {
  if (f.type === "checkbox") return v ? [1, f.label] : [0, f.offLabel ?? `Not ${f.label.toLowerCase()}`];
  if (isEmpty(v)) return [99, `No ${f.label.toLowerCase()}`];
  if (f.type === "select") return [f.options.indexOf(v), v];
  const n = daysUntil(v);
  if (n < 0) return [0, f.warnPast ? "Overdue" : "Earlier"];
  if (n === 0) return [1, "Today"];
  if (n === 1) return [2, "Tomorrow"];
  return n <= 7 ? [3, "Next 7 days"] : [4, "Later"];
}
