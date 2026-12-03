# Wincy — Architecture & contract

Wincy is an open-source, keyboard-first clipboard manager for Windows 10/11 (Tauri v2 + Rust + React 19).
It lives in the system tray; **Alt+V** opens a command palette **next to the mouse cursor**; type to fuzzy-filter,
↑/↓ to select, **Enter** pastes into the previously focused app, **Shift+Enter** pastes as plain text.

This file is the **single source of truth** shared by the backend (Rust), the frontend (React) and the docs/website.
If you change a name here you must change it on both sides.

Repository: `https://github.com/devnielo/wincy` (website: `https://devnielo.github.io/wincy/`). A fork must change these URLs
(updater endpoint in `tauri.conf.json`, READMEs, `src/components/SettingsView.tsx`, `website/astro.config.mjs`, `website/src/consts.ts`).

## Layout

```
/                       app (Vite + React + TS) — package.json, index.html, vite.config.ts
├── src/                frontend
├── src-tauri/          Rust backend (Tauri v2)
├── website/            Astro site for GitHub Pages (independent package.json)
├── assets/logo.svg     master logo (icons generated with `pnpm tauri icon assets/logo.svg`)
├── docs/               ARCHITECTURE.md (this), RELEASING.md, SIGNING.md, STORE.md
├── packaging/winget/   winget manifest templates + render script
├── packaging/msix/     Microsoft Store package: AppxManifest.xml template + build.ps1
└── .github/            workflows (ci, release, pages), issue templates
```

## Backend (src-tauri/src)

| file | responsibility |
|---|---|
| `main.rs` | calls `wincy_lib::run()` (windows_subsystem = "windows") |
| `lib.rs` | builder, plugins (single-instance, log, global-shortcut, autostart, updater, process, opener, dialog), setup (builds both windows from `tauri.conf.json`, which has `create: false`, so the WebView2 profile folder can follow `paths.rs`), command registration |
| `db.rs` | SQLite via `rusqlite` (bundled). Schema, queries, dedupe, trimming. `secure_delete=ON`, and a WAL checkpoint after `delete_clip`/`clear_history`, so deleted clips are overwritten on disk. A database that fails to open is renamed `wincy.db.corrupt-<unix secs>` (with its `-wal`/`-shm`) and a fresh one is created |
| `clipboard.rs` | Win32 listener (`AddClipboardFormatListener` on a hidden message-only window, own thread — **no polling**), reading formats, privacy filters, writing back to the clipboard |
| `detect.rs` | content-kind detection (pure fn + unit tests) |
| `paste.rs` | restore previous foreground window and simulate Ctrl+V with `enigo` |
| `window.rs` | show/hide palette next to cursor (clamped to the monitor work area), remember previous foreground HWND, vibrancy (`window-vibrancy`: Mica on Win11, Acrylic on Win10), hide on blur; the non-activating `preview` window (placement beside the palette, show/hide, follows palette drags) |
| `tray.rs` | tray icon + menu |
| `settings.rs` | `settings.json` in app config dir; load/save; apply (shortcut, autostart, trimming) |
| `ocr.rs` | Windows OCR worker thread and startup backfill (see v0.2.0) |
| `status.rs` | `Status` (`get_status`, `status-changed`), Windows accent color |
| `icons.rs` | source-app icon cache: extract from the exe at capture time, `<dataDir>/icons/<exe name>.png`, pruned at startup |
| `paths.rs` | every data path (DB, images, settings, logs, WebView2 profile): AppData, or `<exe dir>data` in portable mode (see v0.3.0) |
| `shortcuts.rs` | global shortcuts for pins and snippets: validation (reserved combos, uniqueness), `sync()` registration, dispatch of a pressed shortcut (see v0.3.0) |
| `snippets.rs` | snippet save/delete/paste and variable expansion (pure fn + tests) |
| `transfer.rs` | export / import of history, collections and snippets (see v0.3.0 and "Collections") |
| `commands.rs` | all `#[tauri::command]`s listed below |

### Capture rules
- Triggered by `WM_CLIPBOARDUPDATE`. The privacy checks below and the read run on one snapshot: the clipboard is held open from the first check to the end of the read. Read (in priority order): file list (`CF_HDROP`) → image (`PNG` registered format or `CF_DIBV5`/`CF_DIB`) → text (`CF_UNICODETEXT`) plus optional `HTML Format`.
  Exception: when `Rich Text Format` is present with non-blank text (Office, LibreOffice), text wins over the image — the bitmap is just a rendering of the copied cells/text.
- **Privacy — skip the capture** when any of:
  - the clipboard contains the registered format `ExcludeClipboardContentFromMonitorProcessing` or `Clipboard Viewer Ignore`, or `CanIncludeInClipboardHistory` whose DWORD value is 0 (emitted by Bitwarden, 1Password, KeePassXC, browsers in private mode…);
  - the source process exe name (clipboard owner window → PID → exe file name; fallback: foreground window) matches `settings.ignoredApps` (case-insensitive, compare file names like `bitwarden.exe`; the settings UI appends `.exe` to a name typed without an extension);
  - capture is paused (tray toggle).
