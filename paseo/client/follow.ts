import type { PluginWorkspaceLayoutState } from "@getpaseo/plugin/client";

type Tab = PluginWorkspaceLayoutState["tabs"][number];

const agentOf = (tab: Tab | undefined) => (tab?.panelId === "paseo/agent" ? String(tab.params.agentId) : null);

export function focusedAgent(state: PluginWorkspaceLayoutState): string | null {
  return agentOf(state.tabs.find((t) => t.id === state.focusedTabId));
}

/** The chat a pane shows, for when no chat has had focus yet. */
export function shownAgent(state: PluginWorkspaceLayoutState): string | null {
  for (const pane of state.panes) {
    const agent = agentOf(state.tabs.find((t) => t.id === pane.activeTabId));
    if (agent) return agent;
  }
  return null;
}
