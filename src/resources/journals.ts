import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "../client/logseq-client.js";

export function registerJournalResources(
  server: McpServer,
  client: LogseqClient,
): void {
  server.registerResource(
    "journal",
    new ResourceTemplate("logseq://journals/{date}", {
      list: async () => {
        const pages = await client.getAllPages();
        const journals = pages.filter((p) => p["journal?"]);
        return {
          resources: journals.map((j) => ({
            uri: `logseq://journals/${encodeURIComponent(j.name)}`,
            name: j.originalName,
            description: "Journal entry",
          })),
        };
      },
    }),
    {
      description: "Journal page for a specific date",
      mimeType: "application/json",
    },
    async (uri) => {
      const datePart = decodeURIComponent(
        uri.pathname.replace(/^\/\/journals\//, ""),
      );
      const page = await client.getPage(datePart);
      if (!page) {
        return { contents: [] };
      }

      const blocks = await client.getPageBlocksTree(page.name);
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify({ ...page, blocks }, null, 2),
          },
        ],
      };
    },
  );
}
