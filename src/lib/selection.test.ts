import { test } from "node:test";
import assert from "node:assert/strict";
import { markedIn, markRange, NO_MARKS, pruneMarks, toggleMark } from "./selection.ts";

const order = [10, 20, 30, 40, 50];

test("toggle adds, removes and moves the anchor", () => {
  let m = toggleMark(NO_MARKS, 30);
  assert.deepEqual(m, { ids: [30], anchor: 30 });
  m = toggleMark(m, 10);
  assert.deepEqual(m, { ids: [30, 10], anchor: 10 });
  m = toggleMark(m, 30);
  assert.deepEqual(m, { ids: [10], anchor: 30 });
  assert.deepEqual(NO_MARKS, { ids: [], anchor: null }); // never mutated
});

test("range runs from the anchor in either direction and replaces the marks", () => {
  const m = toggleMark(toggleMark(NO_MARKS, 50), 30); // anchor 30
  assert.deepEqual(markRange(m, order, 10), { ids: [10, 20, 30], anchor: 30 });
  assert.deepEqual(markRange(m, order, 40), { ids: [30, 40], anchor: 30 });
  assert.deepEqual(markRange(m, order, 30), { ids: [30], anchor: 30 });
  // Extending then shrinking (Shift+Down, Shift+Down, Shift+Up) keeps the anchor.
  let k = markRange(NO_MARKS, order, 20, 10);
  k = markRange(k, order, 30, 20);
  assert.deepEqual(k, { ids: [10, 20, 30], anchor: 10 });
  assert.deepEqual(markRange(k, order, 20, 30), { ids: [10, 20], anchor: 10 });
});

test("range without a usable anchor starts at `from`", () => {
  assert.deepEqual(markRange(NO_MARKS, order, 40), { ids: [40], anchor: 40 });
  assert.deepEqual(markRange(NO_MARKS, order, 40, 20), { ids: [20, 30, 40], anchor: 20 });
  // The anchor was deleted or filtered out.
  assert.deepEqual(markRange({ ids: [99], anchor: 99 }, order, 20, 10), { ids: [10, 20], anchor: 10 });
  const m = { ids: [10], anchor: 10 };
  assert.equal(markRange(m, order, 99), m); // target not listed: unchanged
});

test("clear, prune and list order", () => {
  const m = { ids: [40, 10, 99], anchor: 99 };
  assert.deepEqual(pruneMarks(m, order), { ids: [40, 10], anchor: 99 });
  assert.deepEqual(pruneMarks(m, []), NO_MARKS);
  const same = { ids: [10, 40], anchor: 10 };
  assert.equal(pruneMarks(same, order), same);
  assert.deepEqual(markedIn(order.map((id) => ({ id })), m), [{ id: 10 }, { id: 40 }]);
  assert.deepEqual(markedIn([{ id: 10 }], NO_MARKS), []);
});
