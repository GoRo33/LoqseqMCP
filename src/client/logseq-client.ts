import type { Config } from "../config.js";
import { LogseqApiError, LogseqConnectionError } from "../utils/errors.js";
import type {
  Block,
  CreatePageOptions,
  GraphInfo,
  InsertBlockOptions,
  MovePosition,
  Page,
  SearchResult,
} from "./types.js";

export class LogseqClient {
  private readonly baseUrl: URL;
  private readonly token: string;
  private readonly timeout: number;

  constructor(config: Config) {
    this.baseUrl = new URL("/api", config.apiUrl);
    this.token = config.apiToken;
    this.timeout = config.requestTimeout;
  }

  // ── Pages ──────────────────────────────────────────────────────────

  async getAllPages(): Promise<Page[]> {
    return this.call<Page[]>("logseq.Editor.getAllPages");
  }

  async getPage(nameOrUuid: string): Promise<Page | null> {
    return this.call<Page | null>("logseq.Editor.getPage", [nameOrUuid]);
  }

  async createPage(
    name: string,
    options?: CreatePageOptions,
  ): Promise<Page | null> {
    const properties = options?.properties ?? {};
    const opts: Record<string, unknown> = {};
    if (options?.journal !== undefined) {
      opts["journal?"] = options.journal;
    }
    if (options?.content !== undefined) {
      // Create page, then append content as first block
      const page = await this.call<Page | null>("logseq.Editor.createPage", [
        name,
        properties,
        opts,
      ]);
      if (page && options.content) {
        await this.call("logseq.Editor.insertBlock", [
          name,
          options.content,
          { isPageBlock: true },
        ]);
      }
      return page;
    }
    return this.call<Page | null>("logseq.Editor.createPage", [
      name,
      properties,
      opts,
    ]);
  }

  async deletePage(name: string): Promise<void> {
    await this.call("logseq.Editor.deletePage", [name]);
  }

  // ── Blocks ─────────────────────────────────────────────────────────

  async getBlock(uuid: string, includeChildren = false): Promise<Block | null> {
    return this.call<Block | null>("logseq.Editor.getBlock", [
      uuid,
      { includeChildren },
    ]);
  }

  async getPageBlocksTree(pageNameOrUuid: string): Promise<Block[]> {
    return this.call<Block[]>("logseq.Editor.getPageBlocksTree", [
      pageNameOrUuid,
    ]);
  }

  async insertBlock(
    target: string,
    content: string,
    options?: InsertBlockOptions,
  ): Promise<Block | null> {
    return this.call<Block | null>("logseq.Editor.insertBlock", [
      target,
      content,
      options ?? {},
    ]);
  }

  async updateBlock(uuid: string, content: string): Promise<void> {
    await this.call("logseq.Editor.updateBlock", [uuid, content]);
  }

  async deleteBlock(uuid: string): Promise<void> {
    await this.call("logseq.Editor.removeBlock", [uuid]);
  }

  async moveBlock(
    srcUuid: string,
    targetUuid: string,
    position: MovePosition,
  ): Promise<void> {
    const before = position === "before";
    await this.call("logseq.Editor.moveBlock", [
      srcUuid,
      targetUuid,
      { before },
    ]);
  }

  // ── Search & Query ─────────────────────────────────────────────────

  async search(query: string): Promise<SearchResult[]> {
    const raw = await this.call<{
      pages?: string[];
      blocks?: Array<{ "block/uuid": string; "block/content": string; "block/page": number }>;
    }>("logseq.App.search", [query]);

    const results: SearchResult[] = [];

    if (raw?.pages) {
      for (const name of raw.pages) {
        results.push({ type: "page", name });
      }
    }
    if (raw?.blocks) {
      for (const block of raw.blocks) {
        results.push({
          type: "block",
          uuid: block["block/uuid"],
          content: block["block/content"],
        });
      }
    }

    return results;
  }

  async query(datalogQuery: string): Promise<unknown[]> {
    return this.call<unknown[]>("logseq.DB.datascriptQuery", [datalogQuery]);
  }

  // ── Graph ──────────────────────────────────────────────────────────

  async getGraphInfo(): Promise<GraphInfo | null> {
    return this.call<GraphInfo | null>("logseq.App.getCurrentGraph");
  }

  // ── Internal ───────────────────────────────────────────────────────

  private async call<T>(method: string, args: unknown[] = []): Promise<T> {
    const url = this.baseUrl;

    let response: Response;
    try {
      response = await fetch(url.href, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify({ method, args }),
        signal: AbortSignal.timeout(this.timeout),
      });
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "TimeoutError") {
        throw new LogseqConnectionError(
          `Request to Logseq timed out after ${this.timeout}ms`,
          error,
        );
      }
      throw new LogseqConnectionError(
        "Failed to connect to Logseq HTTP API",
        error,
      );
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new LogseqApiError(
        body || `HTTP ${response.status}`,
        response.status,
        method,
      );
    }

    const data: unknown = await response.json();
    return data as T;
  }
}
