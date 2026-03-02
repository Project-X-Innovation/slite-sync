// ── Search types ────────────────────────────────────────────────────────────

export interface SearchResultParent {
  id: string;
  title: string;
}

export interface SearchResult {
  id: string;
  title: string;
  highlight: string;
  updatedAt: string;
  lastEditedAt: string;
  archivedAt: string | null;
  type: string;
  parentNotes: SearchResultParent[];
}

export interface SearchResponse {
  hits: SearchResult[];
}

export interface SearchOptions {
  offset?: number;
  limit?: number;
}

// ── Ask types ───────────────────────────────────────────────────────────────

export interface AskSource {
  id: string;
  title: string;
  url: string;
  explanation: string;
}

export interface AskResponse {
  answer: string;
  sources: AskSource[];
}

export interface AskOptions {
  conversationId?: string;
  parentNoteId?: string;
}

// ── Note types ──────────────────────────────────────────────────────────────

export interface NoteContent {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  lastEditedAt: string;
  archivedAt: string | null;
  parentNoteId: string | null;
  url: string;
}

export interface NoteMetadata {
  id: string;
  title: string;
  updatedAt: string;
  lastEditedAt: string;
  archivedAt: string | null;
  parentNoteId: string | null;
  url: string;
}

export interface CreateNoteData {
  title: string;
  markdown?: string;
  parentNoteId?: string;
}

export interface UpdateNoteData {
  title?: string;
  markdown?: string;
  parentNoteId?: string;
}
