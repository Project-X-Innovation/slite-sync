# slite-sync — Technical Research

**Date:** 2026-03-01
**References:** [product.md](./product.md)

---

## Runtime & Language

**Decision:** Node.js + TypeScript

**Why:**
- Global CLI installation via `npm install -g` is a solved problem with wide adoption
- TypeScript gives type safety for API response handling without runtime overhead
- Node.js 18+ includes native `fetch`, eliminating the need for HTTP client dependencies
- Both Claude Code and Codex run in environments where Node.js is available
- Cross-platform (Windows, Mac, Linux) with no special handling

**Alternatives considered:**
| Alternative | Why rejected |
|-------------|-------------|
| Bun + TypeScript | Faster runtime but less mature for global CLI distribution; `bun install -g` is less widely supported |
| Python (pip) | Viable but less natural for the JS/TS agent ecosystem; pip global installs have more friction |
| Go (compiled binary) | Fast single-binary distribution but heavier toolchain for a simple API wrapper |

**Trade-offs:** Node.js requires a runtime on the target machine. This is acceptable because AI coding agents already run in environments with Node.js installed.

---

## CLI Framework

**Decision:** Commander.js

**Why:**
- Lightweight, battle-tested (50M+ weekly npm downloads)
- Auto-generates `--help` output — critical for agents that read help text to learn commands
- Clean subcommand pattern: `slite-sync search`, `slite-sync get`, etc.
- Minimal API surface — easy for an AI agent to understand the codebase

**Alternatives considered:**
| Alternative | Why rejected |
|-------------|-------------|
| yargs | More powerful argument parsing, but heavier and more complex for a simple tool |
| oclif | Full framework (plugins, hooks, lifecycle) — overkill for a thin API wrapper |
| meow | Too minimal — no built-in subcommand support |

---

## Package Manager

**Decision:** npm

**Why:** Widest compatibility for global installs. `npm install -g slite-sync` works on every Node.js installation without additional tooling.

---

## HTTP Client

**Decision:** Native `fetch` (Node.js 18+)

**Why:**
- Zero dependencies for HTTP calls
- Standard Web API — familiar and well-documented
- Sufficient for simple REST calls (no streaming, no complex auth flows)
- Node.js 18 LTS is the minimum reasonable version in 2026

**Alternatives considered:**
| Alternative | Why rejected |
|-------------|-------------|
| axios | Adds a dependency for no meaningful benefit over native fetch |
| got | Feature-rich but unnecessary — we make simple GET/POST/PUT calls |
| undici | Lower-level; fetch is built on top of undici in Node.js anyway |

---

## Authentication & Credential Management

**Decision:** Config file with named profiles, managed via interactive `setup` command

**Design:**
- Credentials stored in `~/.slite-sync/config.json`
- Each credential has a user-defined alias (e.g., `work`, `personal`, `client-x`)
- One profile is marked as `active` — all commands use the active profile
- `slite-sync setup` — interactive flow to add a new profile (alias + API key)
- `slite-sync use <alias>` — switch active profile
- `slite-sync accounts` — list configured profiles and show which is active

**Config file structure:**
```json
{
  "activeProfile": "work",
  "profiles": {
    "work": {
      "apiKey": "xoxb-...",
      "addedAt": "2026-03-01T00:00:00Z"
    },
    "personal": {
      "apiKey": "xoxb-...",
      "addedAt": "2026-03-01T00:00:00Z"
    }
  }
}
```

**Why this approach:**
- Agents don't need to manage credentials — human sets up once, agent uses the active profile
- Aliases make switching between workspaces trivial without remembering API keys
- Config file in home directory is the standard pattern for CLI tools (gh, aws, gcloud)
- Interactive setup is a human-only operation — doesn't conflict with "no interactive prompts" for agents

**Why not environment variables:**
- `SLITE_API_KEY` env var doesn't support multiple profiles
- Environment variables are less discoverable — new users don't know what to set
- Config file approach enables the `accounts` and `use` commands for profile management

