import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerSearchTools } from "../../src/tools/search.js";
import type { LogseqClient } from "../../src/client/logseq-client.js";

function createMockClient(): LogseqClient {
  return {
    search: vi.fn(),
    query: vi.fn(),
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

describe("Search Tools", () => {
  let server: McpServer;
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    server = new McpServer({ name: "test", version: "0.0.1" });
    client = createMockClient();
    registerSearchTools(server, client as unknown as LogseqClient);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("logseq_search", () => {
    it("returns search results", async () => {
      const results = [
        { type: "page", name: "Test Page" },
        { type: "block", uuid: "abc", content: "test content" },
      ];
      (client.search as ReturnType<typeof vi.fn>).mockResolvedValue(results);

      const result = await callTool(server, "logseq_search", { query: "test" });
      const content = JSON.parse((result as { content: Array<{ text: string }> }).content[0]!.text);
      expect(content).toHaveLength(2);
    });

    it("returns error on failure", async () => {
      (client.search as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("fail"));

      const result = await callTool(server, "logseq_search", { query: "test" });
      expect((result as { isError: boolean }).isError).toBe(true);
    });
  });

  describe("logseq_query", () => {
    it("executes datalog query and returns results", async () => {
      const queryResult = [["page1"], ["page2"]];
      (client.query as ReturnType<typeof vi.fn>).mockResolvedValue(queryResult);

      const result = await callTool(server, "logseq_query", {
        query: '[:find ?name :where [?p :block/name ?name]]',
      });
      const content = JSON.parse((result as { content: Array<{ text: string }> }).content[0]!.text);
      expect(content).toEqual(queryResult);
    });
  });
});
