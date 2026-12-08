// The ONE place that defines what an item is. The form, list, detail page, search,
// filters, sections, sorting, validation, stats and charts are generated from this file.

import { today, daysFromNow, display } from "./types.js";

export const app = {
  name: "Tidylist",
  item: "task", // singular, shown in buttons and messages
  items: "tasks", // plural
  tagline: "A calm place for everything on your plate.", // under the page title
  storageKey: "web-app-data",
  version: 1, // raise when the shape of saved data changes, then handle it in migrate()
};

// Field types: text, number, date, select, checkbox, textarea.
// Any field: required, default, placeholder, column: true (show in list rows),
//           filter: true (add a filter to the toolbar; select and checkbox only)
// number:   unit: "min"  or  currency: "USD", and min
// select:   options: [...], tones: [...] one chip colour per option, from
//           gray red amber green blue violet
// date:     warnPast: true  turns red once the day has passed (and the item is not done)
// checkbox: offLabel: "Open"  the word for "not ticked" in filters and groups
export const fields = [
  { name: "title", label: "Title", type: "text", required: true, placeholder: "What needs doing?" },
  { name: "due", label: "Due date", type: "date", column: true, warnPast: true },
  { name: "minutes", label: "Time needed", type: "number", unit: "min", min: 0, column: true },
  {
    name: "priority", label: "Priority", type: "select", required: true, default: "Medium",
    options: ["Low", "Medium", "High"], tones: ["blue", "amber", "red"], column: true, filter: true,
  },
  { name: "notes", label: "Notes", type: "textarea", placeholder: "Anything worth remembering" },
  { name: "done", label: "Done", type: "checkbox", offLabel: "Open", filter: true },
];

export const titleField = "title"; // main text of each row
export const subtitleField = "notes"; // small grey line under the title (or null)
export const doneField = "done"; // checkbox shown as the row's round tick (or null)
export const groupBy = "due"; // split the list into sections by this date, select or checkbox field (or null)

const open = (items) => items.filter((i) => !i.done);
const minutesField = fields.find((f) => f.name === "minutes");

// Numbers shown at the top. compute gets all items and returns a number or text.
// Optional: hint (small grey words), tone (dot colour, same names as chips).
export const stats = [
  { label: "Open", hint: "still to do", tone: "blue", compute: (items) => open(items).length },
  { label: "Due today", hint: "on your plate", tone: "amber", compute: (items) => open(items).filter((i) => i.due === today()).length },
  { label: "Overdue", hint: "need attention", tone: "red", compute: (items) => open(items).filter((i) => i.due && i.due < today()).length },
  {
    label: "Time left", hint: "across open tasks", tone: "green",
    compute: (items) => display(minutesField, open(items).reduce((sum, i) => sum + (Number(i.minutes) || 0), 0)),
  },
];

// Charts next to the numbers.
//   ring: value and total get all items; unit is the word after "2 of 8".
//   bars: one bar per option of a select field; only (optional) picks which items count.
export const charts = [
  {
    type: "ring", label: "Progress", unit: "done",
    value: (items) => items.filter((i) => i.done).length,
    total: (items) => items.length,
  },
  { type: "bars", label: "Open by priority", field: "priority", only: (i) => !i.done },
];

export const sampleItems = [
  { title: "Plan the week", due: daysFromNow(0), priority: "High", minutes: 30, notes: "Pick three things that matter.", done: false },
  { title: "Reply to the sample landlord", due: daysFromNow(-2), priority: "High", minutes: 10, notes: "", done: false },
  { title: "Water the plants", due: daysFromNow(0), priority: "Low", minutes: 5, notes: "The fern is thirsty.", done: true },
  { title: "Book a dentist appointment", due: daysFromNow(3), priority: "Medium", minutes: 15, notes: "", done: false },
  { title: "Fix the squeaky door", due: "", priority: "Low", minutes: "", notes: "Needs oil and a screwdriver.", done: false },
  { title: "Back up the laptop", due: daysFromNow(-1), priority: "Medium", minutes: 20, notes: "", done: true },
];

// Called when saved data has an older version than app.version.
// Change the data here, return it, and old users keep their items.
export function migrate(data, fromVersion) {
  return data;
}
