import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "../client/logseq-client.js";

export function registerPageResources(
  server: McpServer,
  client: LogseqClient,
): void {
  server.registerResource(
    "all-pages",
    "logseq://pages",
    {
      description: "List of all pages in the current Logseq graph",
      mimeType: "application/json",
    },
    async () => {
      const pages = await client.getAllPages();
      const names = pages.map((p) => p.name);
      return {
        contents: [
          {
            uri: "logseq://pages",
            mimeType: "application/json",
            text: JSON.stringify(names, null, 2),
          },
        ],
      };
    },
  );

  server.registerResource(
    "page",
    new ResourceTemplate("logseq://page/{name}", {
      list: async () => {
        const pages = await client.getAllPages();
        return {
          resources: pages.map((p) => ({
            uri: `logseq://page/${encodeURIComponent(p.name)}`,
            name: p.originalName,
            description: p["journal?"] ? "Journal page" : "Page",
          })),
        };
      },
    }),
    {
      description: "A specific page with its block tree content",
      mimeType: "application/json",
    },
    async (uri) => {
      const name = decodeURIComponent(uri.pathname.replace(/^\/\/page\//, ""));
      const page = await client.getPage(name);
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
