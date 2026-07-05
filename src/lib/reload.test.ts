import { describe, it, expect } from "vitest";
import { shouldReload } from "./reload";

describe("shouldReload", () => {
  it("skips dirty files (never clobber unsaved edits)", () => {
    expect(shouldReload("disk", "doc", true)).toBe(false);
  });

  it("skips when disk equals doc (our own save echo)", () => {
    expect(shouldReload("same", "same", false)).toBe(false);
  });

  it("reloads a clean file that changed on disk", () => {
    expect(shouldReload("new", "old", false)).toBe(true);
  });
});
