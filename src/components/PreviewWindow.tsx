import { Chip, Kbd } from "@heroui/react";
import { File, FileArchive, FileAudio, FileCode, FileImage, FileSpreadsheet, FileText, FileVideo, FileX, Globe, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api, errorMessage, fileSrc, onEvent } from "../api";
import { useAppearance } from "../hooks/useAppearance";
import { formatBytes, formatDate, useI18n } from "../i18n";
import { parseColor, toHex, toHslString, toRgbString } from "../lib/color";
import { highlight } from "../lib/highlight";
import { snippetTokens } from "../lib/transforms";
import { urlParts } from "../lib/url";
import { useClipboardStore } from "../store/useClipboardStore";
import type { Clip, Snippet } from "../types";
import { keycap } from "./ShortcutRecorder";

const FILE_ICONS: [RegExp, LucideIcon][] = [
  [/^(png|jpe?g|gif|webp|bmp|svg|ico|heic|tiff?)$/, FileImage],
  [/^(mp4|mkv|mov|avi|webm|wmv)$/, FileVideo],
  [/^(mp3|wav|flac|ogg|m4a|aac)$/, FileAudio],
  [/^(zip|rar|7z|tar|gz|iso)$/, FileArchive],
  [/^(xlsx?|csv|ods)$/, FileSpreadsheet],
  [/^(js|jsx|ts|tsx|rs|py|c|cpp|h|cs|java|go|json|html?|css|sh|ps1|bat|xml|ya?ml|toml|sql)$/, FileCode],
  [/^(txt|md|docx?|pdf|rtf|odt|pptx?)$/, FileText],
];

/** One path: the name with an icon for its extension, the parent folder dimmed under it. */
function FileRow({ path }: { path: string }) {
  const cut = Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/"));
  const name = path.slice(cut + 1) || path;
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "";
  const Icon = FILE_ICONS.find(([re]) => re.test(ext))?.[1] ?? File;
  return (
    <li className="flex items-start gap-2.5">
      <Icon size={18} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-muted" />
      <div className="min-w-0">
        <div className="break-all">{name}</div>
        {cut > 0 && <div className="text-xs break-all text-muted">{path.slice(0, cut)}</div>}
      </div>
    </li>
  );
}

function CodeBody({ text }: { text: string }) {
  const tokens = useMemo(() => highlight(text), [text]);
  return (
    // No wrapping: the scroll container scrolls horizontally.
    <pre className="w-max font-mono text-[13px] leading-relaxed whitespace-pre select-text">
      {tokens.map((token, i) =>
        token.type ? (
          <span key={i} style={{ color: `var(--wincy-code-${token.type})` }}>
            {token.text}
          </span>
        ) : (
          token.text
        ),
      )}
    </pre>
  );
}

interface BodyProps {
  clip: Clip;
  zoom: boolean;
  onZoom: () => void;
}

