import { describe, it, expect } from "vitest";
import { languageIdFor, scopeForLanguage, type Registry } from "./contributions";

const reg: Registry = {
  themes: [],
  iconThemes: [],
  snippets: [],
  grammars: [{ scopeName: "source.ts", path: "", language: "typescript", extId: "x" }],
  languages: [
    { id: "typescript", extensions: [".ts", ".tsx"], filenames: [] },
    { id: "dockerfile", extensions: [], filenames: ["Dockerfile"] },
  ],
};

describe("languageIdFor", () => {
  it("resolves by extension", () => {
    expect(languageIdFor(reg, "app.ts")).toBe("typescript");
    expect(languageIdFor(reg, "App.TSX")).toBe("typescript");
  });
  it("resolves by exact filename", () => {
    expect(languageIdFor(reg, "Dockerfile")).toBe("dockerfile");
  });
  it("returns null for unknown", () => {
    expect(languageIdFor(reg, "notes.xyz")).toBeNull();
  });
});

describe("scopeForLanguage", () => {
  it("finds the grammar scope for a language", () => {
    expect(scopeForLanguage(reg, "typescript")).toBe("source.ts");
  });
  it("returns null when no grammar contributes it", () => {
    expect(scopeForLanguage(reg, "python")).toBeNull();
  });
});
