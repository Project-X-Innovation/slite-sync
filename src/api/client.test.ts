import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createClient } from "./client.js";

// ── Helpers ─────────────────────────────────────────────────────────────────

const TEST_API_KEY = "test-api-key-abc123";

/** Build a minimal mock Response that satisfies the client's usage. */
function mockResponse(body: unknown, status = 200, statusText = "OK"): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    json: async () => body,
    text: async () => JSON.stringify(body),
    headers: new Headers(),
  } as unknown as Response;
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe("SliteClient (createClient)", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── getNote ─────────────────────────────────────────────────────────────

  describe("getNote()", () => {
    it("constructs correct URL with format=md query param", async () => {
      const fakeNote = { id: "note-1", title: "Hello", markdown: "# Hi" };
      fetchMock.mockResolvedValueOnce(mockResponse(fakeNote));

      const client = createClient(TEST_API_KEY);
      const result = await client.getNote("note-1");

      expect(fetchMock).toHaveBeenCalledOnce();
      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toBe("https://api.slite.com/v1/notes/note-1?format=md");
      expect(options.method).toBe("GET");
      expect(result).toEqual(fakeNote);
    });

    it("encodes noteId in URL", async () => {
      fetchMock.mockResolvedValueOnce(mockResponse({ id: "a/b" }));

      const client = createClient(TEST_API_KEY);
      await client.getNote("a/b");

      const [url] = fetchMock.mock.calls[0];
      expect(url).toBe("https://api.slite.com/v1/notes/a%2Fb?format=md");
    });
  });

  // ── searchNotes ─────────────────────────────────────────────────────────

  describe("searchNotes()", () => {
    it("constructs correct URL with query params", async () => {
      const fakeResponse = { hits: [], totalCount: 0, offset: 0, limit: 20 };
      fetchMock.mockResolvedValueOnce(mockResponse(fakeResponse));

      const client = createClient(TEST_API_KEY);
      await client.searchNotes("hello world");

      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toContain("https://api.slite.com/v1/search-notes?");
      expect(url).toContain("query=hello+world");
      expect(options.method).toBe("GET");
    });

    it("includes offset and limit when provided", async () => {
      const fakeResponse = { hits: [], totalCount: 0, offset: 5, limit: 10 };
      fetchMock.mockResolvedValueOnce(mockResponse(fakeResponse));

      const client = createClient(TEST_API_KEY);
      await client.searchNotes("test", { offset: 5, limit: 10 });

      const [url] = fetchMock.mock.calls[0];
      expect(url).toContain("offset=5");
      expect(url).toContain("limit=10");
    });
  });

  // ── askQuestion ─────────────────────────────────────────────────────────

  describe("askQuestion()", () => {
    it("constructs correct URL with question param", async () => {
      const fakeAnswer = { answer: "42", sources: [] };
      fetchMock.mockResolvedValueOnce(mockResponse(fakeAnswer));

      const client = createClient(TEST_API_KEY);
      await client.askQuestion("What is the meaning?");

      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toContain("https://api.slite.com/v1/ask?");
      expect(url).toContain("question=What+is+the+meaning");
      expect(options.method).toBe("GET");
    });

    it("includes conversationId and parentNoteId when provided", async () => {
      const fakeAnswer = { answer: "yes", sources: [] };
      fetchMock.mockResolvedValueOnce(mockResponse(fakeAnswer));

      const client = createClient(TEST_API_KEY);
      await client.askQuestion("follow up?", {
        conversationId: "conv-1",
        parentNoteId: "note-2",
      });

      const [url] = fetchMock.mock.calls[0];
      expect(url).toContain("conversationId=conv-1");
      expect(url).toContain("parentNoteId=note-2");
    });
  });

  // ── createNote ──────────────────────────────────────────────────────────

  describe("createNote()", () => {
    it("sends POST with correct body", async () => {
      const fakeMetadata = { id: "new-1", title: "New Note" };
      fetchMock.mockResolvedValueOnce(mockResponse(fakeMetadata));

      const client = createClient(TEST_API_KEY);
      const result = await client.createNote({
        title: "New Note",
        markdown: "# Content",
        parentNoteId: "parent-1",
      });

      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toBe("https://api.slite.com/v1/notes");
      expect(options.method).toBe("POST");
      expect(JSON.parse(options.body)).toEqual({
        title: "New Note",
        markdown: "# Content",
        parentNoteId: "parent-1",
      });
      expect(result).toEqual(fakeMetadata);
    });
  });

  // ── updateNote ──────────────────────────────────────────────────────────

  describe("updateNote()", () => {
    it("sends PUT with correct body", async () => {
      const fakeMetadata = { id: "note-1", title: "Updated" };
      fetchMock.mockResolvedValueOnce(mockResponse(fakeMetadata));

      const client = createClient(TEST_API_KEY);
      const result = await client.updateNote("note-1", {
        title: "Updated",
        markdown: "# New content",
      });

      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toBe("https://api.slite.com/v1/notes/note-1");
      expect(options.method).toBe("PUT");
      expect(JSON.parse(options.body)).toEqual({
        title: "Updated",
        markdown: "# New content",
      });
      expect(result).toEqual(fakeMetadata);
    });
  });

  // ── Authorization header ────────────────────────────────────────────────

  describe("authorization header", () => {
    it("includes Authorization: Bearer <key> on all requests", async () => {
      fetchMock.mockResolvedValue(mockResponse({}));

      const client = createClient(TEST_API_KEY);

      // Fire several different request types
      await client.getNote("n1");
      await client.searchNotes("q");
      await client.askQuestion("q");
      await client.createNote({ title: "t" });
      await client.updateNote("n1", { title: "t" });

      // Every call should carry the Bearer header
      for (const call of fetchMock.mock.calls) {
        const options = call[1];
        expect(options.headers.Authorization).toBe(`Bearer ${TEST_API_KEY}`);
      }
    });
  });

  // ── Error handling ──────────────────────────────────────────────────────

  describe("error handling", () => {
    it("throws auth error on 401 response", async () => {
      fetchMock.mockResolvedValueOnce(
        mockResponse("Unauthorized", 401, "Unauthorized"),
      );

      const client = createClient(TEST_API_KEY);

      await expect(client.getNote("note-1")).rejects.toThrow(
        /Invalid or expired API key/,
      );
    });

    it("throws rate limit error on 429 response", async () => {
      fetchMock.mockResolvedValueOnce(
        mockResponse("Too Many Requests", 429, "Too Many Requests"),
      );

      const client = createClient(TEST_API_KEY);

      await expect(client.searchNotes("test")).rejects.toThrow(
        /Rate limit exceeded/,
      );
    });
  });
});
