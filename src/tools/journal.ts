import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "../client/logseq-client.js";
import { toUserFacingError } from "../utils/errors.js";

function toJournalPageName(date: string): string {
  const d = new Date(date + "T00:00:00");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const month = months[d.getMonth()];
  const day = d.getDate();
  const year = d.getFullYear();
  const suffix = getOrdinalSuffix(day);
  return `${month} ${day}${suffix}, ${year}`;
}

function getOrdinalSuffix(day: number): string {
  if (day >= 11 && day <= 13) return "th";
  switch (day % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

function todayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function registerJournalTools(
  server: McpServer,
  client: LogseqClient,
): void {
  server.registerTool("logseq_get_journal", {
    title: "Get Journal",
    description:
      "Get the journal page for a specific date, including all its blocks.",
    inputSchema: {
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
        .describe("Date in YYYY-MM-DD format"),
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      const pageName = toJournalPageName(args.date);
      const page = await client.getPage(pageName);
      if (!page) {
        return {
          content: [
            {
              type: "text" as const,
              text: `No journal entry found for ${args.date}.`,
            },
          ],
        };
      }

      const blocks = await client.getPageBlocksTree(pageName);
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

  server.registerTool("logseq_create_journal_entry", {
    title: "Create Journal Entry",
    description:
      "Add a new block to today's (or a specific date's) journal page.",
    inputSchema: {
      content: z
        .string()
        .min(1)
        .max(100_000)
        .describe("Content for the journal entry block"),
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
        .optional()
        .describe("Date in YYYY-MM-DD format (defaults to today)"),
    },
    annotations: {
      readOnlyHint: false,
      openWorldHint: false,
    },
  }, async (args) => {
    try {
      const date = args.date ?? todayDateString();
      const pageName = toJournalPageName(date);

      const block = await client.insertBlock(pageName, args.content, {
        isPageBlock: true,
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
}