- Dedupe by `hash` (SHA-256 of kind + canonical content: text, sorted file list, or PNG bytes). On duplicate, bump `updatedAt` (and replace html/source) — the item moves to the top.
- Empty / whitespace-only text is ignored. Text larger than 1 MB is truncated to 1 MB.
- Images: saved as `<appDataDir>/images/<hash>.png` plus a ≤ 320 px thumbnail `<hash>.thumb.png`. Deleted files when the clip is deleted/trimmed.
- Source-app icons (v0.4.0, `icons.rs`): at capture time (the only moment the full exe path is known) the exe's icon is extracted once per app (`ExtractIconExW`, large size) and cached as `<dataDir>/icons/<lowercased exe name>.png`, beside `images/` (so portable mode keeps it in its data folder) and served through the asset protocol like images. `ClipSummary.appIcon` is looked up by `sourceApp` from an in-memory index, so older clips get the icon as soon as their app is captured again; apps without a cached icon show text only. It is a cache: not exported or imported, and icons of apps no clip names any more are deleted (and forgotten, so a later copy caches them again) at startup and after `delete_clip(s)`, `clear_history` and expiry; trimming at capture leaves them until the next of those.
- After each insert: trim to `settings.maxItems` (pinned items are **never** trimmed and do not count), then emit `clips-changed`.

### Kind detection (`detect.rs`, applies to text)
`color` — whole trimmed text is `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()/rgba()`, `hsl()/hsla()`.
`url` — single token starting with `http://`, `https://`, `ftp://`, `mailto:` or `www.`.
`code` — multi-line (≥ 2 lines) text with code signals (braces/semicolon line endings, indentation, keywords like `function`, `const`, `fn`, `def`, `class`, `import`, `return`, `<div`, `SELECT`…); heuristic, unit-tested.
`text` — everything else. `image` and `files` come from the format, not detection.

### Paste flow (`paste_clip`)
1. Write the clip to the clipboard (text+html for rich paste; text only when `plain = true` or the clip has no html; image as `CF_DIB` + `PNG`; files as `CF_HDROP`). Mark this write as own so the listener only bumps the existing item (same hash). The write fails with "The clipboard is busy, try again" while a capture is reading the clipboard.
2. Hide the palette, `SetForegroundWindow(previousHwnd)`.
3. Wait until all modifier keys (Alt/Shift/Ctrl/Win) are physically released (poll `GetAsyncKeyState`, max ~600 ms) — required for Alt+1..9 — then a ~40 ms settle delay.
   If a modifier is still held after ~600 ms, Ctrl+V is skipped (the clip stays on the clipboard).
4. If `settings.pasteDirectly` → `enigo` Ctrl+V. Otherwise only copy.

## Data types (serde `rename_all = "camelCase"` ⇄ TS in `src/types.ts`)

```ts
export type ClipKind = "text" | "url" | "color" | "code" | "image" | "files";

export interface ClipSummary {
  id: number;
  kind: ClipKind;
  preview: string;          // first 500 chars of text (files: newline-joined paths; image: "" )
  hasHtml: boolean;
  thumbPath: string | null; // absolute path of the thumbnail (image only) — use convertFileSrc()
  imagePath: string | null; // absolute path of the full PNG (image only)
  imageSize: [number, number] | null; // width, height
  files: string[] | null;
  sourceApp: string | null; // e.g. "chrome.exe"
  appIcon: string | null;   // absolute path of the source app's cached icon PNG (v0.4.0), null when none — use convertFileSrc()
  pinned: boolean;
  createdAt: number;        // unix ms, first copy
  updatedAt: number;        // unix ms, last copy/paste — list order key
  useCount: number;         // times pasted from Wincy
}

export interface Clip extends ClipSummary {
  text: string | null;      // full text
  html: string | null;
  imageBytes: number | null; // v0.4.0, image only: size of the full PNG on disk (null when the file is missing)
}

export type PalettePosition = "cursor"; // reserved for future "center"
export type Theme = "system" | "light" | "dark";
export type Language = "system" | "en" | "es";

export interface Settings {
  shortcut: string;          // default "Alt+V" (tauri global-shortcut accelerator syntax; the recorder refuses Ctrl(+Shift)+C/V/X/Z/Y/A and Alt+1..9)
  maxItems: number;          // default 1000, range 50..10000 (lowering it in Settings asks for confirmation: it trims at once)
  launchAtStartup: boolean;  // default true
  pasteDirectly: boolean;    // default true (false = only copy to clipboard)
  captureImages: boolean;    // default true
  ignoredApps: string[];     // default ["bitwarden.exe","1password.exe","keepass.exe","keepassxc.exe","enpass.exe","dashlane.exe","lastpass.exe","nordpass.exe","proton pass.exe"]
  theme: Theme;              // default "system"
  language: Language;        // default "system"
  checkUpdates: boolean;     // default true
}
```

## Commands (frontend → Rust, `invoke(name, args)`; args camelCase)

| command | args | returns |
|---|---|---|
| `get_clips` | — | `{ clips: ClipSummary[], total, collections: Collection[] }` (`total` since v0.3.0, `collections` since v0.4.0: see there and "Collections"); `clips` ordered: loose pins, then the pins of each collection in collection order, then the rest (each run by `updatedAt` desc) |
| `get_clip` | `{ id }` | `Clip` |
| `paste_clip` | `{ id, plain }` | `void` (bumps `updatedAt`, `useCount`) |
| `toggle_pin` | `{ id }` | `boolean` new pinned state |
| `delete_clip` | `{ id }` | `void` |
| `clear_history` | — | `void` (keeps pinned) |
| `get_settings` | — | `Settings` |
| `save_settings` | `{ settings }` | `Settings` (applies; error string if shortcut cannot be registered) |
| `hide_window` | — | `void` (restores previous foreground window, no paste) |
| `get_paused` / `set_paused` | — / `{ paused }` | `boolean` |
| `open_data_dir` | — | `void` (opens app data folder in Explorer) |
| `set_preview` | `{ id: number \| null }` | `void` — `id`: position + show the preview panel without activating it and emit `preview-clip` to it; `null`: hide it. A negative id is the snippet `-id` (v0.3.0): the backend only forwards it, the preview window loads it with `get_snippets` |

