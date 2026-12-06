(function (root) {
  "use strict";

  // Swipe order for every key: center (tap), then left, up, right, down.
  const DIRECTIONS = ["center", "left", "up", "right", "down"];
  const PAGES = ["hindi", "latin", "numbers"];

  const HALANT = "\u094D";
  const NUQTA = "\u093C";

  const vowel = (label, matra) => ({ label, kind: "vowel", matra });
  const sign = (char) => ({ label: "\u25CC" + char, kind: "sign", sign: char });

  const VOWEL_KEYS = [
    {
      id: "a",
      options: [vowel("अ", ""), { label: "\u25CC" + NUQTA, kind: "nuqta", sign: NUQTA }, sign("ं"), sign("ँ"), sign("ः")],
    },
    { id: "aa", options: [vowel("आ", "ा"), vowel("इ", "ि"), vowel("ई", "ी"), vowel("उ", "ु"), vowel("ऊ", "ू")] },
    { id: "ri", options: [vowel("ऋ", "ृ"), vowel("ॠ", "ॄ"), vowel("ऌ", "ॢ"), vowel("ॡ", "ॣ"), vowel("ए", "े")] },
    { id: "ai", options: [vowel("ऐ", "ै"), vowel("ओ", "ो"), vowel("औ", "ौ"), vowel("ऍ", "ॅ"), vowel("ऑ", "ॉ")] },
  ];

  const vowelById = Object.fromEntries(VOWEL_KEYS.map((k) => [k.id, k]));

  // span 4 = one of three columns, span 3 = one of four.
  const key = (id, type, label, extra) => ({ id, type, label, span: 4, ...extra });
  const narrow = (k) => ({ ...k, span: 3 });

  const consonant = (id, flicks) => key(id, "consonant", flicks[0], { flicks });

  // A Latin group fills five directions. Letters past the end repeat the first,
  // so a swipe on ABC still types a letter.
  const latin = (id, label, letters) =>
    key(id, "latin", label, {
      flicks: DIRECTIONS.map((_, i) => letters[Math.min(i, letters.length - 1)]),
    });

  const digit = (d, devanagari, symbol) =>
    key("d" + d, "number", d, { flicks: [d, devanagari, symbol, d, d] });

  const HINDI = [
    consonant("ka", ["क", "ख", "ग", "घ", "ङ"]),
    consonant("ca", ["च", "छ", "ज", "झ", "ञ"]),
    consonant("tta", ["ट", "ठ", "ड", "ढ", "ण"]),
    consonant("ta", ["त", "थ", "द", "ध", "न"]),
    consonant("pa", ["प", "फ", "ब", "भ", "म"]),
    consonant("ya", ["य", "र", "ल", "व", "ह"]),
    narrow(key("to-latin", "page", "ABC", { page: "latin" })),
    narrow(key("a", "vowel", "अ", { vowel: "a" })),
    narrow(consonant("sha", ["श", "ष", "स", "क्ष", "ज्ञ"])),
    narrow(key("aa", "vowel", "आ", { vowel: "aa" })),
    narrow(key("emoji", "noop", "☺")),
    narrow(key("ri", "vowel", "ऋ", { vowel: "ri" })),
    narrow(key("punct", "punct", "?!।,", { flicks: ["।", "?", "!", ",", "."] })),
    narrow(key("ai", "vowel", "ऐ", { vowel: "ai" })),
  ];

  const LATIN = [
    key("sym", "latin", "@#/&_", { flicks: ["@", "#", "/", "&", "_"] }),
    latin("abc", "ABC", ["A", "B", "C"]),
    latin("def", "DEF", ["D", "E", "F"]),
    latin("ghi", "GHI", ["G", "H", "I"]),
    latin("jkl", "JKL", ["J", "K", "L"]),
    latin("mno", "MNO", ["M", "N", "O"]),
    narrow(key("to-numbers", "page", "123", { page: "numbers" })),
    narrow(latin("pqrs", "PQRS", ["P", "Q", "R", "S"])),
    narrow(latin("tuv", "TUV", ["T", "U", "V"])),
    narrow(latin("wxyz", "WXYZ", ["W", "X", "Y", "Z"])),
    narrow(key("emoji2", "noop", "☺")),
    narrow(key("shift", "shift", "a/A")),
    narrow(key("quotes", "latin", "'\"()", { flicks: ["'", '"', "(", ")", "-"] })),
    narrow(key("punct2", "punct", "?!।,", { flicks: ["।", "?", "!", ",", "."] })),
  ];

  const NUMBERS = [
    digit("1", "१", "!"),
    digit("2", "२", "@"),
    digit("3", "३", "#"),
    digit("4", "४", "$"),
    digit("5", "५", "%"),
    digit("6", "६", "^"),
    narrow(key("to-hindi", "page", "क", { page: "hindi" })),
    narrow(digit("7", "७", "&")),
    narrow(digit("8", "८", "*")),
    narrow(digit("9", "९", "(")),
    narrow(key("emoji3", "noop", "☺")),
    narrow(key("dot", "number", ".", { flicks: [".", ",", "।", ".", "."] })),
    narrow(digit("0", "०", ")")),
    narrow(key("om", "number", "ॐ", { flicks: ["ॐ", "ॐ", "ॐ", "ॐ", "ॐ"] })),
  ];

  const PAGE_KEYS = { hindi: HINDI, latin: LATIN, numbers: NUMBERS };

  const layout = { DIRECTIONS, PAGES, PAGE_KEYS, VOWEL_KEYS, vowelById, HALANT, NUQTA };

  if (typeof module !== "undefined" && module.exports) module.exports = layout;
  else root.HKLayout = layout;
})(typeof window !== "undefined" ? window : globalThis);
