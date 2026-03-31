export interface LogseqConfig {
  apiUrl: string;
  token: string;
}

export interface LogseqPage {
  id: number;
  uuid: string;
  name: string;
  "original-name"?: string;
  properties?: Record<string, unknown>;
  "journal?"?: boolean;
  "journalDay"?: number;
  updatedAt?: number;
  createdAt?: number;
}

export interface LogseqBlock {
  id: number;
  uuid: string;
  content: string;
  left?: { id: number };
  parent?: { id: number };
  page?: { id: number; name?: string };
  properties?: Record<string, unknown>;
  children?: LogseqBlock[];
  marker?: string;
  priority?: string;
}

export interface LogseqGraph {
  name: string;
  path: string;
  url?: string;
}

export interface LogseqApiRequest {
  method: string;
  args: unknown[];
}

export interface LogseqApiError {
  message: string;
  status?: number;
}
