(function () {
  "use strict";

  const { DIRECTIONS, PAGE_KEYS, vowelById } = window.HKLayout;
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
    globe: document.getElementById("globe"),
    switchKey: document.getElementById("switch"),
    backspace: document.getElementById("backspace"),
    enter: document.getElementById("enter"),
    space: document.getElementById("space"),
    clear: document.getElementById("clear"),
    corner: document.querySelector(".corner"),
  };

  let state = E.createState();
  let renderedPage = null;

  function dispatch(fn, ...args) {
    state = fn(state, ...args);
    render();
  }

  // ---------- Rendering ----------

  function render() {
    renderOutput();
    renderMode();
    if (renderedPage !== state.page) {
      renderedPage = state.page;
      renderPage();
    }
    els.arrow.classList.toggle("highlight", state.open);
    const waiting = state.open;
    for (const btn of els.center.querySelectorAll(".consonant")) {
      btn.classList.toggle("waiting", waiting);
    }
    els.undo.disabled = state.history.length === 0;
    const next = { hindi: ["ABC", "latin"], latin: ["123", "numbers"], numbers: ["क", "hindi"] }[state.page];
    els.switchKey.textContent = next[0];
    els.switchKey.dataset.page = next[1];
    els.switchKey.title = "Switch to " + next[0];
    els.corner.textContent = { hindi: "HI", latin: "ABC", numbers: "123" }[state.page];
    const shift = document.querySelector('#center [data-key="shift"]');
    if (shift) shift.classList.toggle("highlight", state.caps);
  }

  function renderOutput() {
    els.output.textContent = "";
    els.output.append(document.createTextNode(state.text));
    if (state.open && state.text) {
      const chars = Array.from(state.text);
      let tail = chars.pop();
      if (tail === "\u093C" && chars.length) tail = chars.pop() + tail;
      els.output.textContent = chars.join("");
      const span = document.createElement("span");
      span.className = "pending";
      span.textContent = tail;
      els.output.append(span);
    }
    const caret = document.createElement("span");
    caret.className = "caret";
    els.output.append(caret);
  }

  function renderMode() {
    const page = { hindi: "Hindi", latin: "Latin", numbers: "Numbers" }[state.page];
    const pending = state.open ? " · add a vowel, or ◌् to remove the a" : "";
    els.mode.textContent = window.HKLotus && window.HKLotus.visible ? "Lotus" : page + pending;
  }

  function cased(letter) {
    return state.caps ? letter.toUpperCase() : letter.toLowerCase();
  }

  function renderPage() {
    els.center.className = "center page";
    els.center.replaceChildren(
      ...PAGE_KEYS[state.page].map((key) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "key";
        btn.dataset.key = key.id;
        if (key.type === "consonant") btn.classList.add("consonant");
        if (key.type === "punct" || key.type === "latin" || key.type === "page") btn.classList.add("compact");
        btn.textContent = key.label;
        wire(btn, key);
        return btn;
      })
    );
  }

  function wire(btn, key) {
    if (key.type === "noop") return;
    if (key.type === "page") {
      btn.addEventListener("click", () => dispatch(E.page, key.page));
      return;
    }
    if (key.type === "shift") {
      btn.addEventListener("click", () => dispatch(E.shift));
      return;
    }
    if (key.type === "vowel") {
      const vowelKey = vowelById[key.vowel];
      attachFlick(
        btn,
        () => vowelKey.options.map((o) => ({ text: o.label, disabled: optionBlocked(o) })),
        (i) => dispatch(E.vowel, vowelKey.options[i])
      );
      return;
    }
    const textAt = (i) => (key.type === "latin" ? cased(key.flicks[i]) : key.flicks[i]);
    attachFlick(
      btn,
      () => key.flicks.map((text, i) => ({ text: textAt(i), disabled: false })),
      (i) => {
        const text = textAt(i);
        if (key.type === "punct") dispatch(E.punct, text);
        else if (key.type === "consonant") dispatch(E.consonant, text);
        else dispatch(E.insert, text);
      }
    );
  }

  function optionBlocked(option) {
    if (option.kind !== "nuqta") return false;
    if (!state.open) return true;
    const chars = Array.from(state.text);
    const last = chars[chars.length - 1];
    return last === "\u093C" || state.text.endsWith("क्ष") || state.text.endsWith("ज्ञ");
  }

  // ---------- Flick gesture ----------

  function showFlick(btn, cells) {
    const keyRect = btn.getBoundingClientRect();
    const phoneRect = els.phone.getBoundingClientRect();
    const cx = keyRect.left + keyRect.width / 2 - phoneRect.left;
    const cy = keyRect.top + keyRect.height / 2 - phoneRect.top;
    const room = Math.min(cx, phoneRect.width - cx, cy, phoneRect.height - cy) - POPUP_MARGIN;
    const ideal = Math.min(keyRect.width, keyRect.height) * 0.92;
    // Shrink before sliding, so a corner key's five choices stay centered on it.
    const cell = Math.min(ideal, Math.max(room / 1.5, 0));
    const size = cell * 3;
    const clamp = (value, max) => Math.max(POPUP_MARGIN, Math.min(value, max - size - POPUP_MARGIN));
    els.flick.style.setProperty("--cell", `${cell}px`);
    els.flick.style.fontSize = `${Math.max(13, Math.round(cell * 0.42))}px`;
    els.flick.style.left = `${clamp(cx - cell * 1.5, phoneRect.width)}px`;
    els.flick.style.top = `${clamp(cy - cell * 1.5, phoneRect.height)}px`;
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
  const lotus = window.HKLotus;
  const board = document.querySelector(".board");
  document.getElementById("lotus-host").append(lotus.root);
  lotus.onChange((next) => {
    state = next;
    render();
  });

  function showLotus(on) {
    board.hidden = !on ? false : true;
    if (on) {
      lotus.setState(state);
      lotus.show();
      els.mode.textContent = "Lotus";
    } else {
      lotus.hide();
      render();
    }
  }

  // The globe switches between the swipe keyboard and the lotus keyboard.
  // Pages inside the swipe keyboard still change with its own ABC key.
  els.globe.addEventListener("click", () => showLotus(!lotus.visible));
  els.switchKey.addEventListener("click", () => dispatch(E.page, els.switchKey.dataset.page));
  els.backspace.addEventListener("click", () => dispatch(E.backspace));
  els.enter.addEventListener("click", () => dispatch(E.enter));
  els.space.addEventListener("click", () => dispatch(E.space));
  els.clear.addEventListener("click", () => {
    state = E.createState();
    lotus.setState(state);
    render();
  });

  render();
})();
