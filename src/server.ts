import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "./client/logseq-client.js";
import { registerAllTools } from "./tools/index.js";
import { registerAllResources } from "./resources/index.js";

const SERVER_NAME = "logseq-mcp-server";
const SERVER_VERSION = "0.1.0";

export function createServer(client: LogseqClient): McpServer {
  const server = new McpServer(
    {
      name: SERVER_NAME,
      version: SERVER_VERSION,
    },
    {
      capabilities: {
        tools: {},
        resources: {},
      },
    },
  );

  registerAllTools(server, client);
  registerAllResources(server, client);

  return server;
}
