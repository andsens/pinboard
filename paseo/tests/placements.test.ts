import type { PluginWorkspaceLayout } from "@getpaseo/plugin/client";
import { describe, expect, it } from "vitest";
import { placeBoard } from "../client/placements";

function layout(chatPane: string | null, boardPane: string | null = "new") {
  const log: string[] = [];
  const fake = {
    open(target: { panelId: string }, options?: { placement?: { type: string; paneId?: string; side?: string }; intent?: string }) {
      const at = options?.placement;
      const where = at?.side ? ` ${at.side} of ${at.paneId}` : at?.paneId ? ` ${at.paneId}` : "";
      log.push(`open ${target.panelId}${at ? ` ${at.type}${where}` : ""}`);
      return target.panelId === "paseo/agent" ? { tabId: "chat", paneId: chatPane } : { tabId: "board", paneId: boardPane };
    },
    move(tabId: string, at: { type: string }) {
      log.push(`move ${tabId} ${at.type}`);
      return { tabId, paneId: "moved" };
    },
    focus: (tabId: string) => log.push(`focus ${tabId}`),
    explorer: { show: () => log.push("explorer.show") },
  };
  return { log, layout: fake as unknown as PluginWorkspaceLayout };
}

describe("placeBoard", () => {
  it("splits the following board off to the right of the chat", () => {
    const { log, layout: l } = layout("p1");
    placeBoard(l, "a1", "beside");
    expect(log).toEqual(["open paseo/agent", "open following-board split right of p1", "focus chat"]);
  });

  it("splits the following board off on the side the settings name", () => {
    const { log, layout: l } = layout("p1");
    placeBoard(l, "a1", "beside", "bottom");
    expect(log).toEqual(["open paseo/agent", "open following-board split bottom of p1", "focus chat"]);
  });

  it("moves a following board that is a tab of the chat's pane", () => {
    const { log, layout: l } = layout("p1", "p1");
    placeBoard(l, "a1", "beside");
    expect(log).toEqual(["open paseo/agent", "open following-board split right of p1", "move board split", "focus chat"]);
  });

  it("opens the agent's own board as a tab where the chat has no pane to split", () => {
    const { log, layout: l } = layout(null);
    placeBoard(l, "a1", "beside");
    expect(log).toEqual(["open paseo/agent", "open board"]);
  });

  it("opens the agent's own board as a tab", () => {
    const { log, layout: l } = layout("p1");
    placeBoard(l, "a1", "tab");
    expect(log).toEqual(["open board"]);
  });

  it("shows the Explorer with the following board in it", () => {
    const { log, layout: l } = layout("p1");
    placeBoard(l, "a1", "explorer");
    expect(log).toEqual(["open following-board explorer", "move board explorer", "explorer.show"]);
  });
});
