import { Command } from "commander";
import { readFile } from "fs/promises";
import { getActiveApiKey } from "../config/config.js";
import { createClient } from "../api/client.js";

interface CreateOptions {
  title: string;
  content?: string;
  file?: string;
  parent?: string;
}

export const createCommand = new Command("create")
  .description("Create a new note in Slite")
  .requiredOption("--title <title>", "Title for the new note")
  .option("--content <markdown>", "Markdown content for the note")
  .option("--file <path>", "Path to a file whose contents will be used as markdown")
  .option("--parent <noteId>", "Parent note ID to nest under")
  .action(async (opts: CreateOptions) => {
    // Validate: at least one of --content or --file must be provided
    if (!opts.content && !opts.file) {
      process.stderr.write(
        "Error: At least one of --content or --file must be provided.\n",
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

      const client = createClient(apiKey);
      const note = await client.createNote({
        title: opts.title,
        markdown,
        parentNoteId: opts.parent,
      });

      process.stdout.write(
        `Created: "${note.title}" (ID: ${note.id})\nURL: ${note.url}\n`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown error occurred";
      process.stderr.write(`Error: ${message}\n`);
      process.exit(1);
    }
  });
