import type { PluginWorkspaceLayout } from "@getpaseo/plugin/client";
import { BOARD_PANEL } from "../shared/contracts";

export type Placement = "beside" | "explorer" | "tab";

const SIDEBAR_SHARE = 0.35;

// The pane the boards of a workspace share, so that a second agent's board joins the first.
const sidePanes = new Map<string, string>();

export function placeBoard(layout: PluginWorkspaceLayout, agentId: string, where: Placement) {
  const target = { panelId: BOARD_PANEL, params: { agentId } };
  if (where === "tab") return void layout.open(target);
  if (where === "explorer") {
    const tab = layout.open(target, { placement: { type: "explorer" } });
    layout.move(tab.tabId, { type: "explorer" });
    layout.explorer.show();
    return;
  }
  const chat = layout.open({ panelId: "paseo/agent", params: { agentId } });
  if (!chat.paneId) return void layout.open(target);
  const known = sidePanes.get(layout.workspaceId);
  const reuse = known !== chat.paneId && layout.get().panes.some((pane) => pane.id === known);
  const placement = reuse
    ? ({ type: "pane", paneId: known! } as const)
    : ({ type: "split", paneId: chat.paneId, side: "right", size: SIDEBAR_SHARE } as const);
  let tab = layout.open(target, { placement });
  if (tab.paneId === chat.paneId) tab = layout.move(tab.tabId, placement);
  if (tab.paneId) sidePanes.set(layout.workspaceId, tab.paneId);
}
