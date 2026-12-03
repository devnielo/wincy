import { test } from "node:test";
import assert from "node:assert/strict";
import { highlight, HIGHLIGHT_CAP, type TokenType } from "./highlight.ts";

/** The coloured runs only, as "type:text". */
const coloured = (code: string) => highlight(code).filter((t) => t.type).map((t) => `${t.type}:${t.text}`);
const of = (code: string, type: TokenType) => highlight(code).filter((t) => t.type === type).map((t) => t.text);

test("the tokens always join back to the input", () => {
  for (const code of ["", "plain words", 'let s = "open', "/* never closed", "a `b\nc", "x = '''doc", "f('a', \"b\") // c\n# d", "\r\n\t€ñ 🙂 'x"]) {
    assert.equal(highlight(code).map((t) => t.text).join(""), code);
  }
});

test("JS / TS", () => {
  assert.deepEqual(coloured('const n = 42; // answer\nreturn `a ${n}\nb` + "x\\"y";'), [
    "keyword:const", "number:42", "comment:// answer", "keyword:return", "string:`a ${n}\nb`", 'string:"x\\"y"',
  ]);
  assert.deepEqual(of("/* a\n b */ let x = 0x1F + 1.5e-3 + 10n;", "number"), ["0x1F", "1.5e-3", "10n"]);
  assert.deepEqual(of("/* a\n b */ let x", "comment"), ["/* a\n b */"]);
  // Not keywords inside longer names, not numbers inside names, not a comment inside a URL or a string.
  assert.deepEqual(coloured("format(newValue, item2, $for)"), []);
  assert.deepEqual(coloured('fetch(https://a.b/c, "http://x//y")'), ['string:"http://x//y"']);
});

test("Rust", () => {
  const code = "#[derive(Debug)]\nfn pick<'a>(x: &'a str) -> &'static str {\n    let c = 'x'; let n = 10u32; 1..=3\n}";
  assert.deepEqual(coloured(code), ["keyword:fn", "keyword:let", "string:'x'", "keyword:let", "number:10u32", "number:1", "number:3"]);
});

test("Python and shell", () => {
  assert.deepEqual(coloured('#!/bin/sh\n# note\ndef f(x):  # why\n    """doc\n    string"""\n    return None'), [
    "comment:#!/bin/sh", "comment:# note", "keyword:def", "comment:# why", 'string:"""doc\n    string"""', "keyword:return", "keyword:None",
  ]);
  assert.deepEqual(coloured("if [ $# -gt 0 ]; then echo 'it'; fi"), ["keyword:if", "number:0", "keyword:then", "string:'it'", "keyword:fi"]);
  // C preprocessor lines, CSS colours and ids are not comments.
  assert.deepEqual(of("#include <stdio.h>\n#main { color: #fff; }", "comment"), []);
});

test("JSON", () => {
  assert.deepEqual(coloured('{"a": [1, -2.5, true, null], "b": "c"}'), [
    'string:"a"', "number:1", "number:2.5", "keyword:true", "keyword:null", 'string:"b"', 'string:"c"',
  ]);
});

test("beyond the cap the text comes back as one plain token", () => {
  const big = "let x = 1;\n".repeat(HIGHLIGHT_CAP / 10);
  assert.equal(big.length > HIGHLIGHT_CAP, true);
  assert.deepEqual(highlight(big), [{ text: big }]);
  // At the cap, a text full of quote characters still finishes quickly.
  const start = performance.now();
  highlight("`'\"".repeat(Math.floor(HIGHLIGHT_CAP / 3)));
  assert.equal(performance.now() - start < 1000, true);
});
