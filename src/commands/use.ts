import { Command } from "commander";
import { switchProfile } from "../config/config.js";

export const useCommand = new Command("use")
  .description("Switch the active profile")
  .argument("<alias>", "The profile alias to switch to")
  .action(async (alias: string) => {
    try {
      await switchProfile(alias);
      console.log(`Switched to profile "${alias}".`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown error occurred";
      process.stderr.write(`Error: ${message}\n`);
      process.exit(1);
    }
  });
