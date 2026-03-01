# slite-sync — Implementation Plan

**Date:** 2026-03-01
**References:** [product.md](./product.md) | [tech-research.md](./tech-research.md)

---

## Overview

Build `slite-sync`, a globally-installed CLI tool that lets AI coding agents read, search, and write documentation in a Slite workspace. The tool uses Node.js + TypeScript, Commander.js, and native `fetch` to interact with the Slite REST API.

---

## Implementation Principles

- **Atomic Steps:** Each step produces a working, verifiable deliverable
- **Verification by Agent:** Every step includes commands the agent runs — no human verification needed
- **Progressive Development:** The tool is usable after each step completes (within its scope)
- **Subagent-Friendly:** Each step is small enough for a single agent session to complete

---

## Implementation Steps Summary

| Step | Goal | Deliverable |
|------|------|-------------|
| 1 | Project foundation | npm project, TypeScript config, CLI entry point with `--help` and `--version` |
| 2 | Config module | Read/write/manage profiles in `~/.slite-sync/config.json` |
| 3 | `setup` command | Interactive flow to add a profile (alias + API key) |
| 4 | `accounts` command | List configured profiles with active indicator |
| 5 | `use` command | Switch the active profile |
| 6 | API client module | Fetch wrapper with auth header injection and error handling |
| 7 | `get` command | Fetch and display a note's markdown content by ID |
| 8 | `search` command | Full-text search with formatted results |
| 9 | `ask` command | AI-powered question with answer and sources |
| 10 | `update` command | Update an existing note's content/title |
| 11 | `create` command | Create a new note with title and content |
| 12 | Build, link, and global install | Compile TypeScript, set up `bin` entry, verify global usage |
| 13 | Tests | Vitest tests for config module and API client |
| 14 | End-to-end integration test | Script that exercises the full create → get → search → update → get → ask → cleanup cycle against the real Slite API |

---

## Detailed Implementation Steps

### Step 1: Project Foundation

**Goal:** Initialize the project with npm, TypeScript, and a working CLI entry point that responds to `--help` and `--version`.

**What to Build:**
- `package.json` with project metadata, `bin` entry pointing to `dist/cli.js`, and scripts (`build`, `dev`)
- `tsconfig.json` targeting ES2022, module NodeNext, output to `dist/`
- `src/cli.ts` — Commander.js program with name `slite-sync`, version from package.json, description, and no commands yet
- `.gitignore` — ignore `node_modules/`, `dist/`
- Install dependencies: `commander` (prod), `typescript`, `tsx`, `@types/node` (dev)

**Verification:**
```bash
npx tsx src/cli.ts --version
# Expected: outputs version number (e.g., "0.1.0")

npx tsx src/cli.ts --help
# Expected: shows usage with program name "slite-sync" and description
```

**Success Criteria:**
- `npm install` completes without errors
- `--version` prints the version from package.json
- `--help` displays usage information with program name and description
- TypeScript compilation (`npx tsc --noEmit`) reports zero errors

---

### Step 2: Config Module

**Goal:** Create the config module that reads, writes, and manages profiles in `~/.slite-sync/config.json`.

**What to Build:**
- `src/config/config.ts` with these exported functions:
  - `getConfigDir()` — returns path to `~/.slite-sync/` (using `os.homedir()`)
  - `getConfigPath()` — returns path to `~/.slite-sync/config.json`
  - `loadConfig()` — reads and parses config file; returns default empty config if file doesn't exist
  - `saveConfig(config)` — writes config to file; creates directory if needed
  - `getActiveApiKey()` — returns the API key of the active profile, or `null` if none
  - `addProfile(alias, apiKey)` — adds a profile and sets it as active if it's the first one
  - `switchProfile(alias)` — sets active profile; throws if alias doesn't exist
  - `listProfiles()` — returns array of `{ alias, isActive, addedAt }`
