import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LogseqClient } from "../../src/logseq-client.js";
import { registerGraphTools } from "../../src/tools/graph.js";

function createMockClient() {
  return {
    getCurrentGraph: vi.fn(),
    getUserConfigs: vi.fn(),
    getAllPages: vi.fn(),
    datascriptQuery: vi.fn(),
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

describe("Graph Tools", () => {
  let client: ReturnType<typeof createMockClient>;
  let server: McpServer;
  let tools: Record<string, { handler: Function }>;

  beforeEach(() => {
    client = createMockClient();
    server = new McpServer({ name: "test", version: "1.0.0" });
    tools = captureTools(server);
    registerGraphTools(server, client);
  });

  it("registers all graph tools", () => {
    expect(tools).toHaveProperty("get_graph_info");
    expect(tools).toHaveProperty("get_graph_stats");
  });

  describe("get_graph_info", () => {
    it("returns graph and config info", async () => {
      (client.getCurrentGraph as ReturnType<typeof vi.fn>).mockResolvedValue({
        name: "my-graph",
        path: "/home/user/logseq",
      });
      (client.getUserConfigs as ReturnType<typeof vi.fn>).mockResolvedValue({
        preferredFormat: "markdown",
      });

      const result = await tools.get_graph_info.handler({});
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.graph.name).toBe("my-graph");
      expect(parsed.configs.preferredFormat).toBe("markdown");
    });
  });

  describe("get_graph_stats", () => {
    it("returns page and block counts", async () => {
      (client.getAllPages as ReturnType<typeof vi.fn>).mockResolvedValue([
        { name: "page1", "journal?": false },
        { name: "page2", "journal?": false },
        { name: "journal1", "journal?": true },
      ]);
      (client.datascriptQuery as ReturnType<typeof vi.fn>).mockResolvedValue([
        [42],
      ]);

      const result = await tools.get_graph_stats.handler({});
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.totalPages).toBe(3);
      expect(parsed.pages).toBe(2);
      expect(parsed.journals).toBe(1);
      expect(parsed.blocks).toBe(42);
    });

    it("handles empty block count", async () => {
      (client.getAllPages as ReturnType<typeof vi.fn>).mockResolvedValue([]);
      (client.datascriptQuery as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      const result = await tools.get_graph_stats.handler({});
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.blocks).toBe(0);
    });
  });
});
