(function (root) {
  "use strict";

  // Swipe order for every key: center (tap), then left, up, right, down.
  const DIRECTIONS = ["center", "left", "up", "right", "down"];

  const CONSONANT_KEYS = [
    { id: "ka", type: "consonant", flicks: ["क", "ख", "ग", "घ", "ङ"] },
    { id: "ca", type: "consonant", flicks: ["च", "छ", "ज", "झ", "ञ"] },
    { id: "tta", type: "consonant", flicks: ["ट", "ठ", "ड", "ढ", "ण"] },
    { id: "ta", type: "consonant", flicks: ["त", "थ", "द", "ध", "न"] },
    { id: "pa", type: "consonant", flicks: ["प", "फ", "ब", "भ", "म"] },
    { id: "ya", type: "consonant", flicks: ["य", "र", "ल", "व", "ह"] },
    { id: "vowels", type: "vowels", label: "अ" },
    { id: "sha", type: "consonant", flicks: ["श", "ष", "स", "क्ष", "ज्ञ"] },
    { id: "punct", type: "punct", label: "?!।,", flicks: ["।", "?", "!", ",", "."] },
  ];

  const HALANT = "\u094D";
  const NUQTA = "\u093C";

  // kind: "vowel" | "sign" | "nuqta"
  const vowel = (label, matra) => ({ label, kind: "vowel", matra });
  const sign = (char) => ({ label: "\u25CC" + char, kind: "sign", sign: char });

  // Each key's options follow DIRECTIONS. The अ key carries the signs on its swipes.
  const VOWEL_KEYS = [
    {
      id: "a",
      options: [vowel("अ", ""), { label: "\u25CC" + NUQTA, kind: "nuqta", sign: NUQTA }, sign("ं"), sign("ँ"), sign("ः")],
    },
    { id: "aa", options: [vowel("आ", "ा"), vowel("इ", "ि"), vowel("ई", "ी"), vowel("उ", "ु"), vowel("ऊ", "ू")] },
    { id: "ri", options: [vowel("ऋ", "ृ"), vowel("ॠ", "ॄ"), vowel("ऌ", "ॢ"), vowel("ॡ", "ॣ"), vowel("ए", "े")] },
    { id: "ai", options: [vowel("ऐ", "ै"), vowel("ओ", "ो"), vowel("औ", "ौ"), vowel("ऍ", "ॅ"), vowel("ऑ", "ॉ")] },
  ];

  const layout = { CONSONANT_KEYS, DIRECTIONS, VOWEL_KEYS, HALANT, NUQTA };

  if (typeof module !== "undefined" && module.exports) module.exports = layout;
  else root.HKLayout = layout;
})(typeof window !== "undefined" ? window : globalThis);
