import type { LanguageSupport } from "@codemirror/language";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { rust } from "@codemirror/lang-rust";
import { python } from "@codemirror/lang-python";

const byExt: Record<string, { label: string; load: () => LanguageSupport }> = {
  js: { label: "JavaScript", load: () => javascript() },
  mjs: { label: "JavaScript", load: () => javascript() },
  cjs: { label: "JavaScript", load: () => javascript() },
  jsx: { label: "JavaScript JSX", load: () => javascript({ jsx: true }) },
  ts: { label: "TypeScript", load: () => javascript({ typescript: true }) },
  tsx: { label: "TypeScript JSX", load: () => javascript({ typescript: true, jsx: true }) },
  html: { label: "HTML", load: () => html() },
  htm: { label: "HTML", load: () => html() },
  css: { label: "CSS", load: () => css() },
  json: { label: "JSON", load: () => json() },
  md: { label: "Markdown", load: () => markdown() },
  markdown: { label: "Markdown", load: () => markdown() },
  rs: { label: "Rust", load: () => rust() },
  py: { label: "Python", load: () => python() },
};

function extOf(name: string): string {
  return name.slice(name.lastIndexOf(".") + 1).toLowerCase();
}

export function languageFor(name: string): LanguageSupport | null {
  return byExt[extOf(name)]?.load() ?? null;
}

export function languageLabel(name: string | null): string {
  if (!name) return "Plain Text";
  return byExt[extOf(name)]?.label ?? "Plain Text";
}