- Define a TypeScript interface for the config structure:
  ```
  { activeProfile: string | null, profiles: Record<string, { apiKey: string, addedAt: string }> }
  ```

**Verification:**
```bash
npx tsc --noEmit
# Expected: zero errors

npx tsx -e "
const { addProfile, listProfiles, getActiveApiKey, switchProfile, loadConfig } = require('./src/config/config');
(async () => {
  // Test with a temp config dir override if the module supports it,
  // or just test the functions exist and have correct signatures
  const config = await loadConfig();
  console.log('loadConfig type:', typeof config);
  console.log('has profiles:', 'profiles' in config);
  console.log('has activeProfile:', 'activeProfile' in config);
  console.log('PASS: config module loads correctly');
})();
"
# Expected: outputs type information and "PASS: config module loads correctly"
```

**Success Criteria:**
- TypeScript compiles with zero errors
- `loadConfig()` returns a valid config object (empty profiles if no file exists)
- All exported functions exist with correct signatures
- Config module does NOT create files just by importing it

---

### Step 3: `setup` Command

**Goal:** Add an interactive `setup` command that prompts the user for an alias and API key, then saves a profile.

**What to Build:**
- `src/commands/setup.ts` — Commander command that:
  1. Prompts for a profile alias (e.g., "work", "personal")
  2. Prompts for the Slite API key
  3. Calls `addProfile(alias, apiKey)` from the config module
  4. Prints confirmation: `Profile "<alias>" added and set as active.`
- Use Node.js built-in `readline` for prompts (no extra dependencies)
- Register the command in `src/cli.ts`

**Verification:**
```bash
npx tsx src/cli.ts setup --help
# Expected: shows help for the setup command

npx tsx src/cli.ts --help
# Expected: "setup" appears in the commands list
```

**Success Criteria:**
- `slite-sync setup --help` shows command description
- `setup` appears in the main `--help` output
- TypeScript compiles with zero errors
- (Manual verification by human: running `setup` prompts for alias and key, creates `~/.slite-sync/config.json`)

---

### Step 4: `accounts` Command

**Goal:** Add an `accounts` command that lists all configured profiles and indicates which is active.

**What to Build:**
- `src/commands/accounts.ts` — Commander command that:
  1. Calls `listProfiles()` from the config module
  2. If no profiles exist, prints: `No accounts configured. Run "slite-sync setup" to add one.`
  3. Otherwise, prints each profile: `  <alias> (active)` or `  <alias>` with the API key masked (last 4 chars only)
- Register the command in `src/cli.ts`

**Expected Output Format:**
```
Configured accounts:
  * work       (api key: ...a1b2)
    personal   (api key: ...c3d4)
```

**Verification:**
```bash
npx tsx src/cli.ts accounts --help
# Expected: shows help for the accounts command

npx tsx src/cli.ts --help
# Expected: "accounts" appears in the commands list

npx tsc --noEmit
# Expected: zero errors
```

**Success Criteria:**
- `accounts` appears in the main `--help` output
- `accounts --help` shows command description
- TypeScript compiles with zero errors
- When no config file exists, prints the "no accounts" message

---

### Step 5: `use` Command

**Goal:** Add a `use` command that switches the active profile.

**What to Build:**
- `src/commands/use.ts` — Commander command that:
  1. Takes a required positional argument: `alias`
  2. Calls `switchProfile(alias)` from the config module
  3. On success, prints: `Switched to profile "<alias>".`
  4. If alias doesn't exist, prints error to stderr and exits with code 1

- Register the command in `src/cli.ts`

**Verification:**
```bash
npx tsx src/cli.ts use --help
# Expected: shows help with <alias> argument documented

npx tsx src/cli.ts --help
# Expected: "use" appears in the commands list

npx tsc --noEmit
# Expected: zero errors
```

**Success Criteria:**
- `use --help` shows the alias argument
- `use` appears in the main `--help` output
- TypeScript compiles with zero errors

