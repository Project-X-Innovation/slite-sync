import { Command } from "commander";
import { loadConfig } from "../config/config.js";

function maskApiKey(apiKey: string): string {
  if (apiKey.length <= 4) {
    return `...${apiKey}`;
  }
  return `...${apiKey.slice(-4)}`;
}

export const accountsCommand = new Command("accounts")
  .description("List all configured profiles and indicate which is active")
  .action(async () => {
    const config = await loadConfig();
    const aliases = Object.keys(config.profiles);

    if (aliases.length === 0) {
      console.log(
        'No accounts configured. Run "slite-sync setup" to add one.'
      );
      return;
    }

    console.log("Configured accounts:");
    for (const alias of aliases) {
      const entry = config.profiles[alias];
      const isActive = alias === config.activeProfile;
      const prefix = isActive ? "*" : " ";
      const masked = maskApiKey(entry.apiKey);
      console.log(`  ${prefix} ${alias}\t(api key: ${masked})`);
    }
  });
