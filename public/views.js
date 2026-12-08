import { app, fields, titleField, doneField, stats, emptyItem, validate, display } from "./schema.js";
import { href } from "./router.js";

// Small helper: el("button", { class: "x", onclick: fn }, "text", child)
function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, "");
    else if (v !== false && v != null) node.setAttribute(k, v);
  }
  node.append(...kids.filter((k) => k != null && k !== false));
  return node;
}

const titleOf = (item) => item[titleField] || `Untitled ${app.item}`;
const newId = () => crypto.randomUUID?.() ?? String(Date.now() + Math.random());

// The list view keeps its search/filter/sort here so they survive re-renders.
const view = { q: "", sort: "", filters: {} };
const filterFields = fields.filter((f) => f.filter);

function visibleItems(items) {
  const q = view.q.trim().toLowerCase();
  let out = items.filter((item) => {
    if (q && !fields.some((f) => String(item[f.name] ?? "").toLowerCase().includes(q))) return false;
    return filterFields.every((f) => {
      const want = view.filters[f.name];
      if (!want) return true;
      return f.type === "checkbox" ? String(!!item[f.name]) === want : item[f.name] === want;
    });
  });
  const [name, dir] = (view.sort || "").split(":");
  const f = fields.find((x) => x.name === name);
  if (f) {
    const rank = (v) => (f.type === "select" ? f.options.indexOf(v) : v);
    out = [...out].sort((a, b) => {
      // empty values always go last
      if (a[name] === "" || a[name] == null) return 1;
      if (b[name] === "" || b[name] == null) return -1;
      const x = rank(a[name]), y = rank(b[name]);
      const c = f.type === "number" ? x - y : x < y ? -1 : x > y ? 1 : 0;
      return dir === "desc" ? -c : c;
    });
  }
  return out;
}

export function renderList({ store, toast }) {
  const items = store.get().items;
  const root = el("div");

  root.append(
    el("div", { class: "page-head" },
      el("h1", {}, `Your ${app.items}`),
      el("button", { class: "btn primary", onclick: () => openDialog(store) }, `Add ${app.item}`)),
    el("div", { class: "stats" },
      ...stats.map((s) => el("div", { class: "stat" }, el("strong", {}, String(s.compute(items))), el("span", {}, s.label)))));

  const list = el("ul", { class: "rows", "aria-live": "polite" });
  const count = el("p", { class: "muted count" });

  function fill() {
    const shown = visibleItems(store.get().items);
    list.replaceChildren(...shown.map((item) => row(item, store, toast)));
    count.textContent = `${shown.length} of ${items.length} ${items.length === 1 ? app.item : app.items}`;
    empty.hidden = shown.length > 0;
    empty.querySelector("p").textContent = items.length
      ? `No ${app.items} match your search or filters.`
      : `No ${app.items} yet. Add your first one to get started.`;
  }

  const search = el("input", {
    type: "search", placeholder: `Search ${app.items}`, "aria-label": `Search ${app.items}`, value: view.q,
    oninput: (e) => { view.q = e.target.value; fill(); },
  });

  const sortOptions = fields.filter((f) => f.type !== "textarea").flatMap((f) => [
    el("option", { value: `${f.name}:asc` }, `${f.label} (up)`),
    el("option", { value: `${f.name}:desc` }, `${f.label} (down)`),
  ]);
  const sort = el("select", { "aria-label": "Sort by", onchange: (e) => { view.sort = e.target.value; fill(); } },
    el("option", { value: "" }, "Newest first"), ...sortOptions);
  sort.value = view.sort;

  const filterSelects = filterFields.map((f) => {
    const opts = f.type === "checkbox"
      ? [["true", f.label], ["false", `Not ${f.label.toLowerCase()}`]]
      : f.options.map((o) => [o, o]);
    const s = el("select", { "aria-label": `Filter by ${f.label}`, onchange: (e) => { view.filters[f.name] = e.target.value; fill(); } },
      el("option", { value: "" }, `All: ${f.label}`),
      ...opts.map(([v, t]) => el("option", { value: v }, t)));
    s.value = view.filters[f.name] ?? "";
    return s;
  });

  const empty = el("div", { class: "empty", hidden: true },
    el("p"),
    el("button", { class: "btn", onclick: () => openDialog(store) }, `Add ${app.item}`));

  root.append(el("div", { class: "toolbar" }, search, ...filterSelects, sort), count, list, empty);
  fill();
  return root;
}

function row(item, store, toast) {
  const done = doneField && item[doneField];
  const cols = fields.filter((f) => f.column && f.name !== titleField && f.name !== doneField);
  return el("li", { class: "row" + (done ? " is-done" : "") },
    doneField && el("input", {
      type: "checkbox", checked: !!done, "aria-label": `Mark "${titleOf(item)}" ${done ? "not " : ""}done`,
      onchange: (e) => update(store, item.id, { [doneField]: e.target.checked }),
    }),
    el("a", { class: "row-title", href: href.item(item.id) }, titleOf(item)),
    el("span", { class: "row-meta" }, ...cols.map((f) => cell(f, item[f.name]))),
    el("button", { class: "btn small", onclick: () => openDialog(store, item) }, "Edit"),
    el("button", { class: "btn small danger", onclick: () => remove(store, toast, item) }, "Delete"));
}

function cell(f, v) {
  const text = display(f, v);
  if (!text) return null;
  const cls = f.type === "select" ? ` tag tag-${f.options.indexOf(v)}` : "";
  return el("span", { class: "cell" + cls, title: f.label }, text);
}

