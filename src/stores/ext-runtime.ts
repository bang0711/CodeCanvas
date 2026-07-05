import { create } from "zustand";
import type { Extension } from "@codemirror/state";
import type { CompletionSource } from "@codemirror/autocomplete";
import {
  buildRegistry,
  languageIdFor,
  scopeForLanguage,
  type Registry,
} from "@/lib/ext/contributions";
import {
  loadTheme,
  applyThemeColors,
  clearThemeColors,
  toTokenRules,
  type TokenRule,
} from "@/lib/ext/color-theme";
import { setGrammarPaths, loadGrammar, textmateHighlighter } from "@/lib/ext/textmate";
import { loadLanguageConfig, toExtensions } from "@/lib/ext/language-config";
import { loadSnippets, snippetSource, type Snippet } from "@/lib/ext/snippets";
import {
  loadIconTheme,
  resolveIcon,
  type IconThemeData,
  type ResolvedIcon,
} from "@/lib/ext/icon-theme";
import { useExtensionsStore } from "@/stores/extensions";
import { useSettingsStore } from "@/stores/settings";

// common extension -> VS Code language id (so grammar/snippet/icon lookups match)
const BUILTIN_LANG: Record<string, string> = {
  ts: "typescript",
  tsx: "typescriptreact",
  js: "javascript",
  jsx: "javascriptreact",
  mjs: "javascript",
  cjs: "javascript",
  json: "json",
  jsonc: "jsonc",
  html: "html",
  htm: "html",
  css: "css",
  scss: "scss",
  less: "less",
  md: "markdown",
  markdown: "markdown",
  py: "python",
  rs: "rust",
  go: "go",
  java: "java",
  c: "c",
  h: "c",
  cpp: "cpp",
  cc: "cpp",
  hpp: "cpp",
  cs: "csharp",
  rb: "ruby",
  php: "php",
  sh: "shellscript",
  bash: "shellscript",
  yml: "yaml",
  yaml: "yaml",
  toml: "toml",
  xml: "xml",
  vue: "vue",
  svelte: "svelte",
  swift: "swift",
  kt: "kotlin",
  dart: "dart",
  lua: "lua",
  sql: "sql",
};

function extOf(name: string) {
  return name.slice(name.lastIndexOf(".") + 1).toLowerCase();
}

// langId -> CM extensions from that language's language-configuration.json.
// Module-level (Extension[] isn't serializable) and read synchronously.
const langConfigByLang = new Map<string, Extension[]>();

interface ExtRuntimeState {
  registry: Registry;
  tokenRules: TokenRule[];
  snippetsByLang: Record<string, Snippet[]>;
  iconTheme: IconThemeData | null;
  iconVersion: number; // bump forces FileIcon/FolderIcon to re-resolve

  refresh: () => Promise<void>;
  applyColorTheme: (id: string) => Promise<void>;
  applyIconTheme: (id: string) => Promise<void>;
  langId: (name: string) => string | null;
  langConfigExtensionsFor: (name: string) => Extension[];
  grammarExtensionFor: (name: string) => Promise<Extension | null>;
  snippetSourceFor: (name: string) => CompletionSource | null;
  resolveFileIcon: (
    name: string,
    isDir: boolean,
    expanded?: boolean,
  ) => ResolvedIcon | null;
}

const emptyRegistry: Registry = {
  themes: [],
  iconThemes: [],
  grammars: [],
  snippets: [],
  languages: [],
};

export const useExtRuntimeStore = create<ExtRuntimeState>((set, get) => ({
  registry: emptyRegistry,
  tokenRules: [],
  snippetsByLang: {},
  iconTheme: null,
  iconVersion: 0,

  refresh: async () => {
    const reg = buildRegistry();
    setGrammarPaths(reg.grammars);

    const snippetsByLang: Record<string, Snippet[]> = {};
    for (const sn of reg.snippets) {
      try {
        const list = await loadSnippets(sn.path);
        (snippetsByLang[sn.language] ??= []).push(...list);
      } catch {
        /* ignore a bad snippet file */
      }
    }

    // preload per-language editor behavior (comments/brackets/folding) so the
    // sync getter below can serve it without awaiting
    langConfigByLang.clear();
    for (const l of reg.languages) {
      if (!l.configPath) continue;
      try {
        langConfigByLang.set(l.id, toExtensions(await loadLanguageConfig(l.configPath)));
      } catch {
        /* ignore a bad language-configuration file */
      }
    }

    set({ registry: reg, snippetsByLang });

    const appearance = useSettingsStore.getState().appearance;
    await get().applyColorTheme(appearance.theme);
    await get().applyIconTheme(appearance.iconTheme);
  },

  applyColorTheme: async (id) => {
    if (id === "islands") {
      clearThemeColors();
      set({ tokenRules: [] });
      return;
    }
    const t = get().registry.themes.find((x) => x.id === id);
    if (!t) {
      clearThemeColors();
      set({ tokenRules: [] });
      return;
    }
    try {
      const theme = await loadTheme(t.path);
      applyThemeColors(theme);
      set({ tokenRules: toTokenRules(theme) });
    } catch {
      clearThemeColors();
      set({ tokenRules: [] });
    }
  },

  applyIconTheme: async (id) => {
    if (id === "material") {
      set((s) => ({ iconTheme: null, iconVersion: s.iconVersion + 1 }));
      return;
    }
    const it = get().registry.iconThemes.find((x) => x.id === id);
    if (!it) {
      set((s) => ({ iconTheme: null, iconVersion: s.iconVersion + 1 }));
      return;
    }
    try {
      const data = await loadIconTheme(it.path);
      set((s) => ({ iconTheme: data, iconVersion: s.iconVersion + 1 }));
    } catch {
      set((s) => ({ iconTheme: null, iconVersion: s.iconVersion + 1 }));
    }
  },

  langId: (name) =>
    languageIdFor(get().registry, name) ?? BUILTIN_LANG[extOf(name)] ?? null,

  langConfigExtensionsFor: (name) => {
    const id = get().langId(name);
    return id ? (langConfigByLang.get(id) ?? []) : [];
  },

  grammarExtensionFor: async (name) => {
    const id = get().langId(name);
    if (!id) return null;
    const scope = scopeForLanguage(get().registry, id);
    if (!scope) return null;
    try {
      const grammar = await loadGrammar(scope);
      if (!grammar) return null;
      return textmateHighlighter(grammar, get().tokenRules);
    } catch {
      return null;
    }
  },

  snippetSourceFor: (name) => {
    const id = get().langId(name);
    if (!id) return null;
    const snips = get().snippetsByLang[id];
    if (!snips?.length) return null;
    return snippetSource(snips);
  },

  resolveFileIcon: (name, isDir, expanded) => {
    const theme = get().iconTheme;
    if (!theme) return null;
    return resolveIcon(theme, { name, isDir, expanded, langId: get().langId(name) });
  },
}));

// Re-apply everything whenever the installed/enabled set changes.
let lastInstalled: unknown = null;
let lastDisabled: unknown = null;
useExtensionsStore.subscribe((s) => {
  if (s.installed !== lastInstalled || s.disabled !== lastDisabled) {
    lastInstalled = s.installed;
    lastDisabled = s.disabled;
    void useExtRuntimeStore.getState().refresh();
  }
});
