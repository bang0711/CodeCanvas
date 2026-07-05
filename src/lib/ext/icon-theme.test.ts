import { describe, it, expect } from "vitest";
import { resolveIcon, type IconThemeData } from "./icon-theme";

const theme: IconThemeData = {
  dir: "/ext",
  raw: {
    iconDefinitions: {
      _ts: { iconPath: "./icons/ts.svg" },
      _file: { iconPath: "./icons/file.svg" },
      _folder: { iconPath: "./icons/folder.svg" },
      _md: { fontCharacter: "\\E001", fontColor: "#fff", fontId: "seti" },
    },
    fonts: [{ id: "seti", src: [{ path: "./seti.woff" }] }],
    fileExtensions: { ts: "_ts", md: "_md" },
    file: "_file",
    folder: "_folder",
  },
};

describe("resolveIcon", () => {
  it("resolves an SVG by extension", () => {
    expect(resolveIcon(theme, { name: "a.ts", isDir: false })).toEqual({
      kind: "svg",
      path: "/ext/icons/ts.svg",
    });
  });
  it("falls back to the default file icon", () => {
    const r = resolveIcon(theme, { name: "a.unknown", isDir: false });
    expect(r?.kind === "svg" && r.path).toBe("/ext/icons/file.svg");
  });
  it("resolves the default folder icon", () => {
    const r = resolveIcon(theme, { name: "src", isDir: true });
    expect(r?.kind === "svg" && r.path).toBe("/ext/icons/folder.svg");
  });
  it("resolves a font glyph (decoded from \\E001)", () => {
    expect(resolveIcon(theme, { name: "a.md", isDir: false })).toEqual({
      kind: "font",
      char: String.fromCodePoint(0xe001),
      fontFamily: "icontheme-seti",
      color: "#fff",
    });
  });
});
