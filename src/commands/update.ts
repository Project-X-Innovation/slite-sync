import { Command } from "commander";
import { readFile } from "fs/promises";
import { getActiveApiKey } from "../config/config.js";
import { createClient } from "../api/client.js";

interface UpdateOptions {
  content?: string;
  file?: string;
  title?: string;
}

export const updateCommand = new Command("update")
  .description("Update an existing note's content and/or title")
  .argument("<noteId>", "The ID of the note to update")
  .option("--content <markdown>", "New markdown content for the note")
  .option("--file <path>", "Path to a file whose contents will replace the note's markdown")
  .option("--title <newTitle>", "New title for the note")
  .action(async (noteId: string, opts: UpdateOptions) => {
    // Validate: at least one option must be provided
    if (!opts.content && !opts.file && !opts.title) {
      process.stderr.write(
        "Error: At least one of --content, --file, or --title must be provided.\n",
      );
      process.exit(1);
    }

    const apiKey = await getActiveApiKey();
    if (!apiKey) {
      process.stderr.write(
        "Error: No account configured. Run `slite-sync setup` first.\n",
      );
      process.exit(1);
    }

    try {
      // Resolve markdown content
      let markdown: string | undefined = opts.content;

      if (opts.file) {
        markdown = await readFile(opts.file, "utf-8");
      }

      // Build update payload
      const data: { markdown?: string; title?: string } = {};
      if (markdown !== undefined) {
        data.markdown = markdown;
      }
      if (opts.title !== undefined) {
        data.title = opts.title;
      }

      const client = createClient(apiKey);
      const note = await client.updateNote(noteId, data);

      process.stdout.write(
        `Updated: "${note.title}" (ID: ${note.id})\nURL: ${note.url}\n`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown error occurred";
      process.stderr.write(`Error: ${message}\n`);
      process.exit(1);
    }
  });
