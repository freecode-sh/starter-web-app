# Web App

A small app that saves its data in the browser: list, detail and settings pages, add/edit form, search, filters, stats. The sample is a task tracker.

## Run locally

`npx wrangler dev`

## Where to change things

Everything about the subject lives in `public/schema.js`. The form, list, search, filters, sorting, validation and stats are all generated from it.

- App name, "task" wording, storage key: `app` in `public/schema.js`
- Add, remove or rename fields (text, number, date, select, checkbox, textarea): `fields` in `public/schema.js`
- Which fields show in the list: `column: true` on a field
- Which field is the title / the "done" checkbox: `titleField`, `doneField` in `public/schema.js`
- Filter dropdowns: any `select` field with `filter: true`
- Summary numbers at the top of the list: `stats` in `public/schema.js`
- Sample items: `sampleItems` in `public/schema.js`
- Colors, fonts, spacing: tokens at the top of `public/styles.css`
- Page layout, sidebar links, header: `public/index.html`
- List, dialog, detail and settings screens: `public/views.js`
- Saving, versioning, export/import: `public/store.js` (no DOM code here)
- Routes: `public/router.js`; wiring in `public/app.js`

Changing the fields of an existing app: raise `app.version` and handle old data in `migrate` in `public/schema.js`.
