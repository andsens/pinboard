import type { PluginWorkspaceLayout, PluginWorkspaceLayoutState } from "@getpaseo/plugin/client";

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

/**
 * The chat that had focus last in each workspace. Kept outside the board panel: a phone mounts a tab only while it is
 * among the last few shown, so the panel misses the chats that get focus in between.
 */
export class LastChats {
  private readonly last = new Map<string, string>();
  private readonly stops = new Map<string, () => void>();

  watch(layout: PluginWorkspaceLayout): void {
    const { workspaceId } = layout;
    if (this.stops.has(workspaceId)) return;
    const note = () => {
      const agent = focusedAgent(layout.get());
      if (agent) this.last.set(workspaceId, agent);
    };
    this.stops.set(workspaceId, layout.subscribe(note));
    note();
  }

  of(workspaceId: string): string | null {
    return this.last.get(workspaceId) ?? null;
  }

  clear(): void {
    for (const stop of this.stops.values()) stop();
    this.stops.clear();
    this.last.clear();
  }
}

export const lastChats = new LastChats();
