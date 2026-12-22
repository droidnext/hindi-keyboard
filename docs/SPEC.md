# Hindi Devanagari Flick Keyboard — Specification

Status: Draft v3 · Prototype: plain HTML + CSS + JavaScript (`index.html`)

The current layout is idea 1 from the latest sketch: consonants and vowels share one page, a consonant is typed with its inherent "a", and the former **अ** key is the halant **◌्**. The globe cycles to a Latin page and a numbers page. The separate vowel page described below is an earlier design.

## 1. Summary

A mobile keyboard for typing Hindi in Devanagari with very few keys. It works one syllable at a time:

1. **Choose a consonant** on a 3×3 grid using Japanese-style **flick** (tap = center letter, swipe = one of four neighbours).
2. The **vowel keyboard opens immediately**. It is a 2×2 grid of four swipe keys, used the same way as the consonant keys. Choosing a vowel attaches its **matra** to the consonant (`क` + `ए` → `के`).
3. You can **skip** the vowel with the corner arrow, which joins the consonant to the next one with a halant (`स` → `स्`).

A consonant now includes the inherent "a" sound automatically. Tap the halant key **◌्** to remove it and join the next consonant.

## 2. Goals and non-goals

**Goals**
- Type any common Hindi word with 9 consonant-layer keys and 4 vowel keys.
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
| Center | Consonant grid (3×3) **or** vowel grid (2×2) |
| Right column | Backspace (top), tall Space key (bottom) |
| Footer | Globe (switch keyboard), Mic (voice) |

Emoji, Globe and Mic are placeholders in the prototype.

![Consonant screen, vowel screen, and swipe directions for the consonant and vowel keys](images/layout-v2.png)

### 3.1 Consonant layer (3×3)

```
 क   च   ट
 त   प   य
 अ   श   ?!।,
```

Seven consonant keys, one **अ** key (standalone vowels), and one punctuation key.

### 3.2 Swipe order

Every swipe key, consonant or vowel, holds up to five letters in **alphabet order**: the **center** (tap), then **left**, then clockwise: **up**, **right**, **down**.

While the finger is down, a cross-shaped popup shows all five options. The option nearest the finger is highlighted, so the letter you are pointing at is the letter you get, even when that popup cell sits on top of another key. Releasing commits the highlighted option.

```
        up (3)
left (2)  center (1)  right (4)
        down (5)
```

### 3.3 Consonant swipe map

| Key | Center (tap) | Left | Up | Right | Down |
|-----|--------------|------|----|-------|------|
| क | क | ख | ग | घ | ङ |
| च | च | छ | ज | झ | ञ |
| ट | ट | ठ | ड | ढ | ण |
| त | त | थ | द | ध | न |
| प | प | फ | ब | भ | म |
| य | य | र | ल | व | ह |
| श | श | ष | स | क्ष | ज्ञ |

The seven keys cover all 33 consonants plus `क्ष` and `ज्ञ`. Nuqta letters (क़ ख़ ग़ ज़ ड़ ढ़ फ़) are made by swiping left on the vowel screen's अ key.

### 3.4 Punctuation key

| Tap | Left | Up | Right | Down |
|-----|------|----|-------|------|
| `।` (danda) | `?` | `!` | `,` | `.` |

### 3.5 Vowel layer (2×2)

The earlier 4×5 grid of 20 tap keys was too small to hit reliably, so the vowels now use four swipe keys with the same swipe order as the consonants:

```
 अ    आ
 ऋ    ऐ
```

| Key | Center (tap) | Left | Up | Right | Down |
|-----|--------------|------|----|-------|------|
| अ | अ ("a") | `़` nuqta | `ं` anusvara | `ँ` candrabindu | `ः` visarga |
| आ | आ | इ | ई | उ | ऊ |
| ऋ | ऋ | ॠ | ऌ | ॡ | ए |
| ऐ | ऐ | ओ | औ | ऍ | ऑ |