---

### Step 6: API Client Module

**Goal:** Create a thin API client that wraps `fetch` calls to the Slite API with auth header injection and standardized error handling.

**What to Build:**
- `src/api/client.ts` with:
  - `createClient(apiKey)` — returns an object with methods for each API call
  - Methods:
    - `searchNotes(query, options?)` → GET `/v1/search-notes`
    - `askQuestion(question, options?)` → GET `/v1/ask`
    - `getNote(noteId)` → GET `/v1/notes/{noteId}?format=md`
    - `updateNote(noteId, data)` → PUT `/v1/notes/{noteId}`
    - `createNote(data)` → POST `/v1/notes`
  - Base URL: `https://api.slite.com`
  - All methods include `Authorization: Bearer <apiKey>` header
  - All methods check response status and throw descriptive errors for 401, 422, 429, and network failures
  - All methods parse and return the JSON response body
- `src/api/types.ts` — TypeScript interfaces for all API responses:
  - `SearchResult`, `SearchResponse` (hits array + pagination)
  - `AskResponse` (answer + sources)
  - `NoteContent` (full note with content)
  - `NoteMetadata` (note without content, returned by create/update)

**Verification:**
```bash
npx tsc --noEmit
# Expected: zero errors

npx tsx -e "
const { createClient } = require('./src/api/client');
const client = createClient('test-key');
console.log('Methods:', Object.keys(client).sort().join(', '));
console.log('PASS: client has all expected methods');
"
# Expected: lists all 5 methods and prints PASS
```

**Success Criteria:**
- TypeScript compiles with zero errors
- `createClient` returns an object with all 5 API methods
- Type definitions cover all API response shapes
- Error handling covers 401, 422, 429, and network errors

---

### Step 7: `get` Command

**Goal:** Add a `get` command that fetches a note by ID and prints its markdown content.

**What to Build:**
- `src/commands/get.ts` — Commander command that:
  1. Takes a required positional argument: `noteId`
  2. Loads the active API key from config (exit 1 with message if none configured)
  3. Creates an API client and calls `getNote(noteId)`
  4. Prints the note title as an H1 (`# Title`) followed by the markdown content to stdout
  5. On API error, prints the error message to stderr and exits with code 1
- Register the command in `src/cli.ts`

**Expected Output Format:**
```
# My Document Title

The markdown content of the note appears here...
```

**Verification:**
```bash
npx tsx src/cli.ts get --help
# Expected: shows help with <noteId> argument

npx tsx src/cli.ts --help
# Expected: "get" appears in commands list

npx tsc --noEmit
# Expected: zero errors

# Live test (requires real API key configured via setup):
# npx tsx src/cli.ts get <real-note-id>
# Expected: prints markdown content of the note
```

**Success Criteria:**
- `get --help` shows the noteId argument
- `get` appears in the main `--help` output
- TypeScript compiles with zero errors
- When no config exists, prints "no account configured" message and exits 1

---

### Step 8: `search` Command

**Goal:** Add a `search` command that queries Slite and displays formatted results.

**What to Build:**
- `src/commands/search.ts` — Commander command that:
  1. Takes a required positional argument: `query`
  2. Options: `--limit <n>` (default 10), `--parent <noteId>`
  3. Loads active API key, creates client, calls `searchNotes(query, { hitsPerPage, parentNoteId })`
  4. Formats each result as a block showing title, ID, snippet, and parent path
  5. If no results, prints: `No results found for "<query>".`
- Register the command in `src/cli.ts`

**Expected Output Format:**
```
Found 3 results for "authentication":

[1] Authentication Architecture
    ID: abc123
    Path: Engineering > Architecture
    ...implements OAuth 2.0 with PKCE flow for all client applications...

[2] Login Flow Specification
    ID: def456
    Path: Engineering > Specs
    ...the authentication service validates tokens against...
```

