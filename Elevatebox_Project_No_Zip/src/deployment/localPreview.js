export async function deployLocal(site, config) {
  return {
    provider: "local",
    url: `${config.publicBaseUrl.replace(/\/$/, "")}/sites/${site.slug}/index.html`,
    status: "ready"
  };
}
