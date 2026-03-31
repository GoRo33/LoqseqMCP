import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { LogseqClient } from "./logseq-client.js";
import { LogseqConfig } from "./types.js";
import { registerPageTools } from "./tools/pages.js";
import { registerBlockTools } from "./tools/blocks.js";
import { registerSearchTools } from "./tools/search.js";
import { registerGraphTools } from "./tools/graph.js";

export function createServer(config: LogseqConfig): McpServer {
  const client = new LogseqClient(config);

  const server = new McpServer({
    name: "logseq-mcp-server",
    version: "1.0.0",
  });

  registerPageTools(server, client);
  registerBlockTools(server, client);
  registerSearchTools(server, client);
  registerGraphTools(server, client);

  return server;
}
