const DEFAULT_SECTIONS = ["hero", "about", "services", "testimonials", "contact"];

export async function extractRequirements(message, config, fetchImpl = fetch) {
  const provider = config.ai.provider.toLowerCase();
  if (provider === "groq" && config.ai.groqApiKey) {
    return extractWithGroq(message, config, fetchImpl);
  }
  if (provider === "ollama") {
    try {
      return await extractWithOllama(message, config, fetchImpl);
    } catch {
      return fallbackExtract(message);
    }
  }
  return fallbackExtract(message);
}

async function extractWithGroq(message, config, fetchImpl) {
  const response = await fetchImpl("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.ai.groqApiKey}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: config.ai.groqModel,
      temperature: 0.2,
      messages: [
        { role: "system", content: systemPrompt() },
        { role: "user", content: message }
      ],
      response_format: { type: "json_object" }
    })
  });
  if (!response.ok) throw new Error(`Groq failed with ${response.status}`);
  const data = await response.json();
  return normalizeRequirements(JSON.parse(data.choices[0].message.content), message);
}

async function extractWithOllama(message, config, fetchImpl) {
  const response = await fetchImpl(`${config.ai.ollamaBaseUrl}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: config.ai.ollamaModel,
      stream: false,
      messages: [
        { role: "system", content: systemPrompt() },
        { role: "user", content: message }
      ]
    })
  });
  if (!response.ok) throw new Error(`Ollama failed with ${response.status}`);
  const data = await response.json();
  return normalizeRequirements(JSON.parse(data.message.content), message);
}

function systemPrompt() {
  return [
    "Extract website requirements as strict JSON.",
    "Return keys: type, businessName, sections, colorScheme, style, language, notes.",
    "Use concise strings. sections must be an array of lowercase section names.",
    "If missing, infer practical defaults. Do not include markdown."
  ].join(" ");
}

export function fallbackExtract(message) {
  const text = String(message || "").trim();
  const lower = text.toLowerCase();
  const type = inferType(lower);
  const sections = inferSections(lower, type);
  const businessName = inferBusinessName(text, type);
  return normalizeRequirements({
    type,
    businessName,
    sections,
    colorScheme: inferColor(lower, type),
    style: inferStyle(lower),
    language: inferLanguage(lower),
    notes: text
  }, message);
}

function inferType(lower) {
  if (/(restaurant|cafe|pizza|food|hotel)/.test(lower)) return "restaurant";
  if (/(portfolio|photographer|designer|developer|resume)/.test(lower)) return "portfolio";
  if (/(store|shop|bakery|ecommerce|product|boutique)/.test(lower)) return "store";
  if (/(clinic|doctor|dentist|health)/.test(lower)) return "clinic";
  if (/(salon|spa|beauty)/.test(lower)) return "salon";
  if (/(blog|newsletter|writer)/.test(lower)) return "blog";
  return "business";
}

function inferSections(lower, type) {
  const sections = new Set(["hero", "about"]);
  if (/(menu|restaurant|cafe|bakery)/.test(lower) || type === "restaurant") sections.add("menu");
  if (/(product|store|shop|ecommerce|bakery)/.test(lower) || type === "store") sections.add("products");
  if (/(gallery|photo|portfolio|work)/.test(lower) || type === "portfolio") sections.add("gallery");
  if (/(service|clinic|salon|agency)/.test(lower) || ["clinic", "salon", "business"].includes(type)) sections.add("services");
  if (/(testimonial|review)/.test(lower)) sections.add("testimonials");
  sections.add("contact");
  return [...sections];
}

function inferBusinessName(text, type) {
  const patterns = [
    /\bfor\s+([A-Z][A-Za-z0-9&' ]{2,40})/,
    /\bcalled\s+([A-Z][A-Za-z0-9&' ]{2,40})/,
    /\bnamed\s+([A-Z][A-Za-z0-9&' ]{2,40})/
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return cleanName(match[1]);
  }
  const defaults = {
    restaurant: "Bella Table",
    portfolio: "Creative Portfolio",
    store: "Bright Market",
    clinic: "CarePoint Clinic",
    salon: "Glow Studio",
    blog: "Fresh Notes",
    business: "New Venture"
  };
  return defaults[type] || "New Venture";
}

function cleanName(name) {
  return name.replace(/\b(with|and|include|including|make|use)\b.*$/i, "").trim();
}

function inferColor(lower, type) {
  const colors = ["blue", "green", "red", "yellow", "purple", "pink", "black", "white", "orange"];
  const found = colors.find((color) => lower.includes(color));
  if (found) return found;
  if (lower.includes("warm")) return "warm";
  if (lower.includes("minimal")) return "minimal";
  return ({ restaurant: "warm", portfolio: "gallery", store: "fresh", clinic: "calm", salon: "soft" })[type] || "modern";
}

function inferStyle(lower) {
  if (lower.includes("luxury")) return "luxury";
  if (lower.includes("minimal")) return "minimal";
  if (lower.includes("playful")) return "playful";
  if (lower.includes("modern")) return "modern";
  return "professional";
}

function inferLanguage(lower) {
  if (/\bhindi\b|हिंदी/.test(lower)) return "Hindi";
  if (/\btamil\b|தமிழ்/.test(lower)) return "Tamil";
  return "English";
}

export function normalizeRequirements(raw, originalMessage = "") {
  const type = String(raw.type || "business").toLowerCase();
  const sections = Array.isArray(raw.sections) && raw.sections.length ? raw.sections : DEFAULT_SECTIONS;
  return {
    type,
    businessName: String(raw.businessName || inferBusinessName(originalMessage, type)).trim(),
    sections: [...new Set(sections.map((s) => String(s).toLowerCase().replace(/[^a-z0-9-]/g, "")))],
    colorScheme: String(raw.colorScheme || "modern"),
    style: String(raw.style || "professional"),
    language: String(raw.language || "English"),
    notes: String(raw.notes || originalMessage || "")
  };
}
