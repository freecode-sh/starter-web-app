// THE APP. Everything a request changes is here: name, look, what is saved, sample data, screens.
// README.md lists every option. To make a different app, replace this whole file.

export default {
  name: "Tidylist",
  tagline: "A calm place for everything on your plate.",
  icon: "check", // logo and tab icon
  look: "paper", // paper | punch | bubble | terminal | studio
  currency: "USD", // used by money fields
  storageKey: "tidylist-1", // rename when you change `types`, so the new sample data shows

  // What the app saves. The first field of a type is its title.
  types: {
    task: {
      label: "Task",
      plural: "Tasks",
      fields: {
        title: { type: "text", label: "Title", required: true, placeholder: "What needs doing?" },
        due: { type: "date", label: "Due" },
        priority: { type: "select", label: "Priority", options: ["Low", "Medium", "High"], tones: ["blue", "amber", "red"], default: "Medium" },
        minutes: { type: "number", label: "Time needed", unit: "min", min: 0 },
        done: { type: "checkbox", label: "Done" },
        notes: { type: "longtext", label: "Notes" },
      },
      // Dates may be "today", "today+3" or "today-2".
      sample: [
        { title: "Plan the week", due: "today", priority: "High", minutes: 30, notes: "Pick three things that matter." },
        { title: "Reply to the landlord", due: "today-2", priority: "High", minutes: 10 },
        { title: "Water the plants", due: "today", priority: "Low", minutes: 5, done: true },
        { title: "Book a dentist appointment", due: "today+3", priority: "Medium", minutes: 15 },
        { title: "Fix the squeaky door", priority: "Low", notes: "Needs oil and a screwdriver." },
        { title: "Back up the laptop", due: "today-1", priority: "Medium", minutes: 20, done: true },
      ],
    },
  },

  // Each screen is a tab made of blocks, top to bottom. half: true puts two blocks side by side.
  screens: [
    {
      name: "Today",
      icon: "home",
      blocks: [
        {
          block: "stats",
          type: "task",
          items: [
            { label: "Open", calc: "count", where: { done: false }, hint: "still to do" },
            { label: "Due today", calc: "count", where: { done: false, due: "today" } },
            { label: "Overdue", calc: "count", where: { done: false, due: "past" } },
            { label: "Time left", calc: "sum", field: "minutes", where: { done: false } },
          ],
        },
        {
          block: "list",
          type: "task",
          title: "Tasks",
          check: "done",
          show: ["due", "priority", "minutes"],
          group: "due",
          per: "when",
          sort: "due",
          search: true,
          filters: ["priority", "done"],
          empty: "Nothing on your plate. Add your first task.",
        },
      ],
    },
    {
      name: "Progress",
      icon: "chart",
      intro: "How the list is going.",
      blocks: [
        { block: "stats", type: "task", items: [{ label: "Finished", calc: "percent", where: { done: true }, hint: "of all tasks" }], half: true },
        { block: "goal", type: "task", title: "Goal", calc: "count", where: { done: true }, target: 5, half: true },
        { block: "chart", type: "task", title: "Open tasks by priority", by: "priority", where: { done: false }, half: true },
        { block: "chart", type: "task", title: "Minutes planned by day", by: "due", per: "day", last: 7, calc: "sum", field: "minutes", half: true },
        { block: "list", type: "task", title: "Finished", layout: "table", where: { done: true }, show: ["due", "priority", "minutes"], add: false },
      ],
    },
  ],
};
