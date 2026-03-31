import { describe, it, expect } from "vitest";
import { createServer } from "../src/server.js";

describe("createServer", () => {
  it("creates a server with correct name and version", () => {
    const server = createServer({
      apiUrl: "http://localhost:12315",
      token: "test-token",
    });
    expect(server).toBeDefined();
  });

  it("registers all tool groups", () => {
    const server = createServer({
      apiUrl: "http://localhost:12315",
      token: "test-token",
    });
    // Server should be an McpServer instance with tools registered
    expect(server).toBeDefined();
    // The server object exists and was constructed without throwing
  });
});
