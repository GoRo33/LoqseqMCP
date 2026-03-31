import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerBlockTools } from "../../src/tools/blocks.js";
import type { LogseqClient } from "../../src/client/logseq-client.js";

function createMockClient(): LogseqClient {
  return {
    getBlock: vi.fn(),
    insertBlock: vi.fn(),
    updateBlock: vi.fn(),
    deleteBlock: vi.fn(),
    moveBlock: vi.fn(),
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

describe("Block Tools", () => {
  let server: McpServer;
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    server = new McpServer({ name: "test", version: "0.0.1" });
    client = createMockClient();
    registerBlockTools(server, client as unknown as LogseqClient);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("logseq_get_block", () => {
    it("returns block JSON", async () => {
      const block = { id: 1, uuid: "abc", content: "hello" };
      (client.getBlock as ReturnType<typeof vi.fn>).mockResolvedValue(block);

      const result = await callTool(server, "logseq_get_block", { uuid: "abc" });
      const content = JSON.parse((result as { content: Array<{ text: string }> }).content[0]!.text);
      expect(content.content).toBe("hello");
    });

    it("returns error when block not found", async () => {
      (client.getBlock as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      const result = await callTool(server, "logseq_get_block", { uuid: "missing" });
      expect((result as { isError: boolean }).isError).toBe(true);
    });
  });

  describe("logseq_insert_block", () => {
    it("inserts block and returns result", async () => {
      const block = { id: 1, uuid: "new-block", content: "hello" };
      (client.insertBlock as ReturnType<typeof vi.fn>).mockResolvedValue(block);

      const result = await callTool(server, "logseq_insert_block", {
        target: "page-name",
        content: "hello",
        isPageBlock: true,
      });
      const content = JSON.parse((result as { content: Array<{ text: string }> }).content[0]!.text);
      expect(content.uuid).toBe("new-block");
    });
  });

  describe("logseq_update_block", () => {
    it("updates block and returns success", async () => {
      (client.updateBlock as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await callTool(server, "logseq_update_block", {
        uuid: "abc",
        content: "updated",
      });
      const text = (result as { content: Array<{ text: string }> }).content[0]!.text;
      expect(text).toContain("updated successfully");
    });
  });

  describe("logseq_delete_block", () => {
    it("deletes block and returns success", async () => {
      (client.deleteBlock as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await callTool(server, "logseq_delete_block", { uuid: "abc" });
      const text = (result as { content: Array<{ text: string }> }).content[0]!.text;
      expect(text).toContain("deleted successfully");
    });
  });

  describe("logseq_move_block", () => {
    it("moves block and returns success", async () => {
      (client.moveBlock as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await callTool(server, "logseq_move_block", {
        uuid: "src",
        targetUuid: "dest",
        position: "before",
      });
      const text = (result as { content: Array<{ text: string }> }).content[0]!.text;
      expect(text).toContain("moved before");
    });
  });
});
