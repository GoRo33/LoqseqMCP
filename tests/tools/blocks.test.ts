import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LogseqClient } from "../../src/logseq-client.js";
import { registerBlockTools } from "../../src/tools/blocks.js";

function createMockClient() {
  return {
    getBlock: vi.fn(),
    insertBlock: vi.fn(),
    updateBlock: vi.fn(),
    removeBlock: vi.fn(),
    appendBlockInPage: vi.fn(),
  } as unknown as LogseqClient;
}

function captureTools(server: McpServer) {
  const tools: Record<string, { handler: Function }> = {};
  const originalTool = server.tool.bind(server);
  vi.spyOn(server, "tool").mockImplementation((...args: unknown[]) => {
    const name = args[0] as string;
    const handler = args[args.length - 1] as Function;
    tools[name] = { handler };
    return originalTool(...(args as Parameters<typeof originalTool>));
  });
  return tools;
}

describe("Block Tools", () => {
  let client: ReturnType<typeof createMockClient>;
  let server: McpServer;
  let tools: Record<string, { handler: Function }>;

  beforeEach(() => {
    client = createMockClient();
    server = new McpServer({ name: "test", version: "1.0.0" });
    tools = captureTools(server);
    registerBlockTools(server, client);
  });

  it("registers all block tools", () => {
    expect(tools).toHaveProperty("get_block");
    expect(tools).toHaveProperty("insert_block");
    expect(tools).toHaveProperty("update_block");
    expect(tools).toHaveProperty("remove_block");
    expect(tools).toHaveProperty("append_block");
  });

  describe("get_block", () => {
    it("returns block data", async () => {
      (client.getBlock as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 1,
        uuid: "abc-123",
        content: "Test block",
        children: [],
      });

      const result = await tools.get_block.handler({
        uuid: "abc-123",
        includeChildren: true,
      });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.uuid).toBe("abc-123");
      expect(parsed.content).toBe("Test block");
    });

    it("returns error when block not found", async () => {
      (client.getBlock as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      const result = await tools.get_block.handler({ uuid: "nonexistent" });
      expect(result.isError).toBe(true);
    });
  });

  describe("insert_block", () => {
    it("inserts block and returns uuid", async () => {
      (client.insertBlock as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 2,
        uuid: "new-block",
        content: "New content",
      });

      const result = await tools.insert_block.handler({
        page: "MyPage",
        content: "New content",
        properties: { status: "todo" },
      });
      expect(result.content[0].text).toContain("new-block");
      expect(client.insertBlock).toHaveBeenCalledWith("MyPage", "New content", {
        properties: { status: "todo" },
      });
    });
  });

  describe("update_block", () => {
    it("updates block content", async () => {
      (client.updateBlock as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tools.update_block.handler({
        uuid: "abc-123",
        content: "Updated content",
      });
      expect(result.content[0].text).toContain("updated");
      expect(client.updateBlock).toHaveBeenCalledWith("abc-123", "Updated content", {
        properties: undefined,
      });
    });
  });

  describe("remove_block", () => {
    it("removes block by uuid", async () => {
      (client.removeBlock as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tools.remove_block.handler({ uuid: "abc-123" });
      expect(result.content[0].text).toContain("removed");
      expect(client.removeBlock).toHaveBeenCalledWith("abc-123");
    });
  });

  describe("append_block", () => {
    it("appends block to page", async () => {
      (client.appendBlockInPage as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 3,
        uuid: "appended-uuid",
        content: "Appended",
      });

      const result = await tools.append_block.handler({
        page: "MyPage",
        content: "Appended",
      });
      expect(result.content[0].text).toContain("appended-uuid");
    });
  });
});
