export type DateGroup = "pinned" | "today" | "yesterday" | "week" | "older";

/** A list row: a section header (a collection id for the pins in one), or the clip at `index` of the list it was built from. */
export type GroupRow = { header: DateGroup | number } | { index: number };

/**
 * Local-calendar bucket of a timestamp. "week" is the 5 days before yesterday (the last 7 days, today
 * included), not the calendar week: no locale-dependent week start.
 */
export function dateGroup(ms: number, now: number): Exclude<DateGroup, "pinned"> {
  const d = new Date(now);
  // Day arithmetic through the Date constructor, not 24 h steps: a DST day is 23 or 25 hours long.
  const daysAgo = (n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).getTime();
  if (ms >= daysAgo(0)) return "today"; // also a clock that moved back: a "future" clip is today's
  if (ms >= daysAgo(1)) return "yesterday";
  if (ms >= daysAgo(6)) return "week";
  return "older";
}

/**
 * Interleaves a header before each run of clips in the same group. Expects pins first (loose ones, then
 * collection by collection), then newest first.
 */
export function groupRows(clips: readonly { pinned: boolean; updatedAt: number; collectionId?: number | null }[], now: number): GroupRow[] {
  const rows: GroupRow[] = [];
  let last: DateGroup | number | undefined;
  clips.forEach((clip, index) => {
    const group = clip.pinned ? (clip.collectionId ?? "pinned") : dateGroup(clip.updatedAt, now);
    if (group !== last) rows.push({ header: (last = group) });
    rows.push({ index });
  });
  return rows;
}