function Body({ clip, zoom, onZoom }: BodyProps) {
  const { t } = useI18n();
  const text = clip.text ?? clip.preview;
  switch (clip.kind) {
    case "color": {
      const rgba = parseColor(text);
      if (!rgba) break;
      return (
        <div className="flex flex-col gap-4">
          <div className="h-48 rounded-lg border border-(--wincy-stroke) shadow-sm" style={{ background: toRgbString(rgba) }} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 font-mono text-sm select-text">
            <dt className="text-muted">HEX</dt>
            <dd>{toHex(rgba)}</dd>
            <dt className="text-muted">{rgba.a < 1 ? "RGBA" : "RGB"}</dt>
            <dd>{toRgbString(rgba)}</dd>
            <dt className="text-muted">{rgba.a < 1 ? "HSLA" : "HSL"}</dt>
            <dd>{toHslString(rgba)}</dd>
          </dl>
        </div>
      );
    }
    case "image": {
      if (!clip.imagePath) break;
      // Fit: the whole panel, or a band above the recognized text. 100%: its own size, the panel scrolls.
      const fit = clip.ocrText ? "max-h-56 w-full object-contain" : "size-full object-contain";
      const image = (
        <button
          type="button"
          onClick={onZoom}
          // Never take focus: in the browser mock the palette's search input shares this document.
          onMouseDown={(e) => e.preventDefault()}
          aria-pressed={zoom}
          aria-label={t("preview.zoomLabel")}
          className={zoom ? "block w-max cursor-zoom-out" : `block w-full cursor-zoom-in ${clip.ocrText ? "" : "h-full"}`}
        >
          <img src={fileSrc(clip.imagePath)} alt="" draggable={false} className={`rounded-md ${zoom ? "max-w-none" : fit}`} />
        </button>
      );
      if (!clip.ocrText) return image;
      return (
        <div className="flex flex-col gap-4">
          {image}
          <section aria-labelledby="ocr-heading" className="flex flex-col gap-1.5">
            <h2 id="ocr-heading" className="text-xs font-semibold tracking-wide text-muted uppercase">
              {t("preview.ocr")}
            </h2>
            <p className="text-[14px] leading-relaxed break-words whitespace-pre-wrap select-text">{clip.ocrText}</p>
          </section>
        </div>
      );
    }
    case "files":
      return (
        <ul className="flex flex-col gap-2.5 text-[13px] select-text">
          {(clip.files ?? []).map((f) => (
            <FileRow key={f} path={f} />
          ))}
        </ul>
      );
    case "url": {
      const parts = urlParts(text);
      if (!parts) return <p className="text-[15px] break-all text-accent select-text">{text}</p>;
      return (
        <div className="flex items-start gap-3 select-text">
          <Globe size={22} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-muted" />
          <div className="min-w-0">
            <div className="text-lg leading-snug font-semibold break-all">{parts.host}</div>
            {parts.rest && <div className="mt-1 text-[13px] break-all text-muted">{parts.rest}</div>}
          </div>
        </div>
      );
    }
    case "code":
      return <CodeBody text={text} />;
  }
  return <p className="text-[15px] leading-relaxed break-words whitespace-pre-wrap select-text">{text}</p>;
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="truncate">{children}</dd>
    </>
  );
}

function Details({ clip, zoom }: { clip: Clip; zoom: boolean }) {
  const { t, locale } = useI18n();
  const text = clip.text;
  return (
    <footer className="shrink-0 border-t border-(--wincy-stroke) px-4 py-2.5 text-xs">
      <dl className="grid grid-cols-[auto_1fr_auto_1fr] gap-x-3 gap-y-1">
        <Meta label={t("preview.source")}>
          {clip.appIcon && <img src={fileSrc(clip.appIcon)} alt="" draggable={false} className="mr-1.5 inline size-4 align-[-3px]" />}
          {clip.sourceApp ?? t("preview.unknownApp")}
        </Meta>
        <Meta label={t("preview.uses")}>{clip.useCount}</Meta>
        <Meta label={t("preview.created")}>{formatDate(clip.createdAt, locale)}</Meta>
        <Meta label={t("preview.updated")}>{formatDate(clip.updatedAt, locale)}</Meta>
        {text != null && (
          <>
            <Meta label={t("preview.chars")}>{text.length.toLocaleString(locale)}</Meta>
            <Meta label={t("preview.lines")}>{text.split("\n").length.toLocaleString(locale)}</Meta>
          </>
        )}
        {text != null && clip.kind === "text" && <Meta label={t("preview.words")}>{(text.match(/\S+/g)?.length ?? 0).toLocaleString(locale)}</Meta>}
        {clip.imageBytes != null && <Meta label={t("preview.fileSize")}>{formatBytes(clip.imageBytes, locale)}</Meta>}
        {clip.imageSize && (
          <Meta label={t("preview.size")}>
            {clip.imageSize[0]}×{clip.imageSize[1]}
          </Meta>
        )}
        {clip.files && clip.files.length > 1 && <Meta label={t("kind.files")}>{t("preview.files", { n: clip.files.length })}</Meta>}
      </dl>
      {(clip.pinned || clip.hasHtml) && (
        <div className="mt-2 flex gap-1.5">
          {clip.pinned && (
            <Chip size="sm" color="accent" variant="soft">
              {t("pinned")}
            </Chip>
          )}
          {clip.hasHtml && (
            <Chip size="sm" variant="soft">
              {t("rich")}
            </Chip>
          )}
        </div>
      )}
      {clip.kind === "image" && clip.imagePath && <p className="mt-2 text-muted">{t(zoom ? "preview.zoomOut" : "preview.zoomIn")}</p>}
    </footer>
  );
}

