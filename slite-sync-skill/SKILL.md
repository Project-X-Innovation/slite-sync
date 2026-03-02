---
name: slite-sync
description: >
  Search, read, create, and update documentation in Slite workspaces using
  the slite-sync CLI. Use when user asks to "find docs", "search Slite",
  "read a note", "get documentation", "update a doc", "create a note",
  "write to Slite", "check Slite", "look up in Slite", "ask Slite",
  or references Slite documentation in any way. Also use when the user
  needs to understand internal company knowledge stored in Slite.
  Do NOT use for general web search or non-Slite documentation tasks.
metadata:
  author: Project X Innovation
  version: 1.0.0
  category: documentation
  tags: [slite, documentation, knowledge-base, wiki]
---

# slite-sync

A CLI tool that lets you search, read, create, and update documentation in a Slite workspace.

## Prerequisites

The `slite-sync` CLI must be installed globally and configured with an API key.

Check if it's ready:

```bash
slite-sync accounts
```

If no accounts are configured, the user needs to run `slite-sync setup` interactively to add their Slite API key.

## Available Commands

| Command | Purpose | Example |
|---------|---------|---------|
| `search` | Find docs by keyword | `slite-sync search "onboarding"` |
| `get` | Read a specific note | `slite-sync get <noteId>` |
| `ask` | Ask AI a question about docs | `slite-sync ask "how does deployment work?"` |
| `create` | Create a new note | `slite-sync create --title "Title" --content "..."` |
| `update` | Update an existing note | `slite-sync update <noteId> --content "..."` |
| `accounts` | List configured profiles | `slite-sync accounts` |
| `use` | Switch active profile | `slite-sync use <alias>` |
| `setup` | Add a new API profile | `slite-sync setup` |

## Workflows

### Finding Information

This is the most common workflow. Use it when the user asks about internal docs, processes, or company knowledge.

**Step 1: Search for relevant docs**

```bash
slite-sync search "<keywords>" --limit 5
```

The output includes note IDs, titles, parent paths, and text snippets. Use the IDs for follow-up.

**Step 2: Read the most relevant doc**

```bash
slite-sync get <noteId>
```

Returns the full markdown content of the note. Read it to answer the user's question.

**Step 3 (optional): Ask Slite AI for a synthesized answer**

If the question spans multiple docs or you need a quick summary:

```bash
slite-sync ask "the user's question here"
```

Returns an AI-generated answer with source references.

### Creating Documentation

When the user wants to create a new doc in Slite:

```bash
slite-sync create --title "Document Title" --content "# Heading

Your markdown content here..."
```

Options:
- `--title <title>` (required) - The note title
- `--content <markdown>` - Inline markdown content
- `--file <path>` - Read content from a local file instead
- `--parent <noteId>` - Nest under an existing note

IMPORTANT: Either `--content` or `--file` must be provided.

The output includes the new note's ID and URL.

### Updating Documentation

When the user wants to modify an existing doc:

**Step 1: Get the current content first**

```bash
slite-sync get <noteId>
```

**Step 2: Update with new content**

```bash
slite-sync update <noteId> --content "full updated markdown content"
```

Options:
- `--content <markdown>` - New markdown content
- `--file <path>` - Read new content from a local file
- `--title <newTitle>` - Change the note's title

IMPORTANT: The `--content` option replaces the entire note body. Always read the current content first if you need to preserve existing sections.

### Scoped Searches

To search or ask within a specific section of the documentation:

```bash
slite-sync search "query" --parent <parentNoteId>
slite-sync ask "question" --parent <parentNoteId>
```

Use `--parent` to restrict results to a subtree of the doc hierarchy.

## Best Practices

1. **Search before creating** - Always search first to avoid duplicate docs.
2. **Read before updating** - Always `get` a note before `update` to preserve content you don't want to overwrite.
3. **Use specific search terms** - Slite search works best with specific keywords rather than long natural language queries.
4. **Use `ask` for cross-doc questions** - When the answer might span multiple documents, `ask` synthesizes across the workspace.
5. **Preserve formatting** - When updating notes, maintain the existing markdown structure and formatting conventions.
6. **Note IDs are stable** - You can safely reference note IDs across sessions. They don't change.

## Examples

### Example 1: User asks about a process

User says: "How does our deployment process work?"

Actions:
1. `slite-sync search "deployment process" --limit 5`
2. Identify the most relevant result from the search output
3. `slite-sync get <noteId>` to read the full doc
4. Summarize the deployment process for the user, citing the source

### Example 2: User wants to document something

User says: "Create a doc about our new API rate limiting policy"

Actions:
1. `slite-sync search "rate limiting" --limit 3` to check for existing docs
2. If no existing doc: `slite-sync create --title "API Rate Limiting Policy" --content "..."`
3. Report the new note's ID and URL to the user

### Example 3: User wants to update existing docs

User says: "Add a troubleshooting section to the VBP docs"

Actions:
1. `slite-sync search "VBP" --limit 5` to find the right doc
2. `slite-sync get <noteId>` to read the current content
3. Compose the updated content with the new section appended
4. `slite-sync update <noteId> --content "...updated full content..."`
5. Confirm the update to the user

### Example 4: Quick question across all docs

User says: "What are our onboarding steps for new engineers?"

Actions:
1. `slite-sync ask "What are the onboarding steps for new engineers?"`
2. Present the AI-generated answer and list the source documents
3. Offer to `get` any specific source for more detail

## Troubleshooting

### Error: "No active profile"
Cause: No Slite API key is configured.
Solution: The user needs to run `slite-sync setup` interactively to enter their API key.

### Error: "Invalid or expired API key"
Cause: The configured API key is no longer valid.
Solution: Run `slite-sync setup` to add a new key, or check the key in Slite workspace settings.

### Error: "Rate limit exceeded"
Cause: Too many API calls in a short period.
Solution: Wait a moment and retry. Space out bulk operations.

### Search returns no results
Cause: The search terms may not match Slite's full-text index.
Solution: Try shorter, more specific keywords. Try alternative terms or check spelling.
