# slite-sync Command Reference

## search

Search Slite notes by keyword.

```bash
slite-sync search <query> [--limit <n>] [--parent <noteId>]
```

| Argument/Option | Required | Default | Description |
|-----------------|----------|---------|-------------|
| `<query>` | Yes | - | Search query string |
| `--limit <n>` | No | 10 | Maximum number of results |
| `--parent <noteId>` | No | - | Restrict to children of this note |

**Output format:**
```
Found N results for "query":

[1] Note Title
    ID: abc123
    Path: Parent > Grandparent
    ...matching text snippet...
```

---

## get

Fetch a note by ID and display its markdown content.

```bash
slite-sync get <noteId>
```

| Argument | Required | Description |
|----------|----------|-------------|
| `<noteId>` | Yes | The Slite note ID |

**Output format:**
```
# Note Title

Full markdown content of the note...
```

---

## ask

Ask a natural language question to Slite's AI.

```bash
slite-sync ask <question> [--parent <noteId>]
```

| Argument/Option | Required | Description |
|-----------------|----------|-------------|
| `<question>` | Yes | The question to ask |
| `--parent <noteId>` | No | Restrict context to a subtree |

**Output format:**
```
The AI-generated answer text...

Sources:
  - Source Title (ID: abc123)
  - Another Source (ID: def456)
```

---

## create

Create a new note in Slite.

```bash
slite-sync create --title <title> [--content <markdown>] [--file <path>] [--parent <noteId>]
```

| Option | Required | Description |
|--------|----------|-------------|
| `--title <title>` | Yes | Title for the new note |
| `--content <markdown>` | One of content/file required | Inline markdown content |
| `--file <path>` | One of content/file required | Read content from a local file |
| `--parent <noteId>` | No | Parent note to nest under |

**Output format:**
```
Created: "Title" (ID: abc123)
URL: https://workspace.slite.com/api/s/abc123/Title
```

---

## update

Update an existing note's content and/or title.

```bash
slite-sync update <noteId> [--content <markdown>] [--file <path>] [--title <newTitle>]
```

| Argument/Option | Required | Description |
|-----------------|----------|-------------|
| `<noteId>` | Yes | The note ID to update |
| `--content <markdown>` | At least one option required | New markdown content |
| `--file <path>` | At least one option required | Read content from a file |
| `--title <newTitle>` | At least one option required | New title |

**Important:** `--content` replaces the entire note body. Read the note first with `get` if you need to preserve sections.

**Output format:**
```
Updated: "Title" (ID: abc123)
URL: https://workspace.slite.com/api/s/abc123/Title
```

---

## accounts

List all configured Slite profiles.

```bash
slite-sync accounts
```

**Output format (profiles exist):**
```
Configured accounts:
  * work       (api key: ...a1b2)
    personal   (api key: ...c3d4)
```

**Output format (no profiles):**
```
No accounts configured. Run "slite-sync setup" to add one.
```

---

## use

Switch the active profile.

```bash
slite-sync use <alias>
```

---

## setup

Interactive setup to add a new API profile. Prompts for alias and API key.

```bash
slite-sync setup
```

This command is interactive and requires user input. Do not run it non-interactively.
