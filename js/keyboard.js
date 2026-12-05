(function () {
  "use strict";

  const { CONSONANT_KEYS, DIRECTIONS, VOWEL_KEYS } = window.HKLayout;
  const E = window.HKEngine;

  const FLICK_THRESHOLD = 20;
  const FLICK_CELL_CLASS = { center: "mid", up: "up", left: "left", right: "right", down: "down" };

  const els = {
    phone: document.querySelector(".phone"),
    output: document.getElementById("output"),
    mode: document.getElementById("mode"),
    center: document.getElementById("center"),
    flick: document.getElementById("flick"),
    arrow: document.getElementById("arrow"),
    undo: document.getElementById("undo"),
    backspace: document.getElementById("backspace"),
    space: document.getElementById("space"),
    clear: document.getElementById("clear"),
  };

  let state = E.createState();
  let renderedLayer = null;

  function dispatch(fn, ...args) {
    state = fn(state, ...args);
    render();
  }

  // ---------- Rendering ----------

  function render() {
    renderOutput();
    renderMode();
    if (renderedLayer !== state.layer) {
      renderedLayer = state.layer;
      if (state.layer === E.LAYER.CONSONANTS) renderConsonants();
      else renderVowels();
    } else if (state.layer !== E.LAYER.CONSONANTS) {
      updateVowelPreviews();
    }
    els.arrow.classList.toggle("highlight", state.layer !== E.LAYER.CONSONANTS);
    els.undo.disabled = state.history.length === 0;
  }

  function renderOutput() {
    els.output.textContent = "";
    els.output.append(document.createTextNode(state.text));
    if (state.pending) {
      const span = document.createElement("span");
      span.className = "pending";
      span.textContent = state.pending;
      els.output.append(span);
    }
    const caret = document.createElement("span");
    caret.className = "caret";
    els.output.append(caret);
  }

  function renderMode() {
    const messages = {
      [E.LAYER.CONSONANTS]: "Tap or flick a consonant · अ for standalone vowels",
      [E.LAYER.MATRA]: `Vowel for “${state.pending}” · अ = “a” · → = halant (्) · space = end word`,
      [E.LAYER.INDEPENDENT]: "Standalone vowel · → to cancel",
    };
    els.mode.textContent = messages[state.layer];
  }

  function renderConsonants() {
    els.center.className = "center consonants";
    els.center.replaceChildren(
      ...CONSONANT_KEYS.map((key) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "key";
        if (key.type === "punct") btn.classList.add("punct");
        btn.textContent = key.label || key.flicks[0];
        if (key.type === "vowels") {
          btn.addEventListener("click", () => dispatch(E.openVowels));
        } else {
          attachFlick(btn, key);
        }
        return btn;
      })
    );
  }

  function renderVowels() {
    els.center.className = "center vowels";
    els.center.replaceChildren(
      ...VOWEL_KEYS.map((key) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "key";
        const label = document.createElement("span");
        label.textContent = key.label;
        const preview = document.createElement("span");
        preview.className = "preview";
        btn.append(label, preview);
        btn.addEventListener("click", () => dispatch(E.vowel, key));
        btn._vowelKey = key;
        return btn;
      })
    );
    updateVowelPreviews();
  }

  function previewFor(key) {
    if (state.layer !== E.LAYER.MATRA) return "";
    if (key.kind === "nuqta") return state.pending + key.sign;
    if (key.kind === "sign") return state.pending + key.sign;
    return state.pending + key.matra;
  }

  function updateVowelPreviews() {
    for (const btn of els.center.children) {
      const key = btn._vowelKey;
      if (!key) continue;
      btn.querySelector(".preview").textContent = previewFor(key);
      const nuqtaBlocked =
        key.kind === "nuqta" &&
        (state.layer === E.LAYER.INDEPENDENT || Array.from(state.pending).length !== 1);
      btn.disabled = nuqtaBlocked;
    }
  }

  // ---------- Flick gesture ----------

  function directionFor(dx, dy) {
    if (Math.hypot(dx, dy) < FLICK_THRESHOLD) return "center";
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
    return dy > 0 ? "down" : "up";
  }

  function showFlick(btn, key) {
    const keyRect = btn.getBoundingClientRect();
    const phoneRect = els.phone.getBoundingClientRect();
    const cell = Math.min(keyRect.width, keyRect.height) * 0.9;
    els.flick.style.setProperty("--cell", `${cell}px`);
    els.flick.style.left = `${keyRect.left - phoneRect.left + keyRect.width / 2 - cell * 1.5}px`;
    els.flick.style.top = `${keyRect.top - phoneRect.top + keyRect.height / 2 - cell * 1.5}px`;
    els.flick.replaceChildren(
      ...DIRECTIONS.map((dir, i) => {
        const div = document.createElement("div");
        div.className = `cell ${FLICK_CELL_CLASS[dir]}`;
        div.dataset.dir = dir;
        div.textContent = key.flicks[i];
        return div;
      })
    );
    els.flick.hidden = false;
  }

  function highlightFlick(dir) {
    for (const cell of els.flick.children) {
      cell.classList.toggle("active", cell.dataset.dir === dir);
    }
  }

  function hideFlick() {
    els.flick.hidden = true;
  }

  function attachFlick(btn, key) {
    let start = null;
    let dir = "center";

    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY };
      dir = "center";
      btn.classList.add("pressed");
      showFlick(btn, key);
      highlightFlick(dir);
    });

    btn.addEventListener("pointermove", (e) => {
      if (!start) return;
      const nextDir = directionFor(e.clientX - start.x, e.clientY - start.y);
      if (nextDir !== dir) {
        dir = nextDir;
        highlightFlick(dir);
      }
    });

    const finish = (commit) => {
      if (!start) return;
      start = null;
      btn.classList.remove("pressed");
      hideFlick();
      if (!commit) return;
      const letter = key.flicks[DIRECTIONS.indexOf(dir)];
      if (key.type === "punct") dispatch(E.punct, letter);
      else dispatch(E.consonant, letter);
    };

    btn.addEventListener("pointerup", () => finish(true));
    btn.addEventListener("pointercancel", () => finish(false));
  }

  // ---------- Function keys ----------

  els.arrow.addEventListener("click", () => dispatch(E.arrow));
  els.undo.addEventListener("click", () => dispatch(E.undo));
  els.backspace.addEventListener("click", () => dispatch(E.backspace));
  els.space.addEventListener("click", () => dispatch(E.space));
  els.clear.addEventListener("click", () => {
    state = E.createState();
    render();
  });

  render();
})();
