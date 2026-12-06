# Hindi Flick Keyboard

A mobile keyboard prototype for typing Hindi in Devanagari, one syllable at a time. You flick a consonant, as on a Japanese phone keyboard, and then tap its vowel.

- **Hindi page:** the consonants and the four vowel keys (अ, आ, ऋ, ऐ) are on the same page. Picking a consonant leaves it underlined. You swipe its vowel without the keyboard changing.
- **Latin and numbers:** the grey key under undo (ABC, 123, or क) jumps to the next page, and the globe cycles them too. Latin letters are grouped like a phone keypad and swiped the same way. `a/A` flips the letter you just typed, so a then a/A becomes A.

Every swipe key holds its letters in alphabet order: **tap** for the first, then swipe **left, up, right, down**. For example, क gives क ख ग घ ङ, and आ gives आ इ ई उ ऊ. The vowel screen's अ key is the exception: tap it for the "a" sound, and swipe it for the signs (nuqta left, anusvara up, candrabindu right, visarga down).

The "a" sound is never added automatically. You type it by tapping **अ**.

## Try it

Open `index.html` in a browser. No install or build is needed. On a computer, switch the browser to mobile device mode to get touch swipes.

If the page doesn't load when opened directly from the file, serve the folder instead:

```bash
python3 -m http.server 8765
# then open http://localhost:8765
```

## How to type

| To get | Do this |
|--------|---------|
| A consonant with a vowel sign (के) | Pick the consonant, then swipe to the vowel (ए is ऋ swiped down) |
| The "a" sound (न) | Pick the consonant, then tap **अ** |
| A consonant joined to the next one (स्) | Pick the consonant, then the next consonant, or tap the **arrow** |
| The end of a word on a bare consonant (सेब) | Pick the consonant, then tap **space** |
| A new line | Tap **enter** |
| A standalone vowel (ई) | Tap **अ** on the consonant screen, then swipe to the vowel |

Examples:

- **नमस्ते:** न (त down) + tap अ, म (प down) + tap अ, स (श up) + arrow, त + ए (ऋ down)
- **सेब:** स (श up) + ए (ऋ down), ब (प up) + space
- Skipping every vowel for "namaste" gives **न्म्स्ते**, because the arrow always adds a halant.

## Documentation

- [docs/SPEC.md](docs/SPEC.md): the product spec, covering layouts, the swipe map, matra rules, the state machine and acceptance scenarios.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): how the code is organized, how to change the layout, running the tests, and publishing.

## Project layout

```
index.html                 page and keyboard frame
css/styles.css             look and feel
js/layout.js               swipe map, vowel keys, matra table
js/engine.js               typing logic (no DOM)
js/keyboard.js             rendering and swipe handling
tests/engine.test.js       acceptance tests
canvas/                    Cursor canvas version of the keyboard
docs/                      spec and developer docs
```

## Status

This is an early prototype. It is not yet a real iOS or Android keyboard, and the emoji, globe and mic keys are placeholders.
