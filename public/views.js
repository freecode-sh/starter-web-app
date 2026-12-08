// The three screens: list (with the summary), item detail and settings.
// Nothing here knows about the subject; it all comes from schema.js.

import { app, fields, titleField, subtitleField, doneField, groupBy, stats, charts } from "./schema.js";
import { display, relativeDay, daysUntil, groupOf, isEmpty } from "./types.js";
import { href } from "./router.js";
import { el, icon, button, ring, bars, art } from "./parts.js";
import { openForm } from "./form.js";
import { titleOf, updateItems, removeItems } from "./actions.js";

const field = (name) => fields.find((f) => f.name === name);
const done = field(doneField); // the checkbox field behind the round tick, if any
const isDone = (item) => !!(done && item[done.name]);
const toneOf = (f, v) => f.tones?.[f.options.indexOf(v)] ?? "gray";
const count = (n) => `${n} ${n === 1 ? app.item : app.items}`;
const offLabel = (f) => f.offLabel ?? `Not ${f.label.toLowerCase()}`;

// How one value looks in the list and on the detail page (null when empty).
function valueNode(f, item) {
  const v = item[f.name];
  if (f.type === "checkbox") return el("span", v ? "Yes" : "No");
  if (isEmpty(v)) return null;
  if (f.type === "select") return el("span.chip", { "data-tone": toneOf(f, v) }, v);
  const late = f.warnPast && daysUntil(v) < 0 && !isDone(item);
  if (f.type === "date") return el(late ? "time.is-late" : "time", { datetime: v }, relativeDay(v));
  return el("span", display(f, v));
}

// The round tick that marks an item done.
function tick(ctx, item) {
  return el("input.tick", {
    type: "checkbox", checked: isDone(item), "data-key": item.id, "aria-label": `${done.label}: ${titleOf(item)}`,
    onchange: (e) => updateItems(ctx, [item.id], { [done.name]: e.target.checked }),
  });
}

const emptyState = (title, text, action) =>
  el("div.empty", art(), el("h2", title), el("p.muted", text), action);

// ---- list screen ----

// Search, filters, sorting and the selected row live here so they survive re-renders.
const view = { q: "", sort: "", filters: {}, selected: null };
const filterFields = fields.filter((f) => f.filter);

function visibleItems(items) {
  const q = view.q.trim().toLowerCase();
  const out = items.filter((item) => {
    if (q && !fields.some((f) => String(item[f.name] ?? "").toLowerCase().includes(q))) return false;
    return filterFields.every((f) => {
      const want = view.filters[f.name];
      if (!want) return true;
      return f.type === "checkbox" ? String(!!item[f.name]) === want : item[f.name] === want;
    });
  });
  const [name, dir] = view.sort.split(":");
  const f = field(name);
  if (!f) return out;
  const rank = (v) => (f.type === "select" ? f.options.indexOf(v) : v);
  return out.sort((a, b) => {
    // empty values always go last
    if (isEmpty(a[name])) return 1;
    if (isEmpty(b[name])) return -1;
    const x = rank(a[name]), y = rank(b[name]);
    return (x < y ? -1 : x > y ? 1 : 0) * (dir === "desc" ? -1 : 1);
  });
}

export function renderList(ctx) {
  const items = ctx.store.get().items;
  const add = () => openForm(ctx);
  const head = el("header.page-head",
    el("div",
      el("p.eyebrow", new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })),
      el("h1", `Your ${app.items}`),
      el("p.muted", app.tagline)),
    button("primary wide-only", "plus", `New ${app.item}`, add));

  if (!items.length) {
    return el("div.page", head,
      emptyState(`No ${app.items} yet`, `Add your first ${app.item} and it will show up here, saved on this device.`,
        button("primary", "plus", `Add ${app.item}`, add)));
  }
  const results = el("div.list");
  const fill = () => fillResults(ctx, results, fill);
  fill();
  return el("div.page", head, summary(items), toolbar(ctx, items, fill), results);
}

// ---- summary: stat strip and charts ----

function summary(items) {
  return el("section.summary", { "aria-label": "Summary" },
    el("dl.facts.card", ...stats.map((s) =>
      el("div",
        el("dt", { "data-tone": s.tone ?? "gray" }, s.label),
        el("dd.big", String(s.compute(items))),
        s.hint && el("dd.hint", s.hint)))),
    ...charts.map((c) => el(`article.card.chart.chart-${c.type}`, ...chartParts(c, items))));
}

