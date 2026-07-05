import { describe, it, expect } from "vitest";
import { canFormat, formatCode } from "./formatter";

describe("canFormat", () => {
  it("knows supported languages", () => {
    expect(canFormat("a.ts")).toBe(true);
    expect(canFormat("a.json")).toBe(true);
    expect(canFormat("a.css")).toBe(true);
  });
  it("knows the newly added parsers", () => {
    expect(canFormat("a.graphql")).toBe(true);
    expect(canFormat("a.gql")).toBe(true);
    expect(canFormat("a.mdx")).toBe(true);
    expect(canFormat("a.mjs")).toBe(true);
    expect(canFormat("a.json5")).toBe(true);
  });
  it("rejects unsupported", () => {
    expect(canFormat("a.rs")).toBe(false);
    expect(canFormat("noext")).toBe(false);
  });
});

describe("formatCode", () => {
  it("formats JSON with Prettier", async () => {
    expect(await formatCode("a.json", '{"a":1,"b":2}', 2)).toBe('{ "a": 1, "b": 2 }\n');
  });
  it("formats TypeScript with Prettier", async () => {
    expect(await formatCode("a.ts", "const x=1", 2)).toBe("const x = 1;\n");
  });
  it("returns null for unsupported files", async () => {
    expect(await formatCode("a.rs", "fn main(){}", 2)).toBeNull();
  });
});
