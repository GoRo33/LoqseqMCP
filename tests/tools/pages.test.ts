import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LogseqClient } from "../../src/logseq-client.js";
import { registerPageTools } from "../../src/tools/pages.js";

// Create a mock client
function createMockClient() {
  return {
    getAllPages: vi.fn(),
    getPage: vi.fn(),
    createPage: vi.fn(),
    deletePage: vi.fn(),
    renamePage: vi.fn(),
    getPageBlocksTree: vi.fn(),
    getPageLinkedReferences: vi.fn(),
    appendBlockInPage: vi.fn(),
  } as unknown as LogseqClient;
}

// Capture tool handlers registered via server.tool()
function captureTools(server: McpServer) {
  const tools: Record<string, { handler: Function; description: string }> = {};
  const originalTool = server.tool.bind(server);
  vi.spyOn(server, "tool").mockImplementation((...args: unknown[]) => {
    const name = args[0] as string;
    const description = args[1] as string;
    // Handler is always the last argument
    const handler = args[args.length - 1] as Function;
    tools[name] = { handler, description };
    return originalTool(...(args as Parameters<typeof originalTool>));
  });
  return tools;
}

describe("Page Tools", () => {
  let client: ReturnType<typeof createMockClient>;
  let server: McpServer;
  let tools: Record<string, { handler: Function }>;

  beforeEach(() => {
    client = createMockClient();
    server = new McpServer({ name: "test", version: "1.0.0" });
    tools = captureTools(server);
    registerPageTools(server, client);
  });

  it("registers all page tools", () => {
    expect(tools).toHaveProperty("list_pages");
    expect(tools).toHaveProperty("get_page");
    expect(tools).toHaveProperty("create_page");
    expect(tools).toHaveProperty("delete_page");
    expect(tools).toHaveProperty("rename_page");
    expect(tools).toHaveProperty("get_page_backlinks");
  });

  describe("list_pages", () => {
    it("returns non-journal pages", async () => {
      (client.getAllPages as ReturnType<typeof vi.fn>).mockResolvedValue([
        { name: "Page1", "journal?": false, updatedAt: 100 },
        { name: "2024-01-01", "journal?": true, updatedAt: 200 },
        { name: "Page2", "journal?": false, updatedAt: 300 },
      ]);

      const result = await tools.list_pages.handler({});
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toHaveLength(2);
      expect(parsed[0].name).toBe("Page1");
      expect(parsed[1].name).toBe("Page2");
    });
  });

  describe("get_page", () => {
    it("returns page with content blocks", async () => {
      (client.getPage as ReturnType<typeof vi.fn>).mockResolvedValue({
        name: "TestPage",
        properties: { tag: "test" },
      });
      (client.getPageBlocksTree as ReturnType<typeof vi.fn>).mockResolvedValue([
        { content: "Block 1", children: [] },
        { content: "Block 2", children: [{ content: "Sub block", children: [] }] },
      ]);

      const result = await tools.get_page.handler({ name: "TestPage" });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.page.name).toBe("TestPage");
      expect(parsed.content).toContain("Block 1");
      expect(parsed.content).toContain("Block 2");
      expect(parsed.content).toContain("Sub block");
    });

    it("returns error when page not found", async () => {
      (client.getPage as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      const result = await tools.get_page.handler({ name: "Nonexistent" });
      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain("not found");
    });
  });

  describe("create_page", () => {
    it("creates page with content", async () => {
      (client.createPage as ReturnType<typeof vi.fn>).mockResolvedValue({
        name: "NewPage",
        uuid: "xyz",
      });
      (client.appendBlockInPage as ReturnType<typeof vi.fn>).mockResolvedValue({
        uuid: "block-1",
      });

      const result = await tools.create_page.handler({
        name: "NewPage",
        content: "Initial content",
        properties: { tag: "new" },
      });

      expect(client.createPage).toHaveBeenCalledWith(
        "NewPage",
        { tag: "new" },
        { journal: undefined, redirect: false },
      );
      expect(client.appendBlockInPage).toHaveBeenCalledWith("NewPage", "Initial content");
      expect(result.content[0].text).toContain("created successfully");
    });

    it("creates page without content", async () => {
      (client.createPage as ReturnType<typeof vi.fn>).mockResolvedValue({
        name: "EmptyPage",
      });

      await tools.create_page.handler({ name: "EmptyPage" });
      expect(client.appendBlockInPage).not.toHaveBeenCalled();
    });
  });

  describe("delete_page", () => {
    it("deletes the page", async () => {
      (client.deletePage as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tools.delete_page.handler({ name: "OldPage" });
      expect(client.deletePage).toHaveBeenCalledWith("OldPage");
      expect(result.content[0].text).toContain("deleted");
    });
  });

  describe("rename_page", () => {
    it("renames the page", async () => {
      (client.renamePage as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      const result = await tools.rename_page.handler({
        oldName: "OldName",
        newName: "NewName",
      });
      expect(client.renamePage).toHaveBeenCalledWith("OldName", "NewName");
      expect(result.content[0].text).toContain("renamed");
    });
  });

  describe("get_page_backlinks", () => {
    it("returns backlinks", async () => {
      (client.getPageLinkedReferences as ReturnType<typeof vi.fn>).mockResolvedValue([
        [{ name: "OtherPage" }, [{ content: "See [[TestPage]]" }]],
      ]);

      const result = await tools.get_page_backlinks.handler({ name: "TestPage" });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toHaveLength(1);
      expect(parsed[0].page).toBe("OtherPage");
      expect(parsed[0].references[0]).toContain("TestPage");
    });
  });
});
