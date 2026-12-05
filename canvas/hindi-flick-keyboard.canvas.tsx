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

type Dir = "center" | "up" | "left" | "right" | "down";
type Layer = "consonants" | "matra" | "independent";
type KbState = { text: string; pending: string; layer: Layer };

type ConsonantKey = { id: string; type: "consonant" | "punct" | "vowels"; label?: string; flicks?: string[] };
type VowelKey = { label: string; kind: "vowel" | "sign" | "nuqta"; matra?: string; sign?: string };

const DIRS: Dir[] = ["center", "up", "left", "right", "down"];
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

const VOWEL_KEYS: VowelKey[] = [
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

const EMPTY: KbState = { text: "", pending: "", layer: "consonants" };

// ---------- Engine ----------

type Action =
  | { type: "consonant"; letter: string }
  | { type: "punct"; mark: string }
  | { type: "openVowels" }
  | { type: "vowel"; key: VowelKey }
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
      const k = a.key;
      if (s.layer === "matra") {
        if (k.kind === "nuqta") {
          return Array.from(s.pending).length === 1 ? { ...s, pending: s.pending + NUQTA } : s;
        }
        return commit(s, s.pending + (k.kind === "sign" ? k.sign : k.matra));
      }
      if (s.layer === "independent") {
        if (k.kind === "nuqta") return s;
        return commit(s, k.kind === "sign" ? k.sign! : k.label);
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

function previewFor(s: KbState, k: VowelKey): string {
  if (s.layer !== "matra") return "";
  return s.pending + (k.kind === "vowel" ? k.matra : k.sign);
}

// ---------- Examples ----------

type Step = { action: Action; flash: string; caption: string };

const cons = (letter: string, keyId: string, dir: Dir): Step => ({
  action: { type: "consonant", letter },
  flash: `${keyId}:${dir}`,
  caption: dir === "center" ? `tap ${letter}` : `flick ${dir} for ${letter}`,
});
const vow = (label: string): Step => ({
  action: { type: "vowel", key: VOWEL_KEYS.find((k) => k.label === label)! },
  flash: `v:${label}`,
  caption: `vowel ${label}`,
});
const arrowStep: Step = { action: { type: "arrow" }, flash: "arrow", caption: "arrow (halant)" };
const spaceStep: Step = { action: { type: "space" }, flash: "space", caption: "space" };

const EXAMPLES: { id: string; title: string; note: string; steps: Step[] }[] = [
  {
    id: "namaste",
    title: "नमस्ते",
    note: "Tap अ for each \"a\", arrow to join स to त.",
    steps: [cons("न", "ta", "down"), vow("अ"), cons("म", "pa", "down"), vow("अ"), cons("स", "sha", "left"), arrowStep, cons("त", "ta", "center"), vow("ए")],
  },
  {
    id: "nmste",
    title: "न्म्स्ते",
    note: "Skipping every vowel: the \"a\" is never added for you.",
    steps: [cons("न", "ta", "down"), arrowStep, cons("म", "pa", "down"), arrowStep, cons("स", "sha", "left"), arrowStep, cons("त", "ta", "center"), vow("ए")],
  },
  {
    id: "seb",
    title: "सेब",
    note: "Space ends the word on a bare ब (no halant).",
    steps: [cons("स", "sha", "left"), vow("ए"), cons("ब", "pa", "left"), spaceStep],
  },
  {
    id: "hindi",
    title: "हिन्दी",
    note: "Matra ि, then arrow on न to make the न्द conjunct.",
    steps: [cons("ह", "ya", "down"), vow("इ"), cons("न", "ta", "down"), arrowStep, cons("द", "ta", "left"), vow("ई")],
  },
];

// ---------- Keyboard ----------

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

  const flashKey = flash.split(":")[0];
  const flashDir = flash.split(":")[1] as Dir | undefined;
  const shownFlick =
    flick ?? (flashDir && CONSONANT_KEYS.some((k) => k.id === flashKey) ? { keyId: flashKey, dir: flashDir } : null);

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

  const flickHandlers = (key: ConsonantKey) => ({
    onPointerDown: (e: { clientX: number; clientY: number; pointerId: number; currentTarget: Element; preventDefault: () => void }) => {
      if (disabled) return;
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      start.current = { x: e.clientX, y: e.clientY };
      setFlick({ keyId: key.id, dir: "center" });
    },
    onPointerMove: (e: { clientX: number; clientY: number }) => {
      if (!start.current) return;
      const dir = dirFor(e.clientX - start.current.x, e.clientY - start.current.y);
      setFlick((f) => (f && f.dir !== dir ? { ...f, dir } : f));
    },
    onPointerUp: () => {
      if (!start.current || !flick) return;
      start.current = null;
      const letter = key.flicks![DIRS.indexOf(flick.dir)];
      setFlick(null);
      onAction(key.type === "punct" ? { type: "punct", mark: letter } : { type: "consonant", letter });
    },
    onPointerCancel: () => {
      start.current = null;
      setFlick(null);
    },
  });

  const flickPopup = (key: ConsonantKey, dir: Dir) => {
    const pos: Record<Dir, { left: string; top: string }> = {
      center: { left: "0%", top: "0%" },
      up: { left: "0%", top: "-100%" },
      down: { left: "0%", top: "100%" },
      left: { left: "-100%", top: "0%" },
      right: { left: "100%", top: "0%" },
    };
    return DIRS.map((d, i) => (
      <div
        key={d}
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          ...pos[d],
          zIndex: 5,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 22,
          fontWeight: 600,
          borderRadius: 6,
          pointerEvents: "none",
          background: theme.bg.elevated,
          color: theme.text.primary,
          border: `1px solid ${theme.stroke.primary}`,
          ...(d === dir ? active : {}),
        }}
      >
        {key.flicks![i]}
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
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gridTemplateRows: "repeat(4, 1fr)", gap: 4 }}>
          {VOWEL_KEYS.map((k) => {
            const off = k.kind === "nuqta" && (!isMatra || Array.from(state.pending).length !== 1);
            const isFlash = flash === `v:${k.label}`;
            return (
              <div
                key={k.label}
                style={{ ...keyBase, fontSize: 15, opacity: off ? 0.35 : 1, ...(isFlash ? active : {}) }}
                onClick={() => !disabled && !off && onAction({ type: "vowel", key: k })}
              >
                <span>{k.label}</span>
                {isMatra && (
                  <span style={{ fontSize: 10, lineHeight: "10px", color: isFlash ? theme.text.onAccent : theme.accent.primary }}>
                    {previewFor(state, k)}
                  </span>
                )}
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
            return (
              <div
                key={k.id}
                style={{ ...keyBase, fontSize: k.type === "punct" ? 16 : 22, fontWeight: 600, zIndex: showing ? 4 : 1, ...(showing ? pressed : {}) }}
                {...flickHandlers(k)}
              >
                {label}
                {showing && flickPopup(k, shownFlick!.dir)}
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
  consonants: "Tap or flick a consonant. अ opens standalone vowels.",
  matra: "Pick a vowel. अ = \"a\", arrow = halant, space = end word.",
  independent: "Pick a standalone vowel. Arrow cancels.",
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
    }, 650);
    return () => clearTimeout(t);
  }, [playing]);

  const activeExample = playing ? EXAMPLES.find((e) => e.id === playing.id) : null;

  return (
    <Stack gap={20} style={{ padding: 20, maxWidth: 1040 }}>
      <Stack gap={6}>
        <H1>Hindi flick keyboard</H1>
        <Text tone="secondary">
          Devanagari for mobile, typed one syllable at a time: flick a consonant, then tap its vowel. The inherent "a" is never added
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
              {activeExample ? activeExample.note : "Each example types itself, one key every 0.65 s."}
            </Text>
          </Stack>
        </Stack>

        <Stack gap={14}>
          <H2>How a syllable is typed</H2>
          <Table
            headers={["Key", "With a consonant pending", "With nothing pending"]}
            rows={[
              ["Vowel (आ, ए, …)", "Adds its matra: क + ए = के", "Inserts the standalone vowel (after अ key)"],
              ["अ on vowel screen", "Bare consonant, the \"a\" sound: न", "Inserts अ"],
              ["Arrow", "Adds halant so the next consonant joins: स्", "Cancels standalone-vowel mode"],
              ["Space", "Bare consonant, then a space: सेब", "Inserts a space"],
              ["Backspace", "Drops the pending consonant", "Deletes one character (matra first)"],
              ["Nuqta ़", "Adds the dot and stays on vowels: ज़ा", "Disabled"],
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
          <H2>Consonant flick map</H2>
          <Text size="small" tone="secondary">
            Tap a key for the center letter, or press and slide about 18 px in a direction.
          </Text>
          <Table
            headers={["Key", "Tap", "Up", "Left", "Right", "Down"]}
            columnAlign={["left", "center", "center", "center", "center", "center"]}
            rows={CONSONANT_KEYS.filter((k) => k.flicks).map((k) => [k.label ?? k.flicks![0], ...k.flicks!])}
          />
        </Stack>
        <Stack gap={10}>
          <H2>Vowel screen</H2>
          <Text size="small" tone="secondary">
            Key label, and the matra it adds to a pending consonant (shown with क).
          </Text>
          <Table
            headers={["Vowel", "Matra", "With क"]}
            columnAlign={["center", "center", "center"]}
            rows={VOWEL_KEYS.filter((k) => k.kind === "vowel").map((k) => [k.label, k.matra ? "\u25CC" + k.matra : "none", "क" + k.matra])}
            stickyHeader
            style={{ maxHeight: 330, overflowY: "auto" }}
          />
        </Stack>
      </Grid>
    </Stack>
  );
}