Errors are returned as `string`.

## Events (Rust → frontend, `listen(name)`)
| event | payload | when |
|---|---|---|
| `clips-changed` | none | after insert/bump/delete/pin/clear/trim |
| `palette-shown` | `{ view: "palette" \| "settings" }` | every time the window is shown (shortcut, tray, second instance) — frontend resets query, selects index 0, focuses search |
| `settings-changed` | `Settings` | after settings were saved or paused toggled (`Settings` has no paused field: call `get_paused` on receipt) |
| `preview-clip` | `{ id: number }` | sent only to the `preview` window by `set_preview` |
| `preview-zoom` | — | v0.4.0: sent only to the `preview` window by `zoom_preview`; it switches its image between fit and 100% |

## Window
Label `main`, created hidden at startup and reused (show/hide only — instant open). `decorations: false`, `transparent: true`,
`alwaysOnTop: true`, `skipTaskbar: true`, `resizable: false`, `shadow: true`, size 600×460 logical px (list only; the content preview lives in the `preview` window). Hidden on focus loss and on Esc.
Shown next to the cursor (top-left at cursor + 8 px, flipped/clamped to stay inside the monitor work area).
The paste target is the window that was in the foreground when the palette opened; taskbar/tray windows and Wincy's own
windows (e.g. its hidden tray-menu window) are never used (opened from the tray, Windows activates the app below the palette when it hides).
Re-opening while the palette itself is focused keeps the previous target.
Body background must be transparent so vibrancy shows; UI draws a semi-transparent surface on top.

The palette is **draggable** by its header (search bar row, outside the input and buttons) via `data-tauri-drag-region`
(`core:window:allow-start-dragging`). The dragged position is not remembered: the next open is next to the cursor again.

### Preview panel (second window)
Label `preview`, same frontend bundle (the frontend renders `PreviewWindow` when the current window label is `preview`).
Created hidden at startup, `decorations: false`, `transparent: true`, `alwaysOnTop: true`, `skipTaskbar: true`, `resizable: false`,
`shadow: true`, `focus: false`, size 560×560 logical px, same vibrancy as the palette. It must **never take focus**: extended style
`WS_EX_NOACTIVATE` set at setup and shown with `ShowWindow(SW_SHOWNOACTIVATE)` (not Tauri `show()`), so the palette keeps focus and
its hide-on-blur is not triggered. Mouse wheel / scrollbar / text selection work without activation.
Placement (`set_preview`): beside the palette with an 8 px gap — right side if it fits in the palette's monitor work area, else left,
else the side with more room; top aligned with the palette, clamped vertically to the work area. It is re-placed when the palette moves
(drag) and hidden whenever the palette hides, the view switches to settings, the preview is toggled off, or no clip is selected.
The palette calls `set_preview` (debounced ~80 ms) whenever the selected clip changes by keyboard or mouse hover.
The panel shows the full content large with scrolling (vertical and, for code, horizontal): text/code/url, a big swatch + HEX/RGB(A)/HSL for colors,
the image at full available size, the file list, and the metadata (source app, dates, uses, chars/lines, image size, pinned/rich chips).

### Mouse-first actions (every shortcut has a button)
Palette header: kind filter buttons + **Settings** (gear) button. Each row on hover/selection shows icon buttons **Pin/Unpin** and **Delete**.
Footer: buttons **Paste**, **Paste as plain text**, **Pin/Unpin**, **Delete** (act on the selected clip), and on the right **Pause/Resume capture**,
**Preview on/off**, **Settings**. Buttons use icon + short label (icon-only where space is tight, with an accessible label and a tooltip that
mentions the keyboard shortcut). Buttons must not steal focus from the search input (`preventFocusOnPress` / mousedown preventDefault).
Settings view: a back button (already present) returns to the palette.

## Frontend keyboard map
| keys | action |
|---|---|
| type | fuzzy filter (Fuse.js over `preview`, `sourceApp`, `kind`; threshold ~0.35; empty query = original order) |
| ↑ / ↓, PageUp/PageDown, Home/End (Ctrl+Home/End) | move selection |
| Enter | paste (multi-selection: see there) |
| Shift+Enter | paste as plain text |
| Alt+1 … Alt+9 | paste the Nth visible item (pins are first, so Alt+1 = first pin; date group headers are not items) |
| Ctrl+P | pin / unpin (multi-selection: see there) |
| Ctrl+Delete | delete item (multi-selection: see there) |
| Tab / Shift+Tab | cycle kind filter: all → text → url → color → code → image → files |
| Ctrl+Space | toggle the preview panel |
| Ctrl+0 | image selected and preview on: switch the preview's image between fit and 100% (v0.4.0) |
| Ctrl+, | open settings |
| Ctrl+K | quick actions for the selected clip (v0.3.0); with 2+ clips marked, **Move to collection** (v0.4.0) |
| Ctrl+Click / Shift+Click, Ctrl+Enter, Shift+↑/↓, Ctrl+A | multi-selection (v0.4.0, see "Multi-selection"): toggle a clip / mark a range, toggle the selected row, extend the range, mark all visible clips |
| Esc | clear the multi-selection if any (v0.4.0); then clear query if any; else, when a kind filter shows an empty list, back to **All** (v0.4.0); otherwise hide window (settings view: back to palette) |

