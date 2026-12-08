// CUSTOM BLOCKS: the one place for anything the built-in blocks (list, stats, chart, checkoff)
// cannot do. Add a function to `blocks`, then use it in app.config.js as { block: "its-name", ... }.
// A block gets its options from the config and the `api` (listed in README.md), and returns an element.
// Do not edit the engine: copy the example below and change it.

export const blocks = {
  // Progress towards a target number.
  // { block: "goal", title: "Goal", type: "task", calc: "count", where: { done: true }, target: 5 }
  // calc, field and where work exactly as they do in the stats block.
  goal(options, api) {
    const { el, card, calc, calcText } = api;
    const value = calc(options);
    const share = Math.min(1, value / options.target);
    const left = options.target - value;
    return card(
      options.title ?? "Goal",
      el("p.goal-number", {}, calcText(options, value), el("small", {}, ` of ${calcText(options, options.target)}`)),
      el("div.goal-track", {}, el("div.goal-fill", { style: `width: ${share * 100}%` })),
      el("p.goal-note", {}, left > 0 ? `${calcText(options, left)} to go` : "Goal reached"),
    );
  },
};

// Styles for the blocks above. Use the theme's variables (--accent, --ink, --muted, --line,
// --card, --bg, --radius, --display) so every look and dark mode keep working.
export const css = `
  .goal-number { font-family: var(--display); font-weight: var(--title-weight); font-size: 2.1rem; line-height: 1.1; }
  .goal-number small { font: 1rem var(--font); color: var(--muted); }
  .goal-track { height: 0.9rem; margin: 0.8rem 0 0.5rem; background: color-mix(in srgb, var(--ink) 8%, transparent); border-radius: var(--radius); overflow: hidden; }
  .goal-fill { height: 100%; background: var(--accent); }
  .goal-note { color: var(--muted); font-size: 0.9rem; }
`;