function update(store, id, patch) {
  store.set((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
}

function remove(store, toast, item) {
  const index = store.get().items.findIndex((i) => i.id === item.id);
  store.set((s) => ({ ...s, items: s.items.filter((i) => i.id !== item.id) }));
  toast(`Deleted "${titleOf(item)}"`, "Undo", () =>
    store.set((s) => {
      const items = [...s.items];
      items.splice(Math.min(index, items.length), 0, item);
      return { ...s, items };
    }));
  if (location.hash.startsWith("#/item/")) location.hash = href.list();
}

// ---- add / edit dialog, generated from fields ----

function openDialog(store, existing) {
  const draft = existing ? { ...existing } : emptyItem();
  const form = el("form", { method: "dialog", novalidate: true });
  const errorEls = {};

  for (const f of fields) {
    const id = `f-${f.name}`;
    let input;
    if (f.type === "textarea") input = el("textarea", { id, rows: 3 });
    else if (f.type === "select") input = el("select", { id }, ...(f.required ? [] : [el("option", { value: "" }, "None")]), ...f.options.map((o) => el("option", { value: o }, o)));
    else input = el("input", { id, type: f.type === "checkbox" ? "checkbox" : f.type });
    if (f.type === "checkbox") input.checked = !!draft[f.name];
    else input.value = draft[f.name] ?? "";
    input.name = f.name;
    const err = el("p", { class: "error", id: `${id}-err`, role: "alert" });
    errorEls[f.name] = err;
    const label = el("label", { for: id }, f.label, f.required && el("span", { "aria-hidden": "true" }, " *"));
    form.append(el("div", { class: "field" + (f.type === "checkbox" ? " inline" : "") },
      ...(f.type === "checkbox" ? [input, label] : [label, input]), err));
  }

  const dialog = el("dialog", { "aria-labelledby": "dlg-title" },
    el("h2", { id: "dlg-title" }, `${existing ? "Edit" : "Add"} ${app.item}`),
    form,
    el("div", { class: "dialog-actions" },
      el("button", { class: "btn", type: "button", onclick: () => dialog.close() }, "Cancel"),
      el("button", { class: "btn primary", type: "submit", form: "item-form" }, "Save")));
  form.id = "item-form";

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const values = {};
    for (const f of fields) {
      const input = form.elements[f.name];
      values[f.name] = f.type === "checkbox" ? input.checked : f.type === "number" && input.value !== "" ? Number(input.value) : input.value.trim?.() ?? input.value;
    }
    const errors = validate(values);
    for (const f of fields) {
      const input = form.elements[f.name];
      errorEls[f.name].textContent = errors[f.name] ?? "";
      input.setAttribute("aria-invalid", errors[f.name] ? "true" : "false");
      if (errors[f.name]) input.setAttribute("aria-describedby", `f-${f.name}-err`);
    }
    const first = fields.find((f) => errors[f.name]);
    if (first) return form.elements[first.name].focus();
    if (existing) update(store, existing.id, values);
    else store.set((s) => ({ ...s, items: [{ id: newId(), ...values }, ...s.items] }));
    dialog.close();
  });

  dialog.addEventListener("close", () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal(); // native modal: traps focus, Escape closes
}

// ---- item detail ----

export function renderItem({ store, toast }, route) {
  const item = store.get().items.find((i) => i.id === route.id);
  if (!item) {
    return el("div", { class: "empty" }, el("p", {}, `That ${app.item} was not found.`),
      el("a", { class: "btn", href: href.list() }, `Back to ${app.items}`));
  }
  return el("div", {},
    el("a", { class: "back", href: href.list() }, `← ${app.items}`),
    el("div", { class: "page-head" }, el("h1", {}, titleOf(item)),
      el("div", { class: "actions" },
        el("button", { class: "btn", onclick: () => openDialog(store, item) }, "Edit"),
        el("button", { class: "btn danger", onclick: () => remove(store, toast, item) }, "Delete"))),
    el("dl", { class: "detail" },
      ...fields.filter((f) => f.name !== titleField).flatMap((f) => [
        el("dt", {}, f.label), el("dd", {}, display(f, item[f.name]) || "—")])));
}

// ---- settings ----

export function renderSettings({ store, toast }) {
  const themes = [["system", "System"], ["light", "Light"], ["dark", "Dark"]];
  const fileInput = el("input", {
    type: "file", accept: "application/json,.json", hidden: true,
    onchange: async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        store.importJson(await file.text());
        toast("Data imported");
      } catch (err) {
        toast(err.message);
      }
    },
  });

  return el("div", {},
    el("div", { class: "page-head" }, el("h1", {}, "Settings")),
    el("section", { class: "card" },
      el("h2", {}, "Theme"),
      el("div", { class: "seg", role: "radiogroup", "aria-label": "Theme" },
        ...themes.map(([v, t]) => el("label", {},
          el("input", { type: "radio", name: "theme", value: v, checked: store.get().theme === v,
            onchange: () => store.set((s) => ({ ...s, theme: v })) }), el("span", {}, t))))),
    el("section", { class: "card" },
      el("h2", {}, "Your data"),
      el("p", { class: "muted" }, "Everything is saved in this browser only. Export a copy to back it up or move it."),
      el("div", { class: "actions" },
        el("button", { class: "btn", onclick: exportFile(store) }, "Export"),
        el("button", { class: "btn", onclick: () => fileInput.click() }, "Import"),
        fileInput,
        el("button", { class: "btn danger", onclick: () => {
          if (confirm("Delete all data in this browser? Export first if you want a copy.")) {
            store.set((s) => ({ ...s, items: [] }));
            toast("All data cleared");
          }
        } }, "Clear data"))));
}

const exportFile = (store) => () => {
  const url = URL.createObjectURL(new Blob([store.exportJson()], { type: "application/json" }));
  const a = el("a", { href: url, download: `${app.storageKey}.json` });
  a.click();
  URL.revokeObjectURL(url);
};
