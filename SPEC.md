# Hindi Devanagari Flick Keyboard — Specification

Status: Draft v1 · Prototype: plain HTML + CSS + JavaScript (`index.html`)

## 1. Summary

A mobile keyboard for typing Hindi in Devanagari with very few keys. It works one syllable at a time:

1. **Choose a consonant** on a 3×3 grid using Japanese-style **flick** (tap = center letter, swipe = one of four neighbours).
2. The **vowel keyboard opens immediately** (4×5 grid, tapped like an English keyboard). Tapping a vowel attaches its **matra** to the consonant (`क` + `ए` → `के`).
3. You can **skip** the vowel with the corner arrow, which joins the consonant to the next one with a halant (`स` → `स्`).

The inherent "a" sound is **never** added for you. You type it by tapping **अ**.

## 2. Goals and non-goals

**Goals**
- Type any common Hindi word with 9 consonant-layer keys and 20 vowel keys.
- Make syllables explicit, so the output is predictable and conjuncts are easy.
- Big keys that work well with one thumb.

**Non-goals (v1)**
- Shipping as a real iOS Custom Keyboard or Android IME.
- Word prediction, autocorrect, or a dictionary.
- Transliteration from Latin letters.
- Full number and symbol layers (only one punctuation key).

## 3. Layout

Both layers share the same frame (taken from the mockup):

| Area | Contents |
|------|----------|
| Left column | Arrow (skip / cancel), Undo, Emoji |
| Center | Consonant grid (3×3) **or** vowel grid (4×5) |
| Right column | Backspace (top), tall Space key (bottom) |
| Footer | Globe (switch keyboard), Mic (voice) |

Emoji, Globe and Mic are placeholders in the prototype.

### 3.1 Consonant layer (3×3)

```
 क   च   ट
 त   प   य
 अ   श   ?!।,
```

Seven consonant keys, one **अ** key (standalone vowels), and one punctuation key.

### 3.2 Consonant flick map

Tap gives the center letter. Press and slide past a small distance (about 20 px) to pick a direction. While the finger is down, a cross-shaped popup shows all five options and highlights the current one. Releasing commits it.

| Key | Center (tap) | Up | Left | Right | Down |
|-----|--------------|----|------|-------|------|
| क | क | ख | ग | घ | ङ |
| च | च | छ | ज | झ | ञ |
| ट | ट | ठ | ड | ढ | ण |
| त | त | थ | द | ध | न |
| प | प | फ | ब | भ | म |
| य | य | र | ल | व | ह |
| श | श | ष | स | क्ष | ज्ञ |

The seven keys cover all 33 consonants plus `क्ष` and `ज्ञ`. Nuqta letters (क़ ख़ ग़ ज़ ड़ ढ़ फ़) are made with the nuqta key on the vowel layer.

### 3.3 Punctuation key

| Tap | Up | Left | Right | Down |
|-----|----|------|-------|------|
| `।` (danda) | `?` | `!` | `,` | `.` |

### 3.4 Vowel layer (4×5)

```
 अ   आ   इ   ई   उ
 ऊ   ऋ   ॠ   ऌ   ॡ
 ए   ऐ   ओ   औ   ऍ
 ़    ं    ऑ   ँ    ः
```

Row 4 has the nuqta (`़`), anusvara (`ं`), candra o (`ऑ`), candrabindu (`ँ`) and visarga (`ः`).

The keys always show the independent vowel letters. In matra mode, a small preview under each key shows the result with the pending consonant (for example `के`).

## 4. Input model

### 4.1 State

| Field | Meaning |
|-------|---------|
| `text` | Committed text |
| `pending` | Consonant picked but not committed yet (or empty) |
| `layer` | `consonants`, `vowels-matra` or `vowels-independent` |

The pending consonant shows at the end of the text field, underlined, so the user can see it.

### 4.2 State machine

```mermaid
stateDiagram-v2
  [*] --> Consonants
  Consonants --> VowelsMatra: flickOrTapConsonant
  Consonants --> VowelsIndep: tapAKey
  VowelsMatra --> Consonants: tapMatraOrDiacritic
  VowelsMatra --> Consonants: tapA_bareConsonant
  VowelsMatra --> Consonants: arrowSkip_addHalant
  VowelsMatra --> Consonants: space_bareConsonantPlusSpace
  VowelsMatra --> VowelsMatra: nuqta
  VowelsIndep --> Consonants: tapIndependentVowel
  VowelsIndep --> Consonants: arrowCancel
```

