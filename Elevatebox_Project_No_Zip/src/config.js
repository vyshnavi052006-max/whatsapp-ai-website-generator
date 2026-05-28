import { resolve } from "node:path";

export function readConfig(env = process.env) {
  return {
    port: Number(env.PORT || 3000),
    publicBaseUrl: env.PUBLIC_BASE_URL || `http://localhost:${env.PORT || 3000}`,
    outputDir: resolve(env.OUTPUT_DIR || "generated-sites"),
    ai: {
      provider: env.AI_PROVIDER || "fallback",
      groqApiKey: env.GROQ_API_KEY || "",
      groqModel: env.GROQ_MODEL || "llama-3.1-8b-instant",
      ollamaBaseUrl: env.OLLAMA_BASE_URL || "http://localhost:11434",
      ollamaModel: env.OLLAMA_MODEL || "llama3.2"
    },
    deploy: {
      provider: env.DEPLOY_PROVIDER || "local",
      netlifyToken: env.NETLIFY_AUTH_TOKEN || "",
      netlifySitePrefix: env.NETLIFY_SITE_PREFIX || "elevatebox-ai-site"
    },
    twilio: {
      accountSid: env.TWILIO_ACCOUNT_SID || "",
      authToken: env.TWILIO_AUTH_TOKEN || "",
      whatsappFrom: env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886"
    }
  };
}
