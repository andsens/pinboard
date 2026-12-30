import type { PluginClientContext } from "@getpaseo/plugin/client";
import { BoardPanel, FollowingBoardPanel } from "./client/board-panel";
import { lastChats } from "./client/follow";
import { ICON, PinWithDot } from "./client/pill-icon";
import { type Placement, placeBoard } from "./client/placements";
import { BoardPills, type PillTarget, followAgents, pillText } from "./client/session-pills";
import { SettingsScreen } from "./client/settings-screen";
import { SplitSideMirror, splitSide } from "./client/split-side";
import { waitForPlugin } from "./client/wait-for-plugin";
import { BOARD_PANEL, FOLLOWING_PANEL, boardsSubscription, storeRpc } from "./shared/contracts";

const pillLook = (target: PillTarget) => ({ ...pillText(target), icon: target.unseen ? PinWithDot : ICON });

export default function contribute(client: PluginClientContext) {
  client.addSettingsScreen({ id: "pinboard", title: "Pinboard", icon: ICON, Component: SettingsScreen });
  client.addAgentPanel({ id: BOARD_PANEL, title: "Pinboard", icon: ICON, Component: BoardPanel });
  // Hosts before 0.19 have no workspace layout: there the board opens as a tab.
  const arranges = typeof client.workspaceLayout === "function";
  if (arranges) {
    client.addWorkspacePanel({
      id: FOLLOWING_PANEL,
      title: "Pinboard",
      icon: ICON,
      locations: ["workspace", "explorer"],
      Component: FollowingBoardPanel,
    });
    // Device settings can only be read through a hook: a composer item reads the split side for the handlers below.
    client.addComposerItem({ id: "split-side", Component: SplitSideMirror });
  }
  const watchChats = (workspaceId: string) => {
    if (arranges) lastChats.watch(client.workspaceLayout(workspaceId));
  };
  const place = (workspaceId: string, agentId: string, where: Placement) => {
    watchChats(workspaceId);
    return arranges
      ? placeBoard(client.workspaceLayout(workspaceId), agentId, where, where === "beside" ? splitSide() : undefined)
      : client.openPanel(BOARD_PANEL, { workspaceId, agentId });
  };
  const commands: { where: Placement; title: string }[] = [
    { where: "beside", title: "Pinboard: this agent's board" },
    { where: "tab", title: "Pinboard: board as a tab" },
    { where: "explorer", title: "Pinboard: board in the Explorer" },
  ];
  for (const { where, title } of commands.filter(({ where }) => arranges || where === "beside")) {
    client.addCommandCenterItem({
      id: `open-board-${where}`,
      title,
      icon: ICON,
      keywords: ["pinboard", "pins", "answers"],
      context: "agent",
      onSelect: ({ workspace, agent }) => place(workspace.id, agent.id, where),
    });
  }

  const pills = new BoardPills((target) => {
    watchChats(target.workspaceId);
    const open = () => place(target.workspaceId, target.agentId, "beside");
    const registration = client.addComposerPill({
      id: "pinboard",
      workspaceId: target.workspaceId,
      agentId: target.agentId,
      button: { ...pillLook(target), behavior: { kind: "action", onPress: open } },
    });
    return {
      update: (next) => registration.update(pillLook(next)),
      remove: () => registration.remove(),
    };
  });
  const stopAgents = followAgents(client.paseo, pills, (error) =>
    console.error("[pinboard] watching agents failed:", error),
  );

  // A subscription opened before the plugin server runs would stay closed.
  let stopped = false;
  let release: (() => void) | null = null;
  waitForPlugin(() => client.rpc(storeRpc, {})).then(
    () => {
      if (stopped) return;
      const handle = client.subscribe(boardsSubscription, {}, (event) => pills.setBoards(event.boards));
      release = () => handle.release();
    },
    (error: unknown) => console.error("[pinboard] no boards, so no pills:", error),
  );

  return () => {
    stopped = true;
    release?.();
    stopAgents();
    pills.clear();
    lastChats.clear();
  };
}
