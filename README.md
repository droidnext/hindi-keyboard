# Hindi Flick Keyboard

A mobile keyboard prototype for typing Hindi in Devanagari, one syllable at a time. You flick a consonant, as on a Japanese phone keyboard, and then tap its vowel.

- **Hindi page:** the consonants and the vowel keys are on the same page. A consonant is typed with its inherent "a" sound. The key that used to be **अ** is now the halant **◌्**, which removes that "a" so the next consonant joins it.
- **Latin and numbers:** the grey key under undo (ABC, 123, or क) jumps to the next page, and the globe cycles them too. Latin letters are grouped like a phone keypad and swiped the same way. `a/A` flips the letter you just typed, so a then a/A becomes A.

Every swipe key holds its letters in alphabet order: **tap** for the first, then swipe **left, up, right, down**. For example, क gives क ख ग घ ङ, and आ gives आ इ ई उ ऊ. The halant key is the exception: tap it to add the halant, and swipe it for the signs (nuqta left, anusvara up, candrabindu right, visarga down). At the start of the text, or after a space, tapping it types the standalone vowel **अ**.

A consonant includes the "a" sound automatically.

## Lotus keyboard

The globe switches between this swipe keyboard and the lotus keyboard. On the lotus, draw one stroke:

1. Start in the center circle. The center does the same thing as the arrow.
2. Move to a consonant group, such as **श**. That group opens into its letters.
3. Continue to the letter you want, such as **स**.
4. Move out to the outer ring and finish on a vowel, such as **ए**. That gives **से**.
5. End the stroke back in the center to add a halant, the same as the arrow.

The square keys beside the lotus match the swipe keyboard: arrow, undo, 123, and emoji on the left, and backspace, enter, and a tall space on the right.

The **⌄** on the top bar opens the character panel. Its tabs (सब, ABC, abc, @#$, ا ب) filter the characters. **123** opens the number circle: the left half types Arabic numerals and the right half types Hindi numerals. Tap the same half again to move to the next number. Tap the center circle to finish that digit, so the next tap starts a new number without a space.

While the pen is down, the stroke stays drawn on the wheel and the consonant group you touch opens across the ring. The stroke keeps the last inner letter seen before it moves to the outer ring, and the outer character the stroke ends on. Lifting the pen clears the drawing.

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
| The "a" sound (न) | Pick the consonant |
| A consonant joined to the next one (स्) | Pick the consonant, then tap **◌्** or the **arrow** |
| The end of a word on a consonant with its "a" (सेब) | Pick the consonant, then tap **space** |
| A new line | Tap **enter** |
| A standalone vowel (ई) | Swipe to the vowel when no consonant is waiting |
| A standalone vowel (अ) | Tap **◌्** at the start, or after a space |

Examples:

- **नमस्ते:** न (त down), म (प down), स (श up) + ◌्, त + ए (ऋ down)
- **सेब:** स (श up) + ए (ऋ down), ब (प up) + space
- Adding a halant after every consonant for "namaste" gives **न्म्स्ते**.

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
