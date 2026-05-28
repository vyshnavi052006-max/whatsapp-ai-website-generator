import { readConfig } from "../config.js";
import { createLogger } from "../utils/logger.js";
import { buildAndDeploy, formatSuccessMessage } from "../pipeline.js";

const message = process.argv.slice(2).join(" ") || "Build a restaurant website for Bella Italia with a warm style, menu, gallery, and contact.";
const result = await buildAndDeploy(message, readConfig(), createLogger("demo"));
console.log(formatSuccessMessage(result));