**Security:**
- Config file has restricted permissions (600 on Unix)
- API keys are never logged or printed in full (mask all but last 4 characters)
- Config is in the home directory, not in project directories (avoids accidental commits)

---

## Output Format

**Decision:** Plain text / markdown by default

**Why:**
- Agents (Claude Code, Codex) read markdown natively — it's their most natural input
- `get` returns the doc content as-is (markdown from Slite API with `format=md`)
- `search` returns a readable list with title, ID, and snippet
- `ask` returns the AI answer with source references
- `create` / `update` return a confirmation line with the note ID and URL
- Error messages are plain text to stderr

**Output conventions:**
| Command | stdout format |
|---------|--------------|
| `search` | One result per block: title, ID, snippet, parent path |
| `ask` | Answer text, followed by source list |
| `get` | Raw markdown content of the note (with title as H1 header) |
| `update` | Confirmation: note ID, title, URL |
| `create` | Confirmation: note ID, title, URL |
| `setup` | Interactive prompts (human-only) |
| `use` | Confirmation of active profile switch |
| `accounts` | List of profiles with active indicator |

**Deferred:** `--json` flag for structured output (Round 2).

---

## API Mapping

How each MVP command maps to the Slite API:

| CLI Command | HTTP Method | Slite Endpoint | Key Parameters |
|-------------|-------------|----------------|----------------|
| `slite-sync search <query>` | GET | `/v1/search-notes` | `query`, `hitsPerPage` (default 10) |
| `slite-sync ask <question>` | GET | `/v1/ask` | `question` |
| `slite-sync get <noteId>` | GET | `/v1/notes/{noteId}` | `format=md` |
| `slite-sync update <noteId>` | PUT | `/v1/notes/{noteId}` | `title`, `markdown` in body |
| `slite-sync create` | POST | `/v1/notes` | `title`, `markdown`, `parentNoteId` in body |

### Command Details

**`search <query>`**
- Required: `query` (positional argument)
- Optional: `--limit <n>` (maps to `hitsPerPage`, default 10), `--parent <noteId>` (scope to a subtree)
- Output: list of matching notes with ID, title, highlight snippet, and parent breadcrumb

**`ask <question>`**
- Required: `question` (positional argument)
- Optional: `--parent <noteId>` (restrict context to a subtree)
- Output: AI-generated answer followed by source list (title + ID)

**`get <noteId>`**
- Required: `noteId` (positional argument)
- Output: note title as H1 + full markdown content

**`update <noteId>`**
- Required: `noteId` (positional argument)
- Required: `--content <markdown>` or `--file <path>` (content source)
- Optional: `--title <newTitle>` (rename the note)
- Output: confirmation with note ID, title, URL

**`create`**
- Required: `--title <title>`
- Required: `--content <markdown>` or `--file <path>` (content source)
- Optional: `--parent <noteId>` (where to create; defaults to personal channel)
- Output: confirmation with note ID, title, URL

### Content Input Strategy

For `update` and `create`, agents need to pass markdown content. Two input methods:

1. **`--content <string>`** — inline content as a string argument. Works for short updates. Agents typically pass content this way.
2. **`--file <path>`** — read content from a local file. Useful when agents write content to a temp file first (common pattern for large documents).

Both methods provide the content as `markdown` in the API request body.

---

## Project Structure

```
slite-sync/
├── package.json
├── tsconfig.json
├── src/
│   ├── cli.ts              # Entry point — Commander.js setup, command registration
│   ├── commands/
│   │   ├── search.ts       # search command
│   │   ├── ask.ts          # ask command
│   │   ├── get.ts          # get command
│   │   ├── update.ts       # update command
│   │   ├── create.ts       # create command
│   │   ├── setup.ts        # setup command (interactive)
│   │   ├── use.ts          # use command (switch profile)
│   │   └── accounts.ts     # accounts command (list profiles)
│   ├── api/
│   │   └── client.ts       # Slite API client — thin wrapper over fetch
│   ├── config/
│   │   └── config.ts       # Config file read/write (profiles, active profile)
│   └── utils/
│       └── output.ts       # Output formatting helpers
├── dist/                    # Compiled JS (gitignored)
└── blueprints/              # Product & tech docs
```

