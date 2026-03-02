import { Command } from "commander";
import { getActiveApiKey } from "../config/config.js";
import { createClient } from "../api/client.js";

export const getCommand = new Command("get")
  .description("Fetch a note by ID and print its markdown content")
  .argument("<noteId>", "The ID of the note to fetch")
  .action(async (noteId: string) => {
    const apiKey = await getActiveApiKey();
    if (!apiKey) {
      process.stderr.write(
        "Error: No account configured. Run `slite-sync setup` first.\n",
      );
      process.exit(1);
    }

    try {
      const client = createClient(apiKey);
      const note = await client.getNote(noteId);

      process.stdout.write(`# ${note.title}\n\n${note.content}\n`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown error occurred";
      process.stderr.write(`Error: ${message}\n`);
      process.exit(1);
    }
  });
