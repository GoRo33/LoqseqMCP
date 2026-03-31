import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LogseqClient } from "../../src/logseq-client.js";
import { registerSearchTools } from "../../src/tools/search.js";

function createMockClient() {
  return {
    search: vi.fn(),
    datascriptQuery: vi.fn(),
    getAllPages: vi.fn(),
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

describe("Search Tools", () => {
  let client: ReturnType<typeof createMockClient>;
  let server: McpServer;
  let tools: Record<string, { handler: Function }>;

  beforeEach(() => {
    client = createMockClient();
    server = new McpServer({ name: "test", version: "1.0.0" });
    tools = captureTools(server);
    registerSearchTools(server, client);
  });

  it("registers all search tools", () => {
    expect(tools).toHaveProperty("search");
    expect(tools).toHaveProperty("query");
    expect(tools).toHaveProperty("get_all_journals");
  });

  describe("search", () => {
    it("returns search results", async () => {
      const searchResults = {
        pages: ["page1", "page2"],
        blocks: [
          { "block/uuid": "b1", "block/content": "match here", "block/page": 1 },
        ],
      };
      (client.search as ReturnType<typeof vi.fn>).mockResolvedValue(searchResults);

      const result = await tools.search.handler({ query: "test" });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.pages).toHaveLength(2);
      expect(parsed.blocks).toHaveLength(1);
    });
  });

  describe("query", () => {
    it("executes datascript query", async () => {
      const queryResult = [[{ "block/content": "TODO item" }]];
      (client.datascriptQuery as ReturnType<typeof vi.fn>).mockResolvedValue(
        queryResult,
      );

      const result = await tools.query.handler({
        query: '[:find (pull ?b [*]) :where [?b :block/marker "TODO"]]',
      });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toEqual(queryResult);
    });
  });

  describe("get_all_journals", () => {
    it("returns journal pages sorted by date descending", async () => {
      (client.getAllPages as ReturnType<typeof vi.fn>).mockResolvedValue([
        { name: "page1", "journal?": false },
        { name: "jan 1st, 2024", "journal?": true, journalDay: 20240101 },
        { name: "jan 3rd, 2024", "journal?": true, journalDay: 20240103 },
        { name: "jan 2nd, 2024", "journal?": true, journalDay: 20240102 },
      ]);

      const result = await tools.get_all_journals.handler({});
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toHaveLength(3);
      expect(parsed[0].journalDay).toBe(20240103);
      expect(parsed[1].journalDay).toBe(20240102);
      expect(parsed[2].journalDay).toBe(20240101);
    });

    it("respects limit parameter", async () => {
      (client.getAllPages as ReturnType<typeof vi.fn>).mockResolvedValue([
        { name: "j1", "journal?": true, journalDay: 20240101 },
        { name: "j2", "journal?": true, journalDay: 20240102 },
        { name: "j3", "journal?": true, journalDay: 20240103 },
      ]);

      const result = await tools.get_all_journals.handler({ limit: 2 });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed).toHaveLength(2);
    });
  });
});
