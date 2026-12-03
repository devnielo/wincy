export interface ParsedQuery {
  /** Lowercased `app:` terms; a clip matches if its app contains any of them. */
  apps: string[];
  /** Lowercased `in:` terms; a clip matches if its collection's name contains any of them. */
  collections: string[];
  /** The rest of the query, for fuzzy search. */
  text: string;
}

/** Splits `app:<term>` and `in:<term>` tokens (case-insensitive, repeatable) from the fuzzy-search text. */
export function parseQuery(query: string): ParsedQuery {
  const apps: string[] = [];
  const collections: string[] = [];
  const rest: string[] = [];
  for (const token of query.trim().split(/\s+/)) {
    const m = /^(app|in):(.*)$/i.exec(token);
    if (!m) rest.push(token);
    else if (m[1].toLowerCase() === "in") {
      if (m[2]) collections.push(m[2].toLowerCase()); // a bare "in:" (still typing) filters nothing, like "app:"
    } else {
      const term = m[2].toLowerCase().replace(/\.exe$/, ""); // as matchesApp does, so "app:chrome.exe" works
      if (term) apps.push(term);
    }
  }
  return { apps, collections, text: rest.join(" ") };
}

/** `name`: the clip's collection, if it is in one. A name with spaces is found by any of its words. */
export function matchesCollection(name: string | undefined, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const lower = name?.toLowerCase();
  return !!lower && terms.some((term) => lower.includes(term));
}

export function matchesApp(sourceApp: string | null, apps: string[]): boolean {
  if (apps.length === 0) return true;
  const name = sourceApp?.toLowerCase().replace(/\.exe$/, "");
  return !!name && apps.some((term) => name.includes(term));
}
