import { readJson } from "./contributions";

export interface VsTheme {
  name?: string;
  type?: string;
  include?: string;
  colors?: Record<string, string>;
  tokenColors?: Array<{
    scope?: string | string[];
    settings: { foreground?: string; fontStyle?: string; background?: string };
  }>;
}

export interface TokenRule {
  scope: string;
  foreground?: string;
  fontStyle?: string;
}

const dir = (p: string) => p.slice(0, p.lastIndexOf("/"));

/** Load a theme, resolving a single level of `include` (base merged first). */
export async function loadTheme(path: string): Promise<VsTheme> {
  const theme = await readJson<VsTheme>(path);
  if (theme.include) {
    const base = await readJson<VsTheme>(`${dir(path)}/${theme.include.replace(/^\.?\//, "")}`);
    return {
      ...base,
      ...theme,
      colors: { ...base.colors, ...theme.colors },
      tokenColors: [...(base.tokenColors ?? []), ...(theme.tokenColors ?? [])],
    };
  }
  return theme;
}

// VS Code color key -> the CSS custom properties we drive everything from.
const COLOR_MAP: Record<string, string[]> = {
  "editor.background": ["--color-panel", "--card", "--popover", "--sidebar", "--background"],
  "editor.foreground": ["--color-fg", "--foreground", "--card-foreground", "--popover-foreground"],
  "editor.selectionBackground": ["--cm-selection"],
  "editor.lineHighlightBackground": ["--cm-active-line"],
  "editorLineNumber.foreground": ["--color-fg-dim", "--muted-foreground"],
  focusBorder: ["--color-accent", "--primary", "--ring"],
  "panel.border": ["--color-border-lo", "--border"],
  "input.border": ["--color-border-hi", "--input"],
  "list.hoverBackground": ["--color-panel-hover", "--accent", "--muted", "--secondary"],
  "sideBar.background": ["--color-canvas"],
  "tab.inactiveBackground": ["--color-tab-inactive"],
  errorForeground: ["--color-err", "--destructive"],
};

const SET_PROPS = new Set<string>(Object.values(COLOR_MAP).flat());

/** Map common token scopes onto our --syntax-* vars (Lezer fallback files). */
const SYNTAX_MAP: Record<string, string> = {
  keyword: "--syntax-keyword",
  "storage.type": "--syntax-keyword",
  string: "--syntax-string",
  comment: "--syntax-comment",
  "entity.name.function": "--syntax-function",
  "support.function": "--syntax-function",
  "constant.numeric": "--syntax-number",
  "entity.name.type": "--syntax-type",
  "entity.name.tag": "--syntax-tag",
};

export function applyThemeColors(theme: VsTheme): void {
  const root = document.documentElement.style;
  const colors = theme.colors ?? {};
  for (const [key, vars] of Object.entries(COLOR_MAP)) {
    const v = colors[key];
    if (!v) continue;
    for (const cssVar of vars) root.setProperty(cssVar, v);
  }
  // rough syntax vars for Lezer-highlighted files (no grammar)
  for (const [scope, cssVar] of Object.entries(SYNTAX_MAP)) {
    const c = firstTokenColor(theme, scope);
    if (c) root.setProperty(cssVar, c);
  }
}

/** Restore the built-in Islands palette (remove every var we set). */
export function clearThemeColors(): void {
  const root = document.documentElement.style;
  for (const p of SET_PROPS) root.removeProperty(p);
  for (const p of Object.values(SYNTAX_MAP)) root.removeProperty(p);
}

function firstTokenColor(theme: VsTheme, scope: string): string | undefined {
  for (const tc of theme.tokenColors ?? []) {
    const scopes = Array.isArray(tc.scope) ? tc.scope : tc.scope ? [tc.scope] : [];
    if (scopes.some((s) => s.split(",").map((x) => x.trim()).includes(scope)))
      return tc.settings.foreground;
  }
  return undefined;
}

/** Flatten tokenColors into simple prefix-matchable rules for the highlighter. */
export function toTokenRules(theme: VsTheme): TokenRule[] {
  const rules: TokenRule[] = [];
  for (const tc of theme.tokenColors ?? []) {
    const scopes = Array.isArray(tc.scope)
      ? tc.scope
      : (tc.scope ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    for (const scope of scopes.length ? scopes : [""]) {
      rules.push({
        scope,
        foreground: tc.settings.foreground,
        fontStyle: tc.settings.fontStyle,
      });
    }
  }
  return rules;
}

/** Best (longest-prefix) rule for a token's scope stack. */
export function styleForScopes(
  rules: TokenRule[],
  scopes: string[],
): { color?: string; fontStyle?: string } {
  let best: TokenRule | undefined;
  let bestLen = -1;
  for (const scope of scopes) {
    for (const rule of rules) {
      if (rule.scope === "" || scope === rule.scope || scope.startsWith(rule.scope + ".")) {
        if (rule.scope.length > bestLen) {
          best = rule;
          bestLen = rule.scope.length;
        }
      }
    }
  }
  return { color: best?.foreground, fontStyle: best?.fontStyle };
}
