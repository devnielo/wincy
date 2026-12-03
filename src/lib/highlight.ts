// A small, language-agnostic tokenizer for the preview of code clips: one pass, no grammar.
// shortcut: one keyword list and one comment/string syntax for every language, so it mis-colours edge cases
// (JS regex literals, `#` comments without a space after them, SQL); use a real grammar if that starts to matter.

export type TokenType = "comment" | "string" | "number" | "keyword";

export interface Token {
  text: string;
  type?: TokenType; // undefined = plain
}

/** Longer clips are shown as plain text: thousands of spans would stall the panel. */
export const HIGHLIGHT_CAP = 20_000;

const KEYWORDS = new Set(
  (
    // JS / TS
    "const let var function return if else for while do switch case break continue new delete typeof instanceof in of " +
    "class extends super this import export from default async await try catch finally throw yield static void null " +
    "undefined true false interface type enum implements public private protected readonly as namespace declare abstract " +
    // Rust
    "fn mut pub struct impl trait use mod crate self Self match loop where unsafe move ref dyn extern " +
    // Python
    "def elif lambda with except raise pass and or not is None True False global nonlocal assert del " +
    // C-like, Go
    "int char float double long short unsigned signed bool union typedef sizeof goto using template virtual override " +
    "final nullptr auto inline func package defer range " +
    // shell
    "then fi done esac local"
  ).split(" "),
);

const TOKEN = new RegExp(
  [
    // `//` (not the one in "https://"), `/* */`, and `#` followed by a space, `!` or the line end:
    // that leaves `#include`, `#[derive]`, `#fff` and `#id` alone.
    /(?<comment>(?<!:)\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|(?<![^\s])#(?:[ \t#]|!(?!\[)|(?![^\n]))[^\n]*)/,
    // Before the strings: a Rust lifetime (&'a, <'a, 'a>) is not the start of a '…' string.
    /(?<plain>(?<=[&<])'[A-Za-z_]\w*(?!['\w])|'[A-Za-z_]\w*(?=>))/,
    // Python triple quotes, then one-line "…" (may be left open) and '…', then a closed `…` over several lines.
    /(?<string>"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:[^"\\\n]|\\[\s\S])*"?|'(?:[^'\\\n]|\\[\s\S])*'|`(?:[^`\\]|\\[\s\S])*`)/,
    /(?<word>[A-Za-z_$][\w$]*)/,
    // Decimal with fraction/exponent; the trailing \w* takes 0x1F, 0b101, 10u32, 12px.
    /(?<number>\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?\w*)/,
  ]
    .map((r) => r.source)
    .join("|"),
  "g",
);

/** Splits `code` into coloured and plain runs; joining every `text` gives `code` back. */
export function highlight(code: string): Token[] {
  if (code.length > HIGHLIGHT_CAP) return [{ text: code }];
  const out: Token[] = [];
  const push = (text: string, type?: TokenType) => {
    if (!text) return;
    const prev = out.at(-1);
    if (prev && !prev.type && !type) prev.text += text;
    else out.push(type ? { text, type } : { text });
  };
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    push(code.slice(last, m.index));
    last = m.index + m[0].length;
    const g = m.groups!;
    if (g.comment !== undefined) push(m[0], "comment");
    else if (g.string !== undefined) push(m[0], "string");
    else if (g.number !== undefined) push(m[0], "number");
    else push(m[0], g.word !== undefined && KEYWORDS.has(m[0]) ? "keyword" : undefined);
  }
  push(code.slice(last));
  return out;
}
