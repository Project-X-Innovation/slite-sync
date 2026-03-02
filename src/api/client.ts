import type {
  SearchResponse,
  SearchOptions,
  AskResponse,
  AskOptions,
  NoteContent,
  NoteMetadata,
  CreateNoteData,
  UpdateNoteData,
} from "./types.js";

// ── Constants ───────────────────────────────────────────────────────────────

const BASE_URL = "https://api.slite.com";

// ── Error handling ──────────────────────────────────────────────────────────

class SliteApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly statusText: string,
    public readonly body: string,
  ) {
    super(`Slite API error ${status} (${statusText}): ${body}`);
    this.name = "SliteApiError";
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.text().catch(() => "<unreadable body>");

    switch (response.status) {
      case 401:
        throw new SliteApiError(
          401,
          "Unauthorized",
          "Invalid or expired API key. Run `slite-sync setup` to configure a valid key.",
        );
      case 422:
        throw new SliteApiError(
          422,
          "Unprocessable Entity",
          `The request was malformed: ${body}`,
        );
      case 429:
        throw new SliteApiError(
          429,
          "Too Many Requests",
          "Rate limit exceeded. Wait a moment and try again.",
        );
      default:
        throw new SliteApiError(response.status, response.statusText, body);
    }
  }

  return (await response.json()) as T;
}

// ── Client factory ──────────────────────────────────────────────────────────

export interface SliteClient {
  searchNotes: (query: string, options?: SearchOptions) => Promise<SearchResponse>;
  askQuestion: (question: string, options?: AskOptions) => Promise<AskResponse>;
  getNote: (noteId: string) => Promise<NoteContent>;
  updateNote: (noteId: string, data: UpdateNoteData) => Promise<NoteMetadata>;
  createNote: (data: CreateNoteData) => Promise<NoteMetadata>;
}

export function createClient(apiKey: string): SliteClient {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  async function request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    const url = `${BASE_URL}${path}`;

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Network error while calling Slite API: ${message}`);
    }

    return handleResponse<T>(response);
  }

  return {
    async searchNotes(
      query: string,
      options?: SearchOptions,
    ): Promise<SearchResponse> {
      const params = new URLSearchParams({ query });
      if (options?.offset !== undefined)
        params.set("offset", String(options.offset));
      if (options?.limit !== undefined)
        params.set("limit", String(options.limit));

      return request<SearchResponse>("GET", `/v1/search-notes?${params}`);
    },

    async askQuestion(
      question: string,
      options?: AskOptions,
    ): Promise<AskResponse> {
      const params = new URLSearchParams({ question });
      if (options?.conversationId)
        params.set("conversationId", options.conversationId);
      if (options?.parentNoteId)
        params.set("parentNoteId", options.parentNoteId);

      return request<AskResponse>("GET", `/v1/ask?${params}`);
    },

    async getNote(noteId: string): Promise<NoteContent> {
      return request<NoteContent>(
        "GET",
        `/v1/notes/${encodeURIComponent(noteId)}?format=md`,
      );
    },

    async updateNote(
      noteId: string,
      data: UpdateNoteData,
    ): Promise<NoteMetadata> {
      return request<NoteMetadata>(
        "PUT",
        `/v1/notes/${encodeURIComponent(noteId)}`,
        data,
      );
    },

    async createNote(data: CreateNoteData): Promise<NoteMetadata> {
      return request<NoteMetadata>("POST", `/v1/notes`, data);
    },
  };
}
