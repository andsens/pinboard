import type { PluginWorkspaceLayout } from "@getpaseo/plugin/client";
import { BOARD_PANEL, FOLLOWING_PANEL, type SplitSide } from "../shared/contracts";

export type Placement = "beside" | "explorer" | "tab";

const SIDEBAR_SHARE = 0.35;

export function placeBoard(
  layout: PluginWorkspaceLayout,
  agentId: string,
  where: Placement,
  side: SplitSide = "right",
) {
  const ofAgent = { panelId: BOARD_PANEL, params: { agentId } };
  const following = { panelId: FOLLOWING_PANEL };
  if (where === "tab") return void layout.open(ofAgent);
  if (where === "explorer") {
    const tab = layout.open(following, { placement: { type: "explorer" } });
    layout.move(tab.tabId, { type: "explorer" });
    layout.explorer.show();
    return;
  }
  const chat = layout.open({ panelId: "paseo/agent", params: { agentId } });
  if (!chat.paneId) return void layout.open(ofAgent);
  const split = { type: "split", paneId: chat.paneId, side, size: SIDEBAR_SHARE } as const;
  const tab = layout.open(following, { placement: split });
  if (tab.paneId === chat.paneId) layout.move(tab.tabId, split);
  // The board follows the chat in focus.
  layout.focus(chat.tabId);
}