**Verification:**
```bash
npx tsx src/cli.ts search --help
# Expected: shows help with <query> argument and --limit, --parent options

npx tsc --noEmit
# Expected: zero errors

# Live test (requires real API key):
# npx tsx src/cli.ts search "test"
# Expected: prints formatted search results or "no results" message
```

**Success Criteria:**
- `search --help` documents query argument, `--limit`, and `--parent` options
- TypeScript compiles with zero errors
- Output format is readable and includes note IDs (so agent can use them with `get`)

---

### Step 9: `ask` Command

**Goal:** Add an `ask` command that sends a natural language question to Slite's AI and displays the answer with sources.

**What to Build:**
- `src/commands/ask.ts` — Commander command that:
  1. Takes a required positional argument: `question`
  2. Option: `--parent <noteId>` (restrict context to subtree)
  3. Loads active API key, creates client, calls `askQuestion(question, { parentNoteId })`
  4. Prints the AI answer, followed by a "Sources:" section listing each source title and ID
- Register the command in `src/cli.ts`

**Expected Output Format:**
```
The onboarding process consists of three stages: ...

Sources:
  - Onboarding Guide (ID: abc123)
  - HR Policies (ID: def456)
```

**Verification:**
```bash
npx tsx src/cli.ts ask --help
# Expected: shows help with <question> argument and --parent option

npx tsc --noEmit
# Expected: zero errors

# Live test (requires real API key):
# npx tsx src/cli.ts ask "what are the onboarding steps?"
# Expected: prints AI answer followed by sources
```

**Success Criteria:**
- `ask --help` documents question argument and `--parent` option
- TypeScript compiles with zero errors
- Output includes both the answer text and the source references

---

### Step 10: `update` Command

**Goal:** Add an `update` command that modifies an existing note's content and/or title.

**What to Build:**
- `src/commands/update.ts` — Commander command that:
  1. Takes a required positional argument: `noteId`
  2. Options: `--content <markdown>`, `--file <path>`, `--title <newTitle>`
  3. Validates: at least one of `--content`, `--file`, or `--title` must be provided
  4. If `--file` is provided, reads the file contents as markdown
  5. Loads active API key, creates client, calls `updateNote(noteId, { markdown, title })`
  6. Prints confirmation: `Updated: "<title>" (ID: <id>)\nURL: <url>`
- Register the command in `src/cli.ts`

**Verification:**
```bash
npx tsx src/cli.ts update --help
# Expected: shows help with <noteId> argument, --content, --file, --title options

npx tsc --noEmit
# Expected: zero errors

# Live test (requires real API key):
# npx tsx src/cli.ts update <noteId> --content "# Updated\nNew content here"
# Expected: prints confirmation with note ID, title, and URL
```

**Success Criteria:**
- `update --help` documents all arguments and options
- TypeScript compiles with zero errors
- `--content` and `--file` are mutually supported input methods
- At least one of `--content`, `--file`, or `--title` is required (error if none provided)

---

### Step 11: `create` Command

**Goal:** Add a `create` command that creates a new note in Slite.

**What to Build:**
- `src/commands/create.ts` — Commander command that:
  1. Options: `--title <title>` (required), `--content <markdown>`, `--file <path>`, `--parent <noteId>`
  2. Validates: `--title` is required; at least one of `--content` or `--file` must be provided
  3. If `--file` is provided, reads the file contents as markdown
  4. Loads active API key, creates client, calls `createNote({ title, markdown, parentNoteId })`
  5. Prints confirmation: `Created: "<title>" (ID: <id>)\nURL: <url>`
- Register the command in `src/cli.ts`

**Verification:**
```bash
npx tsx src/cli.ts create --help
# Expected: shows help with --title, --content, --file, --parent options

npx tsc --noEmit
# Expected: zero errors

# Live test (requires real API key):
# npx tsx src/cli.ts create --title "Test Note" --content "# Hello\nThis is a test."
# Expected: prints confirmation with new note ID, title, and URL
```

