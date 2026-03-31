import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LogseqClient } from "../../src/client/logseq-client.js";
import { LogseqApiError, LogseqConnectionError } from "../../src/utils/errors.js";

const TEST_CONFIG = {
  apiUrl: "http://localhost:12315",
  apiToken: "test-token",
  requestTimeout: 5000,
};

function mockFetch(response: unknown, status = 200) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(response),
    text: () => Promise.resolve(JSON.stringify(response)),
  });
}

describe("LogseqClient", () => {
  let client: LogseqClient;

  beforeEach(() => {
    client = new LogseqClient(TEST_CONFIG);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("request handling", () => {
    it("sends correct headers and body format", async () => {
      const fetchMock = mockFetch([]);
      vi.stubGlobal("fetch", fetchMock);

      await client.getAllPages();

      expect(fetchMock).toHaveBeenCalledOnce();
      const [url, options] = fetchMock.mock.calls[0]!;
      expect(url).toBe("http://localhost:12315/api");
      expect(options.method).toBe("POST");
      expect(options.headers).toEqual({
        "Content-Type": "application/json",
        Authorization: "Bearer test-token",
      });
      expect(JSON.parse(options.body as string)).toEqual({
        method: "logseq.Editor.getAllPages",
        args: [],
      });
    });

    it("throws LogseqConnectionError on network failure", async () => {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

      await expect(client.getAllPages()).rejects.toThrow(LogseqConnectionError);
    });

    it("throws LogseqConnectionError on timeout", async () => {
      const timeoutError = new DOMException("signal timed out", "TimeoutError");
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(timeoutError));

      await expect(client.getAllPages()).rejects.toThrow(LogseqConnectionError);
      await expect(client.getAllPages()).rejects.toThrow(/timed out/);
    });

    it("throws LogseqApiError on non-ok response", async () => {
      vi.stubGlobal("fetch", mockFetch("Unauthorized", 401));

      await expect(client.getAllPages()).rejects.toThrow(LogseqApiError);
    });
  });

  describe("pages", () => {
    it("getAllPages returns page array", async () => {
      const pages = [
        { id: 1, uuid: "abc-123", name: "test", originalName: "Test", "journal?": false },
      ];
      vi.stubGlobal("fetch", mockFetch(pages));

      const result = await client.getAllPages();
      expect(result).toEqual(pages);
    });

    it("getPage sends correct method and args", async () => {
      const fetchMock = mockFetch({ id: 1, name: "test" });
      vi.stubGlobal("fetch", fetchMock);

      await client.getPage("test");

      const body = JSON.parse(fetchMock.mock.calls[0]![1].body as string);
      expect(body.method).toBe("logseq.Editor.getPage");
      expect(body.args).toEqual(["test"]);
    });

    it("createPage with content inserts a block after creation", async () => {
      const fetchMock = mockFetch({ id: 1, name: "new-page" });
      vi.stubGlobal("fetch", fetchMock);

      await client.createPage("new-page", { content: "Hello world" });

      expect(fetchMock).toHaveBeenCalledTimes(2);
      const secondCall = JSON.parse(fetchMock.mock.calls[1]![1].body as string);
      expect(secondCall.method).toBe("logseq.Editor.insertBlock");
      expect(secondCall.args[1]).toBe("Hello world");
    });

    it("createPage without content makes single call", async () => {
      const fetchMock = mockFetch({ id: 1, name: "new-page" });
      vi.stubGlobal("fetch", fetchMock);

      await client.createPage("new-page");

      expect(fetchMock).toHaveBeenCalledOnce();
    });

    it("deletePage sends correct method", async () => {
      const fetchMock = mockFetch(null);
      vi.stubGlobal("fetch", fetchMock);

      await client.deletePage("test");

      const body = JSON.parse(fetchMock.mock.calls[0]![1].body as string);
      expect(body.method).toBe("logseq.Editor.deletePage");
      expect(body.args).toEqual(["test"]);
    });
  });

  describe("blocks", () => {
    it("getBlock with includeChildren", async () => {
      const fetchMock = mockFetch({ id: 1, uuid: "abc", content: "test" });
      vi.stubGlobal("fetch", fetchMock);

      await client.getBlock("abc", true);

      const body = JSON.parse(fetchMock.mock.calls[0]![1].body as string);
      expect(body.method).toBe("logseq.Editor.getBlock");
      expect(body.args).toEqual(["abc", { includeChildren: true }]);
    });

    it("insertBlock sends target, content, and options", async () => {
      const fetchMock = mockFetch({ id: 1, uuid: "new-block" });
      vi.stubGlobal("fetch", fetchMock);

      await client.insertBlock("page-name", "content", { isPageBlock: true });

      const body = JSON.parse(fetchMock.mock.calls[0]![1].body as string);
      expect(body.method).toBe("logseq.Editor.insertBlock");
      expect(body.args).toEqual(["page-name", "content", { isPageBlock: true }]);
    });

    it("updateBlock sends uuid and content", async () => {
      const fetchMock = mockFetch(null);
      vi.stubGlobal("fetch", fetchMock);

      await client.updateBlock("abc-123", "updated content");

      const body = JSON.parse(fetchMock.mock.calls[0]![1].body as string);
      expect(body.method).toBe("logseq.Editor.updateBlock");
      expect(body.args).toEqual(["abc-123", "updated content"]);
    });

    it("deleteBlock sends removeBlock method", async () => {
      const fetchMock = mockFetch(null);
      vi.stubGlobal("fetch", fetchMock);

      await client.deleteBlock("abc-123");

      const body = JSON.parse(fetchMock.mock.calls[0]![1].body as string);
      expect(body.method).toBe("logseq.Editor.removeBlock");
    });

    it("moveBlock sends correct position", async () => {
      const fetchMock = mockFetch(null);
      vi.stubGlobal("fetch", fetchMock);

      await client.moveBlock("src-uuid", "target-uuid", "before");

      const body = JSON.parse(fetchMock.mock.calls[0]![1].body as string);
      expect(body.method).toBe("logseq.Editor.moveBlock");
      expect(body.args).toEqual(["src-uuid", "target-uuid", { before: true }]);
    });
  });

  describe("search", () => {
    it("transforms raw search results", async () => {
      vi.stubGlobal(
        "fetch",
        mockFetch({
          pages: ["Page One", "Page Two"],
          blocks: [
            { "block/uuid": "uuid-1", "block/content": "some text", "block/page": 1 },
          ],
        }),
      );

      const results = await client.search("test query");

      expect(results).toEqual([
        { type: "page", name: "Page One" },
        { type: "page", name: "Page Two" },
        { type: "block", uuid: "uuid-1", content: "some text" },
      ]);
    });

    it("handles empty search results", async () => {
      vi.stubGlobal("fetch", mockFetch({}));

      const results = await client.search("nothing");
      expect(results).toEqual([]);
    });
  });

  describe("query", () => {
    it("sends datalog query", async () => {
      const fetchMock = mockFetch([[1], [2]]);
      vi.stubGlobal("fetch", fetchMock);

      const result = await client.query('[:find ?e :where [?e :block/name "test"]]');

      expect(result).toEqual([[1], [2]]);
      const body = JSON.parse(fetchMock.mock.calls[0]![1].body as string);
      expect(body.method).toBe("logseq.DB.datascriptQuery");
    });
  });

  describe("graph", () => {
    it("getGraphInfo returns graph metadata", async () => {
      vi.stubGlobal("fetch", mockFetch({ name: "my-graph", path: "/path/to/graph" }));

      const info = await client.getGraphInfo();
      expect(info).toEqual({ name: "my-graph", path: "/path/to/graph" });
    });
  });
});