**Why this structure:**
- One file per command keeps each command self-contained and easy to understand
- `api/client.ts` centralizes all HTTP calls and auth header injection
- `config/config.ts` handles all file I/O for the config — single place to manage paths and permissions
- Flat and shallow — no unnecessary nesting

---

## Build & Distribution

**Decision:** Compile with `tsc`, distribute as npm package

**Build:**
- TypeScript compiles to `dist/` directory
- `package.json` `bin` entry points to `dist/cli.js`
- Shebang line (`#!/usr/bin/env node`) in entry point for Unix compatibility

**Distribution:**
- `npm install -g slite-sync` for global installation
- `npx slite-sync` for one-off use without installation
- Private npm registry or direct git install if not published publicly

**Dev tooling:**
- `tsx` for development (run TypeScript directly without compile step)
- `npm run build` for production compilation

---

## Error Handling

**Strategy:** Fail fast with clear messages

| Error Type | Behavior |
|------------|----------|
| No active profile / missing config | Print: `No Slite account configured. Run "slite-sync setup" first.` Exit 1 |
| API 401 (unauthorized) | Print: `Authentication failed. Check your API key with "slite-sync accounts".` Exit 1 |
| API 422 (validation) | Print the API error message as-is. Exit 1 |
| API 429 (rate limited) | Print: `Rate limited by Slite API. Try again shortly.` Exit 1 |
| Network error | Print: `Could not connect to Slite API. Check your network connection.` Exit 1 |
| Note not found | Print: `Note <id> not found.` Exit 1 |
| Missing required argument | Commander.js handles this automatically with help text. Exit 1 |

**Conventions:**
- Errors go to `stderr`, data goes to `stdout`
- Non-zero exit codes for all errors (agents check exit codes)
- No stack traces in production — clean single-line messages

---

## Testing Strategy

**Decision:** Vitest with mocked API calls

**Why Vitest:** Fast, TypeScript-native, compatible with Node.js projects, simpler config than Jest.

**What to test:**
- **API client:** Mock `fetch` responses, verify correct URL construction, header injection, and response parsing
- **Config management:** Test read/write/switch operations against a temp directory
- **Output formatting:** Verify search results, ask answers, and confirmations produce expected text
- **Command integration:** Test that CLI arguments map correctly to API calls

**What NOT to test:**
- The Slite API itself (that's Slite's responsibility)
- Commander.js argument parsing (well-tested library)

---

## Dependencies Summary

### Production
| Package | Version | Purpose |
|---------|---------|---------|
| commander | ^12.0.0 | CLI framework and argument parsing |

### Development
| Package | Version | Purpose |
|---------|---------|---------|
| typescript | ^5.0.0 | Type checking and compilation |
| tsx | ^4.0.0 | Run TypeScript directly in development |
| vitest | ^2.0.0 | Test runner |
| @types/node | ^20.0.0 | Node.js type definitions |

**Total production dependencies: 1.** The tool is intentionally minimal — native `fetch` for HTTP, native `fs` for config file, native `path` for file paths.

---

## Decisions Deferred to Implementation

| Decision | Why deferred |
|----------|-------------|
| Exact search output format | Need to see real API responses to fine-tune formatting |
| Content size limits for `--content` | OS-dependent argument length limits; may need `--file` fallback |
| Config file permissions on Windows | Windows doesn't have Unix-style `chmod 600`; research needed |
| Rate limit retry behavior | Start with fail-fast; add retry with backoff if it becomes a problem |
