import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { extname, join, normalize } from "node:path";
import { readConfig } from "./config.js";
import { createLogger } from "./utils/logger.js";
import { readRequestBody, sendJson, sendText } from "./utils/http.js";
import { buildAndDeploy, formatSuccessMessage } from "./pipeline.js";
import { sendWhatsAppMessage } from "./whatsapp/twilioClient.js";

const config = readConfig();
const logger = createLogger("server");

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (req.method === "GET" && url.pathname === "/health") {
      return sendJson(res, 200, { ok: true, provider: config.deploy.provider });
    }
    if (req.method === "GET" && url.pathname.startsWith("/sites/")) {
      return serveGeneratedFile(url.pathname, res);
    }
    if (req.method === "POST" && url.pathname === "/generate") {
      return handleGenerate(req, res);
    }
    if (req.method === "POST" && url.pathname === "/webhook") {
      return handleWebhook(req, res);
    }
    return sendJson(res, 404, { error: "Not found" });
  } catch (error) {
    logger.error("request failed", { error: error.message });
    return sendJson(res, 500, { error: "Internal server error" });
  }
});

async function handleGenerate(req, res) {
  const body = await readRequestBody(req);
  const payload = JSON.parse(body || "{}");
  if (!payload.message) return sendJson(res, 400, { error: "message is required" });
  const result = await buildAndDeploy(payload.message, config, logger);
  return sendJson(res, 200, result);
}

async function handleWebhook(req, res) {
  const body = await readRequestBody(req);
  const form = new URLSearchParams(body);
  const message = form.get("Body") || "";
  const from = form.get("From") || "";
  const mediaCount = Number(form.get("NumMedia") || 0);
  if (!message && mediaCount > 0) {
    await maybeReply(from, "I received your voice/media message. Voice transcription is a planned extension; please send the website details as text for this demo.");
    return sendText(res, 200, "");
  }
  if (!message.trim()) {
    await maybeReply(from, "Please send the business name, website type, and sections you want.");
    return sendText(res, 200, "");
  }
  try {
    const result = await buildAndDeploy(message, config, logger);
    await maybeReply(from, formatSuccessMessage(result));
  } catch (error) {
    logger.error("webhook pipeline failed", { error: error.message });
    await maybeReply(from, "I could not finish the website generation. Please try again with the business name and website type.");
  }
  return sendText(res, 200, "");
}

async function maybeReply(to, body) {
  if (!to) return;
  const result = await sendWhatsAppMessage({ to, body }, config);
  if (result.skipped) logger.info("twilio reply skipped", { reason: result.reason, body });
}

function serveGeneratedFile(pathname, res) {
  const relative = normalize(pathname.replace(/^\/sites\//, ""));
  if (relative.startsWith("..")) return sendJson(res, 403, { error: "Forbidden" });
  const filePath = join(config.outputDir, relative);
  const contentType = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8"
  }[extname(filePath)] || "application/octet-stream";
  res.writeHead(200, { "content-type": contentType });
  createReadStream(filePath).on("error", () => sendJson(res, 404, { error: "Not found" })).pipe(res);
}

server.listen(config.port, () => {
  logger.info(`listening on ${config.port}`);
});
