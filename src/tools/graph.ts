import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LogseqClient } from "../logseq-client.js";

export function registerGraphTools(server: McpServer, client: LogseqClient): void {
  server.tool(
    "get_graph_info",
    "Get information about the current Logseq graph",
    {},
    async () => {
      const graph = await client.getCurrentGraph();
      const configs = await client.getUserConfigs();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ graph, configs }, null, 2),
          },
        ],
      };
    },
  );

  server.tool(
    "get_graph_stats",
    "Get statistics about the current graph (page count, block count, etc.)",
    {},
    async () => {
      const pages = await client.getAllPages();
      const journalCount = pages.filter((p) => p["journal?"]).length;
      const pageCount = pages.length - journalCount;

      const blockCountResult = await client.datascriptQuery<Array<[number]>>(
        "[:find (count ?b) :where [?b :block/content]]",
      );
      const blockCount =
        blockCountResult && blockCountResult.length > 0
          ? blockCountResult[0][0]
          : 0;

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { totalPages: pages.length, pages: pageCount, journals: journalCount, blocks: blockCount },
              null,
              2,
            ),
          },
        ],
      };
    },
  );
}