## Updater
`tauri-plugin-updater`, endpoint `https://github.com/devnielo/wincy/releases/latest/download/latest.json`,
pubkey (minisign, also in `tauri.conf.json`):
`dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IDYzNkRBMzY4QzU3QzRBQUYKUldTdlNuekZhS050WTBBazNwM0N2WWZxajkzN2cwODk3Zmk4a0FiUHp6Q1hvOTN1dzdCaTMwMFcK`
Private key lives outside the repo (`%USERPROFILE%\.tauri\wincy.key`, no password) and goes into the GitHub secret
`TAURI_SIGNING_PRIVATE_KEY`. Bundle target: **NSIS only**, `installMode: "currentUser"`, `createUpdaterArtifacts: true`.
The updater plugin is not registered in the Microsoft Store build (see "Microsoft Store package" below).

## i18n
Frontend: tiny dictionary in `src/i18n.ts` (`en`, `es`), `language: "system"` uses `navigator.language`.
Website: Astro i18n routing, `en` default at `/`, Spanish at `/es/`.

## v0.2.0 additions (binding)

### Settings (new fields, serde defaults keep old files valid)
```ts
export type Accent = "windows" | "blue" | "violet" | "teal" | "green" | "orange" | "rose" | "graphite";
interface Settings {
  // …existing fields…
  accent: Accent;          // default "windows" = the Windows accent color (falls back to "blue" if unavailable)
  ignoreSecrets: boolean;  // default true — don't save clips that look like secrets (see below)
  expireDays: number;      // default 0 = never; 1..365 — delete UNPINNED clips whose updatedAt is older than N days
  ocrImages: boolean;      // default true — recognize text in images with the built-in Windows OCR
  style: "classic" | "glass"; // default "classic" — glass: Acrylic backdrop + translucent surfaces
  transparency: "low" | "medium" | "high"; // default "medium" — glass only; CSS only (`--glass-a`), the native backdrop does not change with it
  onboardingDone: boolean; // v0.4.0 — false only on a fresh install until the welcome is finished or skipped (see "First-run welcome")
}
```

### ClipSummary (new field)
`ocrText: string | null` — first 500 chars of the text recognized in an image (image clips only; `""` when OCR found nothing,
`null` when not processed yet or OCR disabled/unavailable). Included in fuzzy search. `Clip` (from `get_clip`) carries the full OCR text in the same field.
DB: schema `user_version` 2 adds `ocr_text TEXT` (nullable).

### OCR (backend)
`Windows.Media.Ocr` via the `windows` crate (`OcrEngine::TryCreateFromUserProfileLanguages`; if `None` — no OCR language installed — log once and skip).
Runs on a dedicated low-priority worker thread fed by a channel (never on the clipboard listener thread): after an image is captured
(when `ocrImages`), and at startup as a backfill of up to 200 most recent images with `ocr_text IS NULL`. Images larger than
`OcrEngine::MaxImageDimension` are downscaled first. Writes `ocr_text` (trimmed, lines joined with `\n`), then emits `clips-changed`.

### Secret detection (`detect.rs`, pure + unit tests)
`looks_secret(text) -> Option<&'static str>` (the matched pattern name), high precision only, evaluated on the trimmed text (skip if > 8 KB):
PEM private key block (`-----BEGIN … PRIVATE KEY-----`); JWT (3 base64url segments whose header decodes to JSON containing `"alg"`);
AWS access key id (`AKIA|ASIA` + 16 `[0-9A-Z]`); GitHub tokens (`ghp_|gho_|ghu_|ghs_|ghr_` + 36 alnum, `github_pat_…`); Slack (`xox[abprs]-…`);
Stripe live keys (`sk_live_|rk_live_`); Google API key (`AIza` + 35 `[0-9A-Za-z_-]`); OpenAI/Anthropic (`sk-proj-…`, `sk-ant-…`);
a payment card number (whole text is 13–19 digits with optional spaces/dashes, first digit 2–6, and passes Luhn).
When `ignoreSecrets` and it matches, the capture is skipped (logged as "skipped: secret pattern <name>", never the content).
Must NOT match: prose, UUIDs, git SHAs, phone numbers, IBAN-less numbers failing Luhn, base64 images, URLs with tokens are out of scope.

### Expiry
When `expireDays > 0`: delete unpinned clips older than N days (and their image files) at startup, every hour, and right after `save_settings`; emit `clips-changed` if anything was deleted.

### Status, shortcut failure, logging, diagnostics
| command | args | returns |
|---|---|---|
| `get_status` | — | `Status` |
| `copy_diagnostics` | — | `string` (also written to the clipboard as an own write — not captured) |
| `open_log_dir` | — | `void` |

```ts
interface Status {
  shortcutError: string | null; // set when the configured shortcut could not be registered (at startup or later); null when OK
  systemAccent: string | null;  // Windows accent color "#rrggbb" (UISettings Accent), null if unavailable
  logDir: string;
}
```
Event `status-changed` (payload `Status`) whenever any field changes (shortcut registered/failed, Windows accent changed — listen to `UISettings.ColorValuesChanged` or re-read on `palette-shown`).
If the shortcut fails at startup: log it, set the tray tooltip to "Wincy — shortcut unavailable" (localized), and show the palette window in the `settings` view so the user sees the banner and can record another shortcut.
Logging: `tauri-plugin-log` to a file in the app log dir (`%LOCALAPPDATA%\dev.wincy.app\logs`), level Info (Debug in debug builds), size-rotated (~1 MB, keep a few). Replace every `eprintln!`.
**Privacy: never log clip contents, OCR text or ignored-app lists' matches beyond the exe name.** Diagnostics = app version, Windows version/build, settings
(ignoredApps as a count), clip count, OCR availability, and the last ~200 log lines.
Frontend logs caught invoke/updater errors through `@tauri-apps/plugin-log` (`log:default` permission on both windows).