function chartParts(c, items) {
  const title = el("h2.eyebrow", c.label);
  if (c.type === "ring") {
    const value = c.value(items), total = c.total(items);
    return [ring(total ? Math.min(value / total, 1) : 0), el("div", title, el("p.big", `${value} of ${total}`), el("p.muted", c.unit))];
  }
  const f = field(c.field);
  const counted = c.only ? items.filter(c.only) : items;
  return [title, bars(f.options.map((o) => ({ label: o, tone: toneOf(f, o), value: counted.filter((i) => i[f.name] === o).length })))];
}

// ---- toolbar: search, filters, sorting ----

function picker(label, value, options, onchange) {
  const select = el("select.input", { "aria-label": label, onchange: (e) => onchange(e.target.value) },
    ...options.map(([v, text]) => el("option", { value: v }, text)));
  select.value = value;
  return select;
}

// All / Open / Done tabs for a checkbox field.
function tabs(ctx, f, items) {
  const on = items.filter((i) => i[f.name]).length;
  const choices = [["", "All", items.length], ["false", offLabel(f), items.length - on], ["true", f.label, on]];
  return el("div.seg", { role: "group", "aria-label": `Filter by ${f.label}` },
    ...choices.map(([v, text, n]) => el("button", {
      "aria-pressed": String((view.filters[f.name] ?? "") === v), "data-key": f.name + v,
      onclick: () => { view.filters[f.name] = v; ctx.refresh(); },
    }, text, el("span.count", String(n)))));
}

function toolbar(ctx, items, fill) {
  const set = (target, key) => (v) => { target[key] = v; fill(); };
  const sorts = fields.filter((f) => f.type !== "textarea").flatMap((f) => [[`${f.name}:asc`, `${f.label} ↑`], [`${f.name}:desc`, `${f.label} ↓`]]);
  return el("div.toolbar",
    el("label.search", icon("search"), el("input.input", {
      type: "search", placeholder: `Search ${app.items}`, "aria-label": `Search ${app.items}`, value: view.q,
      oninput: (e) => set(view, "q")(e.target.value),
    })),
    ...filterFields.filter((f) => f.type === "checkbox").map((f) => tabs(ctx, f, items)),
    ...filterFields.filter((f) => f.type === "select").map((f) =>
      picker(`Filter by ${f.label}`, view.filters[f.name] ?? "", [["", `Any ${f.label.toLowerCase()}`], ...f.options.map((o) => [o, o])], set(view.filters, f.name))),
    picker("Sort by", view.sort, [["", "Newest first"], ...sorts], set(view, "sort")));
}

// ---- results: a count, then the rows, in sections when schema.js sets groupBy ----

function fillResults(ctx, box, fill) {
  const all = ctx.store.get().items;
  const shown = visibleItems(all);
  const status = el("p.muted.status", shown.length === all.length ? count(all.length) : `${shown.length} of ${count(all.length)}`);

  if (!shown.length) {
    const reset = () => { view.q = ""; view.filters = {}; ctx.refresh(); };
    return box.replaceChildren(status, emptyState("Nothing matches", `No ${app.items} fit that search or those filters.`,
      button("", "", "Clear search and filters", reset)));
  }

  const rows = (list) => el("ul.rows.card", ...list.map((item) => row(ctx, item, fill)));
  const f = field(groupBy);
  if (!f) return box.replaceChildren(status, rows(shown));

  const groups = new Map(); // order -> { label, list }
  for (const item of shown) {
    const [order, label] = groupOf(f, item[f.name]);
    if (!groups.has(order)) groups.set(order, { label, list: [] });
    groups.get(order).list.push(item);
  }
  box.replaceChildren(status, ...[...groups].sort((a, b) => a[0] - b[0]).map(([, g]) =>
    el("section.group", el("h2", g.label, el("span.count", String(g.list.length))), rows(g.list))));
}

