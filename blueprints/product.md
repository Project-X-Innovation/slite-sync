# slite-sync — Product Research

**Date:** 2026-02-26

---

## Problem Statement

AI coding agents like Claude Code and Codex operate in isolated project contexts. They have access to local code but no awareness of the broader team knowledge living in tools like Slite — architecture decisions, specifications, onboarding guides, technical standards, and ongoing documentation.

This creates a gap: agents make decisions without relevant context, and when they implement something, the documentation that should reflect the change stays stale. Humans are forced to act as an intermediary — pulling docs manually, pasting context into prompts, and then updating Slite themselves after the agent finishes.

**Who is disadvantaged:** AI coding agents and the humans working with them. Agents lack access to team knowledge; humans pay the tax of bridging the gap manually.

**Why this is fundamentally important:** As AI agents become first-class contributors to a codebase, they need the same access to team knowledge that human developers have. Documentation is not a human-only artifact — it is shared context that agents must be able to read from and write to.

---

## Product Vision

`slite-sync` is a globally-installed CLI tool that gives AI coding agents a simple, reliable interface to interact with a Slite workspace. Agents can search for relevant documentation, read specific docs, update existing ones, and create new ones — all from the command line, without human intervention.

The tool is designed to be invoked on demand: whenever an agent needs to look something up, verify a spec, or record what it built.

---

## Users

**Primary user:** AI coding agents (Claude Code, Codex, and similar CLI agents). The tool must be usable by an agent reading help text and running commands — no browser, no UI, no interactive prompts.

**Configuring/deploying:** The human developer installs and authenticates the tool globally. After that, the agent uses it autonomously.

**Explicitly NOT the user:**
- Human developers browsing or editing documentation (use Slite's own app for that)
- End users of the products being built
- Non-CLI tools or integrations

---

## Use Cases

### UC1: Agent loads context before starting a task

A developer asks Claude Code to implement a new feature. Before writing any code, the agent runs:

```
slite-sync search "payment integration architecture"
slite-sync get <noteId>
```

It reads the relevant architecture doc and uses it to inform implementation decisions — choosing the right patterns, respecting existing conventions, and avoiding conflicts.

### UC2: Agent looks up a spec mid-task

While implementing, the agent encounters an ambiguity. Rather than asking the developer, it queries Slite directly:

```
slite-sync ask "what is the expected behavior when a user cancels a subscription mid-cycle?"
```

It gets an AI-assisted answer from the workspace and continues working.

### UC3: Agent updates a doc after implementing

After completing a feature, the agent updates the relevant spec to reflect what was actually built:

```
slite-sync update <noteId> --content "..."
```

The documentation stays in sync with the code without the developer having to do it manually.

### UC4: Agent creates a new doc

After implementing a significant architectural change, the agent creates a new ADR or implementation summary:

```
slite-sync create --title "ADR-042: Switch to event-driven auth" --content "..."
```

### UC5: Agent uses project-pinned docs

A project has a `.slite-sync` config file or entry in `CLAUDE.md` that pins specific doc IDs. The agent loads these at the start of a session:

```
slite-sync get <pinned-doc-id>
```

This ensures the agent always has the most relevant project-level context without needing to search.

---

## Core Workflow

**The fundamental loop:**

1. Agent is given a task
2. Agent queries Slite for relevant context (search or pinned doc)
3. Agent does the work using that context
4. Agent updates or creates docs in Slite to reflect what was done

**On demand, not automatic.** The agent decides when to consult or update Slite — it is not triggered automatically. This keeps the tool simple and gives the agent full control.

**Philosophy:** The tool is a dumb pipe. It takes commands and returns results. It does not decide what to read or write — the agent does. This makes it predictable and easy to reason about.

---

## Essential Features (MVP)

| Feature | What it enables |
|---------|----------------|
| `search <query>` | Full-text search across the workspace — find relevant docs by keyword |
| `ask <question>` | AI-powered natural language query — get answers from workspace content |
| `get <noteId>` | Read a specific doc by ID — load full content as markdown |
| `update <noteId>` | Update the content of an existing doc |
| `create` | Create a new doc with a title and content |
| Global auth config | Store the API key globally so any project can use the tool |

---

## Features Explicitly Out of Scope (MVP)

| Feature | Why deferred |
|---------|-------------|
| User/group management | Not needed by coding agents; administrative concern |
| Review workflows (verify, archive, ownership) | Complexity without agent-facing value for MVP |
| Rich block/tile manipulation | Markdown in/out is sufficient; tiles add complexity |
| Bulk operations | Single-doc operations cover all agent use cases |
| Nested doc navigation (`/children`) | Can be added later if agents need to explore doc trees |
| Custom indexing (external content) | Slite's deprecated endpoint; not relevant |
| Multi-workspace support | One workspace per installation; deferred |

**Why minimal MVP matters:** The tool needs to be trustworthy and predictable before it gets complex. An agent that has a reliable read/write/search interface is already a major unlock. Everything else can follow once the core loop is proven.

---

## Success Criteria

**Functional success:**
- Agent can find relevant docs in a workspace using a keyword or question
- Agent can read the full content of a specific doc
- Agent can update an existing doc and the change is visible in Slite
- Agent can create a new doc and it appears in the workspace
- All commands work from any project directory (global install)

**Usability success:**
- A coding agent with no prior knowledge of the tool can use `slite-sync --help` to understand available commands
- Commands produce clean, parseable output (markdown content, JSON metadata, or clear success/error messages)
- No interactive prompts — all inputs are passed as arguments or flags

**Adoption success:**
- Developer stops manually copying Slite docs into agent context
- Docs in Slite stay up to date without manual intervention after agent sessions

---

## Key Design Principles

1. **Agent-first interface:** Every design decision is evaluated from the perspective of a CLI agent, not a human user. Output must be readable by code, not just eyes.

2. **No magic, no assumptions:** The tool does exactly what it's told. It does not automatically infer which docs are relevant — that's the agent's job.

3. **Read and write are equals:** The tool is not a read-only documentation browser. Agents must be able to close the loop by writing back to Slite.

4. **Global, zero-friction setup:** Install once, use from anywhere. Authentication is configured globally and never needs to be repeated per project.

5. **Plain text in, plain text out:** Content goes in as markdown and comes back as markdown. No proprietary formats, no complex structures in MVP.

---

## Scope & Constraints

**In scope:**
- Single Slite workspace
- Read operations: search, AI ask, get by ID
- Write operations: update existing doc, create new doc
- Global installation and authentication
- Content as markdown

**Out of scope:**
- Multi-workspace support
- Review/approval workflows
- Rich block/tile editing
- User or group management
- Bulk/batch operations

**Constraints:**
- Must work as a globally-installed CLI tool on Mac, Linux, and Windows
- Must be usable by an AI agent without human interaction during a session
- Depends on Slite API availability and rate limits
- API key must be stored securely (not in project files)

---

## Future Considerations

- **Round 2:** Nested doc browsing — list children of a doc to explore a documentation tree
- **Round 2:** `list` command to enumerate top-level docs or channels by category
- **Round 2:** Flag-as-outdated support — agent marks a doc as needing review when it detects a mismatch with code
- **Round 2:** Multi-workspace support for agencies or consultants working across clients
- **Round 2:** Structured output format flag (`--json`) for easier agent parsing
- **Question to revisit:** Should pinned docs be a project-level config (`.slite-sync`) or always passed explicitly by the agent?
