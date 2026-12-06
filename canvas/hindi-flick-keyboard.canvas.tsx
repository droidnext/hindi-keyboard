import {
  Button,
  Callout,
  Divider,
  Grid,
  H1,
  H2,
  H3,
  Pill,
  Row,
  Stack,
  Table,
  Text,
  useEffect,
  useHostTheme,
  useRef,
  useState,
} from "cursor/canvas";

type Dir = "center" | "left" | "up" | "right" | "down";
type Layer = "consonants" | "matra" | "independent";
type KbState = { text: string; pending: string; layer: Layer };

type ConsonantKey = { id: string; type: "consonant" | "punct" | "vowels"; label?: string; flicks?: string[] };
type VowelOption = { label: string; kind: "vowel" | "sign" | "nuqta"; matra?: string; sign?: string };
type VowelKey = { id: string; options: VowelOption[] };

// Swipe order for every key: center (tap), then clockwise from left: left, up, right, down.
const DIRS: Dir[] = ["center", "left", "up", "right", "down"];
const HALANT = "\u094D";
const NUQTA = "\u093C";

const CONSONANT_KEYS: ConsonantKey[] = [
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

const vowel = (label: string, matra: string): VowelOption => ({ label, kind: "vowel", matra });
const sign = (char: string): VowelOption => ({ label: "\u25CC" + char, kind: "sign", sign: char });

const VOWEL_KEYS: VowelKey[] = [
  { id: "a", options: [vowel("अ", ""), { label: "\u25CC" + NUQTA, kind: "nuqta", sign: NUQTA }, sign("ं"), sign("ँ"), sign("ः")] },
  { id: "aa", options: [vowel("आ", "ा"), vowel("इ", "ि"), vowel("ई", "ी"), vowel("उ", "ु"), vowel("ऊ", "ू")] },
  { id: "ri", options: [vowel("ऋ", "ृ"), vowel("ॠ", "ॄ"), vowel("ऌ", "ॢ"), vowel("ॡ", "ॣ"), vowel("ए", "े")] },
  { id: "ai", options: [vowel("ऐ", "ै"), vowel("ओ", "ो"), vowel("औ", "ौ"), vowel("ऍ", "ॅ"), vowel("ऑ", "ॉ")] },
];

const EMPTY: KbState = { text: "", pending: "", layer: "consonants" };

// ---------- Engine ----------

type Action =
  | { type: "consonant"; letter: string }
  | { type: "punct"; mark: string }
  | { type: "openVowels" }
  | { type: "vowel"; option: VowelOption }
  | { type: "arrow" }
  | { type: "space" }
  | { type: "backspace" };

function commit(s: KbState, appended: string): KbState {
  return { text: s.text + appended, pending: "", layer: "consonants" };
}

function reduce(s: KbState, a: Action): KbState {
  switch (a.type) {
    case "consonant":
      return s.layer === "consonants" ? { ...s, pending: a.letter, layer: "matra" } : s;
    case "punct":
      return s.layer === "consonants" ? commit(s, a.mark) : s;
    case "openVowels":
      return s.layer === "consonants" ? { ...s, layer: "independent" } : s;
    case "vowel": {
      const o = a.option;
      if (s.layer === "matra") {
        if (o.kind === "nuqta") {
          return Array.from(s.pending).length === 1 ? { ...s, pending: s.pending + NUQTA } : s;
        }
        return commit(s, s.pending + (o.kind === "sign" ? o.sign : o.matra));
      }
      if (s.layer === "independent") {
        if (o.kind === "nuqta") return s;
        return commit(s, o.kind === "sign" ? o.sign! : o.label);
      }
      return s;
    }
    case "arrow":
      if (s.layer === "matra") return commit(s, s.pending + HALANT);
      if (s.layer === "independent") return { ...s, layer: "consonants" };
      return s;
    case "space":
      return commit(s, s.pending + " ");
    case "backspace": {
      if (s.pending || s.layer !== "consonants") return { ...s, pending: "", layer: "consonants" };
      const chars = Array.from(s.text);
      chars.pop();
      return { ...s, text: chars.join("") };
    }
  }
}

function previewFor(s: KbState, o: VowelOption): string {
  if (s.layer !== "matra") return "";
  return s.pending + (o.kind === "vowel" ? o.matra : o.sign);
}

function optionBlocked(s: KbState, o: VowelOption): boolean {
  return o.kind === "nuqta" && (s.layer !== "matra" || Array.from(s.pending).length !== 1);
}

// ---------- Examples ----------

type Step = { action: Action; flash: string; caption: string };

const swipeCaption = (dir: Dir, what: string) => (dir === "center" ? `tap ${what}` : `swipe ${dir} for ${what}`);

const cons = (letter: string, keyId: string, dir: Dir): Step => ({
  action: { type: "consonant", letter },
  flash: `${keyId}:${dir}`,
  caption: swipeCaption(dir, letter),
});
const vow = (keyId: string, dir: Dir): Step => {
  const option = VOWEL_KEYS.find((k) => k.id === keyId)!.options[DIRS.indexOf(dir)];
  return { action: { type: "vowel", option }, flash: `${keyId}:${dir}`, caption: swipeCaption(dir, option.label) };
};
const arrowStep: Step = { action: { type: "arrow" }, flash: "arrow", caption: "arrow (halant)" };
const spaceStep: Step = { action: { type: "space" }, flash: "space", caption: "space" };

const EXAMPLES: { id: string; title: string; note: string; steps: Step[] }[] = [
  {
    id: "namaste",
    title: "नमस्ते",
    note: "Tap अ for each \"a\", arrow to join स to त.",
    steps: [
      cons("न", "ta", "down"),
      vow("a", "center"),
      cons("म", "pa", "down"),
      vow("a", "center"),
      cons("स", "sha", "up"),
      arrowStep,
      cons("त", "ta", "center"),
      vow("ri", "down"),
    ],
  },
  {
    id: "nmste",
    title: "न्म्स्ते",
    note: "Skipping every vowel: the \"a\" is never added for you.",
    steps: [
      cons("न", "ta", "down"),
      arrowStep,
      cons("म", "pa", "down"),
      arrowStep,
      cons("स", "sha", "up"),
      arrowStep,
      cons("त", "ta", "center"),
      vow("ri", "down"),
    ],
  },
  {
    id: "seb",
    title: "सेब",
    note: "Space ends the word on a bare ब (no halant).",
    steps: [cons("स", "sha", "up"), vow("ri", "down"), cons("ब", "pa", "up"), spaceStep],
  },
  {
    id: "hindi",
    title: "हिन्दी",
    note: "Matra ि, then arrow on न to make the न्द conjunct.",
    steps: [cons("ह", "ya", "down"), vow("aa", "left"), cons("न", "ta", "down"), arrowStep, cons("द", "ta", "up"), vow("aa", "up")],
  },
];

// ---------- Keyboard ----------

type Cell = { text: string; disabled: boolean };

function Keyboard({
  state,
  flash,
  onAction,
  onUndo,
  disabled,
}: {
  state: KbState;
  flash: string;
  onAction: (a: Action) => void;
  onUndo: () => void;
  disabled: boolean;
}) {
  const theme = useHostTheme();
  const [flick, setFlick] = useState<{ keyId: string; dir: Dir } | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  const [flashKey, flashDir] = flash.split(":") as [string, Dir | undefined];
  const shownFlick = flick ?? (flashDir ? { keyId: flashKey, dir: flashDir } : null);

  const keyBase = {
    border: `1px solid ${theme.stroke.tertiary}`,
    borderRadius: 6,
    background: theme.bg.elevated,
    color: theme.text.primary,
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    userSelect: "none" as const,
    cursor: disabled ? "default" : "pointer",
    position: "relative" as const,
    touchAction: "none" as const,
  };
  const fnKey = { ...keyBase, background: theme.fill.secondary, color: theme.text.secondary, fontSize: 18 };
  const pressed = { background: theme.fill.primary };
  const active = { background: theme.accent.primary, color: theme.text.onAccent, border: `1px solid ${theme.accent.primary}` };

  const dirFor = (dx: number, dy: number): Dir => {
    if (Math.hypot(dx, dy) < 18) return "center";
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
    return dy > 0 ? "down" : "up";
  };

  const flickHandlers = (keyId: string, onCommit: (index: number) => void) => ({
    onPointerDown: (e: { clientX: number; clientY: number; pointerId: number; currentTarget: Element; preventDefault: () => void }) => {
      if (disabled) return;
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      start.current = { x: e.clientX, y: e.clientY };
      setFlick({ keyId, dir: "center" });
    },
    onPointerMove: (e: { clientX: number; clientY: number }) => {
      if (!start.current) return;
      const dir = dirFor(e.clientX - start.current.x, e.clientY - start.current.y);
      setFlick((f) => (f && f.dir !== dir ? { ...f, dir } : f));
    },
    onPointerUp: () => {
      if (!start.current || !flick) return;
      start.current = null;
      const index = DIRS.indexOf(flick.dir);
      setFlick(null);
      onCommit(index);
    },
    onPointerCancel: () => {
      start.current = null;
      setFlick(null);
    },
  });

  const flickPopup = (cells: Cell[], dir: Dir, cellSize: number) => {
    const pos: Record<Dir, { dx: number; dy: number }> = {
      center: { dx: 0, dy: 0 },
      left: { dx: -1, dy: 0 },
      up: { dx: 0, dy: -1 },
      right: { dx: 1, dy: 0 },
      down: { dx: 0, dy: 1 },
    };
    return DIRS.map((d, i) => (
      <div
        key={d}
        style={{
          position: "absolute",
          width: cellSize,
          height: cellSize,
          left: `calc(50% - ${cellSize / 2}px + ${pos[d].dx * cellSize}px)`,
          top: `calc(50% - ${cellSize / 2}px + ${pos[d].dy * cellSize}px)`,
          zIndex: 5,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 20,
          fontWeight: 600,
          borderRadius: 6,
          pointerEvents: "none",
          background: theme.bg.elevated,
          color: cells[i].disabled ? theme.text.quaternary : theme.text.primary,
          border: `1px solid ${theme.stroke.primary}`,
          ...(d === dir && !cells[i].disabled ? active : {}),
        }}
      >
        {cells[i].text}
      </div>
    ));
  };

  const isMatra = state.layer === "matra";
  const inVowels = state.layer !== "consonants";

  return (
    <div
      style={{
        background: theme.fill.tertiary,
        border: `1px solid ${theme.stroke.tertiary}`,
        borderRadius: 10,
        padding: 6,
        display: "grid",
        gridTemplateColumns: "1fr 3.4fr 1fr",
        gap: 5,
        height: 220,
        touchAction: "none",
      }}
    >
      <div style={{ display: "grid", gridTemplateRows: "repeat(3, 1fr)", gap: 5 }}>
        <div
          style={{ ...fnKey, ...(inVowels ? active : {}), ...(flash === "arrow" ? pressed : {}) }}
          onClick={() => !disabled && onAction({ type: "arrow" })}
          title="Skip vowel: add halant"
        >
          →
        </div>
        <div style={fnKey} onClick={() => !disabled && onUndo()} title="Undo">
          ↺
        </div>
        <div style={{ ...fnKey, color: theme.text.quaternary }}>☺</div>
      </div>

      {inVowels ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gridTemplateRows: "repeat(2, 1fr)", gap: 5 }}>
          {VOWEL_KEYS.map((k) => {
            const showing = shownFlick && shownFlick.keyId === k.id;
            const cells = k.options.map((o) => ({ text: previewFor(state, o) || o.label, disabled: optionBlocked(state, o) }));
            return (
              <div
                key={k.id}
                style={{ ...keyBase, fontSize: 26, fontWeight: 600, zIndex: showing ? 4 : 1, ...(showing ? pressed : {}) }}
                {...flickHandlers(k.id, (i) => onAction({ type: "vowel", option: k.options[i] }))}
              >
                <span>{k.options[0].label}</span>
                {isMatra && (
                  <span style={{ fontSize: 12, fontWeight: 400, lineHeight: "12px", color: theme.accent.primary }}>
                    {previewFor(state, k.options[0])}
                  </span>
                )}
                {showing && flickPopup(cells, shownFlick!.dir, 52)}
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gridTemplateRows: "repeat(3, 1fr)", gap: 5 }}>
          {CONSONANT_KEYS.map((k) => {
            const label = k.label ?? k.flicks![0];
            const showing = shownFlick && shownFlick.keyId === k.id;
            if (k.type === "vowels") {
              return (
                <div key={k.id} style={{ ...keyBase, fontSize: 22, fontWeight: 600 }} onClick={() => !disabled && onAction({ type: "openVowels" })}>
                  {label}
                </div>
              );
            }
            const cells = k.flicks!.map((text) => ({ text, disabled: false }));
            return (
              <div
                key={k.id}
                style={{ ...keyBase, fontSize: k.type === "punct" ? 16 : 22, fontWeight: 600, zIndex: showing ? 4 : 1, ...(showing ? pressed : {}) }}
                {...flickHandlers(k.id, (i) =>
                  onAction(k.type === "punct" ? { type: "punct", mark: k.flicks![i] } : { type: "consonant", letter: k.flicks![i] })
                )}
              >
                {label}
                {showing && flickPopup(cells, shownFlick!.dir, 52)}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateRows: "repeat(3, 1fr)", gap: 5 }}>
        <div style={fnKey} onClick={() => !disabled && onAction({ type: "backspace" })} title="Backspace">
          ⌫
        </div>
        <div
          style={{ ...fnKey, gridRow: "span 2", fontSize: 12, ...(flash === "space" ? active : {}) }}
          onClick={() => !disabled && onAction({ type: "space" })}
        >
          space
        </div>
      </div>
    </div>
  );
}

// ---------- Page ----------

const MODE_HINT: Record<Layer, string> = {
  consonants: "Tap or swipe a consonant. अ opens standalone vowels.",
  matra: "Swipe a vowel. Tap अ = \"a\", arrow = halant, space = end word.",
  independent: "Swipe a standalone vowel. Arrow cancels.",
};

export default function HindiFlickKeyboard() {
  const theme = useHostTheme();
  const [state, setState] = useState<KbState>(EMPTY);
  const [history, setHistory] = useState<KbState[]>([]);
  const [playing, setPlaying] = useState<{ id: string; index: number } | null>(null);
  const [flash, setFlash] = useState("");

  const dispatch = (a: Action) => {
    const next = reduce(state, a);
    if (next === state) return;
    setHistory((h) => [...h, state]);
    setState(next);
  };

  const undo = () => {
    if (history.length === 0) return;
    setState(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };

  const clear = () => {
    setState(EMPTY);
    setHistory([]);
  };

  const play = (id: string) => {
    clear();
    setPlaying({ id, index: 0 });
  };

  useEffect(() => {
    if (!playing) return;
    const example = EXAMPLES.find((e) => e.id === playing.id)!;
    if (playing.index >= example.steps.length) {
      const t = setTimeout(() => {
        setPlaying(null);
        setFlash("");
      }, 700);
      return () => clearTimeout(t);
    }
    const step = example.steps[playing.index];
    setFlash(step.flash);
    const t = setTimeout(() => {
      setState((s) => reduce(s, step.action));
      setFlash("");
      setPlaying({ id: playing.id, index: playing.index + 1 });
    }, 750);
    return () => clearTimeout(t);
  }, [playing]);

  const activeExample = playing ? EXAMPLES.find((e) => e.id === playing.id) : null;

  return (
    <Stack gap={20} style={{ padding: 20, maxWidth: 1040 }}>
      <Stack gap={6}>
        <H1>Hindi flick keyboard</H1>
        <Text tone="secondary">
          Devanagari for mobile, typed one syllable at a time: swipe a consonant, then swipe its vowel. The inherent "a" is never added
          automatically.
        </Text>
      </Stack>

      <Grid columns="minmax(0, 400px) minmax(0, 1fr)" gap={28} align="start">
        <Stack gap={10}>
          <div
            style={{
              minHeight: 84,
              padding: "10px 12px",
              borderRadius: 8,
              background: theme.fill.quaternary,
              border: `1px solid ${theme.stroke.tertiary}`,
              fontSize: 24,
              lineHeight: "36px",
              color: theme.text.primary,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {state.text}
            {state.pending && (
              <span style={{ color: theme.accent.primary, textDecoration: "underline", textUnderlineOffset: 6 }}>{state.pending}</span>
            )}
            <span style={{ display: "inline-block", width: 2, height: 26, marginLeft: 1, verticalAlign: "text-bottom", background: theme.accent.primary }} />
          </div>

          <Row gap={8} align="center">
            <Text size="small" tone="secondary" style={{ flex: 1 }}>
              {activeExample ? `Playing ${activeExample.title}: ${activeExample.steps[Math.min(playing!.index, activeExample.steps.length - 1)].caption}` : MODE_HINT[state.layer]}
            </Text>
            <Button variant="ghost" onClick={undo} disabled={!!playing || history.length === 0}>
              Undo
            </Button>
            <Button variant="ghost" onClick={clear} disabled={!!playing}>
              Clear
            </Button>
          </Row>

          <Keyboard state={state} flash={flash} onAction={dispatch} onUndo={undo} disabled={!!playing} />

          <Stack gap={8} style={{ marginTop: 6 }}>
            <H3>Watch an example</H3>
            <Row gap={8} wrap>
              {EXAMPLES.map((e) => (
                <Pill key={e.id} active={playing?.id === e.id} disabled={!!playing && playing.id !== e.id} onClick={() => !playing && play(e.id)}>
                  {e.title}
                </Pill>
              ))}
            </Row>
            <Text size="small" tone="tertiary">
              {activeExample ? activeExample.note : "Each example types itself, one key every 0.75 s."}
            </Text>
          </Stack>
        </Stack>

        <Stack gap={14}>
          <H2>How a syllable is typed</H2>
          <Table
            headers={["Key", "With a consonant pending", "With nothing pending"]}
            rows={[
              ["Vowel swipe (आ, ए, …)", "Adds its matra: क + ए = के", "Inserts the standalone vowel (after अ key)"],
              ["Tap अ on vowel screen", "Bare consonant, the \"a\" sound: न", "Inserts अ"],
              ["Swipe अ up / right / down", "Anusvara, candrabindu, visarga: कं कँ कः", "Appends the sign"],
              ["Swipe अ left (nuqta)", "Adds the dot and stays on vowels: ज़ा", "Disabled"],
              ["Arrow", "Adds halant so the next consonant joins: स्", "Cancels standalone-vowel mode"],
              ["Space", "Bare consonant, then a space: सेब", "Inserts a space"],
              ["Backspace", "Drops the pending consonant", "Deletes one character (matra first)"],
            ]}
          />
          <Callout tone="info" title="Why skipping gives न्म्स्ते">
            Arrow always means halant. To get "na", tap अ after न. Skipping every vowel for नमस्ते gives न्म्स्ते.
          </Callout>
        </Stack>
      </Grid>

      <Divider />

      <Grid columns="minmax(0, 1.2fr) minmax(0, 1fr)" gap={28} align="start">
        <Stack gap={10}>
          <H2>Consonant swipe map</H2>
          <Text size="small" tone="secondary">
            Alphabet order: tap for the center letter, then left, up, right, down. A swipe is about 18 px.
          </Text>
          <Table
            headers={["Key", "Tap", "Left", "Up", "Right", "Down"]}
            columnAlign={["left", "center", "center", "center", "center", "center"]}
            rows={CONSONANT_KEYS.filter((k) => k.flicks).map((k) => [k.label ?? k.flicks![0], ...k.flicks!])}
          />
        </Stack>
        <Stack gap={10}>
          <H2>Vowel swipe map</H2>
          <Text size="small" tone="secondary">
            Same order as consonants. The अ key carries the signs instead of vowels.
          </Text>
          <Table
            headers={["Key", "Tap", "Left", "Up", "Right", "Down"]}
            columnAlign={["left", "center", "center", "center", "center", "center"]}
            rows={VOWEL_KEYS.map((k) => [k.options[0].label, ...k.options.map((o) => o.label)])}
          />
        </Stack>
      </Grid>
    </Stack>
  );
}
