import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "../client/logseq-client.js";
import { toUserFacingError } from "../utils/errors.js";

export function registerGraphTools(
  server: McpServer,
  client: LogseqClient,
): void {
  server.registerTool("logseq_get_graph_info", {
    title: "Get Graph Info",
    description:
      "Get metadata about the currently open Logseq graph (name and path).",
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  }, async () => {
    try {
      const info = await client.getGraphInfo();
      if (!info) {
        return {
          content: [
            { type: "text" as const, text: "No graph is currently open." },
          ],
          isError: true,
        };
      }
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(info, null, 2) },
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