### Theme (Firefox-like picker) and native backdrop
Settings → Appearance shows Firefox-style visual cards: **mode** cards System / Light / Dark (each with a mini palette preview) and a row of round **accent** swatches
(Windows, Blue, Violet, Teal, Green, Orange, Rose, Graphite; the Windows swatch shows the current system accent). The accent drives the CSS accent tokens (selection bar, active filter,
focus rings, switches, primary buttons) in both windows, with a subtle accent tint on the surface; text on accent must keep WCAG AA contrast (pick light/dark foreground per accent).
The native Mica/Acrylic backdrop follows the **app** theme: on settings change call `set_theme(Some(Light|Dark))` / `None` for system on both windows.
Glass: the backdrop is Acrylic with one fixed tint (Windows 11 22H2+ ignores the tint anyway), re-applied only when theme or style change. **Transparency** is the CSS surface opacity
`--glass-a` (low 0.8, medium 0.62, high 0.45; +0.08 in dark), and glass overrides `--muted` (`#52525b` / `#d4d4d8`): with these, body and secondary text keep 4.5:1 over a black (light theme)
or white (dark theme) desktop behind the weakest backdrop (Windows 10 Acrylic). Accent-coloured text can drop to about 3.6:1 there at High.

### Search: filter by source app
Query tokens `app:<term>` (case-insensitive, may be repeated = OR) keep only clips whose `sourceApp` (without `.exe`) contains `<term>`; the rest of the query goes to Fuse.
Parser is a pure function with tests. Example: `app:code debounce`, `app:chrome app:edge`.

## v0.3.0 additions (binding)

### 1. Quick actions (Ctrl+K)
Ctrl+K (and a footer **Actions** button) opens an action list over the palette for the selected clip, filterable by typing, ↑/↓ + Enter to run, Esc to close.
Text transforms run in the frontend (pure functions in `src/lib/transforms.ts`, unit-tested) and paste the result as **plain text** with `paste_text`
(the original clip is not modified; the transformed text is an own write and is not captured):
UPPERCASE, lowercase, Title Case, Trim, Collapse whitespace, Remove line breaks, Format JSON, Minify JSON, Base64 encode, Base64 decode, URL encode, URL decode
(only show actions that apply: e.g. JSON actions only when the text parses as JSON; decode actions only when decoding succeeds and yields valid UTF-8 text).
Kind-specific: url → **Open in browser** (opener `openUrl`, http/https/mailto only); files → **Show in Explorer** (opener `revealItemInDir`, first file);
color → **Copy as HEX / RGB / HSL** (pastes that format). Any text clip → **Save as snippet**. Pinned clip → **Set shortcut…**.

| command | args | returns |
|---|---|---|
| `paste_text` | `{ text }` | `void` — same paste flow as `paste_clip` (hide, restore focus, wait modifiers, Ctrl+V) with plain text; max 1 MB |

### 2. Snippets (templates)
New table `snippets(id INTEGER PK, name TEXT NOT NULL, body TEXT NOT NULL, shortcut TEXT NULL UNIQUE, created_at, updated_at)` (schema `user_version` 3).
```ts
interface Snippet { id: number; name: string; body: string; shortcut: string | null; createdAt: number; updatedAt: number }
```
Variables expanded at paste time (backend, pure fn + tests): `{date}` (local short date), `{time}` (HH:MM), `{datetime}`, `{clipboard}` (current clipboard text), `{{` → `{`.
Unknown `{name}` is left as is. Palette: a new kind filter **Snippets** (last in the Tab cycle, icon `Braces` or `FileText`); rows show the name and a body preview; Enter pastes the expanded body (plain text);
search covers name + body. Settings → **Snippets** section: list, add, edit (name, body, shortcut recorder), delete with confirm.

| command | args | returns |
|---|---|---|
| `get_snippets` | — | `Snippet[]` (by name) |
| `save_snippet` | `{ snippet: { id: number \| null, name, body, shortcut } }` | `Snippet` (validates name 1..80 chars, body 1..100 000 chars, shortcut via the same rules as the main shortcut and unique across main/pins/snippets) |
| `delete_snippet` | `{ id }` | `void` |
| `paste_snippet` | `{ id }` | `void` |
Event `snippets-changed` (no payload).

### 3. Global shortcuts for pinned clips
`ClipSummary.shortcut: string | null` (DB column `clips.shortcut TEXT NULL UNIQUE`, same migration). Only pinned clips may have one; unpinning or deleting clears it.
Pressing it pastes that clip directly into the focused app **without showing the palette** (same paste flow; previous foreground = current foreground window).
All pin and snippet shortcuts are registered at startup and on change; a shortcut that fails to register is reported in `Status.shortcutConflicts: string[]` (human-readable, e.g. `"Alt+Shift+M (pin)"`) and shown in Settings.
The recorder rejects the same reserved combos as the main shortcut and anything already used by Wincy. The backend also rejects a pin/snippet shortcut without Ctrl, Alt or Win (F-keys excepted) and never registers such a stored one.
A pin/snippet shortcut pressed while a Wincy window is in front is ignored and emits `shortcut-in-use` (no payload): the WebView never sees a registered combo, so the recorder shows "already used by Wincy" on that event. Pastes from shortcuts run one at a time.
Row UI: a small keycap with the shortcut next to the pin icon.

| command | args | returns |
|---|---|---|
| `set_clip_shortcut` | `{ id, shortcut: string \| null }` | `void` (error if not pinned, invalid, or in use) |

