export interface Page {
  id: number;
  uuid: string;
  name: string;
  originalName: string;
  "journal?": boolean;
  properties?: Record<string, unknown>;
  createdAt?: number;
  updatedAt?: number;
}

export interface Block {
  id: number;
  uuid: string;
  content: string;
  page: { id: number; name: string };
  left?: { id: number };
  parent?: { id: number };
  properties?: Record<string, unknown>;
  children?: Block[];
}

export interface SearchResult {
  type: "page" | "block";
  name?: string;
  uuid?: string;
  content?: string;
  page?: string;
}

export interface GraphInfo {
  name: string;
  path: string;
}

export interface CreatePageOptions {
  properties?: Record<string, unknown>;
  content?: string;
  journal?: boolean;
}

export interface InsertBlockOptions {
  properties?: Record<string, unknown>;
  before?: boolean;
  isPageBlock?: boolean;
}

export type MovePosition = "before" | "after";

export interface LogseqApiResponse<T = unknown> {
  result: T;
  error?: string;
}
