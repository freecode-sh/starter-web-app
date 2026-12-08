// What the buttons do to the saved data. Every function takes ctx = { store, toast }.

import { app, titleField } from "./schema.js";

export const titleOf = (item) => item[titleField] || `Untitled ${app.item}`;

const newId = () => crypto.randomUUID?.() ?? String(Date.now() + Math.random());
const setItems = (store, change) => store.set((s) => ({ ...s, items: change(s.items) }));

export function addItem({ store, toast }, values) {
  setItems(store, (items) => [{ id: newId(), ...values }, ...items]);
  toast(`Added "${titleOf(values)}"`);
}

export function updateItems({ store }, ids, patch) {
  setItems(store, (items) => items.map((i) => (ids.includes(i.id) ? { ...i, ...patch } : i)));
}

// Deletes, then offers Undo, which puts the list back as it was.
export function removeItems({ store, toast }, ids) {
  const before = store.get().items;
  const gone = before.filter((i) => ids.includes(i.id));
  if (!gone.length) return;
  setItems(store, (items) => items.filter((i) => !ids.includes(i.id)));
  const what = gone.length === 1 ? `"${titleOf(gone[0])}"` : `${gone.length} ${app.items}`;
  toast(`Deleted ${what}`, "Undo", () => setItems(store, () => before));
}
