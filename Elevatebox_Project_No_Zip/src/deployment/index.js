import { deployLocal } from "./localPreview.js";
import { deployNetlify } from "./netlify.js";

export async function deploySite(site, requirements, config) {
  if (config.deploy.provider.toLowerCase() === "netlify") {
    return deployNetlify(site, requirements, config);
  }
  return deployLocal(site, config);
}