function row(ctx, item, fill) {
  const subtitle = subtitleField && item[subtitleField];
  const cols = fields.filter((f) => f.column && ![titleField, doneField, subtitleField].includes(f.name));
  // Clicking the row itself (not a link or button) selects it and shows its Edit and Delete buttons.
  const select = (e) => {
    if (e.target.closest("a, button, input")) return;
    view.selected = view.selected === item.id ? null : item.id;
    fill();
  };
  return el(`li.row${isDone(item) ? ".is-done" : ""}${view.selected === item.id ? ".is-selected" : ""}`, { onclick: select },
    done && tick(ctx, item),
    el("div.row-body",
      el("div.row-text",
        el("a.row-title", { href: href.item(item.id) }, titleOf(item)),
        subtitle && el("p.row-sub", subtitle)),
      el("div.row-meta", ...cols.map((f) => el("span.cell", valueNode(f, item))))),
    el("div.row-actions",
      button("ghost icon-only", "edit", "", () => openForm(ctx, item), `Edit ${titleOf(item)}`),
      button("ghost icon-only danger", "trash", "", () => removeItems(ctx, [item.id]), `Delete ${titleOf(item)}`)));
}

// ---- item detail ----

export function renderItem(ctx, route) {
  const item = ctx.store.get().items.find((i) => i.id === route.id);
  const back = el("a.back", { href: href.list() }, icon("back"), `All ${app.items}`);
  if (!item) return el("div.page.narrow", back, emptyState(`That ${app.item} is not here`, "It may have been deleted, or the link is old."));

  const rest = fields.filter((f) => ![titleField, doneField].includes(f.name));
  const remove = () => { removeItems(ctx, [item.id]); location.hash = href.list(); };
  return el("div.page.narrow", back,
    el(`article.card.detail${isDone(item) ? ".is-done" : ""}`,
      el("header.detail-head",
        done && tick(ctx, item),
        el("div.detail-title",
          done && el("p.eyebrow", isDone(item) ? done.label : offLabel(done)),
          el("h1", titleOf(item))),
        el("div.actions", button("", "edit", "Edit", () => openForm(ctx, item)), button("danger", "trash", "Delete", remove))),
      el("dl.facts", ...rest.filter((f) => f.type !== "textarea").map((f) =>
        el("div", el("dt", f.label), el("dd", valueNode(f, item) ?? el("span.muted", "Not set"))))),
      ...rest.filter((f) => f.type === "textarea").map((f) =>
        el("section.long", el("h2.eyebrow", f.label),
          el(item[f.name] ? "p.prose" : "p.muted", item[f.name] || `No ${f.label.toLowerCase()} yet.`)))));
}

// ---- settings ----

// One line of a settings card: words on the left, a control on the right.
const setting = (title, text, control) =>
  el("div.setting", el("div", el("h3", title), el("p.muted", text)), control);

export function renderSettings(ctx) {
  const { store, toast } = ctx;
  const total = store.get().items.length;
  const fileInput = el("input", {
    type: "file", accept: ".json", hidden: true,
    onchange: async (e) => {
      try {
        store.importJson(await e.target.files[0].text());
        toast("Data imported");
      } catch (err) {
        toast(err.message);
      }
    },
  });
  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([store.exportJson()], { type: "application/json" }));
    el("a", { href: url, download: `${app.storageKey}.json` }).click();
    URL.revokeObjectURL(url);
  };
  // Clearing asks for a second click, and the toast still offers Undo.
  let sure = false;
  const clear = button("danger", "trash", "Clear data", () => {
    if (sure) return removeItems(ctx, store.get().items.map((i) => i.id));
    sure = true;
    clear.lastChild.textContent = "Click again to delete all";
  });
  const themes = ["system", "light", "dark"].map((v) => el("label",
    el("input", { type: "radio", name: "theme", checked: store.get().theme === v, "data-key": v,
      onchange: () => store.set((s) => ({ ...s, theme: v })) }), v[0].toUpperCase() + v.slice(1)));

  return el("div.page.narrow",
    el("h1", "Settings"),
    el("section.card.settings",
      el("h2", "Appearance"),
      setting("Theme", "Follow your device, or pick one.", el("div.seg", { role: "radiogroup", "aria-label": "Theme" }, ...themes))),
    el("section.card.settings",
      el("h2", "Your data"),
      el("p.muted", `${count(total)} saved in this browser only. Nothing is sent anywhere.`),
      setting("Backup", "Export a file to keep or move. Import replaces what is here.",
        el("div.actions", button("", "", "Export", exportFile), button("", "", "Import", () => fileInput.click()), fileInput)),
      setting("Clear data", `Delete every ${app.item} from this browser.`, clear)));
}
