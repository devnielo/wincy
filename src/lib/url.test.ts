import { test } from "node:test";
import assert from "node:assert/strict";
import { browserUrl, urlParts } from "./url.ts";

test("opens only http, https and mailto", () => {
  assert.equal(browserUrl(" https://github.com/devnielo/wincy "), "https://github.com/devnielo/wincy");
  assert.equal(browserUrl("www.example.org/docs"), "https://www.example.org/docs");
  assert.equal(browserUrl("mailto:hello@example.com"), "mailto:hello@example.com");
  assert.equal(browserUrl("javascript:alert(1)"), null);
  assert.equal(browserUrl("file:///C:/Windows/System32/calc.exe"), null);
  assert.equal(browserUrl("ftp://example.com"), null);
  assert.equal(browserUrl("not a url"), null);
});

test("splits a link into host and the rest for display", () => {
  assert.deepEqual(urlParts(" https://github.com/devnielo/wincy?tab=readme#top "), { host: "github.com", rest: "/devnielo/wincy?tab=readme#top" });
  assert.deepEqual(urlParts("https://tauri.app/"), { host: "tauri.app", rest: "" });
  assert.deepEqual(urlParts("www.example.org/docs"), { host: "www.example.org", rest: "/docs" });
  assert.deepEqual(urlParts("http://localhost:1420/?glass"), { host: "localhost:1420", rest: "/?glass" });
  assert.deepEqual(urlParts("mailto:hello@example.com?subject=Hi"), { host: "hello@example.com", rest: "?subject=Hi" });
  assert.equal(urlParts("not a link"), null);
});
