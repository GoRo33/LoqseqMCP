import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "../client/logseq-client.js";
import { registerPageTools } from "./pages.js";
import { registerBlockTools } from "./blocks.js";
import { registerSearchTools } from "./search.js";
import { registerGraphTools } from "./graph.js";
import { registerJournalTools } from "./journal.js";

export function registerAllTools(
  server: McpServer,
  client: LogseqClient,
): void {
  registerPageTools(server, client);
  registerBlockTools(server, client);
  registerSearchTools(server, client);
  registerGraphTools(server, client);
  registerJournalTools(server, client);
}
