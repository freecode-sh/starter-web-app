// Wires everything together: the store, the routes, the theme and the toast.

import { app, sampleItems, migrate } from "./schema.js";
import { createStore } from "./store.js";
import { currentRoute, onRoute } from "./router.js";
import { renderList, renderItem, renderSettings } from "./views.js";
import { openForm } from "./form.js";
import { el } from "./parts.js";

const TOAST_MS = 6000; // how long a toast (and its Undo) stays

const store = createStore({
  key: app.storageKey,
  version: app.version,
  migrate,
  initial: { theme: "system", items: sampleItems.map((item, i) => ({ id: `sample-${i}`, ...item })) },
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

// toast("Deleted", "Undo", () => putItBack())
function toast(message, actionLabel, onAction) {
  const hide = () => (toastBox.hidden = true);
  toastBox.replaceChildren(message, actionLabel ? el("button", { onclick: () => { hide(); onAction(); } }, actionLabel) : "");
  hide();
  void toastBox.offsetWidth; // restart the slide-in
  toastBox.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(hide, TOAST_MS);
}

const ctx = { store, toast, refresh: render };
const screens = { list: renderList, item: renderItem, settings: renderSettings };
let lastRoute = "";

function render() {
  const route = currentRoute();
  const key = route.name + route.id;
  // keep keyboard focus on the control the user just used
  const focusKey = document.activeElement?.dataset.key;
  const page = screens[route.name](ctx, route);
  if (key !== lastRoute) page.classList.add("enter");
  main.replaceChildren(page);
  if (focusKey) main.querySelector(`[data-key="${focusKey}"]`)?.focus();
  const tab = route.name === "item" ? "list" : route.name;
  document.querySelectorAll("[data-nav]").forEach((a) => (a.ariaCurrent = a.dataset.nav === tab ? "page" : null));
  if (key !== lastRoute) {
    if (lastRoute) main.focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  lastRoute = key;
}

store.subscribe(() => {
  applyTheme();
  render();
});
applyTheme();
onRoute(render);

document.querySelector("#nav-add").addEventListener("click", () => openForm(ctx));
