/** Multi-selection in the palette: the marked clip ids, and the clip a Shift range starts from. Pure. */
export interface Marks {
  ids: number[];
  anchor: number | null;
}

export const NO_MARKS: Marks = { ids: [], anchor: null };

/** Ctrl+Click: adds or removes one clip, which becomes the anchor of the next range. */
export function toggleMark(m: Marks, id: number): Marks {
  return { ids: m.ids.includes(id) ? m.ids.filter((x) => x !== id) : [...m.ids, id], anchor: id };
}

/**
 * Shift+Click / Shift+arrows: marks every clip from the anchor to `to` in list order, replacing the marks.
 * `from` is the anchor when there is none yet (or it is no longer listed).
 */
export function markRange(m: Marks, order: number[], to: number, from = to): Marks {
  const anchor = m.anchor !== null && order.includes(m.anchor) ? m.anchor : from;
  const a = order.indexOf(anchor);
  const b = order.indexOf(to);
  if (a < 0 || b < 0) return m;
  return { ids: order.slice(Math.min(a, b), Math.max(a, b) + 1), anchor };
}

/** Drops the marks of clips that are no longer listed (deleted, trimmed). Same object when nothing changed. */
export function pruneMarks(m: Marks, order: number[]): Marks {
  if (!m.ids.length) return m;
  const listed = new Set(order);
  const ids = m.ids.filter((id) => listed.has(id));
  return ids.length === m.ids.length ? m : { ids, anchor: ids.length ? m.anchor : null };
}

/** The marked items in list order, whatever order they were marked in. */
export function markedIn<T extends { id: number }>(list: T[], m: Marks): T[] {
  if (!m.ids.length) return [];
  const ids = new Set(m.ids);
  return list.filter((item) => ids.has(item.id));
}
