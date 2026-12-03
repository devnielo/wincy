// Mirrors docs/ARCHITECTURE.md "Data types" — keep in sync with src-tauri (serde camelCase).

export type ClipKind = "text" | "url" | "color" | "code" | "image" | "files";

export interface ClipSummary {
  id: number;
  kind: ClipKind;
  preview: string; // first 500 chars of text (files: newline-joined paths; image: "")
  hasHtml: boolean;
  thumbPath: string | null; // absolute path of the thumbnail (image only) — use convertFileSrc()
  imagePath: string | null; // absolute path of the full PNG (image only)
  imageSize: [number, number] | null; // width, height
  files: string[] | null;
  sourceApp: string | null; // e.g. "chrome.exe"
  appIcon: string | null; // absolute path of the source app's cached icon PNG, when there is one — use convertFileSrc()
  pinned: boolean;
  createdAt: number; // unix ms, first copy
  updatedAt: number; // unix ms, last copy/paste — list order key
  useCount: number; // times pasted from Wincy
  ocrText: string | null; // image only: first 500 chars of recognized text ("" = none found, null = not processed); full text in Clip
  shortcut: string | null; // global shortcut that pastes this clip; pinned clips only
  collectionId: number | null; // the collection this clip is in; pinned clips only
}

/** A named group of pinned clips. */
export interface Collection {
  id: number;
  name: string; // unique, case ignored
  position: number; // list order
  createdAt: number;
}

export interface ClipPage {
  clips: ClipSummary[]; // all pinned (loose pins, then each collection in order) + the newest 2 000 unpinned
  total: number; // all clips in the database
  collections: Collection[]; // by position
}

export interface Snippet {
  id: number;
  name: string;
  body: string; // raw, with {date} {time} {datetime} {clipboard} variables expanded at paste time
  shortcut: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface SnippetInput {
  id: number | null; // null = new
  name: string;
  body: string;
  shortcut: string | null;
}

export interface ExportResult {
  clips: number;
  snippets: number;
}

export interface ImportResult {
  added: number;
  merged: number;
  skipped: number;
  snippets: number;
}

export interface Clip extends ClipSummary {
  text: string | null; // full text
  html: string | null;
  imageBytes: number | null; // image only: size of the full PNG on disk
}

export type PalettePosition = "cursor"; // reserved for future "center"
export type Theme = "system" | "light" | "dark";
export type Style = "classic" | "glass";
export type Transparency = "low" | "medium" | "high";
export type Language = "system" | "en" | "es";
export type Accent = "windows" | "blue" | "violet" | "teal" | "green" | "orange" | "rose" | "graphite";

export interface Settings {
  shortcut: string;
  maxItems: number;
  launchAtStartup: boolean;
  pasteDirectly: boolean;
  captureImages: boolean;
  ignoredApps: string[];
  theme: Theme;
  language: Language;
  checkUpdates: boolean;
  accent: Accent;
  ignoreSecrets: boolean;
  expireDays: number; // 0 = never, 1..365
  ocrImages: boolean;
  style: Style;
  transparency: Transparency;
  onboardingDone: boolean; // false only on a fresh install, until the welcome is finished or skipped
}

export interface Status {
  shortcutError: string | null;
  systemAccent: string | null; // "#rrggbb"
  logDir: string;
  shortcutConflicts: string[]; // pin/snippet shortcuts that failed to register, e.g. "Alt+Shift+M (pin)"
  portable: boolean;
  store: boolean; // Microsoft Store (MSIX) package: updates come from the Store
}

export type View = "palette" | "settings";

export interface PaletteShownPayload {
  view: View;
}
