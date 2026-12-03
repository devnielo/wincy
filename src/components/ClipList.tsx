import { useVirtualizer } from "@tanstack/react-virtual";
import { useCallback, useEffect, useMemo, useRef, type MouseEvent } from "react";
import { useI18n } from "../i18n";
import { groupRows, type DateGroup } from "../lib/dateGroups";
import { selectFiltered, selectSnippets, useClipboardStore } from "../store/useClipboardStore";
import { ClipItem, ROW_HEIGHT, SnippetItem } from "./ClipItem";
import { EmptyState } from "./EmptyState";

const HEADER_HEIGHT = 26;
const LIST_PADDING = 6;
/** A clip captured this recently animates in (it arrived while the palette was open, or just before). */
const FRESH_MS = 1000;

/** `group`: a collection id for the pins in one. */
function GroupHeader({ group, stuck = false }: { group: DateGroup | number; stuck?: boolean }) {
  const { t } = useI18n();
  const collection = useClipboardStore((s) => (typeof group === "number" ? s.collections.find((c) => c.id === group)?.name : undefined));
  return (
    // Decoration for the eye: each row already says its own age and collection, and the listbox may only hold options.
    <div
      aria-hidden
      onMouseDown={(e) => e.preventDefault()}
      style={{ height: HEADER_HEIGHT }}
      className={`flex items-center px-4 text-[11px] font-semibold tracking-wide text-muted uppercase ${
        stuck ? "wincy-stuck wincy-popover absolute inset-x-0 top-0 border-b border-(--wincy-stroke) bg-(--wincy-popover)" : ""
      }`}
    >
      {collection ?? t(`group.${typeof group === "number" ? "pinned" : group}`)}
    </div>
  );
}

export function ClipList() {
  const { t } = useI18n();
  const clips = useClipboardStore(selectFiltered);
  const snippets = useClipboardStore(selectSnippets);
  const snippetsMode = useClipboardStore((s) => s.kindFilter === "snippets");
  // Search results are ranked, not chronological: no date groups.
  const grouped = useClipboardStore((s) => s.kindFilter !== "snippets" && !s.query.trim());
  const shownCount = useClipboardStore((s) => s.shownCount);
  const selectedIndex = useClipboardStore((s) => s.selectedIndex);
  const select = useClipboardStore((s) => s.select);
  const marks = useClipboardStore((s) => s.marks);
  const marked = useMemo(() => new Set(marks.ids), [marks]);
  const collections = useClipboardStore((s) => s.collections);
  const collectionNames = useMemo(() => new Map(collections.map((c) => [c.id, c.name])), [collections]);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Ctrl+Click toggles a clip in the multi-selection, Shift+Click marks a range; a plain click pastes as always.
  const pick = useCallback((index: number, e: MouseEvent) => {
    const s = useClipboardStore.getState();
    if (s.kindFilter !== "snippets" && (e.ctrlKey || e.shiftKey)) s.mark(index, e.shiftKey);
    else void s.paste(index, false);
  }, []);

  // Virtual rows: clips plus their group headers. `selectedIndex` keeps counting clips only, so the
  // arrow keys and Alt+1..9 never land on a header. shownCount: "today" is re-read on every open.
  const { rows, headers, starts } = useMemo(() => {
    const rows = grouped ? groupRows(clips, Date.now()) : null;
    const headers: { group: DateGroup | number; start: number }[] = [];
    /** Top of each clip row by clip index, when grouped: where the selection highlight goes. */
    const starts: number[] = [];
    let start = 0;
    rows?.forEach((row) => {
      if ("header" in row) headers.push({ group: row.header, start });
      else starts[row.index] = start;
      start += "header" in row ? HEADER_HEIGHT : ROW_HEIGHT;
    });
    return { rows, headers, starts };
  }, [clips, grouped, shownCount]);
  const count = rows ? rows.length : snippetsMode ? snippets.length : clips.length;

  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => scrollRef.current,
    estimateSize: (i) => (rows && "header" in rows[i] ? HEADER_HEIGHT : ROW_HEIGHT),
    // A new function whenever the rows change: that is what makes the virtualizer re-read the row heights.
    getItemKey: useCallback(
      (i: number) => {
        const row = rows?.[i];
        if (row && "header" in row) return `g${row.header}`; // a collection id must not collide with a clip id
        return snippetsMode ? `s${snippets[i]?.id}` : (clips[row ? row.index : i]?.id ?? i);
      },
      [rows, clips, snippets, snippetsMode],
    ),
    overscan: 8,
    paddingStart: rows ? 0 : LIST_PADDING,
    paddingEnd: LIST_PADDING,
    // The selected row stops below the sticky header, which also keeps a group's own header above its first clip.
    scrollPaddingStart: rows ? HEADER_HEIGHT : 0,
  });

  useEffect(() => {
    const row = rows ? rows.findIndex((r) => "index" in r && r.index === selectedIndex) : selectedIndex;
    if (count && row >= 0) virtualizer.scrollToIndex(row, { align: "auto" });
  }, [virtualizer, selectedIndex, count, rows, clips, snippets]);

  if (!count) return <EmptyState />;

  const offset = virtualizer.scrollOffset ?? 0;
  const stuck = offset > 0 ? headers.filter((h) => h.start <= offset).pop() : undefined;
  // One highlight for the whole list, not one per row: it glides between rows, and virtualization
  // cannot unmount it mid-way. Computed from the row sizes, so it does not need the row to be mounted.
  const selectedStart = rows ? starts[selectedIndex] : selectedIndex < count ? LIST_PADDING + selectedIndex * ROW_HEIGHT : undefined;
  const now = Date.now();

  return (
    <div ref={scrollRef} className="wincy-scroll min-h-0 flex-1 overflow-y-auto">
      {stuck && (
        <div className="sticky top-0 z-10 h-0">
          <GroupHeader group={stuck.group} stuck />
        </div>
      )}
      <div id="clip-list" role="listbox" aria-multiselectable={!snippetsMode} aria-label={snippetsMode ? t("kind.snippets") : t("clipList")} className="relative" style={{ height: virtualizer.getTotalSize() }}>
        {selectedStart !== undefined && (
          <div
            role="presentation"
            className="wincy-select pointer-events-none absolute inset-x-1.5 top-0 rounded-md bg-(--wincy-selected) before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full before:bg-accent"
            style={{ height: ROW_HEIGHT, transform: `translateY(${selectedStart}px)` }}
          />
        )}
        {virtualizer.getVirtualItems().map((item) => {
          const row = rows?.[item.index];
          const index = row && "index" in row ? row.index : item.index;
          const props = { index, selected: index === selectedIndex, onHover: select, onPick: pick };
          return (
            <div key={item.key} role="presentation" className="absolute inset-x-0 top-0" style={{ transform: `translateY(${item.start}px)` }}>
              {row && "header" in row ? (
                <GroupHeader group={row.header} />
              ) : snippetsMode ? (
                <SnippetItem snippet={snippets[index]} {...props} />
              ) : (
                <ClipItem clip={clips[index]} marked={marked.has(clips[index].id)} multi={marked.size > 0} fresh={now - clips[index].updatedAt < FRESH_MS} collection={collectionNames.get(clips[index].collectionId ?? -1)} {...props} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
