import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const projectRoot = resolve(import.meta.dirname, "..");

async function readJson(relativePath) {
  return JSON.parse(await readFile(resolve(projectRoot, relativePath), "utf8"));
}

function check(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function checkNpxLatest(server, label) {
  check(server?.command === "npx", `${label} must use npx`);
  check(
    Array.isArray(server.args) &&
      server.args.includes("@lukegskw/caldav-mcp@latest"),
    `${label} must launch @lukegskw/caldav-mcp@latest`,
  );
}

const [
  packageMetadata,
  serverMetadata,
  geminiMetadata,
  bundleManifest,
  claudePluginMetadata,
  claudeMarketplaceMetadata,
  claudeMcpConfig,
] = await Promise.all([
  readJson("package.json"),
  readJson("server.json"),
  readJson("gemini-extension.json"),
  readJson("manifest.json"),
  readJson(".claude-plugin/plugin.json"),
  readJson(".claude-plugin/marketplace.json"),
  readJson(".mcp.json"),
]);

const version = packageMetadata.version;
const repositoryUrl = "https://github.com/lukegskw/caldav-mcp";
check(
  typeof version === "string" &&
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/.test(
      version,
    ),
  "package.json must contain a semantic version",
);
check(
  packageMetadata.mcpName === "io.github.lukegskw/caldav-mcp" &&
    serverMetadata.name === packageMetadata.mcpName,
  "MCP Registry name must match package.json mcpName",
);
check(
  typeof serverMetadata.description === "string" &&
    serverMetadata.description.length > 0 &&
    serverMetadata.description.length <= 100,
  "MCP Registry server.json description must be 1 to 100 characters",
);
check(
  packageMetadata.repository?.url === `${repositoryUrl}.git`,
  "package.json repository URL is unexpected",
);

const claudeMarketplacePlugin = claudeMarketplaceMetadata.plugins?.find(
  (entry) => entry?.name === "caldav-mcp",
);

for (const [label, candidate] of [
  ["server.json", serverMetadata.version],
  ["gemini-extension.json", geminiMetadata.version],
  ["manifest.json", bundleManifest.version],
  [".claude-plugin/plugin.json", claudePluginMetadata.version],
  [".claude-plugin/marketplace.json", claudeMarketplacePlugin?.version],
]) {
  check(candidate === version, `${label} version must equal ${version}`);
}

const npmPackage = serverMetadata.packages?.find(
  (entry) => entry.registryType === "npm",
);
const ociPackage = serverMetadata.packages?.find(
  (entry) => entry.registryType === "oci",
);
check(npmPackage?.version === version, "MCP Registry npm version is stale");
check(
  ociPackage?.identifier === `ghcr.io/lukegskw/caldav-mcp:${version}`,
  "MCP Registry OCI tag is stale",
);

checkNpxLatest(
  geminiMetadata.mcpServers?.["icloud-calendar"],
  "Gemini extension",
);

check(
  geminiMetadata.settings?.some(
    (setting) => setting.envVar === "CALDAV_PASSWORD" && setting.sensitive,
  ),
  "Gemini password setting must be sensitive",
);
check(
  geminiMetadata.name === "caldav-mcp",
  "Gemini extension name is unexpected",
);

check(bundleManifest.name === "caldav-mcp", "MCP bundle name is unexpected");
check(
  bundleManifest.server?.type === "node" &&
    bundleManifest.server.entry_point === packageMetadata.bin?.["caldav-mcp"] &&
    bundleManifest.server.mcp_config?.args?.[0] ===
      `\${__dirname}/${bundleManifest.server.entry_point}`,
  "MCP bundle must launch the package bin entry point",
);
check(
  bundleManifest.compatibility?.runtimes?.node ===
    packageMetadata.engines?.node,
  "MCP bundle Node.js runtime must match package.json engines.node",
);
check(
  bundleManifest.user_config?.password?.sensitive === true &&
    bundleManifest.server.mcp_config.env?.CALDAV_PASSWORD ===
      "${user_config.password}",
  "MCP bundle password setting must be sensitive",
);

check(
  claudePluginMetadata.name === "caldav-mcp",
  "Claude plugin name is unexpected",
);
check(
  claudePluginMetadata.userConfig?.password?.sensitive === true,
  "Claude plugin password setting must be sensitive",
);
check(
  claudeMarketplaceMetadata.name === "caldav-mcp" &&
    claudeMarketplacePlugin?.source === "./",
  "Claude marketplace metadata must reference the root plugin",
);
checkNpxLatest(
  claudeMcpConfig.mcpServers?.["icloud-calendar"],
  "Claude plugin .mcp.json",
);
check(
  claudeMcpConfig.mcpServers?.["icloud-calendar"]?.env?.CALDAV_PASSWORD ===
    "${user_config.password}",
  "Claude plugin .mcp.json must reference user_config.password",
);
process.stdout.write(
  `Distribution metadata is consistent at version ${version}\n`,
);
