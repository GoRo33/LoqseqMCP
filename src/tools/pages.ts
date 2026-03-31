import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "../client/logseq-client.js";
import { toUserFacingError } from "../utils/errors.js";

export function registerPageTools(
  server: McpServer,
  client: LogseqClient,
): void {
  server.registerTool("logseq_get_all_pages", {
    title: "Get All Pages",
    description:
      "List all pages in the current Logseq graph with their metadata (name, UUID, journal status).",
    inputSchema: {
      limit: z
        .number()
        .int()
        .min(1)
        .max(1000)
        .optional()
        .describe("Maximum number of pages to return (default: all)"),
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      let pages = await client.getAllPages();
      if (args.limit !== undefined) {
        pages = pages.slice(0, args.limit);
      }
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(pages, null, 2),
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

  server.registerTool("logseq_get_page", {
    title: "Get Page",
    description:
      "Get a specific page by name or UUID, including its block tree content.",
    inputSchema: {
      identifier: z
        .string()
        .min(1)
        .describe("Page name or UUID"),
      includeBlocks: z
        .boolean()
        .optional()
        .describe("Include the page's block tree (default: true)"),
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      const page = await client.getPage(args.identifier);
      if (!page) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Page not found: ${args.identifier}`,
            },
          ],
          isError: true,
        };
      }

      const includeBlocks = args.includeBlocks !== false;
      let blocks: unknown[] = [];
      if (includeBlocks) {
        blocks = await client.getPageBlocksTree(page.name);
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({ ...page, blocks }, null, 2),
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

  server.registerTool("logseq_create_page", {
    title: "Create Page",
    description: "Create a new page in the Logseq graph.",
    inputSchema: {
      name: z
        .string()
        .min(1)
        .max(255)
        .describe("Name of the page to create"),
      content: z
        .string()
        .optional()
        .describe("Initial content for the first block"),
      properties: z
        .record(z.string(), z.unknown())
        .optional()
        .describe("Page properties as key-value pairs"),
      journal: z
        .boolean()
        .optional()
        .describe("Whether this is a journal page"),
    },
    annotations: {
      readOnlyHint: false,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      const page = await client.createPage(args.name, {
        content: args.content,
        properties: args.properties,
        journal: args.journal,
      });
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(page, null, 2),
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

  server.registerTool("logseq_delete_page", {
    title: "Delete Page",
    description:
      "Delete a page from the Logseq graph. This action cannot be undone.",
    inputSchema: {
      name: z
        .string()
        .min(1)
        .describe("Name of the page to delete"),
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      await client.deletePage(args.name);
      return {
        content: [
          {
            type: "text" as const,
            text: `Page "${args.name}" deleted successfully.`,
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
