import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "../client/logseq-client.js";
import { toUserFacingError } from "../utils/errors.js";

export function registerBlockTools(
  server: McpServer,
  client: LogseqClient,
): void {
  server.registerTool("logseq_get_block", {
    title: "Get Block",
    description: "Get a block by its UUID, optionally including child blocks.",
    inputSchema: {
      uuid: z.string().min(1).describe("Block UUID"),
      includeChildren: z
        .boolean()
        .optional()
        .describe("Include child blocks (default: false)"),
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      const block = await client.getBlock(
        args.uuid,
        args.includeChildren ?? false,
      );
      if (!block) {
        return {
          content: [
            { type: "text" as const, text: `Block not found: ${args.uuid}` },
          ],
          isError: true,
        };
      }
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(block, null, 2) },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text" as const, text: toUserFacingError(error) }],
        isError: true,
      };
    }
  });

  server.registerTool("logseq_insert_block", {
    title: "Insert Block",
    description:
      "Insert a new block under a page or parent block.",
    inputSchema: {
      target: z
        .string()
        .min(1)
        .describe("Page name or parent block UUID to insert under"),
      content: z
        .string()
        .min(1)
        .max(100_000)
        .describe("Block content (Markdown)"),
      properties: z
        .record(z.string(), z.unknown())
        .optional()
        .describe("Block properties"),
      before: z
        .boolean()
        .optional()
        .describe("Insert before the target instead of after"),
      isPageBlock: z
        .boolean()
        .optional()
        .describe("Insert as a direct child of the page"),
    },
    annotations: {
      readOnlyHint: false,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      const block = await client.insertBlock(args.target, args.content, {
        properties: args.properties,
        before: args.before,
        isPageBlock: args.isPageBlock,
      });
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(block, null, 2) },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text" as const, text: toUserFacingError(error) }],
        isError: true,
      };
    }
  });

  server.registerTool("logseq_update_block", {
    title: "Update Block",
    description: "Update the content of an existing block.",
    inputSchema: {
      uuid: z.string().min(1).describe("Block UUID to update"),
      content: z
        .string()
        .min(1)
        .max(100_000)
        .describe("New block content (Markdown)"),
    },
    annotations: {
      readOnlyHint: false,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      await client.updateBlock(args.uuid, args.content);
      return {
        content: [
          {
            type: "text" as const,
            text: `Block ${args.uuid} updated successfully.`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text" as const, text: toUserFacingError(error) }],
        isError: true,
      };
    }
  });

  server.registerTool("logseq_delete_block", {
    title: "Delete Block",
    description: "Delete a block by its UUID. This action cannot be undone.",
    inputSchema: {
      uuid: z.string().min(1).describe("Block UUID to delete"),
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      await client.deleteBlock(args.uuid);
      return {
        content: [
          {
            type: "text" as const,
            text: `Block ${args.uuid} deleted successfully.`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text" as const, text: toUserFacingError(error) }],
        isError: true,
      };
    }
  });

  server.registerTool("logseq_move_block", {
    title: "Move Block",
    description: "Move a block before or after another block.",
    inputSchema: {
      uuid: z.string().min(1).describe("UUID of the block to move"),
      targetUuid: z.string().min(1).describe("UUID of the destination block"),
      position: z
        .enum(["before", "after"])
        .describe("Place the block before or after the target"),
    },
    annotations: {
      readOnlyHint: false,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      await client.moveBlock(args.uuid, args.targetUuid, args.position);
      return {
        content: [
          {
            type: "text" as const,
            text: `Block ${args.uuid} moved ${args.position} ${args.targetUuid}.`,
          },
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
