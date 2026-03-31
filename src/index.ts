#!/usr/bin/env node

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";

const token = process.env.LOGSEQ_API_TOKEN;
if (!token) {
  console.error("Error: LOGSEQ_API_TOKEN environment variable is required");
  console.error("Set it in your Logseq settings: Settings → Features → HTTP APIs");
  process.exit(1);
}

const apiUrl = process.env.LOGSEQ_API_URL ?? "http://localhost:12315";

const server = createServer({ apiUrl, token });
const transport = new StdioServerTransport();

await server.connect(transport);
