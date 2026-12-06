# Development guide

How the prototype is built, how to change it, and how to test and publish it. The behaviour itself is defined in [SPEC.md](SPEC.md).

## Requirements

- Any modern browser.
- [Node.js](https://nodejs.org) 18 or newer, only for running the tests.

There are no dependencies to install and no build step.

## How the code fits together

The page loads three plain scripts in order. They share data through globals in the browser (`window.HKLayout`, `window.HKEngine`) and through `require` in Node, so the same files run in both.

```mermaid
flowchart LR
  layout["js/layout.js: keys and tables"] --> engine["js/engine.js: typing logic"]
  layout --> keyboard["js/keyboard.js: UI and gestures"]
  engine --> keyboard
  engine --> tests["tests/engine.test.js"]
  keyboard --> page["index.html"]
```

### `js/layout.js`: data only

- `DIRECTIONS`: the swipe order shared by every key: **center, left, up, right, down** (alphabet order, clockwise from left).
- `PAGE_KEYS`: the twelve letter keys of the Hindi, Latin and numbers pages, three per row. The grey column (arrow, undo, page switch, emoji) and the right column (backspace, enter, space) are fixed in `index.html`. Swipe keys have a `flicks` array in `DIRECTIONS` order.
- `VOWEL_KEYS`: the four vowel keys. Each has an `options` array of 5 choices in `DIRECTIONS` order. Each choice has a `kind`:
  - `vowel`: has a `label` (the standalone letter) and a `matra` (the sign added to a consonant; empty for अ).
  - `sign`: anusvara, candrabindu or visarga, with the character in `sign`.
  - `nuqta`: the nuqta (the अ key's left swipe).
- `HALANT` and `NUQTA`: the two combining characters the engine adds.

### `js/engine.js`: typing logic

Pure functions with no DOM access. Each takes the current state and returns a new one; if nothing changes, the same object is returned.

The state is `{ text, pending, page, caps, history }`:

| Field | Meaning |
|-------|---------|
| `text` | Committed text |
| `pending` | The consonant picked but not committed yet (shown underlined) |
| `page` | `hindi`, `latin` or `numbers` |
| `caps` | Latin case, toggled by the a/A key |
| `history` | Earlier states, used by `undo` |

| Function | What it does |
|----------|--------------|
| `createState()` | Empty state on the Hindi page |
| `consonant(state, letter)` | Sets the pending consonant. A consonant already pending is joined with a halant first |
| `vowel(state, option)` | Applies a matra to the pending consonant, or inserts a standalone vowel |
| `arrow(state)` | Adds a halant to the pending consonant |
| `space(state)` | Commits the bare pending consonant, then a space |
| `enter(state)` | Commits the bare pending consonant, then a new line |
| `insert(state, ch)` | Inserts a Latin letter or digit. A pending consonant is committed bare first |
| `page(state, name)` / `cycle(state)` | Changes page, keeping the pending consonant |
| `shift(state)` | Flips the case of the Latin letter just typed. If the last character is not a letter, toggles case for the letters that follow |
| `backspace(state)` | Drops the pending consonant, or deletes one character |
| `undo(state)` | Goes back one step |

### `js/keyboard.js`: UI

- Rebuilds the twelve letter keys when the page changes. They fill the middle three columns of the five-by-four board.
- Consonant and vowel keys share one swipe handler, `attachFlick(button, getCells, onCommit)`. The gesture is followed on the window, not the key: the popup is drawn over the surrounding keys and lets events through, so a release on the key underneath would otherwise type that key. The highlighted option is whichever popup cell is nearest the pointer, and the click that follows the release is swallowed.
- Vowel popups show only vowel and sign labels, never the pending consonant. Nuqta is greyed out unless a single consonant is pending.
- Popup cells are 90% of the key's shorter side, and `showFlick` shifts the popup to stay inside the screen (`POPUP_MARGIN` from each edge).

## Common changes

- **Move letters between swipe directions:** edit the `flicks` arrays (consonants) or `options` arrays (vowels) in `js/layout.js`. Keep the order center, left, up, right, down.
- **Change a page's keys:** edit `PAGE_KEYS` in `js/layout.js`. Keep each page to 12 keys, three per row.
- **Change what a key does:** edit the matching function in `js/engine.js`, then add or update a test.
- **Change how a swipe chooses a letter:** `cellAt` in `js/keyboard.js` picks the popup cell nearest the pointer.

When you change behaviour, update [SPEC.md](SPEC.md) as well, especially the acceptance scenarios.

## Tests

```bash
node --test tests/engine.test.js
```

The tests cover the acceptance scenarios in the spec (A1 to A10) plus edge cases for signs, backspace, undo and nuqta. They test the engine only; the UI is checked by hand in a browser.

## Running locally

Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765`. Use the browser's device mode for touch.

## The Cursor canvas

`canvas/hindi-flick-keyboard.canvas.tsx` is a separate, self-contained version of the keyboard for viewing inside Cursor, with buttons that play example words. It has its own copy of the layout and logic, so changes to `js/` are not picked up there automatically. To open it in Cursor, copy it into the project's `canvases` folder under `~/.cursor/projects/`.

## Publishing with GitHub Pages

1. In the GitHub repo, open **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. The site appears at `https://droidnext.github.io/hindi-keyboard/` after a minute or two.

GitHub Pages on a free account needs the repo to be public.