The **अ** key is the exception: its tap gives the "a" sound, and its swipes carry the signs instead of vowels.

The vowel screen shows **only vowels and signs**, never the pending consonant, so the two are not confused. Each key shows its center vowel, and the swipe popup shows the five vowels or signs on that key (the आ popup shows `आ इ ई उ ऊ`). The pending consonant is visible only in the text field, underlined.

Each popup cell is about the same size as the key (90% of its shorter side). Near the screen edges the popup shifts just enough to stay fully visible. Options that can't be used right now, such as nuqta on a conjunct, are greyed out in the popup.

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

| Input | Result with pending `क` | Notes |
|-------|------------------------|-------|
| Tap अ | `क` | Bare consonant: the explicit "a" sound |
| आ key: tap, left, up, right, down | `का कि की कु कू` | ा ि ी ु ू |
| ऋ key: tap, left, up, right | `कृ कॄ कॢ कॣ` | ृ ॄ ॢ ॣ |
| ऋ key: down | `के` | े |
| ऐ key: tap, left, up | `कै को कौ` | ै ो ौ |
| ऐ key: right, down | `कॅ कॉ` | ॅ ॉ |
| अ key: up, right, down | `कं कँ कः` | Bare consonant plus the sign |
| अ key: left (nuqta) | `क़` (still pending) | Stays on the vowel layer so a vowel can follow (`ज़्या`, `फ़ि`). Does nothing on a conjunct or if already added. |

After any choice except nuqta, the syllable is committed and the consonant layer comes back.

### 4.4 Skip, space and backspace

| Action | While a consonant is pending | With nothing pending |
|--------|------------------------------|----------------------|
| **Arrow** (top-left) | Commit consonant + halant `्` (U+094D) → consonant layer | In independent-vowel mode: cancel back to consonants. Otherwise nothing happens |
| **Space** | Commit **bare** consonant, then a space | Insert a space |
| **Backspace** | Drop the pending consonant → consonant layer | Delete the last character (Unicode code point), so a matra is removed before its consonant |
| **Undo** | Go back to the state before the last action | Same |

The arrow is the only way to get a halant in the middle of a word. Space is how a word ends on a bare consonant.

### 4.5 Standalone vowels

Tap **अ** on the consonant layer. The vowel layer opens in **independent mode**, and the same taps and swipes insert the standalone letters (`अ आ इ ई …`). In this mode, the अ key's sign swipes append `ं ँ ः` to the text (`अं`, `आँ`), and nuqta is disabled. After one vowel, the consonant layer comes back.

## 5. Worked examples

**नमस्ते ("namaste")**

| Step | Input | Text |
|------|-------|------|
| 1 | swipe त down (`न`), tap अ | न |
| 2 | swipe प down (`म`), tap अ | नम |
| 3 | swipe श up (`स`), arrow | नमस् |
| 4 | tap त, swipe ऋ down (`ए`) | नमस्ते |

**Skipping everything ("nmste")** — the inherent "a" is not added:
`न`+arrow, `म`+arrow, `स`+arrow, `त`+ए → **न्म्स्ते**

**सेब ("seb", apple)**
swipe श up (`स`), swipe ऋ down (`ए`) → `से` · swipe प up (`ब`) · space → **सेब** followed by a space.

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
| A8 | ज, अ swiped left (nuqta), आ | `ज़ा` |
| A9 | ह+इ, न+arrow, द+ई | `हिन्दी` |
| A10 | अ key, arrow | `` (empty), consonant layer shown |

## 7. Prototype

Plain HTML, CSS and JavaScript. No build step: open `index.html` in a browser (use the browser's mobile device mode for touch). Code structure, tests and publishing are covered in [DEVELOPMENT.md](DEVELOPMENT.md).

Paths are relative to the repository root.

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
- `ॠ ऌ ॡ` are rare in Hindi but take three of the ऋ key's swipes. Should common letters move there instead?
- Should a gap in typing auto-commit a pending consonant?
