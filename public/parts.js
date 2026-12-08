// Small building blocks shared by the screens: el(), icons, charts and drawn artwork.

// el("p.muted", "text")  or  el("a.btn", { href: "#/" }, icon("plus"), "text")
export function el(tag, props, ...kids) {
  // the { attributes } are optional: anything else in that spot is the first child
  if (props?.constructor !== Object) [kids, props] = [[props, ...kids], {}];
  const [name, ...classes] = tag.split(".");
  const node = document.createElement(name);
  if (classes.length) node.className = classes.join(" ");
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, "");
    else if (v !== false && v != null) node.setAttribute(k, v);
  }
  node.append(...kids.filter((k) => k != null && k !== false));
  return node;
}

// Turns our own SVG markup into a node. Never pass user text in here.
function svg(markup) {
  const t = document.createElement("template");
  t.innerHTML = markup;
  return t.content.firstChild;
}

const iconPaths = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"/>',
  back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5m0 3.5v.01"/>',
};

export const icon = (name) => svg(`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name]}</svg>`);

// button("primary", "plus", "New task", fn). For an icon-only button pass "" as text, then a name.
export const button = (kind, glyph, text, onclick, name) =>
  el("button", { class: `btn ${kind}`, type: "button", onclick, "aria-label": name }, glyph && icon(glyph), text);

// Progress ring, share is 0..1. It remembers where it was so it animates from there.
let lastShare = 0;
export function ring(share) {
  const r = 42, c = 2 * Math.PI * r, pct = Math.round(share * 100);
  const node = svg(`<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${pct} percent">
    <circle class="ring-track" cx="50" cy="50" r="${r}"/>
    <circle class="ring-fill" cx="50" cy="50" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - lastShare)}"/>
    <text x="50" y="51">${pct}<tspan dx="1">%</tspan></text></svg>`);
  const fill = node.querySelector(".ring-fill");
  if (!share && !lastShare) fill.remove(); // nothing done yet: no dot
  setTimeout(() => (fill.style.strokeDashoffset = c * (1 - share)), 40);
  lastShare = share;
  return node;
}

// Horizontal bars. rows = [{ label, value, tone }]
export function bars(rows) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return el("ul.bars", ...rows.map((r) =>
    el("li", { "data-tone": r.tone },
      el("span.bars-label", r.label),
      el("span.bars-track", el("span", { style: `width:${(r.value / max) * 100}%` })),
      el("strong", String(r.value)))));
}

// Drawn artwork for empty screens: a little stack of cards.
export function art() {
  return svg(`<svg class="art" viewBox="0 0 220 150" aria-hidden="true">
    <ellipse class="art-blob" cx="110" cy="80" rx="100" ry="62"/>
    <g transform="rotate(-8 84 78)"><rect class="art-card" x="36" y="40" width="100" height="74" rx="11"/>
      <rect class="art-line" x="50" y="56" width="44" height="7" rx="3.5"/><rect class="art-line" x="50" y="72" width="64" height="7" rx="3.5"/></g>
    <g transform="rotate(5 134 76)"><rect class="art-card" x="80" y="32" width="108" height="86" rx="11"/>
      <circle class="art-accent" cx="100" cy="54" r="9"/><path class="art-check" d="m96 54 3 3 5.5-6"/>
      <rect class="art-line" x="118" y="50" width="54" height="8" rx="4"/>
      <circle class="art-ring" cx="100" cy="78" r="8"/><rect class="art-line" x="118" y="74" width="40" height="8" rx="4"/>
      <circle class="art-ring" cx="100" cy="100" r="8"/><rect class="art-line" x="118" y="96" width="48" height="8" rx="4"/></g>
    <path class="art-accent" d="m32 30 2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z"/>
    <circle class="art-accent" cx="196" cy="34" r="4"/></svg>`);
}
