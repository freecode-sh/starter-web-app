// A tiny observable store saved to localStorage. No DOM code.

export function createStore({ key, version, initial, migrate = (d) => d }) {
  let state = load();
  const listeners = new Set();

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved && saved.data) {
        return saved.version === version ? saved.data : migrate(saved.data, saved.version);
      }
    } catch {
      // unreadable or blocked storage: start fresh
    }
    return structuredClone(initial);
  }

  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify({ version, data: state }));
    } catch {
      // storage full or blocked: the app keeps working for this visit
    }
  }

  const get = () => state;

  function set(next) {
    state = typeof next === "function" ? next(state) : next;
    persist();
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  const exportJson = () => JSON.stringify({ version, data: state }, null, 2);

  // Throws a readable Error when the text is not a valid export.
  function importJson(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("That file is not valid JSON.");
    }
    if (!parsed || typeof parsed !== "object" || !parsed.data || typeof parsed.version !== "number") {
      throw new Error("That file does not look like an export from this app.");
    }
    set(parsed.version === version ? parsed.data : migrate(parsed.data, parsed.version));
  }

  const reset = () => set(structuredClone(initial));

  return { get, set, subscribe, exportJson, importJson, reset };
}
