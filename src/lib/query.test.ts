import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesApp, matchesCollection, parseQuery } from "./query.ts";

test("splits app: tokens from the fuzzy text", () => {
  assert.deepEqual(parseQuery("app:code debounce"), { apps: ["code"], collections: [], text: "debounce" });
  assert.deepEqual(parseQuery("  APP:Chrome  app:edge "), { apps: ["chrome", "edge"], collections: [], text: "" });
  assert.deepEqual(parseQuery("fix the app: bug"), { apps: [], collections: [], text: "fix the bug" });
  assert.deepEqual(parseQuery("snapp:x myapp:y"), { apps: [], collections: [], text: "snapp:x myapp:y" });
  assert.deepEqual(parseQuery("hello   world"), { apps: [], collections: [], text: "hello world" });
  assert.deepEqual(parseQuery(""), { apps: [], collections: [], text: "" });
  assert.deepEqual(parseQuery("app:Chrome.EXE"), { apps: ["chrome"], collections: [], text: "" });
  assert.deepEqual(parseQuery("app:.exe x"), { apps: [], collections: [], text: "x" });
});

test("matches the source app without .exe, case-insensitively, OR across terms", () => {
  assert.equal(matchesApp("Code.exe", ["code"]), true);
  assert.equal(matchesApp("msedge.exe", ["chrome", "edge"]), true);
  assert.equal(matchesApp("chrome.exe", ["exe"]), false);
  assert.equal(matchesApp(null, ["code"]), false);
  assert.equal(matchesApp(null, []), true);
});

test("splits in: tokens and matches the collection name", () => {
  assert.deepEqual(parseQuery("in:Work invoice"), { apps: [], collections: ["work"], text: "invoice" });
  assert.deepEqual(parseQuery("IN:a in:b app:code"), { apps: ["code"], collections: ["a", "b"], text: "" });
  assert.deepEqual(parseQuery("log in: now"), { apps: [], collections: [], text: "log now" });
  assert.deepEqual(parseQuery("login:x plugin:y"), { apps: [], collections: [], text: "login:x plugin:y" });
  assert.equal(matchesCollection("Home addresses", ["addr"]), true);
  assert.equal(matchesCollection("Work", ["home", "wor"]), true);
  assert.equal(matchesCollection("Work", ["home"]), false);
  assert.equal(matchesCollection(undefined, ["work"]), false);
  assert.equal(matchesCollection(undefined, []), true);
});
