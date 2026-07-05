import { useEffect, useState } from "react";
import { readFile, readFileBase64 } from "@/lib/ipc";
import { readJson } from "./contributions";

interface IconDef {
  iconPath?: string;
  fontCharacter?: string;
  fontColor?: string;
  fontId?: string;
}

interface FontDef {
  id: string;
  src: Array<{ path: string; format?: string }>;
  weight?: string;
  style?: string;
}

interface RawIconTheme {
  iconDefinitions?: Record<string, IconDef>;
  fonts?: FontDef[];
  file?: string;
  folder?: string;
  folderExpanded?: string;
  fileExtensions?: Record<string, string>;
  fileNames?: Record<string, string>;
  languageIds?: Record<string, string>;
  folderNames?: Record<string, string>;
  folderNamesExpanded?: Record<string, string>;
}

export interface IconThemeData {
  raw: RawIconTheme;
  dir: string;
}

export type ResolvedIcon =
  | { kind: "svg"; path: string }
  | { kind: "font"; char: string; fontFamily: string; color?: string };

const dirOf = (p: string) => p.slice(0, p.lastIndexOf("/"));
const abs = (dir: string, p: string) => `${dir}/${p.replace(/^\.?\//, "")}`;

const FONT_STYLE_ID = "icontheme-fonts";

/** Register the icon theme's webfonts as @font-face via base64 data URLs. */
async function injectFonts(raw: RawIconTheme, dir: string): Promise<void> {
  let el = document.getElementById(FONT_STYLE_ID) as HTMLStyleElement | null;
  if (!raw.fonts?.length) {
    if (el) el.textContent = "";
    return;
  }
  const faces: string[] = [];
  for (const f of raw.fonts) {
    const src = f.src?.[0];
    if (!src) continue;
    try {
      const b64 = await readFileBase64(abs(dir, src.path));
      const fmt = src.format ?? "woff";
      faces.push(
        `@font-face{font-family:"icontheme-${f.id}";` +
          `src:url(data:font/${fmt};base64,${b64}) format("${fmt}");` +
          `font-weight:${f.weight ?? "normal"};font-style:${f.style ?? "normal"};}`,
      );
    } catch {
      /* skip a font we can't read */
    }
  }
  if (!el) {
    el = document.createElement("style");
    el.id = FONT_STYLE_ID;
    document.head.appendChild(el);
  }
  el.textContent = faces.join("\n");
}

export async function loadIconTheme(path: string): Promise<IconThemeData> {
  const raw = await readJson<RawIconTheme>(path);
  const dir = dirOf(path);
  await injectFonts(raw, dir);
  return { raw, dir };
}

export interface IconTarget {
  name: string;
  isDir: boolean;
  expanded?: boolean;
  langId?: string | null;
}

// "\\ea7b" (JSON-escaped) -> the actual glyph at U+EA7B
function decodeFontChar(s: string): string {
  const hex = s.replace(/^\\+/, "");
  return /^[0-9a-fA-F]{2,6}$/.test(hex) ? String.fromCodePoint(parseInt(hex, 16)) : s;
}

/** Resolve a file/folder to an SVG path or an icon-font glyph. */
export function resolveIcon(theme: IconThemeData, t: IconTarget): ResolvedIcon | null {
  const r = theme.raw;
  const defs = r.iconDefinitions ?? {};
  let id: string | undefined;

  if (t.isDir) {
    const byName = t.expanded ? r.folderNamesExpanded : r.folderNames;
    id = byName?.[t.name] ?? (t.expanded ? r.folderExpanded : r.folder);
  } else {
    const lower = t.name.toLowerCase();
    const ext = lower.slice(lower.lastIndexOf(".") + 1);
    id =
      r.fileNames?.[lower] ??
      r.fileExtensions?.[ext] ??
      (t.langId ? r.languageIds?.[t.langId] : undefined) ??
      r.file;
  }

  const def = id ? defs[id] : undefined;
  if (!def) return null;
  if (def.iconPath) return { kind: "svg", path: abs(theme.dir, def.iconPath) };
  if (def.fontCharacter) {
    const fontId = def.fontId ?? r.fonts?.[0]?.id;
    if (!fontId) return null;
    return {
      kind: "font",
      char: decodeFontChar(def.fontCharacter),
      fontFamily: `icontheme-${fontId}`,
      color: def.fontColor,
    };
  }
  return null;
}

const svgCache = new Map<string, string>();

/** Load + cache an SVG file's markup for inlining. */
export function useSvgFile(path: string | null): string | null {
  const [svg, setSvg] = useState<string | null>(
    path ? (svgCache.get(path) ?? null) : null,
  );
  useEffect(() => {
    if (!path) {
      setSvg(null);
      return;
    }
    const cached = svgCache.get(path);
    if (cached) {
      setSvg(cached);
      return;
    }
    let alive = true;
    void readFile(path)
      .then((text) => {
        svgCache.set(path, text);
        if (alive) setSvg(text);
      })
      .catch(() => {
        if (alive) setSvg(null);
      });
    return () => {
      alive = false;
    };
  }, [path]);
  return svg;
}
