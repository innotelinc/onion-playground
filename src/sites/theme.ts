export type Palette = {
  id: string;
  label: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  codeBg: string;
  preview: string;
};

export const PALETTES: Record<string, Palette> = {
  ink: {
    id: "ink",
    label: "Ink",
    bg: "#0b0b12",
    surface: "#13131d",
    text: "#eaeaf4",
    muted: "#a0a0b8",
    border: "#26263a",
    codeBg: "#1b1b28",
    preview: "linear-gradient(135deg,#171527,#0b0b12)",
  },
  paper: {
    id: "paper",
    label: "Paper",
    bg: "#faf8f3",
    surface: "#ffffff",
    text: "#191813",
    muted: "#6a6557",
    border: "#e3ded1",
    codeBg: "#f0ece0",
    preview: "linear-gradient(135deg,#fffdf7,#efe9db)",
  },
  terminal: {
    id: "terminal",
    label: "Terminal",
    bg: "#040b08",
    surface: "#0a1611",
    text: "#c9f7dc",
    muted: "#79a890",
    border: "#16352a",
    codeBg: "#0f241b",
    preview: "linear-gradient(135deg,#0c2018,#040b08)",
  },
  ember: {
    id: "ember",
    label: "Ember",
    bg: "#120a09",
    surface: "#1d1110",
    text: "#f7e9e4",
    muted: "#b48e85",
    border: "#3a211d",
    codeBg: "#261513",
    preview: "linear-gradient(135deg,#2a1512,#120a09)",
  },
  slate: {
    id: "slate",
    label: "Slate",
    bg: "#f4f6fa",
    surface: "#ffffff",
    text: "#141922",
    muted: "#5b6678",
    border: "#dde3ee",
    codeBg: "#eef1f7",
    preview: "linear-gradient(135deg,#ffffff,#e6ebf5)",
  },
};

export const THEME_IDS = Object.keys(PALETTES);

export function palette(id: string | null | undefined): Palette {
  return PALETTES[id ?? ""] ?? PALETTES.ink!;
}