**Success Criteria:**
- `create --help` documents all options
- TypeScript compiles with zero errors
- `--title` is required (error if missing)
- `--content` or `--file` is required (error if neither provided)

---

### Step 12: Build, Link, and Global Install

**Goal:** Verify the tool compiles, links globally, and works as `slite-sync` from any directory.

**What to Build:**
- Ensure `package.json` has correct `bin` entry: `{ "slite-sync": "dist/cli.js" }`
- Ensure `src/cli.ts` starts with `#!/usr/bin/env node` (shebang)
- Add `build` script to package.json: `"build": "tsc"`
- Add `prepublishOnly` script: `"prepublishOnly": "npm run build"`
- Compile with `tsc` and verify `dist/` output
- Run `npm link` to install globally for testing

**Verification:**
```bash
npm run build
# Expected: compiles without errors, creates dist/ directory

ls dist/cli.js
# Expected: file exists

npm link
# Expected: links successfully

slite-sync --version
# Expected: outputs version number

slite-sync --help
# Expected: shows all commands (setup, accounts, use, get, search, ask, update, create)

# Test from a different directory:
cd /tmp && slite-sync --help
# Expected: same help output — works globally
```

**Success Criteria:**
- `npm run build` succeeds with zero errors
- `dist/cli.js` exists and starts with shebang line
- `slite-sync --version` works after `npm link`
- `slite-sync --help` lists all 8 commands
- Tool works from any directory (not just the project root)

---

### Step 13: Tests

**Goal:** Add Vitest tests for the config module and API client.

**What to Build:**
- Install vitest as dev dependency
- Add `test` script to package.json: `"test": "vitest run"`
- `src/config/config.test.ts`:
  - Test `loadConfig()` returns empty config when no file exists
  - Test `addProfile()` creates a profile and sets it as active
  - Test `addProfile()` twice — second profile is added, first stays active
  - Test `switchProfile()` changes the active profile
  - Test `switchProfile()` throws for non-existent alias
  - Test `listProfiles()` returns all profiles with correct active indicator
  - Use a temporary directory for config during tests (override config path)
- `src/api/client.test.ts`:
  - Mock global `fetch` with `vi.fn()`
  - Test `getNote()` constructs correct URL with `format=md` query param
  - Test `searchNotes()` constructs correct URL with query params
  - Test `askQuestion()` constructs correct URL with question param
  - Test `createNote()` sends POST with correct body
  - Test `updateNote()` sends PUT with correct body
  - Test all methods include `Authorization: Bearer <key>` header
  - Test 401 response throws auth error
  - Test 429 response throws rate limit error

**Verification:**
```bash
npx vitest run
# Expected: all tests pass

npx vitest run --reporter=verbose
# Expected: shows individual test names, all green
```

**Success Criteria:**
- All config module tests pass
- All API client tests pass
- Tests run without needing a real API key or network access
- `npm test` exits with code 0

---

### Step 14: End-to-End Integration Test

**Goal:** Create a script that exercises the full lifecycle against the real Slite API: create a note, fetch it, search for it, update it, verify the update, ask about it, and clean up.

**Prerequisites:** A valid API key must be configured via `slite-sync setup` before running.

