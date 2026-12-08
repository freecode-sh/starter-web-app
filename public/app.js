import { app, sampleItems, migrate } from "./schema.js";
import { createStore } from "./store.js";
import { currentRoute, onRoute, href } from "./router.js";
import { renderList, renderItem, renderSettings } from "./views.js";

const store = createStore({
  key: app.storageKey,
  version: app.version,
  migrate,
  initial: {
    theme: "system",
    items: sampleItems.map((item, i) => ({ id: `sample-${i}`, ...item })),
  },
});

const main = document.querySelector("#main");
const toastBox = document.querySelector("#toast");

document.title = app.name;
document.querySelector("#app-name").textContent = app.name;

function applyTheme() {
  const t = store.get().theme;
  if (t === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.dataset.theme = t;
}

function toast(message, actionLabel, onAction) {
  toastBox.replaceChildren();
  const span = document.createElement("span");
  span.textContent = message;
  toastBox.append(span);
  if (actionLabel) {
    const b = document.createElement("button");
    b.textContent = actionLabel;
    b.addEventListener("click", () => {
      onAction();
      toastBox.hidden = true;
    });
    toastBox.append(b);
  }
  toastBox.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (toastBox.hidden = true), 6000);
}

const ctx = { store, toast };
const screens = { list: renderList, item: renderItem, settings: renderSettings };

function render() {
  const route = currentRoute();
  main.replaceChildren(screens[route.name](ctx, route));
  document.querySelectorAll("[data-nav]").forEach((a) => {
    const on = a.dataset.nav === (route.name === "item" ? "list" : route.name);
    a.toggleAttribute("aria-current", on);
    if (on) a.setAttribute("aria-current", "page");
  });
}

// Re-render on data changes, but not while the user is typing in the search box.
let lastRoute = "";
store.subscribe(() => {
  applyTheme();
  // keep keyboard focus on a radio the user just changed
  const a = document.activeElement;
  const sel = a?.name && a.value ? `[name="${a.name}"][value="${a.value}"]` : null;
  render();
  if (sel) document.querySelector(sel)?.focus();
});
onRoute((r) => {
  const key = r.name + r.id;
  render();
  if (key !== lastRoute) {
    main.focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  lastRoute = key;
});
applyTheme();
document.querySelectorAll("[data-href]").forEach((a) => (a.href = href[a.dataset.href]()));
