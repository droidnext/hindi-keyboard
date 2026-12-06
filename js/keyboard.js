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
      [E.LAYER.MATRA]: `Swipe a vowel for “${state.pending}” · tap अ = “a” · → = halant (्) · space = end word`,
      [E.LAYER.INDEPENDENT]: "Swipe a standalone vowel · → to cancel",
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
          attachFlick(
            btn,
            () => key.flicks.map((text) => ({ text, disabled: false })),
            (i) => {
              if (key.type === "punct") dispatch(E.punct, key.flicks[i]);
              else dispatch(E.consonant, key.flicks[i]);
            }
          );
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
        label.textContent = key.options[0].label;
        const preview = document.createElement("span");
        preview.className = "preview";
        btn.append(label, preview);
        attachFlick(
          btn,
          () => key.options.map((o) => ({ text: previewFor(o) || o.label, disabled: optionBlocked(o) })),
          (i) => dispatch(E.vowel, key.options[i])
        );
        btn._vowelKey = key;
        return btn;
      })
    );
    updateVowelPreviews();
  }

  function previewFor(option) {
    if (state.layer !== E.LAYER.MATRA) return "";
    return state.pending + (option.kind === "vowel" ? option.matra : option.sign);
  }

  function optionBlocked(option) {
    return (
      option.kind === "nuqta" &&
      (state.layer === E.LAYER.INDEPENDENT || Array.from(state.pending).length !== 1)
    );
  }

  function updateVowelPreviews() {
    for (const btn of els.center.children) {
      const key = btn._vowelKey;
      if (!key) continue;
      btn.querySelector(".preview").textContent = previewFor(key.options[0]);
    }
  }

  // ---------- Flick gesture ----------

  function directionFor(dx, dy) {
    if (Math.hypot(dx, dy) < FLICK_THRESHOLD) return "center";
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
    return dy > 0 ? "down" : "up";
  }

  function showFlick(btn, cells) {
    const keyRect = btn.getBoundingClientRect();
    const phoneRect = els.phone.getBoundingClientRect();
    const cell = Math.min(keyRect.width, keyRect.height, 64) * 0.9;
    els.flick.style.setProperty("--cell", `${cell}px`);
    els.flick.style.left = `${keyRect.left - phoneRect.left + keyRect.width / 2 - cell * 1.5}px`;
    els.flick.style.top = `${keyRect.top - phoneRect.top + keyRect.height / 2 - cell * 1.5}px`;
    els.flick.replaceChildren(
      ...DIRECTIONS.map((dir, i) => {
        const div = document.createElement("div");
        div.className = `cell ${FLICK_CELL_CLASS[dir]}`;
        if (cells[i].disabled) div.classList.add("disabled");
        div.dataset.dir = dir;
        div.textContent = cells[i].text;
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

  function attachFlick(btn, getCells, onCommit) {
    let start = null;
    let dir = "center";

    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY };
      dir = "center";
      btn.classList.add("pressed");
      showFlick(btn, getCells());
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
      if (commit) onCommit(DIRECTIONS.indexOf(dir));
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
