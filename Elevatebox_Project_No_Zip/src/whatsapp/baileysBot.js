import { readConfig } from "../config.js";
import { createLogger } from "../utils/logger.js";
import { buildAndDeploy, formatSuccessMessage } from "../pipeline.js";

const config = readConfig();
const logger = createLogger("baileys");
const jobs = new Set();

async function startBot() {
  const baileys = await import("@whiskeysockets/baileys");
  const qrcode = (await import("qrcode-terminal")).default;
  const pino = (await import("pino")).default;
  const makeWASocket = baileys.default;
  const {
    DisconnectReason,
    fetchLatestBaileysVersion,
    useMultiFileAuthState
  } = baileys;

  const { state, saveCreds } = await useMultiFileAuthState("auth");
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger: pino({ level: "silent" }),
    browser: ["ElevateBox Website Bot", "Chrome", "1.0.0"]
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    if (update.qr) {
      console.log("\nScan this QR code in WhatsApp: Linked devices -> Link a device\n");
      qrcode.generate(update.qr, { small: true });
    }

    if (update.connection === "open") {
      logger.info("WhatsApp connected");
      console.log("WhatsApp bot is connected. Send a website request from another chat.");
    }

    if (update.connection === "close") {
      const statusCode = update.lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      logger.error("WhatsApp connection closed", { statusCode, shouldReconnect });
      if (shouldReconnect) startBot().catch((error) => logger.error("reconnect failed", { error: error.message }));
      else console.log("Logged out. Delete the auth folder and run npm run whatsapp to scan again.");
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;
    for (const message of messages) {
      if (!message.message || message.key.fromMe) continue;
      const chatId = message.key.remoteJid;
      const text = getMessageText(message);
      if (!text) {
        await sock.sendMessage(chatId, {
          text: "Please send your website request as text. Voice transcription is planned, but this demo uses text messages."
        });
        continue;
      }

      const jobKey = `${chatId}:${message.key.id}`;
      if (jobs.has(jobKey)) continue;
      jobs.add(jobKey);

      await sock.sendMessage(chatId, { text: "Creating your website now. This usually takes under a minute..." });

      try {
        const result = await buildAndDeploy(text, config, logger);
        await sock.sendMessage(chatId, { text: formatSuccessMessage(result) });
      } catch (error) {
        logger.error("website generation failed", { error: error.message });
        await sock.sendMessage(chatId, {
          text: "I could not finish the website generation. Please try again with business name, website type, and sections."
        });
      } finally {
        jobs.delete(jobKey);
      }
    }
  });
}

function getMessageText(message) {
  const content = message.message;
  return (
    content.conversation ||
    content.extendedTextMessage?.text ||
    content.imageMessage?.caption ||
    content.videoMessage?.caption ||
    ""
  ).trim();
}

startBot().catch((error) => {
  if (error.code === "ERR_MODULE_NOT_FOUND") {
    console.error("Missing WhatsApp packages. Run: npm install");
    console.error("If npm is not installed, install Node.js LTS from https://nodejs.org/ first.");
  }
  logger.error("bot crashed", { error: error.message });
  process.exitCode = 1;
});
