import type { PluginWorkspaceLayout, PluginWorkspaceLayoutState } from "@getpaseo/plugin/client";
import { expect, it } from "vitest";
import { LastChats, focusedAgent, shownAgent } from "../client/follow";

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

function workspace(id: string) {
  let current = state(null);
  const listeners = new Set<() => void>();
  const layout = {
    workspaceId: id,
    get: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  } as unknown as PluginWorkspaceLayout;
  const focus = (tabId: string | null) => {
    current = state(tabId);
    for (const listener of listeners) listener();
  };
  return { layout, focus, watchers: () => listeners.size };
}

it("remembers the chat that had focus last with no board panel mounted", () => {
  const chats = new LastChats();
  const w = workspace("w1");
  w.focus("t1");
  chats.watch(w.layout);
  expect(chats.of("w1")).toBe("a1");

  const late = workspace("w2");
  chats.watch(late.layout);
  chats.watch(late.layout);
  expect(late.watchers()).toBe(1);
  expect(chats.of("w2")).toBeNull();
  late.focus("t1");
  late.focus("t2");
  expect(chats.of("w2")).toBe("a1");

  chats.clear();
  expect(chats.of("w2")).toBeNull();
  expect(late.watchers()).toBe(0);
});
