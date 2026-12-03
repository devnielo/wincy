import { test } from "node:test";
import assert from "node:assert/strict";
import { dateGroup, groupRows } from "./dateGroups.ts";

// Local-time constructors, so the test passes in any time zone.
const at = (y: number, m: number, d: number, h = 0, min = 0, s = 0, ms = 0) => new Date(y, m - 1, d, h, min, s, ms).getTime();

test("buckets by local calendar day, not by elapsed hours", () => {
  const now = at(2026, 12, 3, 0, 5); // five past midnight
  assert.equal(dateGroup(at(2026, 12, 3, 0, 0), now), "today");
  assert.equal(dateGroup(at(2026, 12, 2, 23, 59, 59, 999), now), "yesterday"); // 5 minutes ago, but yesterday
  assert.equal(dateGroup(at(2026, 12, 2, 0, 0), now), "yesterday");
  assert.equal(dateGroup(at(2026, 12, 1, 23, 59), now), "week");

  const late = at(2026, 12, 3, 23, 59);
  assert.equal(dateGroup(at(2026, 12, 3, 0, 0), late), "today"); // almost 24 h ago, still today
  assert.equal(dateGroup(late + 60_000, late), "today"); // clock moved back
});

test("'week' is the last 7 days including today, whatever the weekday", () => {
  for (const day of [1, 2, 3, 4, 5, 6, 7]) {
    const now = at(2026, 12, day + 7, 12); // every weekday once
    assert.equal(dateGroup(at(2026, 12, day + 1, 0, 0), now), "week"); // 6 days back, at midnight
    assert.equal(dateGroup(at(2026, 12, day, 23, 59, 59, 999), now), "older");
  }
  // Across a month and year boundary.
  assert.equal(dateGroup(at(2026, 12, 28), at(2027, 1, 2, 9)), "week");
  assert.equal(dateGroup(at(2026, 12, 26), at(2027, 1, 2, 9)), "older");
});

test("groupRows puts one header before each run, pins first", () => {
  const now = at(2026, 12, 3, 10);
  const clip = (updatedAt: number, pinned = false) => ({ pinned, updatedAt });
  const rows = groupRows(
    [clip(at(2020, 1, 1), true), clip(at(2026, 12, 3, 9), true), clip(at(2026, 12, 3, 9)), clip(at(2026, 12, 3, 1)), clip(at(2026, 11, 1))],
    now,
  );
  assert.deepEqual(rows, [
    { header: "pinned" }, { index: 0 }, { index: 1 },
    { header: "today" }, { index: 2 }, { index: 3 },
    { header: "older" }, { index: 4 },
  ]);
  assert.deepEqual(groupRows([], now), []);

  // Pins in a collection go under its id; loose pins stay under "pinned".
  const pin = (collectionId: number | null) => ({ pinned: true, updatedAt: 0, collectionId });
  assert.deepEqual(groupRows([pin(null), pin(7), pin(7), pin(3), clip(at(2026, 12, 3, 9))], now), [
    { header: "pinned" }, { index: 0 },
    { header: 7 }, { index: 1 }, { index: 2 },
    { header: 3 }, { index: 3 },
    { header: "today" }, { index: 4 },
  ]);
});
