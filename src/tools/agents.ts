/**
 * MCP tools for managing agents in an AgentKeys workspace.
 *
 * list_agents        — List all agents
 * create_agent       — Create a new agent
 * delete_agent       — Delete an agent by ID
 * assign_credential  — Assign a credential to an agent, returning a proxy token
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { AgentKeysClient } from "../client.js";

export function registerAgentTools(
  server: McpServer,
  client: AgentKeysClient
) {
  // ── list_agents ────────────────────────────────────────────────────────────
  server.tool(
    "list_agents",
    "List all AI agents registered in the AgentKeys workspace, including their assigned credentials",
    {},
    async () => {
      const agents = await client.get<unknown[]>("/api/v1/agents");
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(agents, null, 2),
          },
        ],
      };
    }
  );

  // ── create_agent ───────────────────────────────────────────────────────────
  server.tool(
    "create_agent",
    "Create a new AI agent in the AgentKeys workspace. Agents are identities that hold proxy tokens for accessing credentials.",
    {
      name: z
        .string()
        .min(1)
        .max(100)
        .describe("Unique name for this agent (e.g. 'data-pipeline', 'customer-support-bot')"),
      description: z
        .string()
        .max(500)
        .optional()
        .describe("Optional description of what this agent does"),
    },
    async ({ name, description }) => {
      const agent = await client.post<unknown>("/api/v1/agents", {
        name,
        description,
      });
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(agent, null, 2),
          },
        ],
      };
    }
  );

  // ── delete_agent ───────────────────────────────────────────────────────────
  server.tool(
    "delete_agent",
    "Delete an agent from the AgentKeys workspace. This revokes all proxy tokens assigned to this agent.",
    {
      agentId: z.string().describe("The agent ID (from list_agents)"),
    },
    async ({ agentId }) => {
      await client.delete(`/api/v1/agents/${encodeURIComponent(agentId)}`);
      return {
        content: [
          {
            type: "text" as const,
            text: `Agent ${agentId} deleted successfully.`,
          },
        ],
      };
    }
  );

  // ── assign_credential ──────────────────────────────────────────────────────
  server.tool(
    "assign_credential",
    "Assign a credential to an agent. Returns a proxy token that the agent can use to make API calls through the AgentKeys proxy. The proxy token is only returned once — store it securely.",
    {
      agentId: z
        .string()
        .describe("The agent ID to assign the credential to (from list_agents)"),
      credentialId: z
        .string()
        .describe("The credential ID to assign (from list_credentials)"),
      permissions: z
        .array(z.string())
        .optional()
        .default([])
        .describe("Optional list of allowed HTTP methods or endpoint patterns (e.g. ['GET', 'POST /v1/chat*'])"),
      expiresAt: z
        .string()
        .datetime()
        .optional()
        .describe("Optional ISO 8601 datetime when this proxy token should expire (e.g. '2025-12-31T23:59:59Z')"),
    },
    async ({ agentId, credentialId, permissions, expiresAt }) => {
      const result = await client.post<{
        id: string;
        proxyToken: string;
        permissions: string[];
        credentialName: string;
        agentName: string;
      }>(`/api/v1/agents/${encodeURIComponent(agentId)}/credentials`, {
        credentialId,
        permissions,
        expiresAt,
      });

      return {
        content: [
          {
            type: "text" as const,
            text: [
              `✅ Credential assigned successfully!`,
              ``,
              `Agent:      ${result.agentName} (${agentId})`,
              `Credential: ${result.credentialName} (${credentialId})`,
              `Token ID:   ${result.id}`,
              ``,
              `⚠️  Proxy Token (shown once — store securely):`,
              result.proxyToken,
              ``,
              `Use this token with the proxy_request tool to make API calls.`,
            ].join("\n"),
          },
        ],
      };
    }
  );
}
