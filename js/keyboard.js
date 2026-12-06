(function () {
  "use strict";

  const { CONSONANT_KEYS, DIRECTIONS, VOWEL_KEYS } = window.HKLayout;
  const E = window.HKEngine;

  const POPUP_MARGIN = 4;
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
      [E.LAYER.MATRA]: "Swipe a vowel · tap अ = “a” · → = halant (्) · space = end word",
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
        btn.textContent = key.options[0].label;
        attachFlick(
          btn,
          () => key.options.map((o) => ({ text: o.label, disabled: optionBlocked(o) })),
          (i) => dispatch(E.vowel, key.options[i])
        );
        return btn;
      })
    );
  }

  function optionBlocked(option) {
    return (
      option.kind === "nuqta" &&
      (state.layer === E.LAYER.INDEPENDENT || Array.from(state.pending).length !== 1)
    );
  }

  // ---------- Flick gesture ----------

  function showFlick(btn, cells) {
    const keyRect = btn.getBoundingClientRect();
    const phoneRect = els.phone.getBoundingClientRect();
    const cell = Math.min(keyRect.width, keyRect.height) * 0.9;
    const size = cell * 3;
    const clamp = (value, max) => Math.max(POPUP_MARGIN, Math.min(value, max - size - POPUP_MARGIN));
    const left = keyRect.left - phoneRect.left + keyRect.width / 2 - cell * 1.5;
    const top = keyRect.top - phoneRect.top + keyRect.height / 2 - cell * 1.5;
    els.flick.style.setProperty("--cell", `${cell}px`);
    els.flick.style.fontSize = `${Math.round(cell * 0.4)}px`;
    els.flick.style.left = `${clamp(left, phoneRect.width)}px`;
    els.flick.style.top = `${clamp(top, phoneRect.height)}px`;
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

  // The popup is drawn on top of the keys around the one being pressed, and it
  // lets events through. Tracking the gesture on the window, and choosing the
  // popup cell nearest the pointer, means the letter that is highlighted is the
  // letter that gets typed, instead of the key sitting underneath the popup.
  let gesture = null;
  let swallowClick = false;

  function cellAt(x, y) {
    let best = "center";
    let bestDist = Infinity;
    for (const cell of els.flick.children) {
      const r = cell.getBoundingClientRect();
      const dist = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (dist < bestDist) {
        bestDist = dist;
        best = cell.dataset.dir;
      }
    }
    return best;
  }

  function attachFlick(btn, getCells, onCommit) {
    btn.dataset.flick = "";
    btn.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      gesture = { btn, onCommit, pointerId: e.pointerId, dir: "center" };
      btn.classList.add("pressed");
      showFlick(btn, getCells());
      highlightFlick("center");
    });
  }

  function trackTo(x, y) {
    if (!gesture || x == null) return;
    const dir = cellAt(x, y);
    if (dir !== gesture.dir) {
      gesture.dir = dir;
      highlightFlick(dir);
    }
  }

  function endGesture(commit, x, y) {
    if (!gesture) return;
    trackTo(x, y);
    const { btn, onCommit, dir } = gesture;
    gesture = null;
    btn.classList.remove("pressed");
    hideFlick();
    // The browser may still fire a click on whatever is under the pointer.
    // Swallow clicks from this release only; a later tap must go through.
    swallowClick = true;
    setTimeout(() => {
      swallowClick = false;
    }, 0);
    if (commit && dir) onCommit(DIRECTIONS.indexOf(dir));
  }

  const pointOf = (e) => {
    const t = e.changedTouches ? e.changedTouches[0] : e;
    return t && t.clientX != null ? [t.clientX, t.clientY] : [];
  };
  const mine = (e) => gesture && e.pointerId === gesture.pointerId;

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (!gesture || e.pointerId === gesture.pointerId) return;
      // The release of the swipe never arrived, and this press landed on the
      // key underneath the popup. Finish the swipe and drop the press.
      endGesture(true, e.clientX, e.clientY);
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!mine(e)) return;
      if (e.pointerType === "mouse" && e.buttons === 0) endGesture(true, e.clientX, e.clientY);
      else trackTo(e.clientX, e.clientY);
    },
    true
  );
  window.addEventListener("touchmove", (e) => gesture && trackTo(...pointOf(e)), { capture: true, passive: true });
  window.addEventListener(
    "pointerup",
    (e) => {
      if (!mine(e)) return;
      e.preventDefault();
      e.stopPropagation();
      endGesture(true, e.clientX, e.clientY);
    },
    true
  );
  window.addEventListener("mouseup", (e) => gesture && endGesture(true, e.clientX, e.clientY), true);
  window.addEventListener("touchend", (e) => gesture && endGesture(true, ...pointOf(e)), true);
  window.addEventListener("pointercancel", (e) => mine(e) && endGesture(false), true);
  window.addEventListener("blur", () => endGesture(false));
  window.addEventListener(
    "click",
    (e) => {
      if (!swallowClick) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
  document.getElementById("keyboard").addEventListener("dragstart", (e) => e.preventDefault());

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