**What to Build:**
- `src/e2e/integration.test.ts` — a standalone script (not a Vitest unit test) that runs sequentially:

  1. **Create** a test note with a unique title and known content
     - Run: `slite-sync create --title "E2E Test <timestamp>" --content "..."`
     - Verify: exit code 0, output contains a note ID
     - Capture: the note ID from the output

  2. **Get** the note by the captured ID
     - Run: `slite-sync get <noteId>`
     - Verify: exit code 0, output contains the title and content from step 1

  3. **Search** for the note by its unique title
     - Run: `slite-sync search "E2E Test <timestamp>"`
     - Verify: exit code 0, output contains the note ID from step 1
     - Note: search indexing may have a delay — retry up to 3 times with a short wait if no results

  4. **Update** the note with new content
     - Run: `slite-sync update <noteId> --content "Updated content for E2E test" --title "E2E Test <timestamp> (updated)"`
     - Verify: exit code 0, output confirms the update

  5. **Get** the note again to verify the update took effect
     - Run: `slite-sync get <noteId>`
     - Verify: exit code 0, output contains the new title and updated content

  6. **Ask** a question about the test note's content
     - Run: `slite-sync ask "What does the E2E test note say?"`
     - Verify: exit code 0, output contains an answer (content verification is best-effort since AI answers vary)

  7. **Cleanup:** Delete the test note via a direct API call (use the API client, since `delete` is not an MVP command)
     - Verify: note is deleted successfully

- The script should:
  - Use `child_process.execSync` to run each CLI command (testing the real built binary or `npx tsx src/cli.ts`)
  - Print a clear pass/fail for each step with the actual output
  - Stop on first failure — don't continue if a step fails
  - Use a timestamp in the title to avoid collisions between runs
  - Clean up the test note even if later steps fail (wrap in try/finally)
  - Exit 0 if all steps pass, exit 1 if any step fails

- Add npm script: `"test:e2e": "tsx src/e2e/integration.test.ts"`

**Expected Output Format:**
```
=== slite-sync E2E Integration Test ===

[1/7] Create test note...
  ✅ PASS — Created "E2E Test 1709312400" (ID: abc123)

[2/7] Get note by ID...
  ✅ PASS — Retrieved note, title matches, content matches

[3/7] Search for note by title...
  ✅ PASS — Found note in search results (ID: abc123)

[4/7] Update note content and title...
  ✅ PASS — Updated "E2E Test 1709312400 (updated)" (ID: abc123)

[5/7] Get note again to verify update...
  ✅ PASS — Content updated successfully

[6/7] Ask about note content...
  ✅ PASS — Received answer with sources

[7/7] Cleanup: delete test note...
  ✅ PASS — Deleted note abc123

=== All 7 steps passed ===
```

**Verification:**
```bash
npx tsc --noEmit
# Expected: zero errors

npm run test:e2e
# Expected: all 7 steps pass, test note is cleaned up
```

**Success Criteria:**
- Script runs all 7 steps sequentially against the live Slite API
- Each step prints clear pass/fail with actual output
- Test note is created, verified, updated, verified again, and cleaned up
- Script exits 0 when all steps pass
- Script exits 1 and stops on first failure
- Cleanup runs even if a step fails (no orphaned test notes)

---

## File Structure (Final)

```
slite-sync/
├── package.json
├── tsconfig.json
├── .gitignore
├── src/
│   ├── cli.ts
│   ├── commands/
│   │   ├── search.ts
│   │   ├── ask.ts
│   │   ├── get.ts
│   │   ├── update.ts
│   │   ├── create.ts
│   │   ├── setup.ts
│   │   ├── use.ts
│   │   └── accounts.ts
│   ├── api/
│   │   ├── client.ts
│   │   ├── client.test.ts
│   │   └── types.ts
│   ├── config/
│   │   ├── config.ts
│   │   └── config.test.ts
│   └── e2e/
│       └── integration.test.ts
├── dist/                    # compiled output (gitignored)
└── blueprints/              # product & tech docs
```

---

## Dependencies Reference

**Production:** `commander ^12.0.0`
**Dev:** `typescript ^5.0.0`, `tsx ^4.0.0`, `@types/node ^20.0.0`, `vitest ^2.0.0`

---

## Development Order

Steps 1–6 are foundation (no API calls needed to verify).
Steps 7–11 each add one command (can be tested with a real API key).
Step 12 is build and distribution.
Step 13 is unit tests (mocked, no network).
Step 14 is the end-to-end integration test (requires live API key).

Any step can be paused and resumed — `implementation-actual.md` tracks progress.
