const assert = require("node:assert/strict");
const test = require("node:test");
const E = require("../js/engine.js");
const { VOWEL_KEYS } = require("../js/layout.js");

const V = Object.fromEntries(
  VOWEL_KEYS.flatMap((k) => k.options).map((o) => [o.kind === "vowel" ? o.label : o.sign, o])
);

function run(steps) {
  let s = E.createState();
  for (const step of steps) {
    if (step === "ARROW") s = E.arrow(s);
    else if (step === "SPACE") s = E.space(s);
    else if (step === "ENTER") s = E.enter(s);
    else if (step === "BACK") s = E.backspace(s);
    else if (step === "UNDO") s = E.undo(s);
    else if (step.startsWith("v:")) s = E.vowel(s, V[step.slice(2)]);
    else s = E.consonant(s, step);
  }
  return s;
}

test("A1 namaste", () => {
  assert.equal(run(["न", "v:अ", "म", "v:अ", "स", "ARROW", "त", "v:ए"]).text, "नमस्ते");
});

test("A2 skipping everything gives nmste", () => {
  assert.equal(run(["न", "ARROW", "म", "ARROW", "स", "ARROW", "त", "v:ए"]).text, "न्म्स्ते");
});

test("A3 seb ends on a bare consonant with space", () => {
  assert.equal(run(["स", "v:ए", "ब", "SPACE"]).text, "सेब ");
});

test("enter commits a bare consonant and a new line", () => {
  assert.equal(run(["स", "v:ए", "ब", "ENTER"]).text, "सेब\n");
});

test("A4/A5 matras", () => {
  assert.equal(run(["क", "v:आ"]).text, "का");
  assert.equal(run(["क", "v:इ"]).text, "कि");
});

test("A6 standalone vowel", () => {
  const s = run(["v:ई"]);
  assert.equal(s.text, "ई");
  assert.equal(s.page, "hindi");
});

test("A7 backspace drops pending consonant", () => {
  const s = run(["क", "BACK"]);
  assert.equal(s.text, "");
  assert.equal(s.pending, "");
  assert.equal(s.page, "hindi");
});

test("A8 nuqta then vowel", () => {
  assert.equal(run(["ज", "v:\u093C", "v:आ"]).text, "ज़ा");
});

test("A9 hindi", () => {
  assert.equal(run(["ह", "v:इ", "न", "ARROW", "द", "v:ई"]).text, "हिन्दी");
});

test("A10 arrow does nothing without a consonant", () => {
  const s = run(["ARROW"]);
  assert.equal(s.text, "");
  assert.equal(s.page, "hindi");
});

test("signs: anusvara on consonant and after standalone vowel", () => {
  assert.equal(run(["क", "v:ं"]).text, "कं");
  assert.equal(run(["v:अ", "v:ं"]).text, "अं");
});

test("backspace removes matra before consonant", () => {
  assert.equal(run(["क", "v:इ", "BACK"]).text, "क");
});

test("undo restores previous state", () => {
  const s = run(["क", "v:आ", "UNDO"]);
  assert.equal(s.text, "");
  assert.equal(s.pending, "क");
  assert.equal(s.page, "hindi");
});

test("the next consonant joins the pending one with a halant", () => {
  const s = run(["न", "म"]);
  assert.equal(s.text, "न्");
  assert.equal(s.pending, "म");
  assert.equal(run(["स", "ब"]).text, "स्");
});

test("switching page keeps the pending consonant", () => {
  let s = E.consonant(E.createState(), "क");
  s = E.cycle(s);
  assert.equal(s.page, "latin");
  assert.equal(s.pending, "क");
  s = E.insert(s, "a");
  assert.equal(s.text, "कa");
  assert.equal(s.pending, "");
});

test("shift toggles case and cycles back to hindi", () => {
  let s = E.shift(E.createState());
  assert.equal(s.caps, true);
  s = E.cycle(E.cycle(E.cycle(s)));
  assert.equal(s.page, "hindi");
  assert.equal(s.caps, true);
});

test("shift flips the Latin letter just typed", () => {
  let s = E.insert(E.createState(), "a");
  s = E.shift(s);
  assert.equal(s.text, "A");
  assert.equal(s.caps, false);
  s = E.shift(s);
  assert.equal(s.text, "a");
  s = E.insert(s, "b");
  s = E.shift(s);
  assert.equal(s.text, "aB");
});

test("vowel keys follow center, left, up, right, down", () => {
  const order = (id) => VOWEL_KEYS.find((k) => k.id === id).options.map((o) => o.label);
  assert.deepEqual(order("aa"), ["आ", "इ", "ई", "उ", "ऊ"]);
  assert.deepEqual(order("ri"), ["ऋ", "ॠ", "ऌ", "ॡ", "ए"]);
  assert.deepEqual(order("ai"), ["ऐ", "ओ", "औ", "ऍ", "ऑ"]);
  assert.deepEqual(
    VOWEL_KEYS.find((k) => k.id === "a").options.map((o) => o.kind === "vowel" ? o.label : o.sign),
    ["अ", "\u093C", "ं", "ँ", "ः"]
  );
});

test("nuqta is ignored on conjuncts and repeats", () => {
  assert.equal(run(["क्ष", "v:\u093C", "v:आ"]).text, "क्षा");
  assert.equal(run(["क", "v:\u093C", "v:\u093C", "v:अ"]).text, "क़");
});