function SnippetPreview({ snippet }: { snippet: Snippet }) {
  const { t, locale } = useI18n();
  return (
    <>
      <div className="wincy-fade wincy-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-4">
        <h1 className="text-base font-semibold break-words select-text">{snippet.name}</h1>
        <p className="text-[14px] leading-relaxed break-words whitespace-pre-wrap select-text">
          {snippetTokens(snippet.body).map((token, i) =>
            token.variable ? (
              <mark key={i} className="rounded-sm bg-accent/15 px-0.5 font-mono text-[13px] text-accent">
                {token.text}
              </mark>
            ) : (
              token.text
            ),
          )}
        </p>
      </div>
      <footer className="shrink-0 border-t border-(--wincy-stroke) px-4 py-2.5 text-xs">
        <dl className="grid grid-cols-[auto_1fr_auto_1fr] gap-x-3 gap-y-1">
          <Meta label={t("preview.shortcut")}>
            {snippet.shortcut ? (
              <Kbd variant="light" className="text-[11px] [word-spacing:normal]">
                <Kbd.Content>{keycap(snippet.shortcut)}</Kbd.Content>
              </Kbd>
            ) : (
              t("s.noShortcut")
            )}
          </Meta>
          <Meta label={t("preview.edited")}>{formatDate(snippet.updatedAt, locale)}</Meta>
          <Meta label={t("preview.chars")}>{snippet.body.length.toLocaleString(locale)}</Meta>
          <Meta label={t("preview.lines")}>{snippet.body.split("\n").length.toLocaleString(locale)}</Meta>
        </dl>
        <p className="mt-2 text-muted">{t("preview.variables")}</p>
      </footer>
    </>
  );
}

const previewId = (item: Clip | Snippet) => ("kind" in item ? item.id : -item.id);

/**
 * The `preview` window: the full content of the clip the palette selected (`preview-clip`).
 * It never focuses itself; the backend keeps it non-activating.
 */
export function PreviewWindow() {
  const { t, locale } = useI18n();
  useAppearance();
  const [id, setId] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const [clip, setClip] = useState<Clip | Snippet | null>(null);
  const [error, setError] = useState<string | null>(null);
  // An image at 100% instead of fitted; every newly shown clip starts fitted.
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    void useClipboardStore.getState().loadSettings();
    void useClipboardStore.getState().loadStatus();
    const subscriptions = [
      onEvent("preview-clip", (p) => {
        setId(p.id);
        setZoom(false);
      }),
      onEvent("preview-zoom", () => setZoom((z) => !z)),
      // Re-copy, paste, pin and delete all change the shown clip; refetch it.
      onEvent("clips-changed", () => setVersion((v) => v + 1)),
      onEvent("snippets-changed", () => setVersion((v) => v + 1)),
      onEvent("settings-changed", (s) => useClipboardStore.getState().setSettings(s)),
      onEvent("status-changed", (s) => useClipboardStore.getState().setStatus(s)),
    ];
    return () => subscriptions.forEach((p) => void p.then((unlisten) => unlisten()));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (id === null) return;
    let cancelled = false;
    // Negative ids are snippets (see usePreviewSync); there is no single-snippet command.
    const load =
      id < 0
        ? api.getSnippets().then((all) => {
            const found = all.find((s) => s.id === -id);
            if (!found) throw `snippet ${-id} not found`;
            return found;
          })
        : api.getClip(id);
    load.then(
      (c) => {
        if (cancelled) return;
        setClip(c);
        setError(null);
      },
      (e: unknown) => {
        if (cancelled) return;
        // A refetch of the shown clip that was just deleted keeps it up until the palette sends
        // the next one; a new id that fails shows the empty state.
        setClip((prev) => (prev && previewId(prev) === id ? prev : null));
        setError(errorMessage(e));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [id, version]);

  if (id === null) return null;

  return (
    <main className="wincy-surface flex h-full flex-col overflow-hidden text-foreground">
      {/* The previous clip stays up while the next one loads, so hovering down the list doesn't flash. */}
      {clip && "kind" in clip ? (
        <>
          <div key={clip.id} className="wincy-fade wincy-scroll min-h-0 flex-1 overflow-auto p-4">
            <Body clip={clip} zoom={zoom} onZoom={() => setZoom((z) => !z)} />
          </div>
          <Details clip={clip} zoom={zoom} />
        </>
      ) : clip ? (
        <SnippetPreview key={-clip.id} snippet={clip} />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted" role="status">
          {error ? (
            <>
              <FileX size={28} strokeWidth={1.5} aria-hidden />
              {t("preview.gone")}
            </>
          ) : (
            t("preview.loading")
          )}
        </div>
      )}
    </main>
  );
}
