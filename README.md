# Logseq MCP Server

An MCP (Model Context Protocol) server that connects AI assistants like Claude to your Logseq knowledge graph. Read, write, search, and manage pages, blocks, and journals through natural language.

## Prerequisites

- **Node.js 20+**
- **Logseq** desktop app with HTTP API enabled
- An MCP-compatible client (Claude Desktop, Claude Code, etc.)

## Setup

### 1. Enable Logseq HTTP API

1. Open Logseq → Settings → Features
2. Enable **HTTP APIs server**
3. Start the API server (it runs on `localhost:12315`)
4. Copy your API token from the settings

### 2. Install

```bash
npm install
npm run build
```

### 3. Configure Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "logseq": {
      "command": "node",
      "args": ["/path/to/logseq-mcp-server/dist/index.js"],
      "env": {
        "LOGSEQ_API_TOKEN": "your-token-here"
      }
    }
  }
}
```

### 4. Configure Claude Code

```bash
claude mcp add logseq -- node /path/to/logseq-mcp-server/dist/index.js
```

Set the environment variable:
```bash
export LOGSEQ_API_TOKEN="your-token-here"
```

## Tools

| Tool | Description |
|------|-------------|
| `logseq_get_all_pages` | List all pages |
| `logseq_get_page` | Get page with block tree |
| `logseq_create_page` | Create a new page |
| `logseq_delete_page` | Delete a page |
| `logseq_get_block` | Get block by UUID |
| `logseq_insert_block` | Add a new block |
| `logseq_update_block` | Edit block content |
| `logseq_delete_block` | Remove a block |
| `logseq_move_block` | Reposition a block |
| `logseq_search` | Full-text search |
| `logseq_query` | Datalog query |
| `logseq_get_graph_info` | Graph metadata |
| `logseq_get_journal` | Journal by date |
| `logseq_create_journal_entry` | Add journal entry |

## Resources

- `logseq://pages` — All page names
- `logseq://page/{name}` — Page content
- `logseq://journals/{date}` — Journal entry

## Configuration

| Variable | Required | Default |
|----------|----------|---------|
| `LOGSEQ_API_TOKEN` | Yes | — |
| `LOGSEQ_API_URL` | No | `http://localhost:12315` |
| `LOGSEQ_REQUEST_TIMEOUT` | No | `30000` (ms) |

## Development

```bash
npm run dev        # Build with watch
npm test           # Run tests
npm run typecheck  # Type checking
npm run lint       # Lint
npm run check      # All checks
```

## License

MIT
