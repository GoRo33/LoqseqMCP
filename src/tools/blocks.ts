import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LogseqClient } from "../logseq-client.js";

export function registerBlockTools(server: McpServer, client: LogseqClient): void {
  server.tool(
    "get_block",
    "Get a block by its UUID",
    {
      uuid: z.string().describe("Block UUID"),
      includeChildren: z.boolean().optional().describe("Include child blocks"),
    },
    async ({ uuid, includeChildren }) => {
      const block = await client.getBlock(uuid, { includeChildren });
      if (!block) {
        return {
          content: [{ type: "text", text: `Block "${uuid}" not found` }],
          isError: true,
        };
      }
      return {
        content: [{ type: "text", text: JSON.stringify(block, null, 2) }],
      };
    },
  );

  server.tool(
    "insert_block",
    "Insert a new block into a page",
    {
      page: z.string().describe("Page name or block UUID to insert under"),
      content: z.string().describe("Block content (markdown)"),
      properties: z.record(z.unknown()).optional().describe("Block properties"),
    },
    async ({ page, content, properties }) => {
      const block = await client.insertBlock(page, content, { properties });
      return {
        content: [
          {
            type: "text",
            text: `Block inserted (uuid: ${block.uuid})`,
          },
        ],
      };
    },
  );

  server.tool(
    "update_block",
    "Update an existing block's content",
    {
      uuid: z.string().describe("Block UUID"),
      content: z.string().describe("New block content"),
      properties: z.record(z.unknown()).optional().describe("Updated properties"),
    },
    async ({ uuid, content, properties }) => {
      await client.updateBlock(uuid, content, { properties });
      return {
        content: [{ type: "text", text: `Block "${uuid}" updated` }],
      };
    },
  );

  server.tool(
    "remove_block",
    "Remove a block by UUID",
    { uuid: z.string().describe("Block UUID to remove") },
    async ({ uuid }) => {
      await client.removeBlock(uuid);
      return {
        content: [{ type: "text", text: `Block "${uuid}" removed` }],
      };
    },
  );

  server.tool(
    "append_block",
    "Append a block to the end of a page",
    {
      page: z.string().describe("Page name"),
      content: z.string().describe("Block content"),
      properties: z.record(z.unknown()).optional().describe("Block properties"),
    },
    async ({ page, content, properties }) => {
      const block = await client.appendBlockInPage(page, content, { properties });
      return {
        content: [
          {
            type: "text",
            text: `Block appended to "${page}" (uuid: ${block.uuid})`,
          },
        ],
      };
    },
  );
}
