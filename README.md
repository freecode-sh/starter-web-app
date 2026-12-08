# Web App

A small app that saves its data in the browser: stats and charts, a sectioned list, detail and settings pages, an add/edit dialog, search, filters, sorting. The sample is a task tracker.

## Run locally

`npx wrangler dev`

## Where to change things

Everything about the subject lives in `public/schema.js`. The form, list, detail page, search, filters, sorting, validation, stats and charts are generated from it, so a new subject (habits, budget, notes) is mostly an edit to that file.

- App name, tagline, "task" wording, storage key: `app` in `public/schema.js`
- Add, remove or rename fields (text, number, date, select, checkbox, textarea): `fields`
- Units, currency, chip colours, red late dates: `unit`, `currency`, `tones`, `warnPast` on a field
- What shows in list rows and toolbar filters: `column: true`, `filter: true` on a field
- Row title, grey line under it, round tick, list sections: `titleField`, `subtitleField`, `doneField`, `groupBy`
- Numbers and charts at the top: `stats` and `charts`
- Sample items: `sampleItems`
- Colours, fonts, corners, ready-made looks: tokens at the top of `public/styles.css` (`--accent` re-colours everything)
- Sidebar links, logo, tab icon: `public/index.html`
- List, summary, detail and settings screens: `public/views.js`; add/edit dialog: `public/form.js`
- Add, edit, delete with undo: `public/actions.js`
- How each field type is shown, checked and grouped: `public/types.js`
- Buttons, icons, ring and bar charts, empty-state drawing: `public/parts.js`
- Saving, versioning, export/import: `public/store.js` (no DOM code)
- Routes: `public/router.js`; wiring, theme and toasts: `public/app.js`

After changing the fields of an app people already use: raise `app.version` and fix old data in `migrate` in `public/schema.js`.
