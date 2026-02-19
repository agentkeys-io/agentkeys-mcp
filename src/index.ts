#!/usr/bin/env node
/**
 * AgentKeys MCP Server
 *
 * An MCP (Model Context Protocol) server that lets AI agents manage
 * credentials and agents through the AgentKeys platform.
 *
 * Usage:
 *   AGENTKEYS_API_KEY=ak_ws_xxx npx @agentkeys/mcp
 *
 * Environment variables:
 *   AGENTKEYS_API_KEY   — Workspace API key (required). Starts with ak_ws_
 *   AGENTKEYS_URL       — AgentKeys web app URL (default: https://app.agentkeys.io)
 *   AGENTKEYS_PROXY_URL — AgentKeys proxy URL (default: https://proxy.agentkeys.io)
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { AgentKeysClient } from "./client.js";
import { registerCredentialTools } from "./tools/credentials.js";
import { registerAgentTools } from "./tools/agents.js";
import { registerProxyTools } from "./tools/proxy.js";

// ── Configuration ────────────────────────────────────────────────────────────

const apiKey = process.env.AGENTKEYS_API_KEY;
const baseUrl = process.env.AGENTKEYS_URL ?? "https://app.agentkeys.io";
const proxyUrl = process.env.AGENTKEYS_PROXY_URL ?? "https://proxy.agentkeys.io";

if (!apiKey) {
  console.error(
    "Error: AGENTKEYS_API_KEY environment variable is required.\n" +
    "Get your API key from: https://app.agentkeys.io/settings\n" +
    "\nUsage:\n" +
    "  AGENTKEYS_API_KEY=ak_ws_xxx npx @agentkeys/mcp\n"
  );
  process.exit(1);
}

if (!apiKey.startsWith("ak_ws_")) {
  console.error(
    "Error: AGENTKEYS_API_KEY must be a workspace API key (starts with ak_ws_).\n" +
    "Get your API key from: https://app.agentkeys.io/settings\n"
  );
  process.exit(1);
}

// ── Server setup ─────────────────────────────────────────────────────────────

const client = new AgentKeysClient({ apiKey, baseUrl, proxyUrl });

const server = new McpServer({
  name: "agentkeys",
  version: "0.1.0",
});

// Register all tool groups
registerCredentialTools(server, client);
registerAgentTools(server, client);
registerProxyTools(server, client);

// ── Start ────────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
