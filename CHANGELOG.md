# Changelog

All notable changes to Wincy are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.4.0] - 2026-12-03

### Added

- Glass style: Settings → **Appearance** → **Style** switches between **Classic** and the new **Glass**, a see-through window that blurs the desktop behind it, with lighter surfaces. **Transparency** (Low, Medium, High) sets how much shows through; even at High, text keeps a readable contrast over a very dark or very bright desktop. It works with the light and dark themes and every accent color; Classic stays the default.
- Date groups: the history list is split by small headers that stay at the top while you scroll: **Pinned**, **Today**, **Yesterday**, **This week** and **Older**. The arrow keys and Alt+1..9 skip them, and they disappear while you search (results are ordered by relevance).
- Empty states that tell you what to do next: an empty history shows how to start and the shortcut that opens Wincy; a search with no results names what you searched and offers **Clear search** (Esc); an empty type filter offers **Show all clips** (Esc); and the Snippets filter links to Settings → **Snippets** (Ctrl+,).
- Multi-selection in the palette: **Ctrl+Click** adds or removes a clip, **Shift+Click** selects a range, **Ctrl+Enter** adds or removes the highlighted clip from the keyboard, **Shift+↑/↓** extends a range and **Ctrl+A** selects every visible clip. The footer shows how many are selected; **Enter** pastes them in list order as one plain text, one clip per line (images and files are skipped, and the footer says so), **Ctrl+P** pins or unpins them all, **Ctrl+Delete** deletes them after a confirmation, and **Esc** clears the selection before it closes the palette. Snippets are not multi-selectable.
- Collections: named groups for pinned clips, such as "Work" or "Addresses". **Ctrl+K → Move to collection…** puts the selected clip (or every clip of a multi-selection) in a collection, which also pins it, and **New collection…** creates one on the spot. In the list, pinned clips are grouped under their collection's name, with the others under **Pinned**. Type `in:work` in the search to see only that collection. Settings → **Collections** renames, reorders and deletes them; deleting a collection keeps its clips pinned. Export and import include collections, and backups made by older versions still import.
- Richer preview panel: images fit the panel and show their dimensions and file size, and a click on the image or **Ctrl+0** switches between fit and 100%; code clips are coloured (comments, strings, numbers and keywords); links show the site name large with the rest of the address dimmed; copied files are listed by name with an icon for their type and their folder underneath; text clips also show their word count. Nothing is downloaded for any of this.
- First-run welcome: the first time Wincy opens after a new install, three short steps show the shortcut that opens it, how to search, filter and paste, and what stays private. **Enter** goes on, **Esc** skips, and it never comes back on its own; Settings → **About** → **Show welcome again** brings it back. People updating from an earlier version normally don't see it (only if they never changed a setting and their history is empty).
- App icons: each clip shows the real icon of the app it was copied from, next to its name in the list and in the preview's **Source** row. Icons are read from the app when you copy and kept on your PC only; clips copied before this version show the icon once you copy from that app again. An app's icon is deleted when you delete or clear its last clip.

### Changed

- **Ctrl+A** now selects every visible clip instead of the search text (it still selects the text when the list is empty or shows snippets). With several clips selected, **Ctrl+Delete** asks before deleting; deleting a single clip is as before.
- **Esc** now steps back one thing at a time: it clears the selection, then the search, then an empty type filter, and only then closes the palette.
- In the preview details, an image's **Size** is now **Dimensions**, next to the new **File size**.
- The history database is upgraded automatically for collections; nothing is lost.
- Backups exported by 0.4 need Wincy 0.4 or later to import (they carry collections); older backups still import here.
- Smoother palette: the content fades in when Wincy opens, the selection glides from row to row, a new clip drops into the top of the list, and the quick actions, the welcome steps, Settings and the preview fade or slide in. Everything is short (under a fifth of a second), never delays typing or pasting, and is switched off when Windows has animation effects turned off.

## [0.3.1] - 2026-12-02

### Fixed

- The Microsoft Store package now builds Wincy with its interface embedded. This fixes the WebView2 “localhost refused to connect” page when opening the clipboard history offline.

### Added

