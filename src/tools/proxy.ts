/**
 * MCP tool for making proxied API requests through the AgentKeys proxy.
 *
 * proxy_request — Make an API call using a proxy token
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { AgentKeysClient } from "../client.js";

export function registerProxyTools(
  server: McpServer,
  client: AgentKeysClient
) {
  // ── proxy_request ──────────────────────────────────────────────────────────
  // @ts-ignore TS2589: false positive — MCP SDK Zod schema inference depth limit
  server.tool(
    "proxy_request",
    "Make an API call through the AgentKeys proxy using a proxy token. The proxy injects the real credential automatically — you never see the underlying secret. Use proxy tokens obtained from assign_credential.",
    {
      proxyToken: z
        .string()
        .describe("Proxy token (starts with pxr_) obtained from assign_credential"),
      url: z
        .string()
        .url()
        .describe("Full target URL (e.g. https://api.resend.com/emails)"),
      method: z
        .enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"])
        .default("GET")
        .describe("HTTP method"),
      headers: z
        .record(z.string(), z.string())
        .optional()
        .describe("Additional request headers (the Authorization header is injected by the proxy)"),
      body: z
        .string()
        .optional()
        .describe("Request body as a JSON string (for POST/PUT/PATCH requests)"),
    },
    async ({ proxyToken, url, method, headers, body }) => {
      const result = await client.proxyRequest({
        proxyToken,
        url,
        method,
        headers,
        body: body ? JSON.parse(body) : undefined,
      });

      const statusLine = `HTTP ${result.status} ${result.ok ? "OK" : "Error"}`;
      let responseBody = result.body;

      // Try to pretty-print JSON responses
      try {
        const parsed = JSON.parse(result.body);
        responseBody = JSON.stringify(parsed, null, 2);
      } catch {
        // not JSON, leave as-is
      }

      return {
        content: [
          {
            type: "text" as const,
            text: `${statusLine}\n\n${responseBody}`,
          },
        ],
      };
    }
  );
}
