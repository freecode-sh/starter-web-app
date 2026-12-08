// The ONE place that defines what an item is. The form, list, search, filters,
// sorting, validation and stats are all generated from this file.

export const app = {
  name: "Taskly",
  item: "task", // singular, shown in buttons and messages
  items: "tasks", // plural
  storageKey: "web-app-data",
  version: 1, // raise when the shape of saved data changes, then handle it in migrate()
};

// Field types: text, number, date, select, checkbox, textarea.
// column: show in the list. filter: add a dropdown (select fields only).
export const fields = [
  { name: "title", label: "Title", type: "text", required: true, column: true },
  { name: "due", label: "Due date", type: "date", column: true },
  {
    name: "priority", label: "Priority", type: "select", required: true,
    options: ["Low", "Medium", "High"], column: true, filter: true, default: "Medium",
  },
  { name: "notes", label: "Notes", type: "textarea" },
  { name: "done", label: "Done", type: "checkbox", filter: true },
];

export const titleField = "title"; // main text of each row
export const doneField = "done"; // checkbox shown as the row's tick box (or null)

// Numbers shown above the list. compute gets all items.
export const stats = [
  { label: "Total", compute: (items) => items.length },
  { label: "Open", compute: (items) => items.filter((i) => !i.done).length },
  { label: "Done", compute: (items) => items.filter((i) => i.done).length },
  {
    label: "Overdue",
    compute: (items) => items.filter((i) => !i.done && i.due && i.due < today()).length,
  },
];

export const sampleItems = [
  { title: "Plan the week", due: offsetDay(1), priority: "High", notes: "Pick three things that matter.", done: false },
  { title: "Water the plants", due: offsetDay(0), priority: "Low", notes: "", done: false },
  { title: "Read one chapter", due: offsetDay(3), priority: "Medium", notes: "", done: true },
];

// Called when saved data has an older version than app.version.
// Change the data here, return it, and old users keep their items.
export function migrate(data, fromVersion) {
  return data;
}

// --- helpers used by the generated parts ---

export function today() {
  return new Date().toISOString().slice(0, 10);
}

function offsetDay(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function emptyItem() {
  const item = {};
  for (const f of fields) item[f.name] = f.default ?? (f.type === "checkbox" ? false : "");
  return item;
}

// Returns { fieldName: "message" } (empty object when valid).
export function validate(item) {
  const errors = {};
  for (const f of fields) {
    const v = item[f.name];
    if (f.required && (v === "" || v == null)) errors[f.name] = `${f.label} is required`;
    else if (f.type === "number" && v !== "" && v != null && Number.isNaN(Number(v))) errors[f.name] = `${f.label} must be a number`;
    else if (f.type === "select" && v && !f.options.includes(v)) errors[f.name] = `Pick a ${f.label.toLowerCase()}`;
  }
  return errors;
}

// Text shown for a value in lists and detail pages.
export function display(f, v) {
  if (f.type === "checkbox") return v ? "Yes" : "No";
  if (v === "" || v == null) return "";
  if (f.type === "date") return new Date(v + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  return String(v);
}
