(function (root) {
  "use strict";

  const layout =
    typeof module !== "undefined" && module.exports ? require("./layout.js") : root.HKLayout;
  const { HALANT, NUQTA, PAGES } = layout;

  function createState() {
    return { text: "", pending: "", page: "hindi", caps: false, history: [] };
  }

  function snapshot(state) {
    return { text: state.text, pending: state.pending, page: state.page, caps: state.caps };
  }

  function next(state, changes) {
    const updated = { ...snapshot(state), ...changes };
    if (
      updated.text === state.text &&
      updated.pending === state.pending &&
      updated.page === state.page &&
      updated.caps === state.caps
    ) {
      return state;
    }
    return { ...updated, history: [...state.history, snapshot(state)] };
  }

  // One keypress, one undo step. A pending consonant is joined with a halant
  // when another consonant follows, so a conjunct does not need the arrow.
  function consonant(state, letter) {
    const text = state.pending ? state.text + state.pending + HALANT : state.text;
    return next(state, { text, pending: letter });
  }

  function canTakeNuqta(pending) {
    return Array.from(pending).length === 1;
  }

  function vowel(state, key) {
    if (state.pending) {
      if (key.kind === "nuqta") {
        if (!canTakeNuqta(state.pending)) return state;
        return next(state, { pending: state.pending + NUQTA });
      }
      const ending = key.kind === "sign" ? key.sign : key.matra;
      return next(state, { text: state.text + state.pending + ending, pending: "" });
    }
    if (key.kind === "nuqta") return state;
    return next(state, { text: state.text + (key.kind === "sign" ? key.sign : key.label) });
  }

  function punct(state, mark) {
    return next(state, { text: state.text + state.pending + mark, pending: "" });
  }

  function arrow(state) {
    if (!state.pending) return state;
    return next(state, { text: state.text + state.pending + HALANT, pending: "" });
  }

  function space(state) {
    return next(state, { text: state.text + state.pending + " ", pending: "" });
  }

  // The tall key in the layout. A pending consonant is kept bare, then a new line.
  function enter(state) {
    return next(state, { text: state.text + state.pending + "\n", pending: "" });
  }

  // Latin letters and digits. A pending consonant is kept as a bare letter
  // first, so leaving a syllable to type "a" or "1" does not drop it.
  function insert(state, ch) {
    return next(state, { text: state.text + state.pending + ch, pending: "" });
  }

  function backspace(state) {
    if (state.pending) return next(state, { pending: "" });
    const chars = Array.from(state.text);
    chars.pop();
    return next(state, { text: chars.join("") });
  }

  function undo(state) {
    if (state.history.length === 0) return state;
    const history = state.history.slice(0, -1);
    return { ...state.history[state.history.length - 1], history };
  }

  function page(state, name) {
    if (!PAGES.includes(name) || state.page === name) return state;
    return next(state, { page: name });
  }

  function cycle(state) {
    return page(state, PAGES[(PAGES.indexOf(state.page) + 1) % PAGES.length]);
  }

  // Like the dakuten key: a/A changes the Latin letter just typed. With no letter
  // there to change, it toggles case for the letters that follow.
  function shift(state) {
    const chars = Array.from(state.text);
    const last = chars[chars.length - 1];
    if (last && /[A-Za-z]/.test(last)) {
      chars[chars.length - 1] = last === last.toLowerCase() ? last.toUpperCase() : last.toLowerCase();
      return next(state, { text: chars.join("") });
    }
    return next(state, { caps: !state.caps });
  }

  const engine = {
    createState,
    consonant,
    vowel,
    punct,
    arrow,
    space,
    enter,
    insert,
    backspace,
    undo,
    page,
    cycle,
    shift,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = engine;
  else root.HKEngine = engine;
})(typeof window !== "undefined" ? window : globalThis);
