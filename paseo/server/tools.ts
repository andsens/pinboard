import { type AgentToolDefinition, defineAgentTool } from "@getpaseo/plugin/server";
import { z } from "zod";
import { ENABLED_LABEL } from "../shared/contracts";
import { callTool, goJSON, instructions, type Store, toolDefinitions } from "./board/src/index";

export const PREFIX = "pinboard_";

export function rules(): string {
  return `${instructions(PREFIX)}

An agent you start gets no pinboard: it reports to you, and what it needs from the user goes on your board. Start one with the label ${ENABLED_LABEL}=true (labels of create_agent) only when the user will talk to it directly, as after a hand-off.`;
}

export function agentTools(store: () => Promise<Store>): AgentToolDefinition[] {
  return toolDefinitions(PREFIX).map((tool) =>
    defineAgentTool({
      name: PREFIX + tool.name,
      description: tool.description,
      input: z.fromJSONSchema(tool.inputSchema as Parameters<typeof z.fromJSONSchema>[0]),
      async execute(input, { agent }) {
        const { result, isError } = await callTool(await store(), tool.name, agent.id, input);
        return { text: goJSON(result), structuredContent: result, ...(isError ? { isError } : {}) };
      },
    }),
  );
}
