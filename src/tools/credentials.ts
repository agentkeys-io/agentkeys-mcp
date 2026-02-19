/**
 * MCP tools for managing credentials in an AgentKeys workspace.
 *
 * list_credentials  — List all credentials
 * create_credential — Create a new credential
 * delete_credential — Delete a credential by ID
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { AgentKeysClient } from "../client.js";

const CredentialTypeEnum = z.enum([
  "API_KEY",
  "OAUTH",
  "SESSION",
  "BASIC_AUTH",
  "CUSTOM_HEADER",
  "QUERY_PARAM",
  "COOKIE",
]);

export function registerCredentialTools(
  server: McpServer,
  client: AgentKeysClient
) {
  // ── list_credentials ───────────────────────────────────────────────────────
  server.tool(
    "list_credentials",
    "List all credentials stored in the AgentKeys workspace",
    {},
    async () => {
      const credentials = await client.get<unknown[]>("/api/v1/credentials");
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(credentials, null, 2),
          },
        ],
      };
    }
  );

  // ── create_credential ──────────────────────────────────────────────────────
  // @ts-ignore TS2589: false positive — MCP SDK Zod schema inference depth limit
  server.tool(
    "create_credential",
    "Create a new credential in the AgentKeys workspace. For API_KEY, OAUTH, SESSION types, provide `value`. For BASIC_AUTH, provide `basicAuth`. For CUSTOM_HEADER, provide `customHeaders`. For QUERY_PARAM, provide `queryParams`. For COOKIE, provide `cookies`.",
    {
      name: z.string().min(1).max(100).describe("Unique name for this credential"),
      type: CredentialTypeEnum.describe(
        "Credential type: API_KEY | OAUTH | SESSION | BASIC_AUTH | CUSTOM_HEADER | QUERY_PARAM | COOKIE"
      ),
      value: z
        .string()
        .optional()
        .describe("The secret value (API key, token, etc.) — required for API_KEY, OAUTH, SESSION"),
      provider: z
        .string()
        .optional()
        .describe("Provider name (e.g. 'github', 'stripe', 'resend')"),
      baseUrl: z
        .string()
        .url()
        .optional()
        .describe("Base URL of the provider API (e.g. https://api.resend.com)"),
      scopes: z
        .array(z.string())
        .optional()
        .default([])
        .describe("OAuth scopes (if applicable)"),
      basicAuth: z
        .object({
          username: z.string().min(1),
          password: z.string().min(1),
        })
        .optional()
        .describe("Username/password — required for BASIC_AUTH"),
      customHeaders: z
        .array(z.object({ name: z.string().min(1), value: z.string().min(1) }))
        .optional()
        .describe("Custom headers — required for CUSTOM_HEADER"),
      queryParams: z
        .array(z.object({ name: z.string().min(1), value: z.string().min(1) }))
        .optional()
        .describe("Query parameters — required for QUERY_PARAM"),
      cookies: z
        .array(z.object({ name: z.string().min(1), value: z.string().min(1) }))
        .optional()
        .describe("Cookies — required for COOKIE"),
    },
    async (args) => {
      const credential = await client.post<unknown>("/api/v1/credentials", args);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(credential, null, 2),
          },
        ],
      };
    }
  );

  // ── delete_credential ──────────────────────────────────────────────────────
  server.tool(
    "delete_credential",
    "Delete a credential from the AgentKeys workspace by its ID. This also revokes all proxy tokens associated with it.",
    {
      credentialId: z.string().describe("The credential ID (from list_credentials)"),
    },
    async ({ credentialId }) => {
      await client.delete(`/api/v1/credentials/${encodeURIComponent(credentialId)}`);
      return {
        content: [
          {
            type: "text" as const,
            text: `Credential ${credentialId} deleted successfully.`,
          },
        ],
      };
    }
  );
}
