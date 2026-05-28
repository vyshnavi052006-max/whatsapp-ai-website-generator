import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { readConfig } from "../config.js";
import { createLogger } from "../utils/logger.js";
import { buildAndDeploy, formatSuccessMessage } from "../pipeline.js";

const rl = readline.createInterface({ input, output });
const logger = createLogger("simulator");
const config = readConfig();

console.log("WhatsApp simulator mode");
console.log("Type a website request. Type exit to quit.\n");

while (true) {
  const message = await rl.question("You: ");
  if (!message || message.toLowerCase() === "exit") break;
  try {
    console.log("Bot: Creating your website now...\n");
    const result = await buildAndDeploy(message, config, logger);
    console.log(`Bot:\n${formatSuccessMessage(result)}\n`);
  } catch (error) {
    console.error(`Bot error: ${error.message}`);
  }
}

rl.close();
