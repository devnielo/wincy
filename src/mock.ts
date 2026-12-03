// In-memory stand-in for the Rust backend so `pnpm dev` works in a normal browser.
import type { EventMap } from "./api";
import type { Clip, ClipKind, ClipSummary, Collection, Settings, Snippet, SnippetInput, Status } from "./types";

const MIN = 60_000;
const now = Date.now();

/** A gradient; with `lines`, a fake screenshot of a note showing them (its OCR text). */
function svgImage(from: string, to: string, w: number, h: number, lines: string[] = []): string {
  const note = lines.length
    ? `<rect x="8%" y="12%" width="84%" height="76%" rx="${w / 60}" fill="#fff"/>` +
      lines.map((l, i) => `<text x="13%" y="${26 + i * 15}%" font-family="Segoe UI, sans-serif" font-size="${h / 14}" font-weight="${i ? 400 : 600}" fill="#1f2937">${l}</text>`).join("")
    : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>${note}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Stand-ins for the icons the backend extracts from each exe; apps not listed show text only. */
const appIcon = (color: string, letter: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="2" y="2" width="28" height="28" rx="7" fill="${color}"/><text x="16" y="22" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="17" font-weight="700" fill="#fff">${letter}</text></svg>`)}`;
const APP_ICONS: Record<string, string> = {
  "chrome.exe": appIcon("#ea4335", "C"),
  "code.exe": appIcon("#2f80ed", "V"),
  "figma.exe": appIcon("#a259ff", "F"),
  "teams.exe": appIcon("#5b5fc7", "T"),
  "explorer.exe": appIcon("#f5b301", "E"),
};

type ImageSeed = [from: string, to: string, w: number, h: number, ocrLines?: string[]];
type Seed = [kind: ClipKind, content: string | string[] | ImageSeed, app: string, minutesAgo: number];

const seeds: Seed[] = [
  ["text", "Meeting moved to Thursday 3pm — same room.", "teams.exe", 1],
  ["url", "https://github.com/devnielo/wincy", "chrome.exe", 2],
  ["color", "#1E90FF", "figma.exe", 4],
  ["code", "export function debounce<T extends (...a: never[]) => void>(fn: T, ms: number) {\n  let t: number | undefined;\n  return (...args: Parameters<T>) => {\n    clearTimeout(t);\n    t = window.setTimeout(() => fn(...args), ms);\n  };\n}", "code.exe", 6],
  ["image", ["#7c3aed", "#06b6d4", 1920, 1080, ["Sprint review: action items", "1. Ship OCR search in v0.2.0", "2. Check accent contrast (AA)", "3. Update the website copy"]], "snippingtool.exe", 9],
  ["files", ["C:\\Users\\me\\Documents\\Q3 report.xlsx", "C:\\Users\\me\\Documents\\notes.md", "C:\\Users\\me\\Pictures\\diagram.png"], "explorer.exe", 12],
  ["text", "Hola Marta, te paso el enlace del documento en cuanto lo tenga listo.", "outlook.exe", 15],
  ["color", "rgb(255, 99, 71)", "chrome.exe", 18],
  ["code", "SELECT id, email, created_at\nFROM users\nWHERE created_at > now() - interval '7 days'\nORDER BY created_at DESC;", "datagrip64.exe", 22],
  ["url", "https://learn.microsoft.com/windows/win32/dataxchg/clipboard", "msedge.exe", 30],
  ["text", "  tracking number:\n\n   1Z 999 AA1 01 2345 6784  ", "chrome.exe", 41],
  ["color", "hsl(160, 84%, 39%)", "code.exe", 55],
  ["code", "fn main() {\n    let v: Vec<u32> = (1..=10).filter(|n| n % 2 == 0).collect();\n    println!(\"{v:?}\");\n}", "code.exe", 70],
  ["image", ["#f97316", "#facc15", 800, 600], "chrome.exe", 95],
  ["text", "The quick brown fox jumps over the lazy dog.", "notepad.exe", 120],
  ["url", "mailto:hello@example.com", "thunderbird.exe", 160],
  ["files", ["D:\\Projects\\wincy\\release\\wincy_0.1.0_x64-setup.exe"], "explorer.exe", 200],
  ["color", "#0f172a80", "figma.exe", 260],
  ["text", "Address: 742 Evergreen Terrace, Springfield", "chrome.exe", 330],
  ["code", "def fib(n):\n    a, b = 0, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a", "pycharm64.exe", 400],
  ["url", "www.example.org/docs/getting-started", "firefox.exe", 520],
  ["text", "Reminder: renew the domain before Dec 1st.", "notion.exe", 700],
  ["image", ["#22c55e", "#3b82f6", 320, 320], "discord.exe", 900],
  ["code", "<div className=\"card\">\n  <h2>{title}</h2>\n  <p>{children}</p>\n</div>", "code.exe", 1200],
  ["color", "rgba(16, 185, 129, 0.6)", "chrome.exe", 1600],
  ["text", "git rebase -i HEAD~3", "windowsterminal.exe", 2100],
  ["files", ["C:\\Users\\me\\Downloads\\invoice-0042.pdf", "C:\\Users\\me\\Downloads\\invoice-0043.pdf"], "explorer.exe", 2900],
  ["url", "https://tauri.app/plugin/updater/", "chrome.exe", 4000],
  ["text", "Thanks! Talk soon.", "whatsapp.exe", 6000],
  ["code", "const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);\nconsole.log(total.toFixed(2));", "code.exe", 9000],
  ["text", "Guest Wi-Fi: wincy-guest", "notepad.exe", 13000],
];

// `?empty` in the dev URL starts with no history and no snippets; `?empty=image` only drops that kind.
const emptyParam = new URLSearchParams(location.search).get("empty");
const dropped = (kind: ClipKind) => emptyParam !== null && (emptyParam === "" || emptyParam === kind);

let nextCollectionId = 3;
let collections: Collection[] = emptyParam === "" ? [] : [
  { id: 1, name: "Work", position: 0, createdAt: now },
  { id: 2, name: "Addresses", position: 1, createdAt: now },
];
// Seed index → collection id: these clips are pinned and grouped under their collection.
const COLLECTED: Record<number, number> = { 18: 2, 21: 1, 25: 1 };

let nextId = 1;
let clips: Clip[] = seeds.filter(([kind]) => !dropped(kind)).map(([kind, content, app, ago], i) => {
  const t = now - ago * MIN;
  const base = {
    id: nextId++,
    kind,
    hasHtml: kind === "text" && i % 3 === 0,
    thumbPath: null,
    imagePath: null,
    imageSize: null,
    files: null,
    sourceApp: app,
    appIcon: APP_ICONS[app] ?? null,
    pinned: i === 2 || i in COLLECTED,
    collectionId: COLLECTED[i] ?? null,
    createdAt: t - 3 * ago * MIN,
    updatedAt: t,
    useCount: (i * 7) % 5,
    html: null,
    imageBytes: null,
    ocrText: null,
    // A pinned clip with its own global shortcut.
    shortcut: i === 18 ? "Alt+Shift+A" : null,
  } satisfies Partial<Clip>;
  if (kind === "image") {
    const [from, to, w, h, lines] = content as ImageSeed;
    return {
      ...base,
      preview: "",
      text: null,
      thumbPath: svgImage(from, to, 64, 64),
      imagePath: svgImage(from, to, w, h, lines),
      imageSize: [w, h],
      imageBytes: Math.round(w * h * 0.6),
      ocrText: lines ? lines.join("\n") : "",
    };
  }
  if (kind === "files") {
    const files = content as string[];
    return { ...base, preview: files.join("\n"), text: null, files };
  }
  const text = content as string;
  return { ...base, preview: text.slice(0, 500), text };
});

// Older history that get_clips doesn't load (it returns the newest 2 000 unpinned): only search_clips finds it.
const WORDS = ["invoice", "budget", "roadmap", "release", "kickoff", "migration", "retro", "onboarding", "postmortem", "contract"];
const APPS = ["outlook.exe", "chrome.exe", "code.exe", "notion.exe", "teams.exe"];
let archive: Clip[] = Array.from({ length: emptyParam === "" ? 0 : 2400 }, (_, n) => {
  const word = WORDS[n % WORDS.length];
  const text = `Archived note ${n + 1}: ${word} follow-up for Q${(n % 4) + 1}`;
  const t = now - (30 + n) * 24 * 60 * MIN;
  return {
    id: 100_000 + n,
    kind: "text",
    preview: text,
    text,
    html: null,
    imageBytes: null,
    hasHtml: false,
    thumbPath: null,
    imagePath: null,
    imageSize: null,
    files: null,
    sourceApp: APPS[n % APPS.length],
    appIcon: APP_ICONS[APPS[n % APPS.length]] ?? null,
    pinned: false,
    createdAt: t,
    updatedAt: t,
    useCount: 0,
    ocrText: null,
    shortcut: null,
    collectionId: null,
  };
});

/** Stand-in for the FTS5 prefix query: every non-`app:` word must prefix-match a word of the text. */
function searchArchive(query: string, limit: number): ClipSummary[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const apps = tokens.filter((t) => t.startsWith("app:")).map((t) => t.slice(4).replace(/\.exe$/, "")).filter(Boolean);
  const words = tokens.filter((t) => !t.startsWith("app:"));
  return [...clips, ...archive]
    .filter((c) => {
      const haystack = `${c.text ?? ""} ${c.ocrText ?? ""} ${c.sourceApp ?? ""}`.toLowerCase().split(/[^\p{L}\p{N}]+/u);
      const app = c.sourceApp?.toLowerCase().replace(/\.exe$/, "") ?? "";
      return words.every((w) => haystack.some((h) => h.startsWith(w))) && (!apps.length || apps.some((a) => app.includes(a)));
    })
    .slice(0, limit)
    .map(summary);
}

const summary = ({ text: _t, html: _h, imageBytes: _b, ...rest }: Clip): ClipSummary => rest;

let nextSnippetId = 1;
const snippet = (name: string, body: string, shortcut: string | null, minutesAgo: number): Snippet => ({
  id: nextSnippetId++,
  name,
  body,
  shortcut,
  createdAt: now - minutesAgo * MIN,
  updatedAt: now - minutesAgo * MIN,
});
let snippets: Snippet[] = [
  snippet("Email signature", "Best regards,\nMarta López\nProduct Designer · Wincy", "Ctrl+Alt+S", 300),
  snippet("Meeting notes header", "## Notes — {date} {time}\nAttendees: \nAgenda:\n- ", null, 900),
  snippet("Bug report template", "**Steps to reproduce**\n1. \n\n**Expected**\n\n**Actual**\n\nVersion: Wincy 0.3.0 · {datetime}", "Alt+Shift+B", 2000),
  snippet("Quote the clipboard", "> {clipboard}\n\n— copied on {date}", null, 4000),
  snippet("Literal braces", "Use {{date} to type a literal {date} tag.", null, 6000),
];
if (emptyParam === "") snippets = [];

// Combos "another app" already owns, so the conflicts list has something to show.
const TAKEN_ELSEWHERE = new Set(["Ctrl+Alt+S"]);

function shortcutConflicts(): string[] {
  return [
    ...clips.filter((c) => c.shortcut && TAKEN_ELSEWHERE.has(c.shortcut)).map((c) => `${c.shortcut} (pin)`),
    ...snippets.filter((s) => s.shortcut && TAKEN_ELSEWHERE.has(s.shortcut)).map((s) => `${s.shortcut} (snippet)`),
  ];
}

/** The backend's uniqueness rule across the main, pin and snippet shortcuts. */
function assertFreeShortcut(shortcut: string, own: { clip?: number; snippet?: number }) {
  const used =
    shortcut === settings.shortcut ||
    clips.some((c) => c.shortcut === shortcut && c.id !== own.clip) ||
    snippets.some((s) => s.shortcut === shortcut && s.id !== own.snippet);
  if (used) throw `${shortcut} is already used by Wincy`;
}

function shortcutsChanged() {
  setStatus({ shortcutConflicts: shortcutConflicts() });
}

let settings: Settings = {
  shortcut: "Alt+V",
  maxItems: 1000,
  launchAtStartup: true,
  pasteDirectly: true,
  captureImages: true,
  ignoredApps: ["bitwarden.exe", "1password.exe", "keepass.exe", "keepassxc.exe", "enpass.exe", "dashlane.exe", "lastpass.exe", "nordpass.exe", "proton pass.exe"],
  // `?theme=dark` / `?theme=light` in the dev URL.
  theme: (new URLSearchParams(location.search).get("theme") as Settings["theme"] | null) ?? "system",
  language: "system",
  checkUpdates: true,
  accent: "windows",
  ignoreSecrets: true,
  expireDays: 0,
  ocrImages: true,
  // `?glass` in the dev URL starts in the glass style.
  style: new URLSearchParams(location.search).has("glass") ? "glass" : "classic",
  transparency: "medium",
  // `?welcome` in the dev URL starts with the first-run welcome.
  onboardingDone: !new URLSearchParams(location.search).has("welcome"),
};
let paused = false;

// `?shortcut-error` in the dev URL starts as if Alt+V were taken by another app.
let status: Status = {
  shortcutError: new URLSearchParams(location.search).has("shortcut-error") ? "HotKey already registered" : null,
  systemAccent: "#C239B3",
  logDir: "C:\\Users\\me\\AppData\\Local\\dev.wincy.app\\logs",
  shortcutConflicts: [],
  // `?portable` in the dev URL behaves like the portable zip build.
  portable: new URLSearchParams(location.search).has("portable"),
  // `?store` behaves like the Microsoft Store package.
  store: new URLSearchParams(location.search).has("store"),
};
status.shortcutConflicts = shortcutConflicts();

function setStatus(patch: Partial<Status>) {
  status = { ...status, ...patch };
  emit("status-changed", { ...status });
}

const listeners = new Map<string, Set<(payload: never) => void>>();

function emit<K extends keyof EventMap>(name: K, payload: EventMap[K]) {
  listeners.get(name)?.forEach((h) => (h as (p: EventMap[K]) => void)(payload));
}

export function mockListen<K extends keyof EventMap>(name: K, handler: (payload: EventMap[K]) => void): () => void {
  const set = listeners.get(name) ?? new Set();
  listeners.set(name, set);
  set.add(handler);
  return () => set.delete(handler);
}

function find(id: unknown): Clip {
  const clip = clips.find((c) => c.id === id) ?? archive.find((c) => c.id === id);
  if (!clip) throw `clip ${String(id)} not found`;
  return clip;
}

function ordered(): Clip[] {
  // Like the backend: loose pins, then each collection in its order, then the rest by date.
  const place = (c: Clip) => collections.find((col) => col.id === c.collectionId)?.position ?? -1;
  return [...clips].sort((a, b) => Number(b.pinned) - Number(a.pinned) || place(a) - place(b) || b.updatedAt - a.updatedAt);
}

/** Like the backend, the multi commands act on any id, also rows only the index returns. */
const named = (ids: unknown) => [...clips, ...archive].filter((c) => (ids as number[]).includes(c.id));

function changed() {
  // Pinned clips are always loaded.
  clips = [...clips, ...archive.filter((c) => c.pinned)];
  archive = archive.filter((c) => !c.pinned);
  queueMicrotask(() => emit("clips-changed", null));
}

export async function mockInvoke<T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  const result = ((): unknown => {
    switch (cmd) {
      case "get_clips":
        return { clips: ordered().map(summary), total: clips.length + archive.length, collections: [...collections].sort((a, b) => a.position - b.position) };
      case "search_clips":
        return searchArchive(String(args.query), Number(args.limit));
      case "paste_text":
        console.info(`[mock] paste text (${String(args.text).length} chars)`);
        return null;
      case "set_clip_shortcut": {
        const clip = find(args.id);
        const shortcut = (args.shortcut as string | null) ?? null;
        if (!clip.pinned) throw "Only pinned clips can have a shortcut";
        if (shortcut) assertFreeShortcut(shortcut, { clip: clip.id });
        clip.shortcut = shortcut;
        shortcutsChanged();
        changed();
        return null;
      }
      case "get_snippets":
        return [...snippets].sort((a, b) => a.name.localeCompare(b.name));
      case "save_snippet": {
        const input = args.snippet as SnippetInput;
        const name = input.name.trim();
        if (name.length < 1 || name.length > 80) throw "The name must be 1 to 80 characters";
        if (input.body.length < 1 || input.body.length > 100_000) throw "The text must be 1 to 100 000 characters";
        if (input.shortcut) assertFreeShortcut(input.shortcut, { snippet: input.id ?? undefined });
        const existing = snippets.find((x) => x.id === input.id);
        const saved: Snippet = existing
          ? { ...existing, name, body: input.body, shortcut: input.shortcut, updatedAt: Date.now() }
          : { id: nextSnippetId++, name, body: input.body, shortcut: input.shortcut, createdAt: Date.now(), updatedAt: Date.now() };
        snippets = [...snippets.filter((x) => x.id !== saved.id), saved];
        shortcutsChanged();
        queueMicrotask(() => emit("snippets-changed", null));
        return saved;
      }
      case "delete_snippet":
        snippets = snippets.filter((x) => x.id !== args.id);
        shortcutsChanged();
        queueMicrotask(() => emit("snippets-changed", null));
        return null;
      case "paste_snippet":
        console.info(`[mock] paste snippet #${String(args.id)}`);
        return null;
      case "export_history":
        return { clips: clips.length + archive.length, snippets: snippets.length };
      case "import_history":
        return { added: 12, merged: 30, skipped: 2, snippets: 1 };
      case "get_clip":
        return { ...find(args.id) };
      case "paste_clip": {
        const clip = find(args.id);
        clip.updatedAt = Date.now();
        clip.useCount++;
        console.info(`[mock] paste #${clip.id} (plain: ${String(args.plain)})`);
        changed();
        return null;
      }
      case "toggle_pin": {
        const clip = find(args.id);
        clip.pinned = !clip.pinned;
        if (!clip.pinned) clip.collectionId = null;
        if (!clip.pinned && clip.shortcut) {
          clip.shortcut = null;
          shortcutsChanged();
        }
        changed();
        return clip.pinned;
      }
      case "delete_clip":
      case "delete_clips": {
        const ids = (args.ids as number[] | undefined) ?? [args.id];
        clips = clips.filter((c) => !ids.includes(c.id));
        archive = archive.filter((c) => !ids.includes(c.id));
        shortcutsChanged();
        changed();
        return null;
      }
      case "set_clips_pinned":
        for (const clip of named(args.ids)) {
          clip.pinned = Boolean(args.pinned);
          if (!clip.pinned) clip.shortcut = clip.collectionId = null;
        }
        shortcutsChanged();
        changed();
        return null;
      case "save_collection": {
        const name = String(args.name).trim();
        if (name.length < 1 || name.length > 40) throw "collection-name-invalid";
        if (collections.some((c) => c.id !== args.id && c.name.toLowerCase() === name.toLowerCase())) throw "collection-name-taken";
        const existing = collections.find((c) => c.id === args.id);
        const saved: Collection = existing
          ? { ...existing, name }
          : { id: nextCollectionId++, name, position: Math.max(-1, ...collections.map((c) => c.position)) + 1, createdAt: Date.now() };
        collections = [...collections.filter((c) => c.id !== saved.id), saved];
        changed();
        return saved;
      }
      case "delete_collection":
        collections = collections.filter((c) => c.id !== args.id);
        for (const clip of clips) if (clip.collectionId === args.id) clip.collectionId = null;
        changed();
        return null;
      case "reorder_collections":
        collections = collections.map((c) => {
          const position = (args.ids as number[]).indexOf(c.id);
          return position < 0 ? c : { ...c, position };
        });
        changed();
        return null;
      case "set_clips_collection": {
        const collectionId = (args.collectionId as number | null) ?? null;
        if (collectionId !== null && !collections.some((c) => c.id === collectionId)) throw "Collection not found";
        for (const clip of named(args.ids)) {
          clip.collectionId = collectionId;
          if (collectionId !== null) clip.pinned = true;
        }
        changed();
        return null;
      }
      case "clear_history":
        clips = clips.filter((c) => c.pinned);
        changed();
        return null;
      case "get_settings":
        return { ...settings };
      case "save_settings": {
        const next = args.settings as Settings;
        if (/(^|\+)Super\+L$/.test(next.shortcut)) {
          setStatus({ shortcutError: "HotKey already registered" });
          throw `Shortcut "${next.shortcut}" is reserved by Windows`;
        }
        if (status.shortcutError) setStatus({ shortcutError: null });
        settings = { ...next, ignoredApps: [...next.ignoredApps] };
        emit("settings-changed", { ...settings });
        return { ...settings };
      }
      case "get_paused":
        return paused;
      case "set_paused":
        paused = Boolean(args.paused);
        emit("settings-changed", { ...settings });
        return paused;
      case "set_preview":
        emit("preview-clip", { id: (args.id as number | null) ?? null });
        return null;
      case "zoom_preview":
        emit("preview-zoom", null);
        return null;
      case "get_status":
        return { ...status };
      case "copy_diagnostics":
        return `Wincy dev (browser mock)\nclips: ${clips.length}`;
      case "hide_window":
      case "open_data_dir":
      case "open_log_dir":
        console.info(`[mock] ${cmd}`);
        return null;
      default:
        throw `unknown command ${cmd}`;
    }
  })();
  return result as T;
}
