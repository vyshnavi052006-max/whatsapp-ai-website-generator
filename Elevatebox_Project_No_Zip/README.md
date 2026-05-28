# WhatsApp AI Website Generator

End-to-end internship task implementation for ElevateBox. The app receives WhatsApp messages through Baileys QR login or Twilio Sandbox, extracts website requirements with an LLM or a deterministic fallback, generates a responsive static website, deploys it locally or to Netlify, and replies with a live URL.

## Tech Stack

- **Node.js 18+** with built-in HTTP server: small, reproducible, and no mandatory install step.
- **Baileys WhatsApp Web QR login**: no Twilio Console and no WhatsApp Business API approval.
- **Twilio WhatsApp Sandbox**: optional official webhook path.
- **Groq or Ollama**: free/open LLM options for structured extraction and content copy.
- **Static HTML/CSS/JS generator**: fast, SEO-friendly, and easy to deploy.
- **Netlify Deploy API** with local preview fallback.

## Quick Start

```bash
cp .env.example .env
npm test
npm start
```

On Windows, you can also run without npm scripts:

```bat
run-server.bat
```

Run WhatsApp bot without Twilio:

```bash
npm run whatsapp
```

Or:

```bat
run-whatsapp.bat
```

Scan the QR code from WhatsApp:

```text
WhatsApp -> Linked devices -> Link a device
```

If Baileys dependencies are not installed yet, run:

```bash
npm install
```

For a no-WhatsApp local demo, run:

```bat
run-demo.bat
```

Local test without WhatsApp:

```bash
curl -X POST http://localhost:3000/generate \
  -H "Content-Type: application/json" \
  -d "{\"message\":\"Build a modern restaurant website for Bella Italia with a menu and contact section\"}"
```

## WhatsApp Setup Without Twilio

1. Copy `.env.example` to `.env`.
2. Keep:

```env
WHATSAPP_PROVIDER=baileys
AI_PROVIDER=fallback
DEPLOY_PROVIDER=local
```

3. Start the website server:

```bash
npm start
```

4. Start the WhatsApp QR bot in another terminal:

```bash
npm run whatsapp
```

5. Scan the QR code from WhatsApp Linked Devices.

6. Optional but recommended for public demo URLs: expose the server with ngrok:

```bash
ngrok http 3000
```

Set `PUBLIC_BASE_URL` in `.env` to the ngrok URL and restart `npm start`.

## Optional Twilio Setup

Use this only if you want the Twilio Sandbox webhook flow:

1. Create a Twilio account and open the WhatsApp Sandbox.
2. Add `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_WHATSAPP_FROM` to `.env`.
3. Set the Twilio Sandbox incoming message webhook to:

```text
https://your-ngrok-url.ngrok-free.app/webhook
```

Send a message such as:

```text
I need a clean portfolio website for Anaya Rao, a wedding photographer. Use soft green colors and include gallery, packages, testimonials, and contact.
```

## AI Setup

The app works with `AI_PROVIDER=fallback` immediately. For stronger extraction:

```env
AI_PROVIDER=groq
GROQ_API_KEY=your_key
```

or:

```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

The fallback parser is intentionally kept so demos still work without paid APIs or local model setup.

## Deployment Setup

Default deployment is local preview under `generated-sites/`:

```env
DEPLOY_PROVIDER=local
PUBLIC_BASE_URL=https://your-ngrok-url.ngrok-free.app
```

For Netlify:

```env
DEPLOY_PROVIDER=netlify
NETLIFY_AUTH_TOKEN=your_netlify_token
NETLIFY_SITE_PREFIX=elevatebox-ai-site
```

The deployer creates a site and uploads a generated ZIP through Netlify's API. If Netlify fails, the webhook returns a friendly failure message and logs the error.

## API

`GET /health`

Returns service status.

`POST /generate`

JSON body:

```json
{
  "message": "Create a bakery website for Sweet Crumbs with menu, gallery, and contact"
}
```

`POST /webhook`

Twilio form webhook. Reads `Body`, `From`, and optional media fields, then sends a WhatsApp response.

## Project Structure

```text
src/
  ai/                  requirement extraction and generated copy
  cli/                 demo runner
  deployment/          local and Netlify deployment adapters
  generator/           static website generator
  whatsapp/            Twilio webhook and reply client
  utils/               config, logging, slugs, HTTP helpers
docs/
  ARCHITECTURE.md      design and data flow
  DEMO.md              demo script and video checklist
tests/
  *.test.js            focused unit tests
```

## Limitations

- Voice messages are detected and acknowledged, but transcription is left as a documented extension because it requires an extra speech-to-text provider.
- WhatsApp reliability depends on Twilio Sandbox limits during development.
- Netlify deployment requires a token. Without it, local preview mode still demonstrates the whole generation flow.

## Future Improvements

- Add Whisper transcription for voice notes.
- Add Redis/BullMQ queue for concurrent jobs.
- Support edit commands such as "make it blue" by storing prior site state.
- Add more templates per website category.
- Add a small dashboard for generated site history.
