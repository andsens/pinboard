import type { PluginWorkspaceLayoutState } from "@getpaseo/plugin/client";
import { expect, it } from "vitest";
import { focusedAgent, shownAgent } from "../client/follow";

const state = (focusedTabId: string | null, active = ["t2", "t1"]) =>
  ({
    focusedTabId,
    panes: active.map((activeTabId, i) => ({ id: `p${i}`, activeTabId })),
    tabs: [
      { id: "t1", panelId: "paseo/agent", params: { agentId: "a1" } },
      { id: "t2", panelId: "pinboard/following-board", params: {} },
    ],
  }) as unknown as PluginWorkspaceLayoutState;

it("is the agent of the focused chat, and nobody while another tab has focus", () => {
  expect(focusedAgent(state("t1"))).toBe("a1");
  expect(focusedAgent(state("t2"))).toBeNull();
  expect(focusedAgent(state(null))).toBeNull();
});

it("falls back to the chat a pane shows", () => {
  expect(shownAgent(state("t2"))).toBe("a1");
  expect(shownAgent(state("t2", ["t2"]))).toBeNull();
});
