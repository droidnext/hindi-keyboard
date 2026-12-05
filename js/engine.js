(function (root) {
  "use strict";

  const layout =
    typeof module !== "undefined" && module.exports ? require("./layout.js") : root.HKLayout;
  const { HALANT, NUQTA } = layout;

  const LAYER = {
    CONSONANTS: "consonants",
    MATRA: "vowels-matra",
    INDEPENDENT: "vowels-independent",
  };

  function createState() {
    return { text: "", pending: "", layer: LAYER.CONSONANTS, history: [] };
  }

  function snapshot(state) {
    return { text: state.text, pending: state.pending, layer: state.layer };
  }

  function next(state, changes) {
    const updated = { ...snapshot(state), ...changes };
    if (
      updated.text === state.text &&
      updated.pending === state.pending &&
      updated.layer === state.layer
    ) {
      return state;
    }
    return { ...updated, history: [...state.history, snapshot(state)] };
  }

  function commit(state, appended) {
    return next(state, { text: state.text + appended, pending: "", layer: LAYER.CONSONANTS });
  }

  function consonant(state, letter) {
    if (state.layer !== LAYER.CONSONANTS) return state;
    return next(state, { pending: letter, layer: LAYER.MATRA });
  }

  function openVowels(state) {
    if (state.layer !== LAYER.CONSONANTS) return state;
    return next(state, { layer: LAYER.INDEPENDENT });
  }

  function punct(state, mark) {
    if (state.layer !== LAYER.CONSONANTS) return state;
    return commit(state, mark);
  }

  function canTakeNuqta(pending) {
    return Array.from(pending).length === 1;
  }

  function vowel(state, key) {
    if (state.layer === LAYER.MATRA) {
      if (key.kind === "nuqta") {
        if (!canTakeNuqta(state.pending)) return state;
        return next(state, { pending: state.pending + NUQTA });
      }
      if (key.kind === "sign") return commit(state, state.pending + key.sign);
      return commit(state, state.pending + key.matra);
    }
    if (state.layer === LAYER.INDEPENDENT) {
      if (key.kind === "nuqta") return state;
      if (key.kind === "sign") return commit(state, key.sign);
      return commit(state, key.label);
    }
    return state;
  }

  function arrow(state) {
    if (state.layer === LAYER.MATRA) return commit(state, state.pending + HALANT);
    if (state.layer === LAYER.INDEPENDENT) return next(state, { layer: LAYER.CONSONANTS });
    return state;
  }

  function space(state) {
    return commit(state, state.pending + " ");
  }

  function backspace(state) {
    if (state.pending || state.layer !== LAYER.CONSONANTS) {
      return next(state, { pending: "", layer: LAYER.CONSONANTS });
    }
    const chars = Array.from(state.text);
    chars.pop();
    return next(state, { text: chars.join("") });
  }

  function undo(state) {
    if (state.history.length === 0) return state;
    const history = state.history.slice(0, -1);
    return { ...state.history[state.history.length - 1], history };
  }

  const engine = {
    LAYER,
    createState,
    consonant,
    openVowels,
    punct,
    vowel,
    arrow,
    space,
    backspace,
    undo,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = engine;
  else root.HKEngine = engine;
})(typeof window !== "undefined" ? window : globalThis);
