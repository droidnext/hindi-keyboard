const assert = require("node:assert/strict");
const test = require("node:test");
const E = require("../js/engine.js");
const { VOWEL_KEYS } = require("../js/layout.js");

const V = Object.fromEntries(
  VOWEL_KEYS.flatMap((k) => k.options).map((o) => [
    o.kind === "vowel" ? o.label : o.kind === "halant" ? "halant" : o.sign,
    o,
  ])
);

function run(steps) {
  let s = E.createState();
  for (const step of steps) {
    if (step === "ARROW") s = E.arrow(s);
    else if (step === "HALANT") s = E.vowel(s, V.halant);
    else if (step === "SPACE") s = E.space(s);
    else if (step === "ENTER") s = E.enter(s);
    else if (step === "BACK") s = E.backspace(s);
    else if (step === "UNDO") s = E.undo(s);
    else if (step.startsWith("v:")) s = E.vowel(s, V[step.slice(2)]);
    else s = E.consonant(s, step);
  }
  return s;
}

test("namaste uses the inherent a and the halant key for the conjunct", () => {
  assert.equal(run(["न", "म", "स", "HALANT", "त", "v:ए"]).text, "नमस्ते");
});

test("halant on every consonant removes the inherent a", () => {
  assert.equal(run(["न", "HALANT", "म", "HALANT", "स", "HALANT", "त", "v:ए"]).text, "न्म्स्ते");
});

test("seb keeps the final consonant's inherent a", () => {
  assert.equal(run(["स", "v:ए", "ब", "SPACE"]).text, "सेब ");
});

test("enter adds a new line after a consonant", () => {
  assert.equal(run(["स", "v:ए", "ब", "ENTER"]).text, "सेब\n");
});

test("matras replace the inherent a", () => {
  assert.equal(run(["क", "v:आ"]).text, "का");
  assert.equal(run(["क", "v:इ"]).text, "कि");
});

test("a consonant is written with its inherent a", () => {
  const s = run(["क"]);
  assert.equal(s.text, "क");
  assert.equal(s.open, true);
});

test("standalone vowel", () => {
  const s = run(["v:ई"]);
  assert.equal(s.text, "ई");
  assert.equal(s.page, "hindi");
});

test("halant key types standalone अ at the start", () => {
  assert.equal(run(["HALANT"]).text, "अ");
});

test("backspace deletes the consonant", () => {
  const s = run(["क", "BACK"]);
  assert.equal(s.text, "");
  assert.equal(s.open, false);
});

test("nuqta then vowel", () => {
  assert.equal(run(["ज", "v:\u093C", "v:आ"]).text, "ज़ा");
});

test("hindi", () => {
  assert.equal(run(["ह", "v:इ", "न", "HALANT", "द", "v:ई"]).text, "हिन्दी");
});

test("arrow adds a halant to the consonant just typed", () => {
  assert.equal(run(["स", "ARROW"]).text, "स्");
  assert.equal(run(["ARROW"]).text, "");
});

test("signs: anusvara on consonant and after standalone vowel", () => {
  assert.equal(run(["क", "v:ं"]).text, "कं");
  assert.equal(run(["HALANT", "v:ं"]).text, "अं");
});

test("backspace removes matra before consonant", () => {
  const s = run(["क", "v:इ", "BACK"]);
  assert.equal(s.text, "क");
  assert.equal(s.open, true);
});

test("undo restores previous state", () => {
  const s = run(["क", "v:आ", "UNDO"]);
  assert.equal(s.text, "क");
  assert.equal(s.open, true);
});

test("the next consonant keeps the inherent a", () => {
  const s = run(["न", "म"]);
  assert.equal(s.text, "नम");
  assert.equal(s.open, true);
  assert.equal(run(["स", "ब"]).text, "सब");
});

test("switching page keeps the typed consonant", () => {
  let s = E.consonant(E.createState(), "क");
  s = E.cycle(s);
  assert.equal(s.page, "latin");
  assert.equal(s.text, "क");
  s = E.insert(s, "a");
  assert.equal(s.text, "कa");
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
    VOWEL_KEYS.find((k) => k.id === "a").options.map((o) =>
      o.kind === "vowel" ? o.label : o.kind === "halant" ? "halant" : o.sign
    ),
    ["halant", "\u093C", "ं", "ँ", "ः"]
  );
});

test("nuqta is ignored on conjuncts and repeats", () => {
  assert.equal(run(["क्ष", "v:\u093C", "v:आ"]).text, "क्षा");
  assert.equal(run(["क", "v:\u093C", "v:\u093C", "v:आ"]).text, "क़ा");
});

test("a vowel after a matra is standalone", () => {
  assert.equal(run(["क", "v:आ", "v:ए"]).text, "काए");
});