### 4.3 Matra mode (a consonant is pending)

| Key | Result with pending `क` | Notes |
|-----|------------------------|-------|
| अ | `क` | Bare consonant: the explicit "a" sound |
| आ इ ई उ ऊ | `का कि की कु कू` | ा ि ी ु ू |
| ऋ ॠ ऌ ॡ | `कृ कॄ कॢ कॣ` | ृ ॄ ॢ ॣ |
| ए ऐ ओ औ | `के कै को कौ` | े ै ो ौ |
| ऍ ऑ | `कॅ कॉ` | ॅ ॉ |
| ं ँ ः | `कं कँ कः` | Bare consonant plus the sign |
| ़ (nuqta) | `क़` (still pending) | Stays on the vowel layer so a vowel can follow (`ज़्या`, `फ़ि`). Nuqta does nothing if already added. |

After any key except nuqta, the syllable is committed and the consonant layer comes back.

### 4.4 Skip, space and backspace

| Action | While a consonant is pending | With nothing pending |
|--------|------------------------------|----------------------|
| **Arrow** (top-left) | Commit consonant + halant `्` (U+094D) → consonant layer | In independent-vowel mode: cancel back to consonants. Otherwise nothing happens |
| **Space** | Commit **bare** consonant, then a space | Insert a space |
| **Backspace** | Drop the pending consonant → consonant layer | Delete the last character (Unicode code point), so a matra is removed before its consonant |
| **Undo** | Go back to the state before the last action | Same |

The arrow is the only way to get a halant in the middle of a word. Space is how a word ends on a bare consonant.

### 4.5 Standalone vowels

Tap **अ** on the consonant layer. The vowel layer opens in **independent mode** and inserts the letter as shown (`अ आ इ ई …`). In this mode, `ं ँ ः` are appended to the text (`अं`, `आँ`), and nuqta is disabled. After one vowel, the consonant layer comes back.

## 5. Worked examples

**नमस्ते ("namaste")**

| Step | Input | Text |
|------|-------|------|
| 1 | flick त→down (`न`), tap अ | न |
| 2 | flick प→down (`म`), tap अ | नम |
| 3 | flick श→left (`स`), arrow | नमस् |
| 4 | tap त, tap ए | नमस्ते |

**Skipping everything ("nmste")** — the inherent "a" is not added:
`न`+arrow, `म`+arrow, `स`+arrow, `त`+ए → **न्म्स्ते**

**सेब ("seb", apple)**
`स`+ए → `से` · flick प→left (`ब`) · space → **सेब** followed by a space.

## 6. Acceptance scenarios

| # | Input | Expected text |
|---|-------|---------------|
| A1 | न+अ, म+अ, स+arrow, त+ए | `नमस्ते` |
| A2 | न+arrow, म+arrow, स+arrow, त+ए | `न्म्स्ते` |
| A3 | स+ए, ब, space | `सेब ` |
| A4 | क+आ | `का` |
| A5 | क+इ | `कि` |
| A6 | अ key, ई | `ई` |
| A7 | क, backspace | `` (empty), consonant layer shown |
| A8 | ज, nuqta, आ | `ज़ा` |
| A9 | ह+इ, न+arrow, द+ई | `हिन्दी` |
| A10 | अ key, arrow | `` (empty), consonant layer shown |

## 7. Prototype

Plain HTML, CSS and JavaScript. No build step: open `index.html` in a browser (use the browser's mobile device mode for touch).

| File | Purpose |
|------|---------|
| `index.html` | Page, text field, keyboard frame |
| `css/styles.css` | Mockup-like look: white keys, gray frame |
| `js/layout.js` | Flick groups, vowel keys, matra map |
| `js/engine.js` | Pure state logic (no DOM). Used by the page and the tests |
| `js/keyboard.js` | Rendering, flick gesture handling, wiring |
| `tests/engine.test.js` | Runs the acceptance scenarios with `node --test tests/engine.test.js` |
| `canvas/hindi-flick-keyboard.canvas.tsx` | Interactive Cursor canvas version with self-playing examples |

## 8. Open questions for later

- Should long-press on a consonant key open a menu with the less common letters (nuqta forms, `ळ`, `ड़`, `ढ़`)?
- Should the vowel layer show only the common Hindi vowels and move `ॠ ऌ ॡ` to a long-press?
- Should a gap in typing auto-commit a pending consonant?
