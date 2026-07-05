import { snippetCompletion } from "@codemirror/autocomplete";
import type { CompletionSource } from "@codemirror/autocomplete";
import { readJson } from "./contributions";

export interface Snippet {
  prefix: string;
  body: string;
  description?: string;
}

interface RawSnippet {
  prefix: string | string[];
  body: string | string[];
  description?: string;
}

export async function loadSnippets(path: string): Promise<Snippet[]> {
  const raw = (await readJson<Record<string, RawSnippet>>(path)) ?? {};
  const out: Snippet[] = [];
  for (const [key, s] of Object.entries(raw)) {
    if (!s?.prefix || !s.body) continue;
    const prefixes = Array.isArray(s.prefix) ? s.prefix : [s.prefix];
    const body = Array.isArray(s.body) ? s.body.join("\n") : s.body;
    for (const p of prefixes) {
      if (p) out.push({ prefix: p, body, description: s.description ?? key });
    }
  }
  return out;
}

// VS Code tabstops ($1, ${1:label}, $0) -> CodeMirror snippet template (${label})
function toCmTemplate(body: string): string {
  return body
    .replace(/\$\{\d+:([^}]*)\}/g, (_m, label: string) => `\${${label}}`)
    .replace(/\$\{\d+\}/g, "${}")
    .replace(/\$(\d+)/g, "${}");
}

/** A completion source offering the given snippets on word boundaries. */
export function snippetSource(snips: Snippet[]): CompletionSource {
  const options = snips.map((s) =>
    snippetCompletion(toCmTemplate(s.body), {
      label: s.prefix,
      detail: s.description,
      type: "snippet",
    }),
  );
  return (ctx) => {
    const word = ctx.matchBefore(/\w+/);
    if (!word && !ctx.explicit) return null;
    return { from: word ? word.from : ctx.pos, options };
  };
}
