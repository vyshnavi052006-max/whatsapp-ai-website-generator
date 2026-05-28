import { createReadStream } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { slugify } from "../utils/slug.js";

export async function deployNetlify(site, requirements, config, fetchImpl = fetch) {
  if (!config.deploy.netlifyToken) throw new Error("NETLIFY_AUTH_TOKEN is required for Netlify deployment");
  const siteName = slugify(`${config.deploy.netlifySitePrefix}-${requirements.businessName}-${Date.now().toString(36)}`);
  const createResponse = await fetchImpl("https://api.netlify.com/api/v1/sites", {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.deploy.netlifyToken}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({ name: siteName })
  });
  if (!createResponse.ok) throw new Error(`Netlify site creation failed with ${createResponse.status}`);
  const created = await createResponse.json();
  const zipPath = await zipDirectory(site.siteDir);
  try {
    const deployResponse = await fetchImpl(`https://api.netlify.com/api/v1/sites/${created.id}/deploys`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.deploy.netlifyToken}`,
        "content-type": "application/zip"
      },
      body: createReadStream(zipPath),
      duplex: "half"
    });
    if (!deployResponse.ok) throw new Error(`Netlify deploy failed with ${deployResponse.status}`);
    const deployed = await deployResponse.json();
    return { provider: "netlify", url: deployed.ssl_url || deployed.deploy_ssl_url || created.ssl_url, status: deployed.state || "uploaded" };
  } finally {
    await rm(zipPath, { force: true });
  }
}

async function zipDirectory(directory) {
  const tempDir = await mkdtemp(join(tmpdir(), "site-zip-"));
  const zipPath = join(tempDir, "site.zip");
  const command = process.platform === "win32"
    ? ["powershell.exe", ["-NoProfile", "-Command", `Compress-Archive -Path '${directory}\\*' -DestinationPath '${zipPath}' -Force`]]
    : ["zip", ["-r", zipPath, "."]];
  if (process.platform === "win32") {
    await run(command[0], command[1]);
  } else {
    await run(command[0], command[1], directory);
  }
  await writeFile(join(tempDir, ".keep"), "");
  return zipPath;
}

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: "ignore" });
    child.on("error", reject);
    child.on("exit", (code) => code === 0 ? resolve() : reject(new Error(`${command} exited with ${code}`)));
  });
}
