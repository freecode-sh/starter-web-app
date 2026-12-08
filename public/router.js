// Hash routes: #/ (list), #/item/<id>, #/settings.

const routes = [
  { name: "list", pattern: /^\/?$/ },
  { name: "item", pattern: /^\/item\/([^/]+)$/ },
  { name: "settings", pattern: /^\/settings$/ },
];

export function currentRoute() {
  const path = location.hash.replace(/^#/, "");
  for (const r of routes) {
    const m = path.match(r.pattern);
    if (m) return { name: r.name, id: m[1] ? decodeURIComponent(m[1]) : null };
  }
  return { name: "list", id: null };
}

export const href = {
  list: () => "#/",
  item: (id) => `#/item/${encodeURIComponent(id)}`,
  settings: () => "#/settings",
};

export function onRoute(fn) {
  addEventListener("hashchange", () => fn(currentRoute()));
  fn(currentRoute());
}
