#!/usr/bin/env node

import { Command } from "commander";
import { createRequire } from "module";
import { setupCommand } from "./commands/setup.js";
import { useCommand } from "./commands/use.js";
import { accountsCommand } from "./commands/accounts.js";
import { getCommand } from "./commands/get.js";
import { searchCommand } from "./commands/search.js";
import { askCommand } from "./commands/ask.js";
import { updateCommand } from "./commands/update.js";
import { createCommand } from "./commands/create.js";

const require = createRequire(import.meta.url);
const pkg = require("../package.json") as { version: string };

const program = new Command();

program
  .name("slite-sync")
  .description(
    "CLI tool for AI coding agents to interact with Slite documentation"
  )
  .version(pkg.version);

program.addCommand(setupCommand);
program.addCommand(useCommand);
program.addCommand(accountsCommand);
program.addCommand(getCommand);
program.addCommand(searchCommand);
program.addCommand(askCommand);
program.addCommand(updateCommand);
program.addCommand(createCommand);

program.parse();
