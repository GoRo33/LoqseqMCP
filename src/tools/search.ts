import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LogseqClient } from "../logseq-client.js";

export function registerSearchTools(server: McpServer, client: LogseqClient): void {
  server.tool(
    "search",
    "Search for pages and blocks matching a query",
    { query: z.string().describe("Search query string") },
    async ({ query }) => {
      const results = await client.search(query);
      return {
        content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
      };
    },
  );

  server.tool(
    "query",
    "Execute a Datascript query against the Logseq database",
    {
      query: z
        .string()
        .describe(
          'Datascript query string, e.g. [:find (pull ?b [*]) :where [?b :block/marker "TODO"]]',
        ),
    },
    async ({ query }) => {
      const results = await client.datascriptQuery(query);
      return {
        content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
      };
    },
  );

  server.tool(
    "get_all_journals",
    "List journal pages, optionally filtered by date range",
    {
      limit: z.number().optional().describe("Max number of journal entries to return"),
    },
    async ({ limit }) => {
      const pages = await client.getAllPages();
      let journals = pages
        .filter((p) => p["journal?"])
        .sort((a, b) => (b.journalDay ?? 0) - (a.journalDay ?? 0));

      if (limit) {
        journals = journals.slice(0, limit);
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              journals.map((j) => ({ name: j.name, journalDay: j.journalDay })),
              null,
              2,
            ),
          },
        ],
      };
    },
  );
}
