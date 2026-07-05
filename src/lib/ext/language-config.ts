// Consume a VS Code `language-configuration.json` declaratively and turn the
// parts CodeMirror understands (comments, auto-closing brackets, folding
// markers) into CM6 extensions. No extension JS is run — this is pure config.
import { EditorState, type Extension } from "@codemirror/state";
import { foldService } from "@codemirror/language";
import { readJson } from "./contributions";

type Pair = string[] | { open: string; close: string; notIn?: string[] };

interface RawLangConfig {
  comments?: { lineComment?: string; blockComment?: [string, string] };
  brackets?: [string, string][];
  autoClosingPairs?: Pair[];
  surroundingPairs?: Pair[];
  folding?: { markers?: { start?: string; end?: string } };
}

export interface LangConfig {
  commentTokens?: { line?: string; block?: { open: string; close: string } };
  /** opening chars we auto-close (CM `closeBrackets` language data) */
  brackets: string[];
  fold?: { start: string; end: string };
}

const openOf = (p: Pair): string | null => {
  const open = Array.isArray(p) ? p[0] : p.open;
  return typeof open === "string" && open.length === 1 ? open : null;
};

/** Normalize the raw JSON into the subset CodeMirror can act on. */
export function normalizeLangConfig(raw: RawLangConfig): LangConfig {
  const cfg: LangConfig = { brackets: [] };

  if (raw.comments) {
    cfg.commentTokens = {};
    if (raw.comments.lineComment) cfg.commentTokens.line = raw.comments.lineComment;
    if (raw.comments.blockComment) {
      const [open, close] = raw.comments.blockComment;
      cfg.commentTokens.block = { open, close };
    }
  }

  const openers = new Set<string>();
  for (const p of raw.autoClosingPairs ?? []) {
    const o = openOf(p);
    if (o) openers.add(o);
  }
  for (const p of raw.surroundingPairs ?? []) {
    const o = openOf(p);
    if (o) openers.add(o);
  }
  cfg.brackets = [...openers];

  const m = raw.folding?.markers;
  if (m?.start && m?.end) cfg.fold = { start: m.start, end: m.end };

  return cfg;
}

export async function loadLanguageConfig(path: string): Promise<LangConfig> {
  return normalizeLangConfig(await readJson<RawLangConfig>(path));
}

/** Build CM extensions from a normalized config. */
export function toExtensions(cfg: LangConfig): Extension[] {
  const exts: Extension[] = [];

  const data: Record<string, unknown> = {};
  if (cfg.commentTokens) data.commentTokens = cfg.commentTokens;
  if (cfg.brackets.length) data.closeBrackets = { brackets: cfg.brackets };
  if (Object.keys(data).length) exts.push(EditorState.languageData.of(() => [data]));

  if (cfg.fold) {
    let startRe: RegExp;
    let endRe: RegExp;
    try {
      startRe = new RegExp(cfg.fold.start);
      endRe = new RegExp(cfg.fold.end);
    } catch {
      return exts; // bad marker regex — skip folding, keep the rest
    }
    exts.push(
      foldService.of((state, lineStart) => {
        const line = state.doc.lineAt(lineStart);
        if (!startRe.test(line.text)) return null;
        let depth = 1;
        for (let n = line.number + 1; n <= state.doc.lines; n++) {
          const l = state.doc.line(n);
          if (startRe.test(l.text)) depth++;
          else if (endRe.test(l.text) && --depth === 0) return { from: line.to, to: l.to };
        }
        return null;
      }),
    );
  }

  return exts;
}
