import { LogseqConfig, LogseqPage, LogseqBlock, LogseqGraph } from "./types.js";

export class LogseqClientError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "LogseqClientError";
  }
}

export class LogseqClient {
  private apiUrl: string;
  private token: string;

  constructor(config: LogseqConfig) {
    this.apiUrl = config.apiUrl.replace(/\/+$/, "");
    this.token = config.token;
  }

  async callApi<T>(method: string, ...args: unknown[]): Promise<T> {
    const url = `${this.apiUrl}/api`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.token}`,
      },
      body: JSON.stringify({ method, args }),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new LogseqClientError(
        `Logseq API error: ${response.status} ${response.statusText}${text ? ` - ${text}` : ""}`,
        response.status,
      );
    }

    return response.json() as Promise<T>;
  }

  // ── Graph ──

  async getCurrentGraph(): Promise<LogseqGraph> {
    return this.callApi<LogseqGraph>("logseq.App.getCurrentGraph");
  }

  async getUserConfigs(): Promise<Record<string, unknown>> {
    return this.callApi<Record<string, unknown>>("logseq.App.getUserConfigs");
  }

  // ── Pages ──

  async getAllPages(): Promise<LogseqPage[]> {
    return this.callApi<LogseqPage[]>("logseq.Editor.getAllPages");
  }

  async getPage(
    nameOrId: string | number,
    options?: { includeChildren?: boolean },
  ): Promise<LogseqPage | null> {
    return this.callApi<LogseqPage | null>(
      "logseq.Editor.getPage",
      nameOrId,
      options ?? {},
    );
  }

  async createPage(
    name: string,
    properties?: Record<string, unknown>,
    options?: { journal?: boolean; redirect?: boolean; format?: string },
  ): Promise<LogseqPage> {
    return this.callApi<LogseqPage>(
      "logseq.Editor.createPage",
      name,
      properties ?? {},
      options ?? {},
    );
  }

  async deletePage(name: string): Promise<void> {
    await this.callApi<void>("logseq.Editor.deletePage", name);
  }

  async renamePage(oldName: string, newName: string): Promise<void> {
    await this.callApi<void>("logseq.Editor.renamePage", oldName, newName);
  }

  async getPageBlocksTree(pageNameOrId: string | number): Promise<LogseqBlock[]> {
    return this.callApi<LogseqBlock[]>(
      "logseq.Editor.getPageBlocksTree",
      pageNameOrId,
    );
  }

  async getPageLinkedReferences(
    name: string,
  ): Promise<Array<[LogseqPage, LogseqBlock[]]>> {
    return this.callApi<Array<[LogseqPage, LogseqBlock[]]>>(
      "logseq.Editor.getPageLinkedReferences",
      name,
    );
  }

  // ── Blocks ──

  async getBlock(
    idOrUuid: number | string,
    options?: { includeChildren?: boolean },
  ): Promise<LogseqBlock | null> {
    return this.callApi<LogseqBlock | null>(
      "logseq.Editor.getBlock",
      idOrUuid,
      options ?? {},
    );
  }

  async insertBlock(
    pageNameOrUuid: string,
    content: string,
    options?: { before?: boolean; sibling?: boolean; properties?: Record<string, unknown> },
  ): Promise<LogseqBlock> {
    return this.callApi<LogseqBlock>(
      "logseq.Editor.insertBlock",
      pageNameOrUuid,
      content,
      options ?? {},
    );
  }

  async updateBlock(
    uuid: string,
    content: string,
    options?: { properties?: Record<string, unknown> },
  ): Promise<void> {
    await this.callApi<void>(
      "logseq.Editor.updateBlock",
      uuid,
      content,
      options ?? {},
    );
  }

  async removeBlock(uuid: string): Promise<void> {
    await this.callApi<void>("logseq.Editor.removeBlock", uuid);
  }

  async appendBlockInPage(
    pageName: string,
    content: string,
    options?: { properties?: Record<string, unknown> },
  ): Promise<LogseqBlock> {
    return this.callApi<LogseqBlock>(
      "logseq.Editor.appendBlockInPage",
      pageName,
      content,
      options ?? {},
    );
  }

  // ── Search & Query ──

  async search(query: string): Promise<{
    pages: string[];
    blocks: Array<{ "block/uuid": string; "block/content": string; "block/page": number }>;
  }> {
    return this.callApi("logseq.App.search", query);
  }

  async datascriptQuery<T = unknown>(query: string): Promise<T> {
    return this.callApi<T>("logseq.DB.datascriptQuery", query);
  }
}
