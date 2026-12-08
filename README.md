# Web App

An app that saves in the browser, described by one file. The sample is a task list.

## Make it yours

1. **Replace `public/app.config.js`** (4 KB). It is the whole app: name, look, what is saved, sample data, screens. Every option is below; open no other file.
2. Only if no block below can do it: add one block to `public/custom.js` (copy its `goal` example).
3. Only for new colours or fonts: `public/theme.css`.

## Leave alone

`public/engine/`, `public/index.html`, `wrangler.jsonc`, `freecode.jsonc`, `AGENTS.md`, `LICENSE`. Title, tab icon, tabs, forms, saving, dark mode and phone layout all come from the config.

## app.config.js

```js
export default {
  name: "Tidylist", tagline: "One line under the first title.",
  icon: "check",        // logo and tab icon
  look: "paper",        // paper | punch | bubble | terminal | studio
  currency: "USD",
  storageKey: "tidylist-1", // rename whenever you change types, or old saved data hides the new samples
  types: { task: { label: "Task", plural: "Tasks", fields: {...}, sample: [...] } },
  screens: [{ name: "Today", icon: "home", title: "optional big title", intro: "optional line", blocks: [...] }],
};
```

Icons: home list chart check calendar star heart book money flame clock user leaf bolt cart dumbbell note.
Looks: paper (warm serif notebook), punch (loud poster, thick outlines), bubble (soft rounded violet), terminal (monospace green), studio (quiet neutral blue). Preview with `?look=punch` in the address.
One screen shows no tabs; two to five become tabs.

### Fields

`name: { type, label, required, default, placeholder }`. The **first field is the record's title**.

| type | extras |
| --- | --- |
| `text`, `longtext` | |
| `number` | `unit: "min"`, `min`, `max` |
| `money` | shown in `currency` |
| `date` | `default: "today"` |
| `select` | `options: [...]`, `tones: [...]` chip colours from blue amber green violet red gray |
| `checkbox` | |
| `rating` | 1 to 5 stars |

In samples, dates may be `"today"`, `"today-3"`, `"today+7"`. For check-offs: `checked: [0, 1, 2]` (ticked today, 1 and 2 days ago).

### `where` (works in every block)

`{ done: false }`, `{ status: ["Reading", "Next"] }` (any of), `{ notes: "empty" }`, and for dates: `today`, `past`, `future`, `this-week`, `this-month`, `this-year`, `last-7-days`, `last-30-days`, e.g. `{ date: "this-month" }`.

### Blocks

Every block takes `type`, `title`, `where`, and `half: true` (two halves sit side by side).

**list**: records with add, edit, delete (click a row), undo.
`{ block: "list", type: "task", show: ["due", "priority"], check: "done", group: "due", per: "when", sort: "-due", search: true, filters: ["priority", "done"], total: "amount", layout: "table", add: false, empty: "Nothing yet." }`
- `show`: fields after the title. `check`: a checkbox field shown as a tick.
- `group`: a select, checkbox or date field. For dates `per` is `day`, `week`, `month`, `year` or `when` (Earlier / Today / Upcoming).
- `sort`: a field, `-` for descending. `filters`: select, checkbox or rating fields. `total`: sums a number or money field.
- `layout: "table"` for columns instead of rows.

**stats**: big numbers.
`{ block: "stats", type: "task", items: [{ label: "Open", calc: "count", where: { done: false }, hint: "still to do" }] }`
- `calc`: `count`, `sum`, `avg`, `min`, `max` (these four need `field`), `percent` (share of records matching `where`, with a ring), `checked-today`, `streak`, `best-streak`.

**chart**: bars.
- By category: `{ block: "chart", type: "expense", by: "category", calc: "sum", field: "amount" }`
- Over time: `{ block: "chart", type: "expense", by: "date", per: "month", last: 6, calc: "sum", field: "amount" }` (`per`: day, week, month, year)
- Check-offs over time: `{ block: "chart", type: "habit", by: "checked", per: "day", last: 14 }`

**checkoff**: a row per record, a button for each recent day, current and best streak.
`{ block: "checkoff", type: "habit", days: 7, show: ["goal"] }`

## Recipes

**Habit tracker**: type `habit` (name, a select such as time of day), samples with `checked: [...]`. One screen: `stats` (`checked-today`, `streak`, `best-streak`), `checkoff`, `chart` with `by: "checked"`.

**Budget**: type `expense` (title, `amount: money`, `category: select`, `date` with `default: "today"`). Screens: `stats` (sum with `where: { date: "this-month" }`, avg, count), `chart` by category, `chart` by date per month, `list` with `layout: "table"`, `sort: "-date"`, `total: "amount"`, `filters: ["category"]`.

**Reading list, notes, contacts**: one type, one `list` with `group` on a select, `filters`, `search`, plus `stats`.

**New colours or fonts**: edit a look in `public/theme.css`, or copy one under a new name and use it as `look`.

## Custom blocks (`public/custom.js`)

```js
export const blocks = {
  myBlock(options, api) { return api.card(options.title, api.el("p", {}, "Hello")); },
};
export const css = `.my-class { color: var(--accent); }`;
```

Use it as `{ block: "myBlock", ... }`; `options` is that object. It runs again after every change. `api`:

- `records(type, where)` array; each record has `id`, its fields, and `checked` (`{ "2026-01-31": true }`)
- `add(type, record)`, `update(type, id, changes)`, `remove(type, id)`, `toggleCheck(type, id, date)`
- `openForm(type)` add dialog, `openForm(type, record)` edit dialog, `addButton(type)`
- `calc({ type, calc, field, where })` number, `calcText(...)` the same as text, `streak(record)` gives `{ current, best }`
- `format(type, field, value)` text, `show(type, field, value)` element (chip, stars)
- `el("div.class", { onclick }, ...children)`, `icon("flame")`, `card(title, ...children)`, `empty(text)`, `toast(text)`
- `day()` today as `"2026-01-31"`, `day(-1)` yesterday, `friendly(date)`

Style with the theme variables listed in `custom.js`.

## Run

`npx wrangler dev`. No build step, no dependencies, no server: data lives in `localStorage`. An app can have several types.
