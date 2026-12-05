import {
  type PluginAgentPanelProps,
  type PluginHostProps,
  type PluginWorkspacePanelProps,
  openExternalUrl,
  useAgents,
  useRpc,
  useWorkspaceLayout,
} from "@getpaseo/plugin/client";
import { copyText, useToast } from "@getpaseo/plugin/client/ui";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import type { Link } from "../shared/board/types";
import { storeRpc } from "../shared/contracts";
import { palette } from "./board/colors";
import { NativeBoard } from "./board/native-board";
import type { PinEnv } from "./board/pin-card";
import { useBoard } from "./board/use-board";
import { focusedAgent, shownAgent } from "./follow";
import { linkAction } from "./links";
import { waitForPlugin } from "./wait-for-plugin";

export const STARTING = "Starting the pinboard…";

function Message({ theme, text }: { theme: PluginHostProps["theme"]; text: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.surface0 }}>
      <Text style={{ color: theme.colors.foregroundMuted, padding: 16 }}>{text}</Text>
    </View>
  );
}

function useStore() {
  const call = useRpc(storeRpc);
  return useQuery({
    queryKey: ["pinboard", "store"],
    queryFn: () => waitForPlugin(async () => (await call({})).state),
    staleTime: Infinity,
    retry: false,
  });
}

type BoardProps = Pick<PluginAgentPanelProps, "theme" | "layout" | "navigation"> & { agentId: string };

export function BoardPanel({ theme, layout, navigation, params }: PluginAgentPanelProps) {
  return <Board theme={theme} layout={layout} navigation={navigation} agentId={params.agentId} />;
}

/** One tab per workspace, showing the board of the agent chat the user was in last. */
export function FollowingBoardPanel({ theme, layout, navigation, workspaceId }: PluginWorkspacePanelProps) {
  const focused = useWorkspaceLayout(workspaceId, focusedAgent);
  const shown = useWorkspaceLayout(workspaceId, shownAgent);
  const [last, setLast] = useState<string | null>(null);
  useEffect(() => {
    if (focused) setLast(focused);
  }, [focused]);
  const agentId = focused ?? last ?? shown;
  if (!agentId) return <Message theme={theme} text="The board of an agent shows here once its chat is in focus." />;
  return <Board key={agentId} theme={theme} layout={layout} navigation={navigation} agentId={agentId} />;
}

function Board(props: BoardProps) {
  const store = useStore();
  const { theme } = props;
  if (store.isError) return <Message theme={theme} text={store.error instanceof Error ? store.error.message : String(store.error)} />;
  if (!store.data) return <Message theme={theme} text={STARTING} />;
  return <LoadedBoard {...props} />;
}

/** Mounted once the plugin server has answered: a subscription opened earlier would stay closed. */
function LoadedBoard({ theme, layout, navigation, agentId }: BoardProps) {
  const board = useBoard(agentId);
  const toast = useToast();
  const agents = useAgents();
  const agentIds = useRef(new Set<string>());
  agentIds.current = new Set(agents.map((a) => a.id));
  const p = useMemo(() => palette(theme), [theme]);

  const openAgent = useMemo(
    () => (navigation ? (agentId: string) => navigation.openAgent({ agentId }) : undefined),
    [navigation],
  );
  const openLink = (link: Link) => {
    const action = linkAction(link, (id) => agentIds.current.has(id));
    if (action.kind === "agent" && openAgent) return openAgent(action.agentId);
    if (action.kind === "external") return void openExternalUrl(action.url).catch(board.fail);
    const text = action.kind === "copy" ? action.text : action.agentId;
    copyText(text).then(
      () => toast.show(`Copied ${link.kind}: ${text}`),
      () => toast.show(`${link.kind}: ${text}`),
    );
  };

  const feed = board.feed;
  if (!feed) return <Message theme={theme} text={STARTING} />;
  if (feed.error) return <Message theme={theme} text={feed.error} />;
  if (!feed.board) {
    return (
      <Message
        theme={theme}
        text="This session has no board. It gets one with its first pin, or by claiming the board of another session."
      />
    );
  }
  const env: Omit<PinEnv, "touch"> = {
    p,
    web: layout.platform === "web",
    board: feed.board.id,
    actions: board,
    openLink,
    openAgent,
  };
  return <NativeBoard board={feed.board} env={env} compact={layout.compact} />;
}
