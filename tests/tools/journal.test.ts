import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerJournalTools } from "../../src/tools/journal.js";
import type { LogseqClient } from "../../src/client/logseq-client.js";

function createMockClient(): LogseqClient {
  return {
    getPage: vi.fn(),
    getPageBlocksTree: vi.fn(),
    insertBlock: vi.fn(),
  } as unknown as LogseqClient;
}

async function callTool(
  server: McpServer,
  name: string,
  args: Record<string, unknown> = {},
) {
  const tools = (server as unknown as { _registeredTools: Record<string, { handler: (args: Record<string, unknown>, extra: unknown) => Promise<unknown> }> })._registeredTools;
  const entry = tools[name];
  if (!entry) throw new Error(`Tool ${name} not found`);
  return entry.handler(args, {});
}

describe("Journal Tools", () => {
  let server: McpServer;
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    server = new McpServer({ name: "test", version: "0.0.1" });
    client = createMockClient();
    registerJournalTools(server, client as unknown as LogseqClient);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("logseq_get_journal", () => {
    it("converts date to Logseq journal page name format", async () => {
      (client.getPage as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 1, name: "mar 15th, 2024", originalName: "Mar 15th, 2024",
      });
      (client.getPageBlocksTree as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      await callTool(server, "logseq_get_journal", { date: "2024-03-15" });

      expect(client.getPage).toHaveBeenCalledWith("Mar 15th, 2024");
    });

    it("handles 1st, 2nd, 3rd ordinal suffixes", async () => {
      (client.getPage as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await callTool(server, "logseq_get_journal", { date: "2024-01-01" });
      expect(client.getPage).toHaveBeenCalledWith("Jan 1st, 2024");

      await callTool(server, "logseq_get_journal", { date: "2024-01-02" });
      expect(client.getPage).toHaveBeenCalledWith("Jan 2nd, 2024");

      await callTool(server, "logseq_get_journal", { date: "2024-01-03" });
      expect(client.getPage).toHaveBeenCalledWith("Jan 3rd, 2024");

      await callTool(server, "logseq_get_journal", { date: "2024-01-11" });
      expect(client.getPage).toHaveBeenCalledWith("Jan 11th, 2024");
    });

    it("returns 'no journal' message when page not found", async () => {
      (client.getPage as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      const result = await callTool(server, "logseq_get_journal", { date: "2024-01-01" });
      const text = (result as { content: Array<{ text: string }> }).content[0]!.text;
      expect(text).toContain("No journal entry found");
    });
  });

  describe("logseq_create_journal_entry", () => {
    it("inserts block into journal page", async () => {
      const block = { id: 1, uuid: "new", content: "entry" };
      (client.insertBlock as ReturnType<typeof vi.fn>).mockResolvedValue(block);

      const result = await callTool(server, "logseq_create_journal_entry", {
        content: "entry",
        date: "2024-06-15",
      });
      const content = JSON.parse((result as { content: Array<{ text: string }> }).content[0]!.text);
      expect(content.uuid).toBe("new");
      expect(client.insertBlock).toHaveBeenCalledWith(
        "Jun 15th, 2024",
        "entry",
        { isPageBlock: true },
      );
    });

    it("defaults to today when no date provided", async () => {
      (client.insertBlock as ReturnType<typeof vi.fn>).mockResolvedValue({ id: 1 });

      await callTool(server, "logseq_create_journal_entry", {
        content: "today's entry",
      });

      // Just verify insertBlock was called (date will be today)
      expect(client.insertBlock).toHaveBeenCalledOnce();
    });
  });
});
