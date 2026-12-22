(function (root) {
  "use strict";

  const layout =
    typeof module !== "undefined" && module.exports ? require("./layout.js") : root.HKLayout;
  const { HALANT, NUQTA, PAGES } = layout;

  // Devanagari consonants, including the conjuncts क्ष and ज्ञ.
  const CONSONANTS = new Set(
    "कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळक़ख़ग़ज़ड़ढ़फ़य़क्षज्ञ".split("")
  );
  // A consonant followed by these still carries its inherent "a", or can still
  // take a vowel in the case of a nuqta.
  const MATRAS = new Set("ािीुूृॄॢॣेैोौॅॉ".split(""));
  const SIGNS = new Set(["ं", "ँ", "ः"]);

  function createState() {
    return { text: "", pending: "", open: false, page: "hindi", caps: false, history: [] };
  }

  function snapshot(state) {
    return {
      text: state.text,
      pending: state.pending,
      open: state.open,
      page: state.page,
      caps: state.caps,
    };
  }

  function next(state, changes) {
    const updated = { ...snapshot(state), ...changes };
    if (
      updated.text === state.text &&
      updated.pending === state.pending &&
      updated.open === state.open &&
      updated.page === state.page &&
      updated.caps === state.caps
    ) {
      return state;
    }
    return { ...updated, history: [...state.history, snapshot(state)] };
  }

  function charsOf(text) {
    return Array.from(text);
  }

  // True when the text ends in a consonant that still has its inherent "a",
  // allowing a nuqta between the consonant and the end.
  function endsWithOpenConsonant(text) {
    const chars = charsOf(text);
    let i = chars.length - 1;
    if (chars[i] === NUQTA) i -= 1;
    if (i < 0) return false;
    const ch = chars[i];
    if (ch === "क्ष" || ch === "ज्ञ") return true;
    if (text.endsWith("क्ष") || text.endsWith("ज्ञ")) return true;
    return CONSONANTS.has(ch);
  }

  // A consonant is written straight into the text with its inherent "a".
  // The next consonant keeps that "a", so नम is न then म.
  function consonant(state, letter) {
    return next(state, { text: state.text + letter, pending: "", open: true });
  }

  function canTakeNuqta(state) {
    if (!state.open) return false;
    const chars = charsOf(state.text);
    if (chars[chars.length - 1] === NUQTA) return false;
    return state.text.endsWith("क्ष") || state.text.endsWith("ज्ञ")
      ? false
      : CONSONANTS.has(chars[chars.length - 1]);
  }

  function vowel(state, key) {
    if (key.kind === "halant") return halant(state);

    if (key.kind === "nuqta") {
      if (!canTakeNuqta(state)) return state;
      return next(state, { text: state.text + NUQTA, open: true });
    }

    if (key.kind === "sign") {
      return next(state, { text: state.text + key.sign, open: false });
    }

    // A vowel right after a consonant with its inherent "a" becomes a matra.
    if (state.open && endsWithOpenConsonant(state.text)) {
      return next(state, { text: state.text + key.matra, open: false });
    }
    return next(state, { text: state.text + key.label, open: false });
  }

  // The halant removes the inherent "a" from the consonant just typed.
  // With no such consonant, the key types the standalone vowel अ.
  function halant(state) {
    if (state.open && endsWithOpenConsonant(state.text)) {
      return next(state, { text: state.text + HALANT, open: false });
    }
    if (state.text === "" || /[\s]$/.test(state.text)) {
      return next(state, { text: state.text + "अ", open: false });
    }
    return state;
  }

  function punct(state, mark) {
    return next(state, { text: state.text + mark, open: false });
  }

  function arrow(state) {
    if (!state.open || !endsWithOpenConsonant(state.text)) return state;
    return next(state, { text: state.text + HALANT, open: false });
  }

  function space(state) {
    return next(state, { text: state.text + " ", open: false });
  }

  function enter(state) {
    return next(state, { text: state.text + "\n", open: false });
  }

  function insert(state, ch) {
    return next(state, { text: state.text + ch, open: false });
  }

  function backspace(state) {
    const chars = charsOf(state.text);
    if (chars.length === 0) return state;
    chars.pop();
    const text = chars.join("");
    return next(state, { text, open: endsWithOpenConsonant(text) });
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
    const chars = charsOf(state.text);
    const last = chars[chars.length - 1];
    if (last && /[A-Za-z]/.test(last)) {
      chars[chars.length - 1] = last === last.toLowerCase() ? last.toUpperCase() : last.toLowerCase();
      return next(state, { text: chars.join(""), open: false });
    }
    return next(state, { caps: !state.caps });
  }

  const engine = {
    createState,
    consonant,
    vowel,
    halant,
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
    MATRAS,
    SIGNS,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = engine;
  else root.HKEngine = engine;
})(typeof window !== "undefined" ? window : globalThis);
