import { describe, it, expect, vi, beforeEach } from "vitest";
import { LogseqClient, LogseqClientError } from "../src/logseq-client.js";

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

function mockJsonResponse(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  };
}

describe("LogseqClient", () => {
  let client: LogseqClient;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new LogseqClient({
      apiUrl: "http://localhost:12315",
      token: "test-token",
    });
  });

  describe("constructor", () => {
    it("strips trailing slashes from apiUrl", () => {
      const c = new LogseqClient({
        apiUrl: "http://localhost:12315///",
        token: "tok",
      });
      mockFetch.mockResolvedValueOnce(mockJsonResponse({ name: "test" }));
      c.getCurrentGraph();
      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:12315/api",
        expect.anything(),
      );
    });
  });

  describe("callApi", () => {
    it("sends correct request format", async () => {
      mockFetch.mockResolvedValueOnce(mockJsonResponse({ result: "ok" }));

      await client.callApi("logseq.Editor.getPage", "test-page", {});

      expect(mockFetch).toHaveBeenCalledWith("http://localhost:12315/api", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-token",
        },
        body: JSON.stringify({
          method: "logseq.Editor.getPage",
          args: ["test-page", {}],
        }),
      });
    });

    it("throws LogseqClientError on non-OK response", async () => {
      mockFetch.mockResolvedValueOnce(mockJsonResponse("Unauthorized", 401));

      await expect(client.callApi("logseq.Editor.getPage", "test")).rejects.toThrow(
        LogseqClientError,
      );
    });

    it("includes status in error", async () => {
      mockFetch.mockResolvedValueOnce(mockJsonResponse("Not found", 404));

      try {
        await client.callApi("logseq.Editor.getPage", "test");
        expect.fail("Should have thrown");
      } catch (e) {
        expect(e).toBeInstanceOf(LogseqClientError);
        expect((e as LogseqClientError).status).toBe(404);
      }
    });
  });

  describe("pages", () => {
    it("getAllPages returns page list", async () => {
      const pages = [{ id: 1, uuid: "abc", name: "page1" }];
      mockFetch.mockResolvedValueOnce(mockJsonResponse(pages));

      const result = await client.getAllPages();
      expect(result).toEqual(pages);
    });

    it("getPage sends correct method", async () => {
      mockFetch.mockResolvedValueOnce(mockJsonResponse({ id: 1, name: "test" }));

      await client.getPage("test", { includeChildren: true });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.Editor.getPage");
      expect(body.args).toEqual(["test", { includeChildren: true }]);
    });

    it("createPage sends name, properties, and options", async () => {
      mockFetch.mockResolvedValueOnce(
        mockJsonResponse({ id: 1, uuid: "xyz", name: "New Page" }),
      );

      await client.createPage("New Page", { tag: "test" }, { journal: false });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.Editor.createPage");
      expect(body.args[0]).toBe("New Page");
      expect(body.args[1]).toEqual({ tag: "test" });
      expect(body.args[2]).toEqual({ journal: false });
    });

    it("deletePage sends correct method", async () => {
      mockFetch.mockResolvedValueOnce(mockJsonResponse(null));
      await client.deletePage("old-page");

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.Editor.deletePage");
      expect(body.args).toEqual(["old-page"]);
    });

    it("renamePage sends old and new names", async () => {
      mockFetch.mockResolvedValueOnce(mockJsonResponse(null));
      await client.renamePage("old", "new");

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.Editor.renamePage");
      expect(body.args).toEqual(["old", "new"]);
    });

    it("getPageBlocksTree returns block tree", async () => {
      const blocks = [{ id: 1, uuid: "b1", content: "hello", children: [] }];
      mockFetch.mockResolvedValueOnce(mockJsonResponse(blocks));

      const result = await client.getPageBlocksTree("mypage");
      expect(result).toEqual(blocks);
    });

    it("getPageLinkedReferences returns refs", async () => {
      const refs = [[{ name: "other" }, [{ content: "link [[mypage]]" }]]];
      mockFetch.mockResolvedValueOnce(mockJsonResponse(refs));

      const result = await client.getPageLinkedReferences("mypage");
      expect(result).toEqual(refs);
    });
  });

  describe("blocks", () => {
    it("getBlock by UUID", async () => {
      const block = { id: 1, uuid: "abc-123", content: "test block" };
      mockFetch.mockResolvedValueOnce(mockJsonResponse(block));

      const result = await client.getBlock("abc-123", { includeChildren: true });
      expect(result).toEqual(block);

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.Editor.getBlock");
      expect(body.args).toEqual(["abc-123", { includeChildren: true }]);
    });

    it("insertBlock sends content and options", async () => {
      const block = { id: 2, uuid: "new-uuid", content: "new content" };
      mockFetch.mockResolvedValueOnce(mockJsonResponse(block));

      const result = await client.insertBlock("page1", "new content", {
        properties: { status: "todo" },
      });
      expect(result.uuid).toBe("new-uuid");

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.Editor.insertBlock");
    });

    it("updateBlock sends uuid and content", async () => {
      mockFetch.mockResolvedValueOnce(mockJsonResponse(null));

      await client.updateBlock("abc-123", "updated content", {
        properties: { done: true },
      });

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.Editor.updateBlock");
      expect(body.args).toEqual([
        "abc-123",
        "updated content",
        { properties: { done: true } },
      ]);
    });

    it("removeBlock sends uuid", async () => {
      mockFetch.mockResolvedValueOnce(mockJsonResponse(null));
      await client.removeBlock("abc-123");

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.Editor.removeBlock");
      expect(body.args).toEqual(["abc-123"]);
    });

    it("appendBlockInPage sends page and content", async () => {
      const block = { id: 3, uuid: "appended", content: "appended content" };
      mockFetch.mockResolvedValueOnce(mockJsonResponse(block));

      const result = await client.appendBlockInPage("mypage", "appended content");
      expect(result.uuid).toBe("appended");
    });
  });

  describe("search & query", () => {
    it("search sends query", async () => {
      const results = {
        pages: ["page1"],
        blocks: [{ "block/uuid": "b1", "block/content": "match", "block/page": 1 }],
      };
      mockFetch.mockResolvedValueOnce(mockJsonResponse(results));

      const result = await client.search("test query");
      expect(result).toEqual(results);

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.App.search");
    });

    it("datascriptQuery sends query string", async () => {
      const queryResult = [[{ "block/content": "TODO item" }]];
      mockFetch.mockResolvedValueOnce(mockJsonResponse(queryResult));

      const result = await client.datascriptQuery(
        '[:find (pull ?b [*]) :where [?b :block/marker "TODO"]]',
      );
      expect(result).toEqual(queryResult);

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.method).toBe("logseq.DB.datascriptQuery");
    });
  });

  describe("graph", () => {
    it("getCurrentGraph returns graph info", async () => {
      const graph = { name: "my-graph", path: "/path/to/graph" };
      mockFetch.mockResolvedValueOnce(mockJsonResponse(graph));

      const result = await client.getCurrentGraph();
      expect(result).toEqual(graph);
    });

    it("getUserConfigs returns configs", async () => {
      const configs = { preferredFormat: "markdown" };
      mockFetch.mockResolvedValueOnce(mockJsonResponse(configs));

      const result = await client.getUserConfigs();
      expect(result).toEqual(configs);
    });
  });
});
