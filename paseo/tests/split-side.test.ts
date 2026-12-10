import { afterEach, describe, expect, it, vi } from "vitest";
import { splitSide } from "../client/split-side";

describe("splitSide", () => {
  afterEach(() => vi.restoreAllMocks());

  it("falls back to the right with a warning before the setting is read", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(splitSide()).toBe("right");
    expect(warn).toHaveBeenCalledOnce();
  });
});
