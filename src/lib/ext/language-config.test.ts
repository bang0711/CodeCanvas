import { describe, it, expect } from "vitest";
import { normalizeLangConfig } from "./language-config";

describe("normalizeLangConfig", () => {
  it("extracts line + block comment tokens", () => {
    const cfg = normalizeLangConfig({
      comments: { lineComment: "//", blockComment: ["/*", "*/"] },
    });
    expect(cfg.commentTokens).toEqual({
      line: "//",
      block: { open: "/*", close: "*/" },
    });
  });

  it("collects single-char auto-close + surrounding openers, both pair forms", () => {
    const cfg = normalizeLangConfig({
      autoClosingPairs: [["{", "}"], { open: "(", close: ")" }, ["<", ">"]],
      surroundingPairs: [["'", "'"], ['"', '"']],
    });
    expect(cfg.brackets.sort()).toEqual(["\"", "'", "(", "<", "{"]);
  });

  it("ignores multi-char pairs (CM closeBrackets is single-char)", () => {
    const cfg = normalizeLangConfig({ autoClosingPairs: [["<!--", "-->"]] });
    expect(cfg.brackets).toEqual([]);
  });

  it("parses folding markers when both present", () => {
    const cfg = normalizeLangConfig({
      folding: { markers: { start: "#region", end: "#endregion" } },
    });
    expect(cfg.fold).toEqual({ start: "#region", end: "#endregion" });
  });

  it("omits fold when a marker is missing", () => {
    const cfg = normalizeLangConfig({ folding: { markers: { start: "#region" } } });
    expect(cfg.fold).toBeUndefined();
  });
});
