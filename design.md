# Logseq MCP Server - Design Document

## Overview

A standalone MCP (Model Context Protocol) server that enables AI assistants to interact with Logseq knowledge graphs. The server communicates with Logseq's built-in HTTP API and exposes tools, resources, and prompts through the MCP protocol using stdio transport.

## Architecture

```
┌─────────────────┐    stdio     ┌──────────────────┐    HTTP/JSON    ┌─────────┐
│  Claude Desktop  │◄───────────►│  logseq-mcp-srv  │◄──────────────►│ Logseq  │
│  / Claude Code   │             │  (Node.js)       │  localhost:12315│  App    │
└─────────────────┘              └──────────────────┘                 └─────────┘
```

### Why Standalone (Not a Plugin)

Logseq plugins run in sandboxed iframes with no access to Node.js APIs, process spawning, or network sockets. An MCP server requires:
- stdio or HTTP transport (process-level I/O)
- Persistent server lifecycle
- Direct network access

These are impossible within Logseq's plugin sandbox. Instead, we use Logseq's built-in HTTP API server (localhost:12315) as the bridge.

## Technology Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Runtime | Node.js 20+ | Native fetch, stable ESM |
| Language | TypeScript 5 (strict) | Type safety, IDE support |
| MCP SDK | @modelcontextprotocol/sdk | Official protocol implementation |
| HTTP Client | Native fetch | Zero dependencies, built-in AbortSignal |
| Validation | Zod | Shared dependency with MCP SDK |
| Build | tsup (esbuild) | Fast ESM bundling |
| Test | Vitest | Fast, ESM-native, compatible with TypeScript |

## Module Architecture

```
src/
├── index.ts                 # Entry point: config → client → server → transport
├── server.ts                # McpServer creation and capability registration
├── config.ts                # Environment variable loading with Zod validation
├── client/
│   ├── logseq-client.ts     # HTTP API client (all Logseq communication)
│   └── types.ts             # Page, Block, SearchResult, GraphInfo interfaces
├── tools/
│   ├── index.ts             # Registers all tool modules
│   ├── pages.ts             # Page CRUD (4 tools)
│   ├── blocks.ts            # Block CRUD + move (5 tools)
│   ├── search.ts            # Full-text search + Datalog query (2 tools)
│   ├── graph.ts             # Graph metadata (1 tool)
│   └── journal.ts           # Journal read + write (2 tools)
├── resources/
│   ├── index.ts             # Registers all resource modules
│   ├── pages.ts             # logseq://pages, logseq://page/{name}
│   └── journals.ts          # logseq://journals/{date}
└── utils/
    ├── validation.ts        # Reusable Zod schemas
    └── errors.ts            # Error hierarchy with user-facing messages
```

## Data Flow

1. AI assistant sends MCP tool call (e.g., `logseq_get_page`)
2. McpServer validates input via Zod schema
3. Tool handler calls LogseqClient method
4. LogseqClient sends HTTP POST to `localhost:12315/api` with:
   - `Authorization: Bearer <token>`
   - JSON body: `{ method: "logseq.Editor.getPage", args: ["page-name"] }`
5. Response is parsed, transformed, and returned as MCP tool result

## API Surface

### Tools (14 total)

| Tool | Read-Only | Destructive | Description |
|------|-----------|-------------|-------------|
| logseq_get_all_pages | Yes | No | List pages with optional limit |
| logseq_get_page | Yes | No | Page + block tree by name/UUID |
| logseq_create_page | No | No | Create page with content/properties |
| logseq_delete_page | No | Yes | Delete page permanently |
| logseq_get_block | Yes | No | Block by UUID with optional children |
| logseq_insert_block | No | No | Add block to page or parent |
| logseq_update_block | No | No | Update block content |
| logseq_delete_block | No | Yes | Remove block permanently |
| logseq_move_block | No | No | Reposition block (before/after) |
| logseq_search | Yes | No | Full-text search |
| logseq_query | Yes | No | Datalog query execution |
| logseq_get_graph_info | Yes | No | Current graph name/path |
| logseq_get_journal | Yes | No | Journal page by date |
| logseq_create_journal_entry | No | No | Add block to journal |

### Resources (3 total)

| URI | Type | Description |
|-----|------|-------------|
| logseq://pages | Static | All page names |
| logseq://page/{name} | Template | Page with block tree |
| logseq://journals/{date} | Template | Journal by date |

## Security Design

### Input Validation
- All tool parameters validated via Zod before processing
- String length limits prevent memory abuse
- UUID format enforced via regex
- Date format strictly YYYY-MM-DD

### Network Security
- HTTP requests only to configured localhost URL
- URL constructed via `new URL()` (no string concatenation)
- Bearer token authentication on every request
- Configurable request timeout (default 30s) via AbortSignal

### Error Handling
- Internal errors sanitized via `toUserFacingError()` before returning to MCP client
- Connection errors distinguished from API errors
- No stack traces or internal paths exposed to callers

### Token Management
- API token read from `LOGSEQ_API_TOKEN` environment variable
- Never logged, serialized, or included in error messages
- Validated as non-empty at startup

## Configuration

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| LOGSEQ_API_TOKEN | Yes | - | Logseq HTTP API auth token |
| LOGSEQ_API_URL | No | http://localhost:12315 | Logseq API base URL |
| LOGSEQ_REQUEST_TIMEOUT | No | 30000 | Request timeout in ms |

## Testing Strategy

- **Unit tests** for all tool handlers using mock LogseqClient
- **Unit tests** for LogseqClient using stubbed `fetch`
- **Validation tests** for Zod schemas
- Mock-based testing enables CI without running Logseq
- 40+ tests covering happy paths, error handling, and edge cases
