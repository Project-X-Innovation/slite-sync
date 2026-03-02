import { Command } from "commander";
import { getActiveApiKey } from "../config/config.js";
import { createClient } from "../api/client.js";

export const searchCommand = new Command("search")
  .description("Search Slite notes and display formatted results")
  .argument("<query>", "Search query string")
  .option("--limit <n>", "Maximum number of results (default: 10)", "10")
  .option("--parent <noteId>", "Restrict search to children of this note")
  .action(async (query: string, opts: { limit: string; parent?: string }) => {
    const apiKey = await getActiveApiKey();
    if (!apiKey) {
      console.error(
        "No active profile. Run `slite-sync setup` to configure one.",
      );
      process.exitCode = 1;
      return;
    }

    const limit = parseInt(opts.limit, 10);
    if (Number.isNaN(limit) || limit < 1) {
      console.error("--limit must be a positive integer.");
      process.exitCode = 1;
      return;
    }

    const client = createClient(apiKey);

    try {
      const response = await client.searchNotes(query, { limit });
      const hits = response.hits;

      if (hits.length === 0) {
        console.log(`No results found for "${query}".`);
        return;
      }

      console.log(
        `Found ${hits.length} result${hits.length === 1 ? "" : "s"} for "${query}":\n`,
      );

      hits.forEach((hit, index) => {
        console.log(`[${index + 1}] ${hit.title}`);
        console.log(`    ID: ${hit.id}`);
        if (hit.parentNotes && hit.parentNotes.length > 0) {
          console.log(`    Path: ${hit.parentNotes.map((p) => p.title).join(" > ")}`);
        }
        if (hit.highlight) {
          console.log(`    ...${hit.highlight}...`);
        }
        if (index < hits.length - 1) {
          console.log();
        }
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown error occurred";
      console.error(`Error: ${message}`);
      process.exitCode = 1;
    }
  });
