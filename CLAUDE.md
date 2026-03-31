# Logseq MCP Server

## Project Overview

MCP (Model Context Protocol) server that connects Claude to Logseq knowledge graphs via Logseq's local HTTP API. Built in TypeScript with the official MCP SDK.

## Architecture

```
src/
├── index.ts            # Entry point - reads env vars, starts stdio transport
├── server.ts           # Creates McpServer, registers all tool groups
├── logseq-client.ts    # HTTP client for Logseq's API (POST /api with JSON-RPC)
├── types.ts            # TypeScript interfaces for Logseq entities
└── tools/
    ├── pages.ts        # Page CRUD + backlinks (6 tools)
    ├── blocks.ts       # Block CRUD (5 tools)
    ├── search.ts       # Full-text search, Datascript queries, journals (3 tools)
    └── graph.ts        # Graph info and statistics (2 tools)
```

## Key Design Decisions

- **Logseq HTTP API**: All communication goes through `POST http://localhost:12315/api` with Bearer token auth. Request format: `{ method: "logseq.Namespace.method", args: [...] }`
- **MCP SDK v1.x**: Using the stable v1.x branch of `@modelcontextprotocol/sdk`
- **stdio transport**: Server communicates with Claude via stdin/stdout (standard for local MCP servers)
- **Tool registration pattern**: Each tool module exports a `register*Tools(server, client)` function that adds tools to the McpServer instance
- **16 tools total**: Pages (6), Blocks (5), Search (3), Graph (2)

## Commands

```bash
npm test              # Run all tests (vitest)
npm run test:watch    # Watch mode
npm run test:coverage # With coverage
npm run build         # Compile TypeScript to dist/
npm run dev           # Run with tsx (no build needed)
npm run lint          # Type-check only
```

## Environment Variables

- `LOGSEQ_API_TOKEN` (required) - Auth token from Logseq Settings → Features → HTTP APIs
- `LOGSEQ_API_URL` (optional) - Defaults to `http://localhost:12315`

## Testing

Tests use vitest with mocked `fetch` for the LogseqClient and mocked client instances for tool handlers. All tests are pure unit tests with no network calls.

Test structure mirrors source:
```
tests/
├── logseq-client.test.ts    # API client tests (request format, errors, all methods)
├── server.test.ts           # Server creation
└── tools/
    ├── pages.test.ts        # Page tool handler logic
    ├── blocks.test.ts       # Block tool handler logic
    ├── search.test.ts       # Search/query tool logic
    └── graph.test.ts        # Graph tool logic
```

## Connecting to Claude

### Claude Code
```bash
claude mcp add logseq-mcp -- npx tsx src/index.ts
# Then set env: LOGSEQ_API_TOKEN=your-token
```

### Claude Desktop (claude_desktop_config.json)
```json
{
  "mcpServers": {
    "logseq": {
      "command": "npx",
      "args": ["tsx", "/path/to/logseq-mcp-server/src/index.ts"],
      "env": {
        "LOGSEQ_API_TOKEN": "your-token-here"
      }
    }
  }
}
```

## Logseq Setup

1. Open Logseq → Settings → Features
2. Enable "HTTP APIs server"
3. Click the API button (🔌) in the toolbar
4. Click "Start server"
5. Generate an authorization token
