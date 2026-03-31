import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerPageTools } from "../../src/tools/pages.js";
import type { LogseqClient } from "../../src/client/logseq-client.js";

function createMockClient(): LogseqClient {
  return {
    getAllPages: vi.fn(),
    getPage: vi.fn(),
    getPageBlocksTree: vi.fn(),
    createPage: vi.fn(),
    deletePage: vi.fn(),
    getBlock: vi.fn(),
    insertBlock: vi.fn(),
    updateBlock: vi.fn(),
    deleteBlock: vi.fn(),
    moveBlock: vi.fn(),
    search: vi.fn(),
    query: vi.fn(),
    getGraphInfo: vi.fn(),
  } as unknown as LogseqClient;
}

async function callTool(
  server: McpServer,
  name: string,
  args: Record<string, unknown> = {},
) {
  const tools = (server as unknown as { _registeredTools: Record<string, { handler: (args: Record<string, unknown>, extra: unknown) => Promise<unknown> }> })._registeredTools;
  const entry = tools[name];
  if (!entry) {
    throw new Error(`Tool ${name} not found`);
  }
  return entry.handler(args, {});
}

describe("Page Tools", () => {
  let server: McpServer;
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    server = new McpServer({ name: "test", version: "0.0.1" });
    client = createMockClient();
    registerPageTools(server, client as unknown as LogseqClient);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("logseq_get_all_pages", () => {
    it("returns all pages as JSON", async () => {
      const pages = [
        { id: 1, uuid: "abc", name: "test", originalName: "Test", "journal?": false },
      ];
      (client.getAllPages as ReturnType<typeof vi.fn>).mockResolvedValue(pages);

      const result = await callTool(server, "logseq_get_all_pages");
      const content = (result as { content: Array<{ text: string }> }).content[0]!.text;
      expect(JSON.parse(content)).toEqual(pages);
    });

    it("respects limit parameter", async () => {
      const pages = Array.from({ length: 5 }, (_, i) => ({
        id: i, uuid: `uuid-${i}`, name: `page-${i}`, originalName: `Page ${i}`, "journal?": false,
      }));
      (client.getAllPages as ReturnType<typeof vi.fn>).mockResolvedValue(pages);

      const result = await callTool(server, "logseq_get_all_pages", { limit: 2 });
      const content = (result as { content: Array<{ text: string }> }).content[0]!.text;
      expect(JSON.parse(content)).toHaveLength(2);
    });

    it("returns error on API failure", async () => {
      (client.getAllPages as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("fail"));

      const result = await callTool(server, "logseq_get_all_pages");
      expect((result as { isError: boolean }).isError).toBe(true);
    });
  });

  describe("logseq_get_page", () => {
    it("returns page with blocks", async () => {
      const page = { id: 1, uuid: "abc", name: "test", originalName: "Test" };
      const blocks = [{ id: 1, content: "hello" }];
      (client.getPage as ReturnType<typeof vi.fn>).mockResolvedValue(page);
      (client.getPageBlocksTree as ReturnType<typeof vi.fn>).mockResolvedValue(blocks);

      const result = await callTool(server, "logseq_get_page", { identifier: "test" });
      const content = JSON.parse((result as { content: Array<{ text: string }> }).content[0]!.text);
      expect(content.name).toBe("test");
      expect(content.blocks).toEqual(blocks);
    });

    it("returns error when page not found", async () => {
      (client.getPage as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      const result = await callTool(server, "logseq_get_page", { identifier: "nonexistent" });
      expect((result as { isError: boolean }).isError).toBe(true);
    });
  });

  describe("logseq_create_page", () => {
    it("creates a page with name only", async () => {
      const page = { id: 1, uuid: "new", name: "new-page" };
      (client.createPage as ReturnType<typeof vi.fn>).mockResolvedValue(page);

      const result = await callTool(server, "logseq_create_page", { name: "new-page" });
      const content = JSON.parse((result as { content: Array<{ text: string }> }).content[0]!.text);
      expect(content.name).toBe("new-page");
    });

    it("passes options through to client", async () => {
      (client.createPage as ReturnType<typeof vi.fn>).mockResolvedValue({ id: 1 });

      await callTool(server, "logseq_create_page", {
        name: "test",
        content: "hello",
        properties: { tags: "test" },
        journal: false,
      });

      expect(client.createPage).toHaveBeenCalledWith("test", {
        content: "hello",
        properties: { tags: "test" },
        journal: false,
      });
    });
  });

  describe("logseq_delete_page", () => {
    it("deletes a page and returns success message", async () => {
      (client.deletePage as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await callTool(server, "logseq_delete_page", { name: "to-delete" });
      const content = (result as { content: Array<{ text: string }> }).content[0]!.text;
      expect(content).toContain("deleted successfully");
    });
  });
});