- Microsoft Store package (**Wincy Clipboard**): releases also build an unsigned MSIX (`packaging/msix/build.ps1`, workflow artifact `msix`) for Partner Center. Wincy is now [in the Microsoft Store](https://apps.microsoft.com/detail/9N0HTLPQMKCT), and the website and README link to it first. In the Store version, updates come from the Microsoft Store (no update check) and **Launch at startup** uses the Windows startup task; the installer and portable versions are unchanged. See `docs/STORE.md`.

## [0.3.0] - 2026-11-25

### Added

- Quick actions: **Ctrl+K** (or the **Actions** button) lists what you can do with the selected clip; type to filter, Enter runs. Text: UPPERCASE, lowercase, Title Case, trim, collapse whitespace, remove line breaks, format or minify JSON, Base64 and URL encode / decode (only the actions that apply are shown); the result is pasted as plain text and the clip itself is not changed. Links: **Open in browser**. Files: **Show in Explorer**. Colors: paste as HEX, RGB or HSL. Also **Save as snippet** and, for pinned clips, **Set shortcut…**.
- Snippets: reusable text with variables filled in when pasted (`{date}`, `{time}`, `{datetime}`, `{clipboard}`; `{{` for a literal `{`). Managed in Settings → **Snippets**, shown in the palette under the new **Snippets** filter and included in search.
- Global shortcuts for pinned clips and snippets: paste them into the app you are using without opening the palette. Shortcuts that can't be registered are listed in Settings.
- Export and import (Settings → **Data**): history and snippets to a `.wincy.json` file, with or without images. Import validates the file, merges with the current history without duplicates and skips secrets when **Ignore secrets** is on. Settings are not exported.
- Portable version: `Wincy_X.Y.Z_x64-portable.zip`. With the `portable` file next to `wincy.exe`, all data is kept in a `data` folder beside it; it doesn't start with Windows and, instead of updating itself, opens the download page when a new version is out.
- Full-text search index for large histories: beyond the newest 2,000 clips, search also finds older ones (word prefixes, accents ignored).

### Changed

- The **Tab** filter cycle ends with **Snippets**.
- With more than 2,000 clips, the palette loads all pins and the newest 2,000 clips; older clips appear when you search.
- The history database is upgraded automatically for snippets, shortcuts and the search index; the index is built once on the first start, which can take a moment with a large history.
- Releases also include the portable zip; the release notes mention it.

## [0.2.1] - 2026-11-25

### Changed

- New brand: an illustrated kraft clipboard with a brass ring clip replaces the placeholder logo in the app icon, tray icon, Settings footer, README and website (favicon, header, wallpapers and social card).

## [0.2.0] - 2026-11-25

### Added

- Search inside images: text in copied images is recognized with the built-in Windows OCR, in the background, and included in search. Recent images already in the history are processed too. Can be turned off in Settings (**Recognize text in images**).
- Secret detection (**Ignore secrets**), on by default: text that looks like a private key (PEM), a JSON Web Token, an AWS access key ID, a GitHub, Slack, Stripe live, Google API, OpenAI or Anthropic key, or a payment card number (Luhn-checked) is not saved.
- **Delete old clips**: optionally delete unpinned clips that have not been copied or pasted for 1 to 365 days (off by default).
- `app:` search filter: `app:code debounce` searches only clips copied from apps whose name contains "code"; repeat it to allow several apps.
- Appearance picker in Settings: System / Light / Dark cards and eight accent colors, including the current Windows accent (the default).
- Warning when the shortcut cannot be registered because another app uses it: Wincy opens Settings at startup with a banner and the tray tooltip says the shortcut is unavailable.
- Log files in `%LOCALAPPDATA%\dev.wincy.app\logs` (rotated, never containing clip contents), **Open log folder** and **Copy diagnostics** in Settings for bug reports.
- **Buy me a coffee** button in Settings.

### Changed

- The Mica / Acrylic backdrop follows the theme chosen in Wincy instead of the Windows theme.
- The history database is upgraded automatically to store recognized image text.
- Errors are written to the log file instead of the console.

## [0.1.0] - 2026-11-25

### Added

- Tray app with a global shortcut (**Alt+V**) that opens a command palette next to the mouse cursor.
- Event-driven clipboard capture (no polling) for text, rich text (HTML), images and file lists.
- Automatic kind detection: text, URL, color, code, image, files.
- Fuzzy search, kind filters, preview pane and full keyboard control.
- Paste into the previously focused app (**Enter**) or as plain text (**Shift+Enter**); **Alt+1…9** quick paste.
- Pinned items that are never trimmed; configurable history size.
- Privacy: honors `ExcludeClipboardContentFromMonitorProcessing` and related formats, ignored-apps list (password managers by default), pause capture from the tray.
- Settings: shortcut, history size, launch at startup, paste directly, capture images, theme, language (English, Spanish).
- Signed auto-updates from GitHub Releases.

[Unreleased]: https://github.com/devnielo/wincy/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/devnielo/wincy/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/devnielo/wincy/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/devnielo/wincy/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/devnielo/wincy/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/devnielo/wincy/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/devnielo/wincy/releases/tag/v0.1.0
