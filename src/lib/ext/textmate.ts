import {
  Registry,
  INITIAL,
  parseRawGrammar,
  type IGrammar,
  type IRawGrammar,
} from "vscode-textmate";
import { loadWASM, createOnigScanner, createOnigString } from "vscode-oniguruma";
import {
  ViewPlugin,
  Decoration,
  type DecorationSet,
  type ViewUpdate,
  EditorView,
} from "@codemirror/view";
import { RangeSetBuilder, type Extension } from "@codemirror/state";
import { readFile } from "@/lib/ipc";
// Vite serves the wasm as an asset URL
import onigWasmUrl from "vscode-oniguruma/release/onig.wasm?url";
import { styleForScopes, type TokenRule } from "./color-theme";

let onigReady: Promise<void> | null = null;
function initOniguruma(): Promise<void> {
  if (!onigReady) {
    onigReady = fetch(onigWasmUrl as string)
      .then((r) => r.arrayBuffer())
      .then((buf) => loadWASM(buf));
  }
  return onigReady;
}

// scopeName -> grammar file path, populated from the contribution registry
const scopePaths = new Map<string, string>();
// target scope -> injection grammar scopes (from `contributes.grammars[].injectTo`)
const injections = new Map<string, string[]>();
export function setGrammarPaths(
  entries: { scopeName: string; path: string; injectTo?: string[] }[],
) {
  scopePaths.clear();
  injections.clear();
  for (const e of entries) {
    scopePaths.set(e.scopeName, e.path);
    for (const target of e.injectTo ?? []) {
      const arr = injections.get(target) ?? [];
      arr.push(e.scopeName);
      injections.set(target, arr);
    }
  }
}

let registry: Registry | null = null;
async function getRegistry(): Promise<Registry> {
  await initOniguruma();
  if (!registry) {
    registry = new Registry({
      onigLib: Promise.resolve({ createOnigScanner, createOnigString }),
      loadGrammar: async (scopeName): Promise<IRawGrammar | null> => {
        const path = scopePaths.get(scopeName);
        if (!path) return null;
        return parseRawGrammar(await readFile(path), path);
      },
      // inject grammars declared with `injectTo` into their target scopes
      getInjections: (scopeName) => injections.get(scopeName),
    });
  }
  return registry;
}

export async function loadGrammar(scopeName: string): Promise<IGrammar | null> {
  const reg = await getRegistry();
  return reg.loadGrammar(scopeName);
}

// don't tokenize enormous files line-by-line on the main thread
const MAX_LINES = 20_000;
const MAX_LEN = 400_000;

function buildDecorations(
  view: EditorView,
  grammar: IGrammar,
  rules: TokenRule[],
): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const doc = view.state.doc;
  if (doc.length > MAX_LEN) return builder.finish();
  let stack = INITIAL;
  const lines = Math.min(doc.lines, MAX_LINES);
  for (let i = 1; i <= lines; i++) {
    const line = doc.line(i);
    const result = grammar.tokenizeLine(line.text, stack, 0);
    for (const tok of result.tokens) {
      const from = line.from + tok.startIndex;
      const to = line.from + tok.endIndex;
      if (from >= to) continue;
      const { color, fontStyle } = styleForScopes(rules, tok.scopes);
      if (!color && !fontStyle) continue;
      const parts: string[] = [];
      if (color) parts.push(`color:${color}`);
      if (fontStyle?.includes("italic")) parts.push("font-style:italic");
      if (fontStyle?.includes("bold")) parts.push("font-weight:bold");
      if (fontStyle?.includes("underline")) parts.push("text-decoration:underline");
      builder.add(from, to, Decoration.mark({ attributes: { style: parts.join(";") } }));
    }
    stack = result.ruleStack;
  }
  return builder.finish();
}

/** A CodeMirror extension that colors the doc via a TextMate grammar + theme.
 *  ponytail: re-tokenizes the whole doc on edit (capped); fine up to ~400k. */
export function textmateHighlighter(grammar: IGrammar, rules: TokenRule[]): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = buildDecorations(view, grammar, rules);
      }
      update(u: ViewUpdate) {
        if (u.docChanged) this.decorations = buildDecorations(u.view, grammar, rules);
      }
    },
    { decorations: (v) => v.decorations },
  );
}
