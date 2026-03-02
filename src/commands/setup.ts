import { Command } from "commander";
import { createInterface } from "readline";
import { addProfile } from "../config/config.js";

function prompt(question: string): Promise<string> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

export const setupCommand = new Command("setup")
  .description("Interactive setup — add a Slite API profile")
  .action(async () => {
    const alias = await prompt("Profile alias (e.g. work, personal): ");
    if (!alias) {
      console.error("Alias cannot be empty.");
      process.exitCode = 1;
      return;
    }

    const apiKey = await prompt("Slite API key: ");
    if (!apiKey) {
      console.error("API key cannot be empty.");
      process.exitCode = 1;
      return;
    }

    await addProfile(alias, apiKey);
    console.log(`Profile "${alias}" added and set as active.`);
  });
