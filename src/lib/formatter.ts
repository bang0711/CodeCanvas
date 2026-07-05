// Prettier-based formatting. Plugins are loaded lazily (per parser) so they
// don't bloat the main bundle.

const PARSER_BY_EXT: Record<string, string> = {
  js: "babel",
  jsx: "babel",
  mjs: "babel",
  cjs: "babel",
  ts: "typescript",
  tsx: "typescript",
  json: "json",
  jsonc: "json",
  css: "css",
  scss: "scss",
  less: "less",
  html: "html",
  htm: "html",
  vue: "vue",
  md: "markdown",
  markdown: "markdown",
  mdx: "mdx",
  yaml: "yaml",
  yml: "yaml",
  json5: "json",
  graphql: "graphql",
  gql: "graphql",
};

function extOf(name: string) {
  return name.slice(name.lastIndexOf(".") + 1).toLowerCase();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function pluginsFor(parser: string): Promise<any[]> {
  switch (parser) {
    case "babel":
    case "json":
      return [
        (await import("prettier/plugins/babel")).default,
        (await import("prettier/plugins/estree")).default,
      ];
    case "typescript":
      return [
        (await import("prettier/plugins/typescript")).default,
        (await import("prettier/plugins/estree")).default,
      ];
    case "css":
    case "scss":
    case "less":
      return [(await import("prettier/plugins/postcss")).default];
    case "html":
    case "vue":
      return [(await import("prettier/plugins/html")).default];
    case "markdown":
    case "mdx":
      return [(await import("prettier/plugins/markdown")).default];
    case "yaml":
      return [(await import("prettier/plugins/yaml")).default];
    case "graphql":
      return [(await import("prettier/plugins/graphql")).default];
    default:
      return [];
  }
}

/** True if we have a Prettier parser for this file. */
export function canFormat(name: string): boolean {
  return extOf(name) in PARSER_BY_EXT;
}

/** Format source with Prettier; returns null if unsupported or on error. */
export async function formatCode(
  name: string,
  code: string,
  tabWidth: number,
): Promise<string | null> {
  const parser = PARSER_BY_EXT[extOf(name)];
  if (!parser) return null;
  try {
    const prettier = await import("prettier/standalone");
    const plugins = await pluginsFor(parser);
    return await prettier.format(code, { parser, plugins, tabWidth });
  } catch {
    return null;
  }
}
