import { extractRequirements } from "./ai/extractRequirements.js";
import { generateWebsite } from "./generator/siteGenerator.js";
import { deploySite } from "./deployment/index.js";

export async function buildAndDeploy(message, config, logger) {
  const started = Date.now();
  const requirements = await extractRequirements(message, config);
  logger?.info("requirements extracted", { requirements });
  const site = await generateWebsite(requirements, config);
  logger?.info("website generated", { siteDir: site.siteDir });
  const deployment = await deploySite(site, requirements, config);
  logger?.info("deployment complete", { url: deployment.url });
  return {
    requirements,
    site,
    deployment,
    durationMs: Date.now() - started
  };
}

export function formatSuccessMessage(result) {
  const sections = result.requirements.sections.map((section) => `- ${section}`).join("\n");
  return `✅ Website generated for ${result.requirements.businessName}!\n\n🔗 Live URL: ${result.deployment.url}\n\nIncludes:\n${sections}\n\nNeed changes? Reply with what you want updated.`;
}
