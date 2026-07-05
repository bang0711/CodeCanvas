import { describe, it, expect } from "vitest";
import { toTokenRules, styleForScopes, type VsTheme } from "./color-theme";

const theme: VsTheme = {
  tokenColors: [
    { scope: "comment", settings: { foreground: "#888", fontStyle: "italic" } },
    { scope: ["keyword", "storage"], settings: { foreground: "#c0f" } },
    { scope: "entity.name.function", settings: { foreground: "#0af" } },
  ],
};

const rules = toTokenRules(theme);

describe("toTokenRules", () => {
  it("flattens array + comma scopes into separate rules", () => {
    // comment(1) + keyword,storage(2) + entity.name.function(1) = 4
    expect(rules).toHaveLength(4);
  });
});

describe("styleForScopes", () => {
  it("matches a scope prefix on a dot boundary", () => {
    expect(styleForScopes(rules, ["comment.line.double-slash"]).color).toBe("#888");
    expect(styleForScopes(rules, ["comment.line"]).fontStyle).toBe("italic");
  });
  it("longest matching prefix wins", () => {
    const s = styleForScopes(rules, ["source.ts", "entity.name.function.ts"]);
    expect(s.color).toBe("#0af");
  });
  it("returns empty when nothing matches", () => {
    expect(styleForScopes(rules, ["foo.bar"]).color).toBeUndefined();
  });
});
