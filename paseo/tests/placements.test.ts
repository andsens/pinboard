import type { PluginWorkspaceLayout } from "@getpaseo/plugin/client";
import { describe, expect, it } from "vitest";
import { placeBoard } from "../client/placements";

let workspaces = 0;

function layout(chatPane: string | null, boardPane: string | null = "new", panes: string[] = []) {
  const log: string[] = [];
  const fake = {
    workspaceId: `w${++workspaces}`,
    get: () => ({ panes: panes.map((id) => ({ id })) }),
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
    explorer: { show: () => log.push("explorer.show") },
  };
  return { log, layout: fake as unknown as PluginWorkspaceLayout };
}

describe("placeBoard", () => {
  it("splits the board off to the right of the chat", () => {
    const { log, layout: l } = layout("p1");
    placeBoard(l, "a1", "beside");
    expect(log).toEqual(["open paseo/agent", "open board split right of p1"]);
  });

  it("moves a board that is a tab of the chat's pane", () => {
    const { log, layout: l } = layout("p1", "p1");
    placeBoard(l, "a1", "beside");
    expect(log).toEqual(["open paseo/agent", "open board split right of p1", "move board split"]);
  });

  it("puts the board of a second agent in the pane of the first", () => {
    const { log, layout: l } = layout("p1", "side", ["p1", "side"]);
    placeBoard(l, "a1", "beside");
    placeBoard(l, "a2", "beside");
    expect(log.slice(2)).toEqual(["open paseo/agent", "open board pane side"]);
  });

  it("splits again once that pane is gone", () => {
    const { log, layout: l } = layout("p1", "side", ["p1"]);
    placeBoard(l, "a1", "beside");
    placeBoard(l, "a2", "beside");
    expect(log.slice(2)).toEqual(["open paseo/agent", "open board split right of p1"]);
  });

  it("opens a tab where the chat has no pane to split", () => {
    const { log, layout: l } = layout(null);
    placeBoard(l, "a1", "beside");
    expect(log).toEqual(["open paseo/agent", "open board"]);
  });

  it("shows the Explorer with the board in it", () => {
    const { log, layout: l } = layout("p1");
    placeBoard(l, "a1", "explorer");
    expect(log).toEqual(["open board explorer", "move board explorer", "explorer.show"]);
  });
});