### 4. Export / import
Settings → Data: **Export…** and **Import…** using `tauri-plugin-dialog` save/open dialogs (filter `*.wincy.json`).
Format: `{ "format": "wincy-export", "version": 1, "exportedAt": <ms>, "clips": [ … ], "snippets": [ … ] }` (version 2 since v0.4.0, see "Collections"); each clip has kind, text, html, files, sourceApp, pinned, shortcut, createdAt, updatedAt, useCount, ocrText,
and for images `imagePng` as base64 only when the user ticks **Include images** (default on). Settings are NOT exported (machine-specific).
Import validates strictly (format/version, types, max file 512 MB, max 100 000 clips, base64 decodes to a real PNG), merges by content hash (existing clips keep their data; pinned/shortcut from the file win only if the existing one is unpinned),
skips secrets when `ignoreSecrets`, recomputes kinds via `detect.rs`, regenerates thumbnails, re-queues OCR for images without text, then trims and emits `clips-changed`/`snippets-changed`.

| command | args | returns |
|---|---|---|
| `export_history` | `{ path, includeImages }` | `{ clips: number, snippets: number }` |
| `import_history` | `{ path }` | `{ added: number, merged: number, skipped: number, snippets: number }` |

### 5. Portable build
If a file named `portable` exists next to `wincy.exe`, all data (DB, images, settings, logs, WebView2 profile) lives in `<exe dir>\data\` instead of AppData — route every path through one helper `paths.rs` (`data_dir`, `config_dir`, `log_dir`); set the WebView2 user data folder accordingly.
In portable mode: "Start with Windows" is hidden/disabled (and autostart is never registered), auto-update is replaced by "a new version is available → open download page" (the updater can't replace a portable exe in place).
`Status.portable: boolean`. Release workflow also uploads `Wincy_<version>_x64-portable.zip` containing `wincy.exe`, the `portable` marker and a short `README.txt` (EN/ES).

### 6. Large histories: full-text index
FTS5 table `clips_fts(text, ocr_text, source_app, content='clips', content_rowid='id', tokenize='unicode61 remove_diacritics 2')` kept in sync by triggers (same migration; backfilled once).
`get_clips` returns `{ clips: ClipSummary[], total: number }`: all pinned + the newest 2 000 unpinned. When `total` exceeds what was loaded, the frontend also calls
`search_clips { query, limit: 200 }` (FTS5 prefix query over the words that are not `app:` tokens; `app:` filters applied in SQL) and merges those results (dedupe by id) after the Fuse results.
Below 2 000 clips behaviour is unchanged (Fuse only).

| command | args | returns |
|---|---|---|
| `search_clips` | `{ query, limit }` | `ClipSummary[]` (limit clamped to 1..1000; clips `get_clips` did not load first, then pinned first and `updatedAt` desc; `app:x.exe` means `app:x`; query max 4096 bytes) |

### Capabilities and boundary rules
- Palette (`main`): the opener is limited to `opener:allow-open-url` for `http`, `https` and `mailto` URLs plus `opener:allow-reveal-item-in-dir` (no `openPath`, no other schemes); `dialog:allow-save` and `dialog:allow-open` for export/import. The preview window keeps events + log only.
- `export_history` / `import_history` accept only absolute paths ending in `.json` (any case); the save dialog appends `.wincy.json` when the typed name has none.
- An empty `shortcut` string in `save_snippet` / `set_clip_shortcut` means none. The backend rejects reserved combos and duplicates (case and modifier order ignored) for pins and snippets; changing the main shortcut is refused while a pin or snippet uses it.
- Export refuses to write a file over the 512 MB import limit (suggests exporting without images).
- Export with **Include images** off still lists image clips (with `ocrText`, without `imagePng`); importing them counts them as `skipped`.

## Unreleased additions (binding)

### Date groups and empty states (v0.4.0, frontend only)
- With no query, the clip list is split by small sticky headers: **Pinned**, **Today**, **Yesterday**, **This week**, **Older**. Buckets come from `updatedAt` in
  `src/lib/dateGroups.ts` (pure, tested): local calendar days; "This week" is the 5 days before yesterday (last 7 days, no locale week start). Recomputed when the clips change and on every `palette-shown`.
- Headers are extra virtual rows (26 px) in `ClipList`, not items: `selectedIndex`, the arrow keys and Alt+1..9 count clips only. While a query is active (ranked results) and in the snippets filter there are no headers.
- Empty states (`EmptyState.tsx`): no history (brand mark, the open shortcut as a keycap); no search results (names the query and the kind filter, **Clear search** = Esc);
  nothing in a kind filter (**Show all clips** = Esc); no snippets (**Settings → Snippets** = Ctrl+,). Their buttons never take focus from the search input.
- Dev mock URL params: `?empty` (no clips, no snippets), `?empty=<kind>` (none of that kind), `?kind=<filter>`, `?q=<query>`.

### Multi-selection (v0.4.0)
Several clips can be marked in the palette; snippets cannot. The marks are clip ids plus a range anchor, kept by pure functions in `src/lib/selection.ts` (tested).
- **Marking**: Ctrl+Click toggles a clip (and makes it the anchor); Shift+Click marks from the anchor to that clip, replacing the marks; Shift+↑/↓ moves the selected row
  and marks from the anchor (the row the first press started on) to it; Ctrl+A marks every visible clip (it no longer selects the query text while the list has clips).
  A plain click still pastes the clicked clip, and plain arrows and hover move the selected row without touching the marks; **Ctrl+Enter** toggles the selected row like Ctrl+Click,
  so the keyboard can mark clips that are not next to each other.
- Marks only name visible clips: changing the query or the kind filter, and every `palette-shown`, clear them; a refresh drops marks of clips that are gone. **Esc** clears the marks first.
- While anything is marked the footer shows "N selected", a **Clear selection** button (Esc) and the actions, which then act on the marks instead of the selected row;
  the per-row Pin/Delete buttons are hidden and, with 2+ marked, Ctrl+K only offers **Move to collection** (see "Collections"; with one marked it is the normal quick actions, for that clip). Marked rows show an accent tint and a check mark (`aria-selected`; the listbox is `aria-multiselectable`).
- **Enter** with 2+ marked: their full texts (`get_clip`), in list order, joined with a Windows line break (CRLF) and pasted with `paste_text`. So it is always **plain text**
  (rich formats cannot be merged; Shift+Enter does the same), it does not bump `updatedAt`/`useCount`, and the 1 MB limit of `paste_text` applies. **Image and file clips are skipped**;
  the footer says how many ("2 skipped: images/files") and Paste is disabled when nothing else is marked. With exactly one clip marked, Enter / Shift+Enter paste it with `paste_clip` as usual.
- **Ctrl+P**: pins every marked clip, or unpins them all when all are already pinned (`set_clips_pinned`).
- **Ctrl+Delete** with 2+ marked opens the same confirm dialog as Settings (`ConfirmDialog.tsx`); its Delete button or a second, separate Ctrl+Delete confirms, Esc cancels and keeps the marks.
  Pinned clips in the selection are deleted too. One marked clip is deleted at once, like a single delete.

| command | args | returns |
|---|---|---|
| `delete_clips` | `{ ids: number[] }` | `void` — one SQL statement (all or nothing), one WAL checkpoint, one `clips-changed`; unknown ids are ignored. `delete_clip` is this with one id |
| `set_clips_pinned` | `{ ids: number[], pinned }` | `void` — sets (does not toggle) the pinned state in one statement, one `clips-changed`; unpinning clears the clips' shortcuts |

### Collections (v0.4.0)
Named groups for pinned clips ("Work", "Addresses"). A clip is in at most one; putting it in one **pins it**; unpinning it (`toggle_pin`, `set_clips_pinned`) takes it out;
taking it out, or deleting its collection, leaves it pinned.
- **DB** (schema `user_version` 4): `collections(id INTEGER PK, name TEXT NOT NULL UNIQUE COLLATE NOCASE, position INTEGER NOT NULL, created_at INTEGER NOT NULL)` and
  `clips.collection_id INTEGER NULL REFERENCES collections(id) ON DELETE SET NULL`. `PRAGMA foreign_keys = ON` is set on every connection (in `db::migrate`).
  Names are 1..40 characters, trimmed, unique whatever the case (checked in Rust, so also beyond ASCII).
  `db::migrate` also clears `collection_id` on unpinned clips on every open (v0.3 can unpin in a v4 database without knowing the column).
- **Types**: `ClipSummary.collectionId: number | null`; `interface Collection { id: number; name: string; position: number; createdAt: number }`.
- **Listing**: there is no separate list command. `get_clips` returns `{ clips, total, collections: Collection[] }` (by `position`), read under one lock so every `collectionId` has its name,
  and every collection command emits `clips-changed`. `clips` order is now: loose pins, then the pins of each collection in collection order, then the rest (each run by `updatedAt` desc).
- **List**: every row of a clip in a collection carries its name as visually hidden text (the headers are `aria-hidden`). Where the date groups show, pins in a collection go under a header with its name; loose pins stay under **Pinned**, first (so Alt+1 is still the first loose pin).
- **Search**: `in:<term>` tokens (case-insensitive, repeatable = OR, parsed by `parseQuery` next to `app:`) keep only clips whose collection name contains `<term>`; a name with spaces is found by one of its words.
  Such a query never calls `search_clips`: collections only hold pinned clips, which are always loaded.
- **Quick actions** (Ctrl+K): **Move to collection…** opens a submenu in the same list: every collection (a check and the word "Current" mark the current one), **Remove from collection** when the clip is in one,
  and **New collection…** (always listed; the typed filter text becomes the suggested name). Esc goes back. With 2+ clips marked Ctrl+K (footer: **Move to collection**) opens straight
  in this submenu and moves all marked clips; Esc closes it and the marks stay.
- **Settings → Collections**: rename (click the name or the pencil; Enter saves, Esc cancels), reorder (up/down buttons), delete with confirm. Collections are created from a clip, not here.
- **Export / import**: format `version` 2 adds a top-level `"collections": [names in order]` and an optional `"collection": name` per clip. Version 1 files (neither field) still import.
  On import, collections are matched by name whatever the case and new ones are added at the end; a clip's collection follows the same rule as its pin
  (it only wins over an unpinned or new clip) and is ignored for an unpinned clip or an invalid name. A file with more than 1 000 collections is rejected,
  and clips cannot add collections past that number either.

| command | args | returns |
|---|---|---|
| `save_collection` | `{ id: number \| null, name }` | `Collection` — `id: null` creates it at the end, otherwise renames; rejects with the code `collection-name-invalid` (empty or over 40 characters) or `collection-name-taken`, which the frontend translates (`err.<code>` in `i18n.ts`, `errorText`) |
| `delete_collection` | `{ id }` | `void` — its clips stay pinned |
| `reorder_collections` | `{ ids: number[] }` | `void` — each collection takes the position of its id in `ids` |
| `set_clips_collection` | `{ ids: number[], collectionId: number \| null }` | `void` — one statement; a collection pins the clips, `null` only takes them out; error for an unknown collection |

### Richer preview panel (v0.4.0)
`PreviewWindow` shows each kind in its own way; the window stays non-activating and makes no network request.
- **Image**: fitted to the panel (a band above the recognized text when there is some). A click on the image, or **Ctrl+0** in the palette, switches to 100% (natural size, the panel scrolls)
  and back; every newly shown clip starts fitted. The panel cannot take keys, so the palette calls `zoom_preview`, which sends `preview-zoom` to it.
  The details grid shows the dimensions and the file size (`Clip.imageBytes`, read from the PNG on disk by `get_clip`).
- **Code**: coloured by `src/lib/highlight.ts` (pure, tested): one regular-expression pass that marks comments, strings, numbers and a shared keyword list
  (JS/TS, Rust, Python, C-like, shell, JSON); no grammar, no library. Clips over `HIGHLIGHT_CAP` (20 000 characters) are shown plain.
  Colours are the CSS tokens `--wincy-code-comment|string|number|keyword` (`:root` and `:root.dark`; glass uses the same).
- **Link**: a generic globe icon, the host large and the path/query dimmed (`urlParts` in `src/lib/url.ts`). No favicon, no page title.
- **Files**: one row per path: a lucide icon chosen by extension, the name, and the parent folder dimmed.
- **Text**: the details grid also shows the word count.

| command | args | returns |
|---|---|---|
| `zoom_preview` | — | `void` — emits `preview-zoom` (no payload) to the `preview` window only |

### First-run welcome (v0.4.0)
`Settings.onboardingDone` decides it; while it is `false` the palette view renders `Welcome.tsx` in place of the search, list and footer (the settings view is unaffected).
- **Who sees it**: the field's serde default is `true`, so a settings file written before 0.4 never shows it. `settings::load` sets it to `false` only when there is
  **no settings file and no clip in the database** (`first_run`, tested), and writes the file at once so the welcome survives a restart before it was seen.
  An upgrading user has the file (any setting was changed) or history. Known gap: someone who never changed a setting and has an empty history sees it once.
- **Steps**: (1) the configured open shortcut as a keycap; (2) type to search, Tab changes the kind, Enter pastes; (3) privacy: local only, password managers and secrets skipped by default.
- **Keys** (window-level, the palette keyboard map is not mounted): Enter = next (last step: finish), Esc = skip, ←/→ = back/next, Tab/Shift+Tab cycle the three buttons only (focus trap).
  Finishing and skipping both save `onboardingDone: true`; if saving fails the welcome still closes for the session.
- Settings → **About** → **Show welcome again** saves `onboardingDone: false` and returns to the palette view.
- Dev mock URL param: `?welcome`.

### Motion (v0.4.0, frontend only, CSS only)
All of it is keyframes and transitions in `src/index.css` (classes `wincy-*`), 120-180 ms, ease-out; no animation library, no new command, event or setting.
Nothing waits for an animation: keys, selection and paste act at once and the motion only follows. The global `prefers-reduced-motion` rule at the end of `index.css` turns every one of them off, so new motion must stay a CSS animation or transition (not the Web Animations API).
- **Entrance**: `App.tsx` wraps the current view in `.wincy-view` (fade + 4 px rise). It is keyed by the view (palette / welcome / settings), so a change of view fades the new one in, and `data-shown` (`shownCount & 1`) swaps between two identical keyframes, which replays it on every `palette-shown`. The native window is shown first and is never delayed.
- **Selection**: the selected row's background is not on the row. `ClipList.tsx` renders one `.wincy-select` element inside the listbox, placed by `translateY` from the row sizes (not from the mounted rows) and moved with a transform transition, so it glides and virtualization cannot unmount it. Rows (`.wincy-row`) keep only the multi-selection tint.
- **New clip**: a clip whose `updatedAt` is under 1 s old gets `.wincy-new` (fade + drop) on its row.
- **Quick actions**: the panel is `.wincy-pop`; the backdrop `.wincy-dim` animates its colour, not its opacity, so the panel's `backdrop-filter` keeps working during it.
- **Welcome**: each step is keyed and slides in from the side it comes from (`.wincy-step`, `data-back`). **Preview**: the content of a newly shown clip fades in (`.wincy-fade`).
- Keyframes only name `from`, so no transform or stacking context is left on an element once they end.

### Microsoft Store package (MSIX)
`packaging/msix/build.ps1 -Version X.Y.Z [-Exe] [-OutDir]` packs `wincy.exe` into an **unsigned** `Wincy_X.Y.Z.0_x64.msix` (Partner Center signs it; see `docs/STORE.md`).
Identity `devnielo.WincyClipboard`, display name "Wincy Clipboard", `runFullTrust`, startup task `WincyStartup` (`Enabled="false"`).
The backend detects the package with `paths::is_store()` (`Package::Current()` has the name `devnielo.WincyClipboard`; a child of another packaged app can inherit that app's identity) and exposes it as `Status.store: boolean` (dev mock: `?store`).
In the Store build:
- The updater plugin is never registered and the frontend never checks: no startup check, no "check for updates" toggle, no `UpdateSection`; Settings → Updates shows "Updates come from the Microsoft Store." (Store policy: no self-update.)
- "Launch at startup" uses the `WincyStartup` `StartupTask` (`RequestEnableAsync` / `Disable`) instead of `HKCU\...\Run`, which MSIX virtualizes. `save_settings` calls it synchronously (it runs on an async-command worker thread) and saves the real state, so turning it on while Windows reports `DisabledByUser` / `DisabledByPolicy` is logged and saved as `false`. At startup it runs on a background thread and, if the real state differs, writes `launchAtStartup` back and emits `settings-changed`.
NSIS and portable builds are unchanged.
