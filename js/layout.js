(function (root) {
  "use strict";

  // Flick order: [center, up, left, right, down]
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

  const DIRECTIONS = ["center", "up", "left", "right", "down"];

  const HALANT = "\u094D";
  const NUQTA = "\u093C";

  // kind: "vowel" | "sign" | "nuqta"
  const VOWEL_KEYS = [
    { label: "अ", kind: "vowel", matra: "" },
    { label: "आ", kind: "vowel", matra: "ा" },
    { label: "इ", kind: "vowel", matra: "ि" },
    { label: "ई", kind: "vowel", matra: "ी" },
    { label: "उ", kind: "vowel", matra: "ु" },

    { label: "ऊ", kind: "vowel", matra: "ू" },
    { label: "ऋ", kind: "vowel", matra: "ृ" },
    { label: "ॠ", kind: "vowel", matra: "ॄ" },
    { label: "ऌ", kind: "vowel", matra: "ॢ" },
    { label: "ॡ", kind: "vowel", matra: "ॣ" },

    { label: "ए", kind: "vowel", matra: "े" },
    { label: "ऐ", kind: "vowel", matra: "ै" },
    { label: "ओ", kind: "vowel", matra: "ो" },
    { label: "औ", kind: "vowel", matra: "ौ" },
    { label: "ऍ", kind: "vowel", matra: "ॅ" },

    { label: "\u25CC" + NUQTA, kind: "nuqta", sign: NUQTA },
    { label: "\u25CCं", kind: "sign", sign: "ं" },
    { label: "ऑ", kind: "vowel", matra: "ॉ" },
    { label: "\u25CCँ", kind: "sign", sign: "ँ" },
    { label: "\u25CCः", kind: "sign", sign: "ः" },
  ];

  const layout = { CONSONANT_KEYS, DIRECTIONS, VOWEL_KEYS, HALANT, NUQTA };

  if (typeof module !== "undefined" && module.exports) module.exports = layout;
  else root.HKLayout = layout;
})(typeof window !== "undefined" ? window : globalThis);
