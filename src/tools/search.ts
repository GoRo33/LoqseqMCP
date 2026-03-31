import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "../client/logseq-client.js";
import { toUserFacingError } from "../utils/errors.js";

export function registerSearchTools(
  server: McpServer,
  client: LogseqClient,
): void {
  server.registerTool("logseq_search", {
    title: "Search",
    description:
      "Full-text search across all pages and blocks in the Logseq graph.",
    inputSchema: {
      query: z
        .string()
        .min(1)
        .max(500)
        .describe("Search query string"),
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      const results = await client.search(args.query);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(results, null, 2) },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text" as const, text: toUserFacingError(error) }],
        isError: true,
      };
    }
  });

  server.registerTool("logseq_query", {
    title: "Datalog Query",
    description:
      "Execute a Datalog query against the Logseq graph database. Use this for advanced structured queries.",
    inputSchema: {
      query: z
        .string()
        .min(1)
        .max(5000)
        .describe(
          'Datalog query string, e.g. \'[:find ?name :where [?p :block/name ?name]]\'',
        ),
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      const results = await client.query(args.query);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(results, null, 2) },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text" as const, text: toUserFacingError(error) }],
        isError: true,
      };
    }
  });
}
