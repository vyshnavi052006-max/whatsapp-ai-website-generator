# Architecture

## System Design

```mermaid
flowchart LR
  User["WhatsApp user"] --> Baileys["Baileys WhatsApp Web QR bot"]
  User --> Twilio["Optional Twilio Sandbox"]
  Twilio --> Webhook["/webhook"]
  Baileys --> AI["Requirement extraction"]
  Webhook --> AI
  AI --> Generator["Static site generator"]
  Generator --> Deploy["Local or Netlify deployer"]
  Deploy --> Reply["WhatsApp response"]
  Reply --> Twilio
  Twilio --> User
```

## Data Flow

1. Baileys receives WhatsApp messages after QR login. Optional Twilio posts incoming WhatsApp messages to `POST /webhook`.
2. The bot/webhook validates the body and sends an immediate acknowledgement.
3. `extractRequirements` converts natural language into structured JSON.
4. `generateWebsite` produces semantic static HTML, CSS, and JavaScript.
5. `deploySite` chooses Netlify or local preview based on environment config.
6. The Twilio client sends the generated URL and included sections back to the user.

## Key Choices

- **Baileys instead of WhatsApp Business API:** no approval or Twilio Console is needed for evaluation.
- **Twilio Sandbox kept optional:** reviewers can still test a webhook-based integration if they prefer.
- **Static generation:** static output is reliable, fast, accessible, SEO-friendly, and easy to deploy in under three minutes.
- **Provider adapters:** AI and deployment are behind small interfaces, so fallback/local demo mode and production-like mode share the same application path.
- **No mandatory runtime dependencies:** the main implementation uses Node built-ins to reduce setup friction for reviewers.

## Failure Modes

- Empty or unclear request: the bot asks for business type, name, and desired sections.
- AI provider unavailable: fallback extraction keeps the demo moving.
- Deployment failure: the error is logged and the WhatsApp response asks the user to retry.
- Duplicate business names: slugs include a short timestamp suffix.

## Voice Message Extension

Twilio includes media URLs for voice notes. A production extension would download the audio, run Whisper or another speech-to-text provider, then pass the transcript to the same generation pipeline.
