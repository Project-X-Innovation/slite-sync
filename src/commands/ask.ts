import { Command } from "commander";
import { getActiveApiKey } from "../config/config.js";
import { createClient } from "../api/client.js";

export const askCommand = new Command("ask")
  .description(
    "Ask a natural language question to Slite AI and display the answer with sources",
  )
  .argument("<question>", "The question to ask")
  .option("--parent <noteId>", "Restrict context to a specific note subtree")
  .action(async (question: string, opts: { parent?: string }) => {
    const apiKey = await getActiveApiKey();
    if (!apiKey) {
      process.stderr.write(
        "Error: No account configured. Run `slite-sync setup` first.\n",
      );
      process.exit(1);
    }

    try {
      const client = createClient(apiKey);
      const result = await client.askQuestion(question, {
        parentNoteId: opts.parent,
      });

      process.stdout.write(`${result.answer}\n`);

      if (result.sources.length > 0) {
        process.stdout.write("\nSources:\n");
        for (const source of result.sources) {
          process.stdout.write(`  - ${source.title} (ID: ${source.id})\n`);
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown error occurred";
      process.stderr.write(`Error: ${message}\n`);
      process.exit(1);
    }
  });
