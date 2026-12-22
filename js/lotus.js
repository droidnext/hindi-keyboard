(function () {
  "use strict";

  const E = window.HKEngine;
  const { VOWEL_KEYS, HALANT } = window.HKLayout;

  // Inner ring: every consonant, in alphabet order, grouped by varga.
  const GROUPS = [
    ["क", "ख", "ग", "घ", "ङ"],
    ["च", "छ", "ज", "झ", "ञ"],
    ["ट", "ठ", "ड", "ढ", "ण"],
    ["त", "थ", "द", "ध", "न"],
    ["प", "फ", "ब", "भ", "म"],
    ["य", "र", "ल", "व", "ह"],
    ["श", "ष", "स", "क्ष", "ज्ञ"],
  ];
  const CONSONANTS = GROUPS.flat();

  // Outer ring: vowels, then the halant and the signs.
  const OUTER = [];
  for (const key of VOWEL_KEYS) {
    for (const option of key.options) {
      if (option.kind === "vowel" && option.label !== "अ") OUTER.push({ text: option.label, kind: "vowel", option });
    }
  }
  OUTER.push({ text: "◌" + HALANT, kind: "halant" });
  for (const sign of ["ं", "ँ", "ः", "़"]) {
    OUTER.push({ text: "◌" + sign, kind: sign === "़" ? "nuqta" : "sign", sign });
  }

  const FILTERS = [
    { id: "hindi", label: "सब", chars: "अआइईउऊऋएऐओऔकखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहक्षज्ञॐ".match(/क्ष|ज्ञ|./gu) },
    { id: "upper", label: "ABC", chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("") },
    { id: "lower", label: "abc", chars: "abcdefghijklmnopqrstuvwxyz".split("") },
    { id: "symbols", label: "@#$", chars: "!@#$%^&*(){}[]\\/|<>+-=_~`'\";:,.?।॥₹".split("") },
    { id: "arabic", label: "ا ب", chars: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي".split("") },
  ];

  const TOP_CHARS = ["|", "?", "!", ",", "अ", "ॐ", "Aa", "Bb", "Cc", "Dd"];
  const NUMBER_TOP = ["!", "@", "#", "$", "%", "^", "&", "*", "(", ")", "{", "}", "[", "]", "\\", "/", "|"];

  const view = {
    mode: "lotus", // lotus, chars, numbers
    filter: "hindi",
    stroke: null,
    trail: [],
    number: null,
  };

  let state = E.createState();
  let onChange = () => {};

  const root = document.createElement("div");
  root.className = "lotus";
  root.hidden = true;

  function setState(next) {
    state = next;
    onChange(state);
    render();
  }

  function polar(cx, cy, r, angle) {
    const rad = ((angle - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  }

  function sectorPath(cx, cy, r0, r1, a0, a1) {
    const [x0, y0] = polar(cx, cy, r1, a0);
    const [x1, y1] = polar(cx, cy, r1, a1);
    const [x2, y2] = polar(cx, cy, r0, a1);
    const [x3, y3] = polar(cx, cy, r0, a0);
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
  }

  function svgEl(name, attrs) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  function button(label, className, onClick, title) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.textContent = label;
    if (title) b.title = title;
    b.addEventListener("click", onClick);
    return b;
  }

  function sideColumn(items) {
    const col = document.createElement("div");
    col.className = "lotus-side";
    for (const item of items) {
      const key = button(item.label, "lotus-key" + (item.tall ? " tall" : "") + (item.active ? " active" : ""), item.click, item.title);
      col.append(key);
    }
    return col;
  }

  function insert(ch) {
    setState(E.insert(state, ch));
  }

  function topBar(chars, expanded) {
    const bar = document.createElement("div");
    bar.className = "lotus-top";
    for (const ch of chars) bar.append(button(ch, "lotus-top-char", () => insert(ch)));
    bar.append(
      button(expanded ? "⌃" : "⌄", "lotus-top-char lotus-expand", () => {
        view.mode = expanded ? "lotus" : "chars";
        render();
      }, expanded ? "Close characters" : "Show characters")
    );
    return bar;
  }

  const INNER_R0 = 24;
  const INNER_R1 = 76;

  // Resting, each varga is one key showing its first letter. Landing on a key
  // opens that varga across the ring, so the other letters have room to be chosen.
  function drawInner(svg, groupIndex) {
    const c = 130;
    for (const el of svg.querySelectorAll(".inner-part")) el.remove();
    const parts = [];
    if (groupIndex >= 0) {
      const group = GROUPS[groupIndex];
      const span = 360 / group.length;
      const home = groupIndex * (360 / GROUPS.length);
      group.forEach((letter, li) => {
        const mid = home + li * span;
        parts.push({ letter, a0: mid - span / 2, a1: mid + span / 2, mid, group: groupIndex });
      });
    } else {
      const groupSpan = 360 / GROUPS.length;
      GROUPS.forEach((group, gi) => {
        const center = gi * groupSpan;
        parts.push({ letter: group[0], a0: center - groupSpan / 2, a1: center + groupSpan / 2, mid: center, group: gi });
      });
    }
    const layer = svgEl("g", { class: "inner-part" });
    for (const part of parts) {
      const path = svgEl("path", {
        d: sectorPath(c, c, INNER_R0, INNER_R1, part.a0, part.a1),
        class: "lotus-cell inner-part" + (groupIndex >= 0 ? " open" : ""),
        "data-kind": "consonant",
        "data-text": part.letter,
        "data-group": part.group,
      });
      layer.append(path);
      const [x, y] = polar(c, c, (INNER_R0 + INNER_R1) / 2, part.mid);
      const text = svgEl("text", {
        x,
        y,
        class: "lotus-label inner-part",
        "data-kind": "consonant",
        "data-text": part.letter,
        "data-group": part.group,
      });
      text.textContent = part.letter;
      layer.append(text);
    }
    const outer = svg.querySelector(".outer");
    if (outer) svg.insertBefore(layer, outer);
    else svg.append(layer);
    const trail = svg.querySelector("#lotus-trail");
    if (trail) svg.append(trail);
  }

  function lotusWheel() {
    const size = 260;
    const c = size / 2;
    const svg = svgEl("svg", { viewBox: `0 0 ${size} ${size}`, class: "lotus-wheel" });

    const outerR0 = 79;
    const outerR1 = 126;
    svg.append(svgEl("circle", { cx: c, cy: c, r: outerR1, class: "lotus-disk" }));
    drawInner(svg, -1);

    const ostep = 360 / OUTER.length;
    OUTER.forEach((item, i) => {
      const a0 = i * ostep - ostep / 2;
      const path = svgEl("path", {
        d: sectorPath(c, c, outerR0, outerR1, a0, a0 + ostep),
        class: "lotus-cell outer",
        "data-kind": item.kind,
        "data-text": item.text,
        "data-index": i,
      });
      svg.append(path);
      const [x, y] = polar(c, c, (outerR0 + outerR1) / 2, i * ostep);
      const text = svgEl("text", {
        x,
        y,
        class: "lotus-label",
        "data-kind": item.kind,
        "data-text": item.text,
        "data-index": i,
      });
      text.textContent = item.text;
      svg.append(text);
    });

    svg.append(svgEl("circle", { cx: c, cy: c, r: INNER_R0 - 2, class: "lotus-space", "data-kind": "space" }));
    const trail = svgEl("path", { class: "lotus-trail", d: "" });
    trail.id = "lotus-trail";
    svg.append(trail);
    return svg;
  }

  function hit(svg, clientX, clientY) {
    const el = document.elementFromPoint(clientX, clientY);
    if (!el || !svg.contains(el)) return null;
    const target = el.closest("[data-kind]");
    if (!target) return null;
    return { kind: target.dataset.kind, text: target.dataset.text, index: target.dataset.index, el: target };
  }

  function localPoint(svg, clientX, clientY) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  // Pens report real pressure. A mouse or finger stays near 0.5, so the stroke
  // width follows speed instead: a slower stroke looks heavier.
  function strokeWidth(e, point, prev) {
    let pressure = e.pressure;
    if (e.pointerType !== "pen" || !(pressure > 0)) {
      if (!prev) pressure = 0.45;
      else {
        const speed = Math.hypot(point.x - prev.x, point.y - prev.y) / Math.max(point.t - prev.t, 8);
        pressure = Math.max(0.18, Math.min(1, 1.05 - speed * 1.6));
      }
    }
    const target = 2.4 + pressure * 7.2;
    return prev ? prev.w * 0.62 + target * 0.38 : target;
  }

  function sample(svg, e) {
    const p = localPoint(svg, e.clientX, e.clientY);
    const point = { x: p.x, y: p.y, t: performance.now(), w: 0 };
    const prev = view.trail[view.trail.length - 1];
    point.w = strokeWidth(e, point, prev);
    return point;
  }

  function mark(hitInfo) {
    for (const el of root.querySelectorAll(".lotus-cell.on, .lotus-label.on")) el.classList.remove("on");
    if (!view.stroke) return;
    const chosen = [];
    if (view.stroke.inner) chosen.push({ kind: "consonant", text: view.stroke.inner });
    if (view.stroke.outer) chosen.push(view.stroke.outer);
    for (const item of chosen) {
      for (const el of root.querySelectorAll(`[data-kind="${item.kind}"][data-text="${CSS.escape(item.text || "")}"]`)) {
        el.classList.add("on");
      }
    }
  }

  function describeStroke() {
    if (!view.stroke) return "";
    return [view.stroke.inner, view.stroke.outer && view.stroke.outer.text].filter(Boolean).join(" → ");
  }

  function noteHit(hitInfo) {
    if (!hitInfo || !view.stroke) return;
    if (hitInfo.kind === "space") {
      view.stroke.endedInCenter = Boolean(view.stroke.inner || view.stroke.outer);
      return;
    }
    if (hitInfo.kind === "consonant") {
      // After the stroke has reached the outer ring, the inner letter is fixed.
      if (!view.stroke.outer) view.stroke.inner = hitInfo.text;
      return;
    }
    view.stroke.outer = hitInfo;
  }

  function commitStroke() {
    const stroke = view.stroke;
    view.stroke = null;
    if (!stroke) return;
    if (!stroke.inner && !stroke.outer) {
      if (stroke.startedInCenter) setState(E.arrow(state));
      return;
    }

    let s = state;
    if (stroke.inner) s = E.consonant(s, stroke.inner);
    const mark = stroke.outer;
    if (mark) {
      if (mark.kind === "vowel") s = E.vowel(s, OUTER[Number(mark.index)].option);
      else if (mark.kind === "halant") s = E.halant(s);
      else if (mark.kind === "nuqta") s = E.vowel(s, { kind: "nuqta", sign: "़" });
      else if (mark.kind === "sign") s = E.vowel(s, { kind: "sign", sign: mark.text.replace("◌", "") });
    }
    if (stroke.endedInCenter && (stroke.inner || stroke.outer)) s = E.arrow(s);
    setState(s);
  }

  function bindWheel(svg) {
    const stopListening = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
    };

    const onMove = (e) => {
      if (!view.stroke || e.pointerId !== view.stroke.pointerId) return;
      view.trail.push(sample(svg, e));
      const h = hit(svg, e.clientX, e.clientY);
      if (h) {
        if (h.kind === "consonant" && view.stroke.group < 0) {
          view.stroke.group = Number(h.el.dataset.group);
          drawInner(svg, view.stroke.group);
        }
        noteHit(h);
      }
      mark(h);
      drawTrail();
      updatePrediction();
    };

    const release = (commit) => {
      stopListening();
      if (!view.stroke) return;
      if (commit) commitStroke();
      else view.stroke = null;
      view.trail = [];
      drawInner(svg, -1);
      drawTrail();
      updatePrediction();
      for (const el of root.querySelectorAll(".on")) el.classList.remove("on");
    };

    const onUp = (e) => {
      if (!view.stroke || e.pointerId !== view.stroke.pointerId) return;
      release(true);
    };
    const onCancel = (e) => {
      if (!view.stroke || e.pointerId !== view.stroke.pointerId) return;
      release(false);
    };

    svg.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      try {
        svg.setPointerCapture(e.pointerId);
      } catch {
        // A synthetic event has no active pointer to capture.
      }
      view.stroke = {
        inner: "",
        outer: null,
        endedInCenter: false,
        startedInCenter: false,
        pointerId: e.pointerId,
        group: -1,
      };
      view.trail = [sample(svg, e)];
      const h = hit(svg, e.clientX, e.clientY);
      if (h) {
        view.stroke.startedInCenter = h.kind === "space";
        if (h.kind === "consonant") {
          view.stroke.group = Number(h.el.dataset.group);
          drawInner(svg, view.stroke.group);
        }
        noteHit(h);
      }
      mark(h);
      drawTrail();
      updatePrediction();
      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onUp, true);
      window.addEventListener("pointercancel", onCancel, true);
    });
  }

  function drawTrail() {
    const trail = root.querySelector("#lotus-trail");
    if (!trail) return;
    const pts = view.trail;
    if (pts.length === 0) {
      trail.setAttribute("d", "");
      return;
    }
    if (pts.length === 1) {
      const p = pts[0];
      const r = p.w / 2;
      trail.setAttribute("d", `M ${p.x - r} ${p.y} a ${r} ${r} 0 1 0 ${p.w} 0 a ${r} ${r} 0 1 0 ${-p.w} 0`);
      return;
    }
    const left = [];
    const right = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      let dx = next.x - prev.x;
      let dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const hw = pts[i].w / 2;
      left.push([pts[i].x - dy * hw, pts[i].y + dx * hw]);
      right.push([pts[i].x + dy * hw, pts[i].y - dx * hw]);
    }
    const d = [`M ${left[0][0].toFixed(1)} ${left[0][1].toFixed(1)}`];
    for (let i = 1; i < left.length; i++) d.push(`L ${left[i][0].toFixed(1)} ${left[i][1].toFixed(1)}`);
    for (let i = right.length - 1; i >= 0; i--) d.push(`L ${right[i][0].toFixed(1)} ${right[i][1].toFixed(1)}`);
    d.push("Z");
    trail.setAttribute("d", d.join(" "));
  }

  function updatePrediction() {
    const el = root.querySelector(".lotus-prediction");
    if (!el) return;
    const path = describeStroke();
    el.hidden = !path;
    el.textContent = path || "*search predictions*";
    for (const ch of el.parentElement.querySelectorAll(".lotus-top-char:not(.lotus-expand)")) {
      ch.hidden = Boolean(path);
    }
  }

  function renderLotus() {
    const bar = topBar(TOP_CHARS, false);
    const prediction = document.createElement("span");
    prediction.className = "lotus-prediction";
    prediction.textContent = "*search predictions*";
    prediction.hidden = true;
    bar.prepend(prediction);
    root.append(bar);

    const body = document.createElement("div");
    body.className = "lotus-body";
    body.append(
      sideColumn([
        { label: "→", click: () => setState(E.arrow(state)), title: "Halant", active: state.open },
        { label: "↺", click: () => setState(E.undo(state)), title: "Undo" },
        { label: "123", click: () => { view.mode = "numbers"; render(); }, title: "Numbers" },
        { label: "☺", click: () => {}, title: "Emoji" },
      ])
    );
    const wheel = lotusWheel();
    body.append(wheel);
    body.append(
      sideColumn([
        { label: "⌫", click: () => setState(E.backspace(state)), title: "Backspace" },
        { label: "enter", click: () => setState(E.enter(state)), title: "Enter" },
        { label: "space", click: () => setState(E.space(state)), title: "Space", tall: true },
      ])
    );
    root.append(body);
    bindWheel(wheel);
  }

  function renderChars() {
    const tabs = document.createElement("div");
    tabs.className = "lotus-tabs";
    for (const filter of FILTERS) {
      tabs.append(
        button(filter.label, "lotus-tab" + (view.filter === filter.id ? " active" : ""), () => {
          view.filter = filter.id;
          render();
        })
      );
    }
    tabs.append(button("⌃", "lotus-tab", () => { view.mode = "lotus"; render(); }, "Close characters"));
    root.append(tabs);

    root.append(topBar(TOP_CHARS, true));

    const grid = document.createElement("div");
    grid.className = "lotus-chars";
    const filter = FILTERS.find((f) => f.id === view.filter);
    for (const ch of filter.chars) grid.append(button(ch, "lotus-char", () => insert(ch)));
    root.append(grid);
  }

  function cycleNumber(script) {
    const now = Date.now();
    const digits = script === "hi" ? "१२३४५६७८९०" : "1234567890";
    const last = view.number;
    if (last && last.script === script && now - last.time < 1200 && state.text.endsWith(last.char)) {
      const nextDigit = digits[(digits.indexOf(last.char) + 1) % digits.length];
      let s = E.backspace(state);
      s = E.insert(s, nextDigit);
      view.number = { script, char: nextDigit, time: now };
      setState(s);
      return;
    }
    const digit = digits[0];
    view.number = { script, char: digit, time: now };
    setState(E.insert(state, digit));
  }

  function renderNumbers() {
    root.append(topBar(NUMBER_TOP, false));
    const body = document.createElement("div");
    body.className = "lotus-body";
    body.append(
      sideColumn([
        { label: "0", click: () => insert("0") },
        { label: "+", click: () => insert("+") },
        { label: "क", click: () => { view.mode = "lotus"; render(); }, title: "Hindi" },
        { label: "☺", click: () => {} },
      ])
    );

    const size = 260;
    const c = size / 2;
    const svg = svgEl("svg", { viewBox: `0 0 ${size} ${size}`, class: "lotus-wheel number-wheel" });
    const left = svgEl("path", { d: sectorPath(c, c, 22, 120, 180, 360), class: "number-half", "data-script": "ar" });
    const right = svgEl("path", { d: sectorPath(c, c, 22, 120, 0, 180), class: "number-half", "data-script": "hi" });
    svg.append(left, right);
    const l = svgEl("text", { x: c - 58, y: c, class: "number-label", "data-script": "ar" });
    l.textContent = "1";
    const r = svgEl("text", { x: c + 58, y: c, class: "number-label", "data-script": "hi" });
    r.textContent = "१";
    svg.append(l, r);
    svg.append(svgEl("circle", { cx: c, cy: c, r: 20, class: "lotus-space", "data-kind": "space" }));
    svg.addEventListener("click", (e) => {
      const target = e.target.closest("[data-script], [data-kind]");
      if (!target) return;
      if (target.dataset.kind === "space") {
        // Same role as the arrow: finish the current digit so the next tap
        // starts a new one, without inserting a space.
        view.number = null;
      } else cycleNumber(target.dataset.script);
    });
    body.append(svg);

    body.append(
      sideColumn([
        { label: "⌫", click: () => setState(E.backspace(state)) },
        { label: "enter", click: () => setState(E.enter(state)) },
        { label: "•", click: () => insert(".") },
        { label: "*", click: () => insert("*") },
      ])
    );
    root.append(body);
  }

  function render() {
    root.replaceChildren();
    if (view.mode === "chars") renderChars();
    else if (view.mode === "numbers") renderNumbers();
    else renderLotus();
  }

  window.HKLotus = {
    root,
    show() {
      root.hidden = false;
      render();
    },
    hide() {
      root.hidden = true;
    },
    setState(next) {
      state = next;
    },
    onChange(fn) {
      onChange = fn;
    },
    get visible() {
      return !root.hidden;
    },
  };
})();
