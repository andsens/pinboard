import { describe, expect, it } from "vitest";
import { waitForPlugin } from "../client/wait-for-plugin";

const instant = { sleep: async () => {} };

describe("waitForPlugin", () => {
  it.each([
    "Plugin is not available",
    "Plugin service is unavailable",
    "Plugin pinboard did not initialize",
    "Transport not connected",
    "Daemon client closed",
  ])("calls again after %s", async (message) => {
    let calls = 0;
    const answer = await waitForPlugin(async () => {
      if (++calls < 3) throw new Error(message);
      return "up";
    }, instant);
    expect(answer).toBe("up");
    expect(calls).toBe(3);
  });

  it("passes on an error of the plugin server at once", async () => {
    let calls = 0;
    const failing = waitForPlugin(async () => {
      calls++;
      throw new Error("The store can't be opened");
    }, instant);
    await expect(failing).rejects.toThrow("The store can't be opened");
    expect(calls).toBe(1);
  });

  it("gives up at the timeout with the last answer", async () => {
    let clock = 0;
    const waiting = waitForPlugin(
      async () => {
        throw new Error("Daemon client closed");
      },
      { timeoutMs: 1000, retryMs: 500, now: () => clock, sleep: async (ms) => void (clock += ms) },
    );
    await expect(waiting).rejects.toThrow("did not start within 1 s: Daemon client closed");
  });
});
