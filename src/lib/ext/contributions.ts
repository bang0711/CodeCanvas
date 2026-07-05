import { parse as parseJsonc } from "jsonc-parser";
import { readFile } from "@/lib/ipc";
import { useExtensionsStore } from "@/stores/extensions";

/** Read a JSON(C) contribution file (VS Code allows comments + trailing commas). */
export async function readJson<T>(path: string): Promise<T> {
  return parseJsonc(await readFile(path)) as T;
}

export interface ThemeContribution {
  id: string;
  label: string;
  path: string;
  extId: string;
}
export interface IconThemeContribution {
  id: string;
  label: string;
  path: string;
  extId: string;
}
export interface GrammarContribution {
  scopeName: string;
  path: string;
  language?: string;
  /** scopes this grammar injects into (e.g. comment/todo highlighters) */
  injectTo?: string[];
  extId: string;
}
export interface SnippetContribution {
  language: string;
  path: string;
  extId: string;
}
export interface LanguageContribution {
  id: string;
  extensions: string[];
  filenames: string[];
  /** absolute path to the extension's language-configuration.json, if any */
  configPath?: string;
}

export interface Registry {
  themes: ThemeContribution[];
  iconThemes: IconThemeContribution[];
  grammars: GrammarContribution[];
  snippets: SnippetContribution[];
  languages: LanguageContribution[];
}

const stripDot = (p: string) => p.replace(/^\.?\//, "");

/** Collect declarative contributions from every enabled installed extension. */
export function buildRegistry(): Registry {
  const { installed, disabled } = useExtensionsStore.getState();
  const reg: Registry = {
    themes: [],
    iconThemes: [],
    grammars: [],
    snippets: [],
    languages: [],
  };
  for (const ext of Object.values(installed)) {
    if (disabled.includes(ext.id)) continue;
    const c = ext.manifest.contributes;
    if (!c) continue;
    const abs = (p: string) => `${ext.dir}/${stripDot(p)}`;

    for (const t of (c.themes ?? []) as Array<{
      id?: string;
      label?: string;
      path: string;
    }>) {
      const label = t.label ?? t.id ?? ext.displayName;
      reg.themes.push({ id: t.id ?? label, label, path: abs(t.path), extId: ext.id });
    }
    for (const it of (c.iconThemes ?? []) as Array<{
      id: string;
      label?: string;
      path: string;
    }>) {
      reg.iconThemes.push({
        id: it.id,
        label: it.label ?? it.id,
        path: abs(it.path),
        extId: ext.id,
      });
    }
    for (const g of c.grammars ?? []) {
      const injectTo = (g as { injectTo?: string[] }).injectTo;
      reg.grammars.push({
        scopeName: g.scopeName,
        path: abs(g.path),
        language: g.language,
        injectTo,
        extId: ext.id,
      });
    }
    for (const sn of c.snippets ?? []) {
      reg.snippets.push({ language: sn.language, path: abs(sn.path), extId: ext.id });
    }
    for (const l of (c.languages ?? []) as Array<{
      id: string;
      extensions?: string[];
      filenames?: string[];
      configuration?: string;
    }>) {
      reg.languages.push({
        id: l.id,
        extensions: l.extensions ?? [],
        filenames: l.filenames ?? [],
        configPath: l.configuration ? abs(l.configuration) : undefined,
      });
    }
  }
  return reg;
}

/** Resolve a filename to a language id using extension `languages` contributions. */
export function languageIdFor(reg: Registry, name: string): string | null {
  const lower = name.toLowerCase();
  const ext = "." + lower.slice(lower.lastIndexOf(".") + 1);
  for (const l of reg.languages) {
    if (l.filenames.some((f) => f.toLowerCase() === lower)) return l.id;
    if (l.extensions.some((e) => e.toLowerCase() === ext)) return l.id;
  }
  return null;
}

/** Grammar scopeName for a language id (used to pick a TextMate grammar). */
export function scopeForLanguage(reg: Registry, langId: string): string | null {
  return reg.grammars.find((g) => g.language === langId)?.scopeName ?? null;
}
