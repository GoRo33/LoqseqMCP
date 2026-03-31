import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LogseqClient } from "../logseq-client.js";

function formatBlocks(
  blocks: Array<{ content: string; children?: unknown[] }>,
  indent = 0,
): string {
  return blocks
    .map((block) => {
      const prefix = "  ".repeat(indent) + "- ";
      let text = prefix + block.content;
      if (block.children && Array.isArray(block.children) && block.children.length > 0) {
        text += "\n" + formatBlocks(block.children as Array<{ content: string; children?: unknown[] }>, indent + 1);
      }
      return text;
    })
    .join("\n");
}

export function registerPageTools(server: McpServer, client: LogseqClient): void {
  server.tool(
    "list_pages",
    "List all pages in the Logseq graph",
    {},
    async () => {
      const pages = await client.getAllPages();
      const pageList = pages
        .filter((p) => !p["journal?"])
        .map((p) => ({
          name: p.name,
          updatedAt: p.updatedAt,
          properties: p.properties,
        }));
      return {
        content: [{ type: "text", text: JSON.stringify(pageList, null, 2) }],
      };
    },
  );

  server.tool(
    "get_page",
    "Get a page and its content blocks",
    { name: z.string().describe("Page name") },
    async ({ name }) => {
      const page = await client.getPage(name);
      if (!page) {
        return {
          content: [{ type: "text", text: `Page "${name}" not found` }],
          isError: true,
        };
      }

      const blocks = await client.getPageBlocksTree(name);
      const content = formatBlocks(blocks);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { page: { name: page.name, properties: page.properties }, content },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    "create_page",
    "Create a new page in the Logseq graph",
    {
      name: z.string().describe("Page name"),
      content: z.string().optional().describe("Initial page content (first block)"),
      properties: z.record(z.unknown()).optional().describe("Page properties"),
      journal: z.boolean().optional().describe("Create as journal page"),
    },
    async ({ name, content, properties, journal }) => {
      const page = await client.createPage(name, properties, {
        journal,
        redirect: false,
      });

      if (content) {
        await client.appendBlockInPage(name, content);
      }

      return {
        content: [
          {
            type: "text",
            text: `Page "${page.name}" created successfully`,
          },
        ],
      };
    },
  );

  server.tool(
    "delete_page",
    "Delete a page from the Logseq graph",
    { name: z.string().describe("Page name to delete") },
    async ({ name }) => {
      await client.deletePage(name);
      return {
        content: [{ type: "text", text: `Page "${name}" deleted` }],
      };
    },
  );

  server.tool(
    "rename_page",
    "Rename a page",
    {
      oldName: z.string().describe("Current page name"),
      newName: z.string().describe("New page name"),
    },
    async ({ oldName, newName }) => {
      await client.renamePage(oldName, newName);
      return {
        content: [
          { type: "text", text: `Page renamed from "${oldName}" to "${newName}"` },
        ],
      };
    },
  );

  server.tool(
    "get_page_backlinks",
    "Get pages that link to the specified page",
    { name: z.string().describe("Page name") },
    async ({ name }) => {
      const refs = await client.getPageLinkedReferences(name);
      const backlinks = refs.map(([page, blocks]) => ({
        page: page.name,
        references: blocks.map((b) => b.content),
      }));
      return {
        content: [{ type: "text", text: JSON.stringify(backlinks, null, 2) }],
      };
    },
  );
}
