import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LogseqClient } from "../client/logseq-client.js";
import { registerPageResources } from "./pages.js";
import { registerJournalResources } from "./journals.js";

export function registerAllResources(
  server: McpServer,
  client: LogseqClient,
): void {
  registerPageResources(server, client);
  registerJournalResources(server, client);
}
