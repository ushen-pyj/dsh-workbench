// Auto-generated from plugins/wsl-bridge/src/host/ — run `pnpm build` after editing src/.

// plugins/wsl-bridge/src/host/index.js
import { randomBytes as randomBytes2 } from "node:crypto";

// shared/wsl.js
import { readFileSync } from "node:fs";
var DEFAULT_HIDDEN_WSL_DISTROS = [
  "docker-desktop",
  "docker-desktop-data",
  "rancher-desktop",
  "rancher-desktop-data"
];
var HIDDEN_WSL_DISTROS = new Set(DEFAULT_HIDDEN_WSL_DISTROS);
function detectCurrentWslDistro() {
  if (process.platform !== "linux") return null;
  if (typeof process.env.DSH_WORKBENCH_WSL_DISTRO === "string" && process.env.DSH_WORKBENCH_WSL_DISTRO.trim() !== "") {
    return process.env.DSH_WORKBENCH_WSL_DISTRO.trim();
  }
  if (typeof process.env.WSL_DISTRO_NAME === "string" && process.env.WSL_DISTRO_NAME.trim() !== "") {
    return process.env.WSL_DISTRO_NAME.trim();
  }
  try {
    const version = readFileSync("/proc/version", "utf8");
    if (/microsoft|wsl/i.test(version)) return "WSL";
  } catch {
  }
  return null;
}
function wslDistroSlug(distro) {
  return String(distro ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "wsl";
}
function decodeWslBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) return "";
  let nulCount = 0;
  const sampleLen = Math.min(buf.length, 256);
  for (let i = 0; i < sampleLen; i += 1) {
    if (buf[i] === 0) nulCount += 1;
  }
  const text = nulCount > sampleLen / 6 ? buf.toString("utf16le") : buf.toString("utf8");
  return text.replace(/^\uFEFF/, "").replace(/\u0000/g, "");
}
function parseWslUncPath(rawPath) {
  if (typeof rawPath !== "string" || rawPath.trim() === "") return null;
  const normalized = rawPath.replace(/\//g, "\\");
  const match = /^\\\\wsl(?:\.localhost|\$)\\([^\\]+)(?:\\(.*))?$/i.exec(normalized);
  if (match === null) return null;
  const distro = match[1];
  const rest = (match[2] ?? "").replace(/\\+/g, "/").replace(/^\/+|\/+$/g, "");
  return { distro, linuxPath: rest === "" ? "/" : `/${rest}` };
}
function toWslUncPath(distro, linuxPath) {
  const clean = String(linuxPath ?? "/").replace(/\\/g, "/").replace(/\/+/g, "/");
  const trimmed = clean.replace(/^\/+|\/+$/g, "");
  if (trimmed === "") return `\\\\wsl.localhost\\${distro}\\`;
  return `\\\\wsl.localhost\\${distro}\\${trimmed.split("/").join("\\")}`;
}
function toWslMountPath(winPath) {
  const normalized = String(winPath ?? "").replace(/\\/g, "/");
  const match = /^([A-Za-z]):\/(.*)$/.exec(normalized);
  if (match === null) return null;
  return `/mnt/${match[1].toLowerCase()}/${match[2]}`;
}
function cleanOutput(text) {
  return String(text ?? "").replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}
function readJson(path) {
  try {
    const raw = readFileSync(path, "utf8");
    return JSON.parse(raw.charCodeAt(0) === 65279 ? raw.slice(1) : raw);
  } catch {
    return void 0;
  }
}
function buildCleanWslPathSh(extraBins) {
  return `
_clean=""
IFS=':'
for _p in $PATH; do
  case "$_p" in
    /mnt/[a-zA-Z]/*|/mnt/[a-zA-Z]) continue ;;
    "") continue ;;
    *) _clean="\${_clean:+$_clean:}$_p" ;;
  esac
done
unset IFS
_extra="${extraBins.join(":")}"
[ -d "$HOME/.local/share/codex/desktop-cli/public/current" ] && _extra="$_extra:$HOME/.local/share/codex/desktop-cli/public/current"
for _codex_rt in $(ls -1dt "$HOME"/.local/share/codex/desktop-cli/public/runtime-* "$HOME"/.local/share/codex/runtime-* 2>/dev/null); do
  [ -d "$_codex_rt" ] && _extra="$_extra:$_codex_rt"
done
for _nvm in $(ls -1dt "$HOME"/.nvm/versions/node/*/bin "$HOME"/.fnm/node-versions/*/installation/bin 2>/dev/null); do
  [ -d "$_nvm" ] && _extra="$_extra:$_nvm"
done
export PATH="$_extra:/usr/local/bin:/usr/bin:/bin:/snap/bin\${_clean:+:$_clean}"
`;
}
var WSL_CLEAN_PATH_SH = buildCleanWslPathSh([
  "$HOME/.local/bin",
  "$HOME/.npm-global/bin",
  "$HOME/.local/share/pnpm",
  "$HOME/.pnpm-global/bin",
  "$HOME/.bun/bin",
  "$HOME/.volta/bin",
  "$HOME/.cargo/bin",
  "$HOME/.grok/bin",
  "$HOME/.gemini/bin",
  "$HOME/.claude/local",
  "$HOME/.claude/bin",
  "$HOME/.opencode/bin",
  "$HOME/.asdf/shims",
  "$HOME/.local/share/mise/shims",
  "$HOME/.pyenv/shims",
  "$HOME/bin"
]);
var LINUX_CLEAN_PATH_SH = buildCleanWslPathSh([
  "$HOME/.dsh-wsl/node/bin",
  "$HOME/.dsh-wsl/runtime/node_modules/.bin",
  "$HOME/.local/bin",
  "$HOME/.volta/bin",
  "$HOME/.bun/bin",
  "$HOME/.npm-global/bin",
  "$HOME/.local/share/pnpm",
  "$HOME/.pnpm-global/bin",
  "$HOME/.cargo/bin",
  "$HOME/.gemini/bin",
  "$HOME/.claude/local",
  "$HOME/.claude/bin",
  "$HOME/.cursor/bin",
  "$HOME/.grok/bin",
  "$HOME/.opencode/bin",
  "$HOME/.asdf/shims",
  "$HOME/.local/share/mise/shims",
  "$HOME/.pyenv/shims",
  "$HOME/bin"
]);

// plugins/wsl-bridge/src/host/host-manager.js
import { spawn as spawn2 } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join as join3 } from "node:path";

// shared/dsh-version.js
import { readFileSync as fsReadFileSync, realpathSync as fsRealpathSync } from "node:fs";
import { dirname, join } from "node:path";
var DEFAULT_DSH_VERSION = "auto";
var LEGACY_DEFAULT_DSH_VERSIONS = /* @__PURE__ */ new Set(["0.2.2-rc.5"]);
var EXACT_SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;
var DSH_HOST_PACKAGE_NAMES = /* @__PURE__ */ new Set([
  "@deepseek-ai/dsh",
  "@deepseek-ai/dsh-desktop-host",
  "@deepseek-ai/dsh-desktop-runtime"
]);
function normalizeDshVersion(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const withoutV = /^v\d+\.\d+\.\d+/i.test(trimmed) ? trimmed.slice(1) : trimmed;
  return withoutV;
}
function isExactDshVersion(value) {
  const normalized = normalizeDshVersion(value);
  return normalized !== null && EXACT_SEMVER_RE.test(normalized);
}
function readJsonSafe(filePath, readFileSync2) {
  try {
    return JSON.parse(readFileSync2(filePath, "utf8"));
  } catch {
    return null;
  }
}
function versionFromPackageDir(dir, readFileSync2) {
  const dshPkg = readJsonSafe(join(dir, "node_modules", "@deepseek-ai", "dsh", "package.json"), readFileSync2);
  if (dshPkg?.name === "@deepseek-ai/dsh" && isExactDshVersion(dshPkg.version)) {
    return normalizeDshVersion(dshPkg.version);
  }
  const pkg = readJsonSafe(join(dir, "package.json"), readFileSync2);
  if (pkg !== null && typeof pkg === "object") {
    const depVer = pkg.dependencies?.["@deepseek-ai/dsh"];
    if (isExactDshVersion(depVer)) return normalizeDshVersion(depVer);
    if (DSH_HOST_PACKAGE_NAMES.has(pkg.name) && isExactDshVersion(pkg.version)) {
      return normalizeDshVersion(pkg.version);
    }
  }
  const desktopRuntime = readJsonSafe(join(dir, "desktop-runtime.json"), readFileSync2);
  if (isExactDshVersion(desktopRuntime?.release?.version)) {
    return normalizeDshVersion(desktopRuntime.release.version);
  }
  return null;
}
function detectHostDshVersion({
  argv = process.argv,
  env = process.env,
  readFileSync: readFileSync2 = fsReadFileSync,
  realpathSync: realpathSync2 = fsRealpathSync
} = {}) {
  if (isExactDshVersion(env?.DSH_VERSION)) {
    return normalizeDshVersion(env.DSH_VERSION);
  }
  const runtimeDir = typeof argv?.[2] === "string" && argv[2].trim() !== "" ? argv[2].trim() : null;
  if (runtimeDir !== null && !runtimeDir.startsWith("-")) {
    const found = versionFromPackageDir(runtimeDir, readFileSync2);
    if (found !== null) return found;
  }
  const entryCandidates = [];
  const entry = typeof argv?.[1] === "string" && argv[1].trim() !== "" ? argv[1].trim() : null;
  if (entry !== null) {
    entryCandidates.push(entry);
    try {
      const real = realpathSync2(entry);
      if (real && real !== entry) entryCandidates.push(real);
    } catch {
    }
  }
  const visited = /* @__PURE__ */ new Set();
  for (const candidate of entryCandidates) {
    let dir = dirname(candidate);
    for (let depth = 0; depth < 8 && dir && !visited.has(dir); depth += 1) {
      visited.add(dir);
      const found = versionFromPackageDir(dir, readFileSync2);
      if (found !== null) return found;
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return null;
}
function resolveTargetDshVersion({
  cfgDshVersion = null,
  stateDshVersion = null,
  hostDshVersion = null,
  fallback = "latest"
} = {}) {
  const cfgNorm = normalizeDshVersion(cfgDshVersion);
  if (cfgNorm !== null && cfgNorm.toLowerCase() !== DEFAULT_DSH_VERSION) {
    return cfgNorm;
  }
  const stateNorm = normalizeDshVersion(stateDshVersion);
  if (stateNorm !== null && stateNorm.toLowerCase() !== DEFAULT_DSH_VERSION && !LEGACY_DEFAULT_DSH_VERSIONS.has(stateNorm)) {
    return stateNorm;
  }
  const hostNorm = normalizeDshVersion(hostDshVersion);
  if (hostNorm !== null) return hostNorm;
  return fallback;
}
function needsDshVersionSync({ installedVersion, targetVersion, syncEnabled = true } = {}) {
  if (!syncEnabled) return false;
  const target = normalizeDshVersion(targetVersion);
  if (target === null || !isExactDshVersion(target)) return false;
  const installed = normalizeDshVersion(installedVersion);
  if (installed === null) return true;
  return installed !== target;
}

// plugins/wsl-bridge/src/host/settings-sync.js
var EXCLUDED_SETTINGS_NAMESPACES = /* @__PURE__ */ new Set([
  "bash-local",
  "pwsh-local",
  "tool-bash",
  "tool-pwsh",
  "mcp-manager",
  "web-server",
  "remote-access",
  "http",
  "connection"
]);
var WSL_CLI_ROUTE_RE = /^dsh-workbench-wsl-([a-z0-9-]+)-([a-z0-9-]+)$/;
function isPlainObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function isExcludedSettingsNamespace(ns) {
  if (typeof ns !== "string" || ns === "") return true;
  if (EXCLUDED_SETTINGS_NAMESPACES.has(ns)) return true;
  if (ns.startsWith("dsh-workbench-")) return true;
  return false;
}
function mapProviderRouteForDistro(provider, distro) {
  if (typeof provider !== "string" || provider === "") return provider;
  const match = WSL_CLI_ROUTE_RE.exec(provider);
  if (match === null) return provider;
  const [, routeSlug, vendorId] = match;
  const targetSlug = wslDistroSlug(distro);
  if (targetSlug !== "" && routeSlug === targetSlug) {
    return `dsh-workbench-${vendorId}`;
  }
  return null;
}
function rewriteModelProviderFields(value, distro) {
  if (Array.isArray(value)) {
    return value.map((item) => rewriteModelProviderFields(item, distro));
  }
  if (!isPlainObject(value)) return value;
  const out = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === "provider" && typeof child === "string") {
      const mapped = mapProviderRouteForDistro(child, distro);
      if (mapped === null) return null;
      out[key] = mapped;
    } else if (isPlainObject(child) || Array.isArray(child)) {
      const next = rewriteModelProviderFields(child, distro);
      if (next !== null) out[key] = next;
    } else {
      out[key] = child;
    }
  }
  return out;
}
function normalizeSectionForDistro(ns, userSection, distro) {
  if (!isPlainObject(userSection)) return null;
  if (ns === "agent-default-model" || ns === "tool-subagent" || ns === "tool-subagent-fork") {
    const rewritten = rewriteModelProviderFields(userSection, distro);
    return isPlainObject(rewritten) ? rewritten : null;
  }
  return structuredClone(userSection);
}
function collectWindowsSettingsPayload(ctx, distro) {
  let settingsSvc;
  try {
    settingsSvc = ctx?.get?.("settings");
  } catch {
    settingsSvc = void 0;
  }
  if (settingsSvc === void 0 || typeof settingsSvc.describe !== "function") {
    return { available: false, sections: {} };
  }
  let descriptors;
  try {
    descriptors = settingsSvc.describe({ redactSecrets: false });
  } catch {
    return { available: false, sections: {} };
  }
  if (!Array.isArray(descriptors)) {
    return { available: false, sections: {} };
  }
  const sections = {};
  for (const desc of descriptors) {
    const ns = desc?.ns;
    if (isExcludedSettingsNamespace(ns)) continue;
    const rawUser = isPlainObject(desc?.user) ? desc.user : {};
    const normalized = normalizeSectionForDistro(ns, rawUser, distro);
    if (normalized !== null) {
      sections[ns] = normalized;
    }
  }
  return { available: true, sections };
}
function projectSectionBySchema(schema, value) {
  if (schema === null || typeof schema !== "object") return value;
  if (schema.type === "object" && isPlainObject(value)) {
    const dict = isPlainObject(schema.dict) ? schema.dict : {};
    const out = {};
    for (const [key, childSchema] of Object.entries(dict)) {
      if (Object.hasOwn(value, key) && value[key] !== void 0) {
        out[key] = projectSectionBySchema(childSchema, value[key]);
      }
    }
    return out;
  }
  return value;
}
function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  if (isPlainObject(value)) {
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
async function applyGuestSettingsSync(ctx, sections) {
  if (!isPlainObject(sections)) {
    return { ok: false, error: "sections must be an object", applied: [], skipped: [], errors: [] };
  }
  let settingsSvc;
  try {
    settingsSvc = ctx?.get?.("settings");
  } catch {
    settingsSvc = void 0;
  }
  if (settingsSvc === void 0 || typeof settingsSvc.describe !== "function" || typeof settingsSvc.replace !== "function") {
    return { ok: false, error: "settings service unavailable", applied: [], skipped: [], errors: [] };
  }
  const descriptors = settingsSvc.describe({ redactSecrets: false });
  const guestByNs = /* @__PURE__ */ new Map();
  if (Array.isArray(descriptors)) {
    for (const desc of descriptors) {
      if (typeof desc?.ns === "string") guestByNs.set(desc.ns, desc);
    }
  }
  const applied = [];
  const skipped = [];
  const errors = [];
  for (const [ns, incoming] of Object.entries(sections)) {
    if (isExcludedSettingsNamespace(ns) || !isPlainObject(incoming)) {
      skipped.push(ns);
      continue;
    }
    const guestDesc = guestByNs.get(ns);
    if (guestDesc === void 0) {
      skipped.push(ns);
      continue;
    }
    const projected = projectSectionBySchema(guestDesc.schema, incoming);
    const currentUser = isPlainObject(guestDesc.user) ? guestDesc.user : {};
    if (ns === "ui-settings-general" && projected.welcomeNoticeVersion === void 0 && typeof currentUser.welcomeNoticeVersion === "string" && currentUser.welcomeNoticeVersion !== "") {
      projected.welcomeNoticeVersion = currentUser.welcomeNoticeVersion;
    }
    if (canonicalJson(projected) === canonicalJson(currentUser)) {
      skipped.push(ns);
      continue;
    }
    try {
      await settingsSvc.replace(ns, projected);
      applied.push(ns);
    } catch (error) {
      errors.push({ ns, message: error instanceof Error ? error.message : String(error) });
    }
  }
  return { ok: true, applied, skipped, errors };
}

// plugins/wsl-bridge/src/host/state.js
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname as dirname2, join as join2, resolve } from "node:path";
import { fileURLToPath } from "node:url";
var ROUTE_PATH = "/plugin/dsh-workbench/wsl-bridge";
var GUEST_PROXY_PREFIX = `${ROUTE_PATH}/guest`;
var DSH_HOME = process.env.DSH_HOME ?? join2(homedir(), ".dsh");
var STATE_FILE = join2(DSH_HOME, "dsh-workbench", "wsl-bridge.json");
function buildGuestProxyPath(distro) {
  return `${GUEST_PROXY_PREFIX}/${encodeURIComponent(String(distro ?? ""))}/`;
}
var PLUGIN_DIR = dirname2(fileURLToPath(import.meta.url));
var PLUGINS_ROOT = resolve(PLUGIN_DIR, "..");
var CLI_BRIDGE_DIR = join2(PLUGINS_ROOT, "cli-bridge");
var DEFAULT_HIDDEN_DISTROS = DEFAULT_HIDDEN_WSL_DISTROS;
var DEFAULT_PORT_BASE = 17820;
var DEFAULT_NODE_VERSION = "24.23.0";
var MAX_LOG_LINES = 240;
var DISTRO_COLOR_HINTS = [
  [/ubuntu/i, "#E95420"],
  [/debian/i, "#D70A53"],
  [/arch|manjaro|endeavour/i, "#1793D1"],
  [/fedora|rhel|centos|rocky|alma/i, "#3C6EB4"],
  [/suse|opensuse/i, "#73BA25"],
  [/alpine/i, "#0D597F"],
  [/kali/i, "#268BEE"],
  [/claude/i, "#D97757"],
  [/nixos/i, "#5277C3"]
];
var FALLBACK_PALETTE = ["#10B981", "#14B8A6", "#0EA5E9", "#8B5CF6", "#F59E0B", "#EC4899"];
function defaultColorForDistro(name) {
  const clean = String(name ?? "").trim();
  for (const [pattern, color] of DISTRO_COLOR_HINTS) {
    if (pattern.test(clean)) return color;
  }
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash << 5) - hash + clean.charCodeAt(i) | 0;
  }
  return FALLBACK_PALETTE[Math.abs(hash) % FALLBACK_PALETTE.length];
}
function normalizeHexColor(value, fallback = "#10B981") {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed) || /^#[0-9a-fA-F]{3}$/.test(trimmed)) return trimmed;
  return fallback;
}
function resolveColor(state, distroName) {
  if (state.iconColorMode === "unified") return normalizeHexColor(state.iconColor, "#10B981");
  const custom = state.distroColors?.[distroName];
  if (typeof custom === "string" && custom.trim() !== "") {
    return normalizeHexColor(custom, defaultColorForDistro(distroName));
  }
  return defaultColorForDistro(distroName);
}
function workspaceTitleFromPath(linuxPath) {
  const normalized = String(linuxPath ?? "").replace(/\/+$/, "");
  if (normalized === "" || normalized === "/") return "/";
  const idx = normalized.lastIndexOf("/");
  return idx >= 0 ? normalized.slice(idx + 1) : normalized;
}
function normalizeLinuxPath(rawPath) {
  const raw = String(rawPath ?? "").trim().replace(/\\/g, "/");
  if (raw === "" || raw === "/") return "/";
  return raw.replace(/\/+$/, "") || "/";
}
function normalizeCachedSession(raw) {
  if (raw === null || typeof raw !== "object") return null;
  const sessionId = typeof raw.sessionId === "string" && raw.sessionId.trim() !== "" ? raw.sessionId.trim() : null;
  if (sessionId === null) return null;
  return {
    sessionId,
    title: typeof raw.title === "string" ? raw.title : "",
    blank: raw.blank === true,
    running: raw.running === true,
    updatedAt: typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : null
  };
}
function normalizeCachedWorkspace(raw) {
  if (raw === null || typeof raw !== "object") return null;
  const path = typeof raw.path === "string" && raw.path.trim() !== "" ? normalizeLinuxPath(raw.path) : null;
  if (path === null) return null;
  const workspaceId = typeof raw.workspaceId === "string" && raw.workspaceId.trim() !== "" ? raw.workspaceId.trim() : null;
  const title = typeof raw.title === "string" && raw.title.trim() !== "" ? raw.title.trim() : workspaceTitleFromPath(path);
  const sessions = Array.isArray(raw.sessions) ? raw.sessions.map(normalizeCachedSession).filter(Boolean).slice(0, 60) : [];
  return {
    workspaceId,
    path,
    title,
    sessions,
    updatedAt: typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now()
  };
}
function normalizeWslWorkspacesMap(rawMap, legacyWorkspaces) {
  const result = {};
  const addEntry = (distro, entry) => {
    const cleanDistro = typeof distro === "string" ? distro.trim() : "";
    if (cleanDistro === "") return;
    const normalized = normalizeCachedWorkspace(entry);
    if (normalized === null) return;
    const list = result[cleanDistro] ?? (result[cleanDistro] = []);
    const existingIdx = list.findIndex(
      (item) => normalized.workspaceId !== null && item.workspaceId === normalized.workspaceId || item.path === normalized.path
    );
    if (existingIdx >= 0) {
      const prev = list[existingIdx];
      list[existingIdx] = {
        ...prev,
        ...normalized,
        workspaceId: normalized.workspaceId ?? prev.workspaceId,
        sessions: normalized.sessions.length > 0 ? normalized.sessions : prev.sessions
      };
    } else {
      list.push(normalized);
    }
  };
  if (rawMap !== null && typeof rawMap === "object") {
    for (const [distro, entries] of Object.entries(rawMap)) {
      if (!Array.isArray(entries)) continue;
      for (const entry of entries) addEntry(distro, entry);
    }
  }
  if (legacyWorkspaces !== null && typeof legacyWorkspaces === "object") {
    for (const item of Object.values(legacyWorkspaces)) {
      if (item !== null && typeof item === "object" && typeof item.distro === "string" && typeof item.linuxPath === "string") {
        addEntry(item.distro, { path: item.linuxPath, title: workspaceTitleFromPath(item.linuxPath) });
      }
    }
  }
  return result;
}
function defaultState(cfg) {
  return {
    iconColorMode: "per-distro",
    // 'unified' | 'per-distro'
    iconColor: "#10B981",
    distroColors: {},
    showDistroBadge: true,
    defaultPickerTab: "remember",
    // 'remember' | 'wsl' | 'windows'
    lastPickerTab: "wsl",
    lastDistro: null,
    lastPathByDistro: {},
    hiddenDistros: Array.isArray(cfg?.hiddenDistros) ? cfg.hiddenDistros : [...DEFAULT_HIDDEN_DISTROS],
    syncCliBridge: cfg?.syncCliBridge !== false,
    syncCredentials: cfg?.syncCredentials !== false,
    syncDshSettings: cfg?.syncDshSettings !== false,
    syncDshVersion: cfg?.syncDshVersion !== false,
    idleSleepMinutes: Number.isFinite(Number(cfg?.idleSleepMinutes)) && Number(cfg.idleSleepMinutes) >= 0 ? Math.round(Number(cfg.idleSleepMinutes)) : 0,
    dshVersion: typeof cfg?.dshVersion === "string" && cfg.dshVersion.trim() !== "" ? cfg.dshVersion.trim() : DEFAULT_DSH_VERSION,
    nodeVersion: typeof cfg?.nodeVersion === "string" && cfg.nodeVersion.trim() !== "" ? cfg.nodeVersion.trim() : DEFAULT_NODE_VERSION,
    portByDistro: {},
    wslWorkspaces: {},
    // distro -> [{ workspaceId, path, title, sessions, updatedAt }]
    workspaces: {}
    // legacy map kept empty for clean migration
  };
}
function readState(cfg) {
  const base = defaultState(cfg);
  const raw = readJson(STATE_FILE);
  if (raw === null || typeof raw !== "object") return base;
  const idleRaw = Number(raw.idleSleepMinutes);
  const wslWorkspaces = normalizeWslWorkspacesMap(raw.wslWorkspaces, raw.workspaces);
  const rawDshVersion = typeof raw.dshVersion === "string" ? raw.dshVersion.trim() : "";
  const hasExplicitCfgVersion = typeof cfg?.dshVersion === "string" && cfg.dshVersion.trim() !== "";
  const dshVersion = hasExplicitCfgVersion ? base.dshVersion : rawDshVersion !== "" && !LEGACY_DEFAULT_DSH_VERSIONS.has(rawDshVersion) ? rawDshVersion : base.dshVersion;
  return {
    ...base,
    iconColorMode: raw.iconColorMode === "unified" ? "unified" : "per-distro",
    iconColor: normalizeHexColor(raw.iconColor, base.iconColor),
    distroColors: raw.distroColors !== null && typeof raw.distroColors === "object" ? { ...raw.distroColors } : {},
    showDistroBadge: typeof raw.showDistroBadge === "boolean" ? raw.showDistroBadge : base.showDistroBadge,
    defaultPickerTab: ["remember", "wsl", "windows"].includes(raw.defaultPickerTab) ? raw.defaultPickerTab : base.defaultPickerTab,
    lastPickerTab: raw.lastPickerTab === "windows" ? "windows" : "wsl",
    lastDistro: typeof raw.lastDistro === "string" && raw.lastDistro !== "" ? raw.lastDistro : null,
    lastPathByDistro: raw.lastPathByDistro !== null && typeof raw.lastPathByDistro === "object" ? { ...raw.lastPathByDistro } : {},
    hiddenDistros: Array.isArray(raw.hiddenDistros) ? raw.hiddenDistros.filter((d) => typeof d === "string" && d.trim() !== "") : base.hiddenDistros,
    syncCliBridge: typeof raw.syncCliBridge === "boolean" ? raw.syncCliBridge : base.syncCliBridge,
    syncCredentials: typeof raw.syncCredentials === "boolean" ? raw.syncCredentials : base.syncCredentials,
    syncDshSettings: typeof raw.syncDshSettings === "boolean" ? raw.syncDshSettings : base.syncDshSettings,
    syncDshVersion: typeof raw.syncDshVersion === "boolean" ? raw.syncDshVersion : base.syncDshVersion,
    idleSleepMinutes: Number.isFinite(idleRaw) && idleRaw >= 0 && idleRaw <= 1440 ? Math.round(idleRaw) : base.idleSleepMinutes,
    dshVersion,
    nodeVersion: typeof raw.nodeVersion === "string" && raw.nodeVersion.trim() !== "" ? raw.nodeVersion.trim() : base.nodeVersion,
    portByDistro: raw.portByDistro !== null && typeof raw.portByDistro === "object" ? { ...raw.portByDistro } : {},
    wslWorkspaces,
    workspaces: {}
  };
}
function writeState(state) {
  try {
    mkdirSync(dirname2(STATE_FILE), { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

// plugins/wsl-bridge/src/host/wsl-exec.js
import { spawn } from "node:child_process";
import http from "node:http";
import net from "node:net";
function nodeSupportsDsh(text) {
  const match = /^v?(\d+)(?:\.(\d+))?/.exec(String(text ?? ""));
  if (match === null) return false;
  const major = Number(match[1]);
  const minor = Number(match[2] ?? 0);
  return major > 24 || major === 24 && minor >= 9;
}
function runWsl(args, { timeoutMs = 15e3, stdinText } = {}) {
  const cleanArgs = args.map((arg) => typeof arg === "string" ? arg.replace(/\r\n/g, "\n").replace(/\r/g, "\n") : arg);
  return new Promise((resolveWait) => {
    const stdoutChunks = [];
    const stderrChunks = [];
    let child;
    try {
      child = spawn("wsl.exe", cleanArgs, {
        stdio: [stdinText === void 0 ? "ignore" : "pipe", "pipe", "pipe"],
        windowsHide: true,
        env: { ...process.env, WSL_UTF8: "1" }
      });
    } catch (error) {
      resolveWait({ ok: false, code: -1, out: "", err: error instanceof Error ? error.message : String(error) });
      return;
    }
    if (stdinText !== void 0 && child.stdin !== null) {
      child.stdin.on("error", () => {
      });
      child.stdin.end(String(stdinText).replace(/\r\n/g, "\n").replace(/\r/g, "\n"), "utf8");
    }
    let settled = false;
    const timer = timeoutMs > 0 ? setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        child.kill();
      } catch {
      }
      resolveWait({
        ok: false,
        code: -2,
        out: cleanOutput(decodeWslBuffer(Buffer.concat(stdoutChunks))),
        err: `Timed out after ${Math.round(timeoutMs / 1e3)}s`
      });
    }, timeoutMs) : void 0;
    if (timer !== void 0 && typeof timer.unref === "function") timer.unref();
    child.stdout.on("data", (chunk) => stdoutChunks.push(chunk));
    child.stderr.on("data", (chunk) => stderrChunks.push(chunk));
    child.on("error", (error) => {
      if (settled) return;
      settled = true;
      if (timer !== void 0) clearTimeout(timer);
      resolveWait({ ok: false, code: -1, out: "", err: error.message });
    });
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      if (timer !== void 0) clearTimeout(timer);
      resolveWait({
        ok: code === 0,
        code: code ?? -1,
        out: cleanOutput(decodeWslBuffer(Buffer.concat(stdoutChunks))),
        err: cleanOutput(decodeWslBuffer(Buffer.concat(stderrChunks)))
      });
    });
  });
}
function parseDistroList(text) {
  const rows = [];
  const lines = cleanOutput(text).split("\n");
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed === "") continue;
    const match = /^(\*)?\s*(.+?)\s{2,}(\S+)\s+(\d+)\s*$/.exec(trimmed);
    if (match === null) continue;
    const isDefault = match[1] === "*";
    const name = match[2].trim();
    const state = match[3].trim();
    const version = Number(match[4]);
    if (name === "" || !Number.isFinite(version)) continue;
    rows.push({
      name,
      state,
      running: /^running$/i.test(state),
      version,
      isDefault
    });
  }
  return rows;
}
function findFreePort(preferred) {
  const tryPort = (port) => new Promise((resolvePort) => {
    const server = net.createServer();
    server.unref();
    server.on("error", () => resolvePort(null));
    server.listen(port, "127.0.0.1", () => {
      const addr = server.address();
      const bound = typeof addr === "object" && addr !== null ? addr.port : null;
      server.close(() => resolvePort(bound));
    });
  });
  return (async () => {
    if (Number.isInteger(preferred) && preferred >= 1024 && preferred <= 65535) {
      const exact = await tryPort(preferred);
      if (exact !== null) return exact;
    }
    const ephemeral = await tryPort(0);
    if (ephemeral !== null) return ephemeral;
    throw new Error("Could not allocate a free loopback port.");
  })();
}
function extractAuthenticatedUrl(text, port) {
  if (typeof text !== "string" || text === "") return null;
  const clean = cleanOutput(text);
  const portPart = Number.isInteger(port) ? String(port) : "\\d+";
  const re = new RegExp(`https?://(?:127\\.0\\.0\\.1|localhost):${portPart}/?\\?[^\\s"'<>]*\\btoken=[A-Za-z0-9_-]+`, "i");
  const match = re.exec(clean);
  return match ? match[0] : null;
}
function probeHttp(url, timeoutMs = 1500) {
  return new Promise((resolveWait) => {
    let settled = false;
    const finish = (ok, status = 0) => {
      if (settled) return;
      settled = true;
      resolveWait({ ok, status });
    };
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      res.resume();
      finish(res.statusCode !== void 0 && res.statusCode >= 200 && res.statusCode < 500, res.statusCode ?? 0);
    });
    req.on("timeout", () => {
      req.destroy();
      finish(false, 0);
    });
    req.on("error", () => finish(false, 0));
  });
}
function exchangeLaunchCookie(authUrl, timeoutMs = 4e3) {
  return new Promise((resolveWait) => {
    if (typeof authUrl !== "string" || authUrl === "") {
      resolveWait({ ok: false, status: 0, cookie: null });
      return;
    }
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolveWait(result);
    };
    let req;
    try {
      req = http.get(authUrl, { timeout: timeoutMs }, (res) => {
        res.resume();
        const rawSetCookie = res.headers["set-cookie"];
        const entries = Array.isArray(rawSetCookie) ? rawSetCookie : typeof rawSetCookie === "string" ? [rawSetCookie] : [];
        let cookie = null;
        for (const item of entries) {
          const end = item.indexOf(";");
          const pair = (end < 0 ? item : item.slice(0, end)).trim();
          if (pair !== "" && pair.includes("=")) {
            cookie = pair;
            if (pair.startsWith("dsh-auth-")) break;
          }
        }
        const status = res.statusCode ?? 0;
        finish({ ok: (status === 303 || status === 302) && cookie !== null, status, cookie });
      });
    } catch {
      finish({ ok: false, status: 0, cookie: null });
      return;
    }
    req.on("timeout", () => {
      req.destroy();
      finish({ ok: false, status: 0, cookie: null });
    });
    req.on("error", () => finish({ ok: false, status: 0, cookie: null }));
  });
}
function postLoopbackJson(port, path, payload, headers = {}, timeoutMs = 1e4) {
  return new Promise((resolveWait) => {
    const body = JSON.stringify(payload ?? {});
    const req = http.request({
      hostname: "127.0.0.1",
      port,
      path,
      method: "POST",
      timeout: timeoutMs,
      headers: {
        "content-type": "application/json",
        "content-length": Buffer.byteLength(body),
        accept: "application/json",
        ...headers
      }
    }, (res) => {
      let raw = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        raw += chunk;
      });
      res.on("end", () => {
        try {
          resolveWait({ ok: res.statusCode === 200, status: res.statusCode ?? 0, body: JSON.parse(raw) });
        } catch {
          resolveWait({ ok: false, status: res.statusCode ?? 0, body: null, raw });
        }
      });
    });
    req.on("timeout", () => {
      req.destroy();
      resolveWait({ ok: false, status: 0, body: null });
    });
    req.on("error", () => resolveWait({ ok: false, status: 0, body: null }));
    req.end(body);
  });
}

// plugins/wsl-bridge/src/host/host-manager.js
function createHostManager({ ctx = null, cfg, state, isWindowsController, isGuest, guestDistro, deps = {} }) {
  const runWslImpl = deps.runWsl ?? runWsl;
  const findFreePortImpl = deps.findFreePort ?? findFreePort;
  const probeHttpImpl = deps.probeHttp ?? probeHttp;
  const exchangeLaunchCookieImpl = deps.exchangeLaunchCookie ?? exchangeLaunchCookie;
  const postLoopbackJsonImpl = deps.postLoopbackJson ?? postLoopbackJson;
  const spawnImpl = deps.spawn ?? spawn2;
  const writeStateImpl = deps.writeState ?? writeState;
  const detectHostDshVersionImpl = deps.detectHostDshVersion ?? detectHostDshVersion;
  const hostDshVersion = isWindowsController ? deps.hostDshVersion !== void 0 ? deps.hostDshVersion : detectHostDshVersionImpl() : null;
  let cachedDistros = [];
  const probeByDistro = /* @__PURE__ */ new Map();
  const hostsByDistro = /* @__PURE__ */ new Map();
  const setupInFlight = /* @__PURE__ */ new Map();
  const startInFlight = /* @__PURE__ */ new Map();
  const hostChangeListeners = /* @__PURE__ */ new Set();
  function getTargetDshVersion() {
    return resolveTargetDshVersion({
      cfgDshVersion: cfg?.dshVersion,
      stateDshVersion: state.dshVersion,
      hostDshVersion,
      fallback: "latest"
    });
  }
  function isDistroDshOutdated(probe) {
    if (!probe?.dshReady) return false;
    return needsDshVersionSync({
      installedVersion: probe.dshVersion,
      targetVersion: getTargetDshVersion(),
      syncEnabled: true
    });
  }
  function shouldAutoSyncDsh(probe) {
    if (!probe?.dshReady) return false;
    return needsDshVersionSync({
      installedVersion: probe.dshVersion,
      targetVersion: getTargetDshVersion(),
      syncEnabled: state.syncDshVersion !== false
    });
  }
  function onHostChange(listener) {
    if (typeof listener !== "function") return () => {
    };
    hostChangeListeners.add(listener);
    return () => {
      hostChangeListeners.delete(listener);
    };
  }
  function notifyHostChange(distro, running) {
    for (const listener of hostChangeListeners) {
      try {
        listener(distro, running);
      } catch {
      }
    }
  }
  function getOrCreateHostEntry(distro) {
    let entry = hostsByDistro.get(distro);
    if (entry === void 0) {
      entry = {
        status: "stopped",
        // 'stopped' | 'deploying' | 'updating' | 'starting' | 'running' | 'error'
        port: null,
        url: null,
        authUrl: null,
        authCookie: null,
        pid: null,
        token: null,
        child: null,
        startedAt: null,
        lastActivityAt: null,
        hasRunningSessions: false,
        lastError: null,
        logs: []
      };
      hostsByDistro.set(distro, entry);
    }
    return entry;
  }
  function appendLog(distro, line) {
    const entry = getOrCreateHostEntry(distro);
    const clean = cleanOutput(line).replace(/(\btoken=)[A-Za-z0-9_-]+/gi, "$1***").replace(/\n+$/, "");
    if (clean === "") return;
    const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(11, 19);
    for (const part of clean.split("\n")) {
      entry.logs.push(`[${stamp}] ${part}`);
    }
    if (entry.logs.length > MAX_LOG_LINES) {
      entry.logs.splice(0, entry.logs.length - MAX_LOG_LINES);
    }
  }
  function isHostRunning(distro) {
    const host = hostsByDistro.get(distro);
    return host !== void 0 && host.status === "running" && Number.isInteger(host.port) && host.token !== null;
  }
  function touchActivity(distro, hasRunningSessions) {
    const host = hostsByDistro.get(distro);
    if (host === void 0) return;
    host.lastActivityAt = Date.now();
    if (typeof hasRunningSessions === "boolean") {
      host.hasRunningSessions = hasRunningSessions;
    }
  }
  async function callGuest(distro, payload, timeoutMs = 1e4, { allowStarting = false } = {}) {
    const host = hostsByDistro.get(distro);
    const statusOk = host !== void 0 && (host.status === "running" || allowStarting && host.status === "starting");
    if (!statusOk || !Number.isInteger(host.port) || host.token === null) {
      return { ok: false, skipped: true, status: 0, body: null };
    }
    touchActivity(distro);
    const headers = { "x-dsh-workbench-wsl-token": host.token };
    if (typeof host.authCookie === "string" && host.authCookie !== "") {
      headers.cookie = host.authCookie;
    }
    return postLoopbackJsonImpl(
      host.port,
      ROUTE_PATH,
      payload,
      headers,
      timeoutMs
    );
  }
  async function syncDshSettingsToGuest(distro, { allowStarting = false } = {}) {
    if (!isWindowsController || state.syncDshSettings === false) {
      return { ok: true, skipped: true, applied: [] };
    }
    const payload = collectWindowsSettingsPayload(ctx, distro);
    if (!payload.available) {
      return { ok: true, skipped: true, applied: [] };
    }
    const res = await callGuest(
      distro,
      { action: "guest-sync-settings", sections: payload.sections },
      1e4,
      { allowStarting }
    );
    if (!res.ok || res.body?.ok !== true) {
      return { ok: false, skipped: res.skipped === true, applied: [], error: res.body?.error ?? null };
    }
    const applied = Array.isArray(res.body.applied) ? res.body.applied : [];
    if (applied.length > 0) {
      appendLog(distro, `Synced DSH settings from Windows (${applied.join(", ")})`);
    }
    return {
      ok: true,
      applied,
      skipped: Array.isArray(res.body.skipped) ? res.body.skipped : [],
      errors: Array.isArray(res.body.errors) ? res.body.errors : []
    };
  }
  async function syncDshSettingsToAllRunning() {
    if (!isWindowsController || state.syncDshSettings === false) return { ok: true, results: {} };
    const results = {};
    const targets = [...hostsByDistro.entries()].filter(([, host]) => host.status === "running").map(([distro]) => distro);
    await Promise.all(targets.map(async (distro) => {
      results[distro] = await syncDshSettingsToGuest(distro).catch((error) => ({
        ok: false,
        error: error instanceof Error ? error.message : String(error)
      }));
    }));
    return { ok: true, results };
  }
  async function ensureGuestCookie(distro, { forceRefresh = false } = {}) {
    const host = hostsByDistro.get(distro);
    if (host === void 0 || !Number.isInteger(host.port)) return null;
    if (!forceRefresh && typeof host.authCookie === "string" && host.authCookie !== "") {
      return host.authCookie;
    }
    if (forceRefresh || host.authUrl === null || !host.authUrl.includes("token=")) {
      if (host.token !== null) {
        const authRes = await postLoopbackJsonImpl(
          host.port,
          ROUTE_PATH,
          { action: "guest-auth-url" },
          { "x-dsh-workbench-wsl-token": host.token },
          3e3
        );
        if (authRes.ok && typeof authRes.body?.authUrl === "string" && authRes.body.authUrl.includes("token=")) {
          host.authUrl = authRes.body.authUrl;
        }
      }
    }
    if (typeof host.authUrl === "string" && host.authUrl.includes("token=")) {
      const exchanged = await exchangeLaunchCookieImpl(host.authUrl, 4e3);
      if (exchanged.ok && exchanged.cookie !== null) {
        host.authCookie = exchanged.cookie;
        return host.authCookie;
      }
    }
    return host.authCookie;
  }
  async function getProxyTarget(distro) {
    const host = hostsByDistro.get(distro);
    if (host === void 0 || host.status !== "running" || !Number.isInteger(host.port)) {
      return null;
    }
    touchActivity(distro);
    if (host.authCookie === null && (host.authUrl !== null || host.token !== null)) {
      await ensureGuestCookie(distro).catch(() => null);
    }
    return {
      distro,
      port: host.port,
      origin: `http://127.0.0.1:${host.port}`,
      authCookie: host.authCookie
    };
  }
  async function listDistros() {
    if (!isWindowsController) return [];
    const res = await runWslImpl(["-l", "-v"], { timeoutMs: 8e3 });
    if (!res.ok) return cachedDistros;
    cachedDistros = parseDistroList(res.out);
    return cachedDistros;
  }
  async function assertValidDistro(distro) {
    if (typeof distro !== "string" || distro.trim() === "") {
      throw new Error("Distro name is required.");
    }
    if (cachedDistros.length === 0) await listDistros();
    let found = cachedDistros.find((item) => item.name === distro);
    if (found === void 0) {
      await listDistros();
      found = cachedDistros.find((item) => item.name === distro);
    }
    if (found === void 0) {
      throw new Error(`Unknown WSL distro "${distro}".`);
    }
    return found;
  }
  function upsertCachedWorkspace(distro, rawWorkspace) {
    const normalized = normalizeCachedWorkspace(rawWorkspace);
    if (normalized === null) return null;
    const list = Array.isArray(state.wslWorkspaces[distro]) ? [...state.wslWorkspaces[distro]] : [];
    const idx = list.findIndex(
      (item) => normalized.workspaceId !== null && item.workspaceId === normalized.workspaceId || item.path === normalized.path
    );
    if (idx >= 0) {
      const prev = list[idx];
      list[idx] = {
        ...prev,
        ...normalized,
        workspaceId: normalized.workspaceId ?? prev.workspaceId,
        sessions: normalized.sessions.length > 0 ? normalized.sessions : prev.sessions
      };
    } else {
      list.push(normalized);
    }
    state.wslWorkspaces[distro] = list;
    writeStateImpl(state);
    return list[idx >= 0 ? idx : list.length - 1];
  }
  function replaceCachedWorkspaces(distro, rawWorkspaces, { hasRunningSessions } = {}) {
    if (typeof distro !== "string" || distro.trim() === "" || !Array.isArray(rawWorkspaces)) return false;
    const prevList = Array.isArray(state.wslWorkspaces[distro]) ? state.wslWorkspaces[distro] : [];
    const nextList = [];
    for (const raw of rawWorkspaces) {
      const normalized = normalizeCachedWorkspace(raw);
      if (normalized === null) continue;
      const prev = prevList.find(
        (item) => normalized.workspaceId !== null && item.workspaceId === normalized.workspaceId || item.path === normalized.path
      );
      nextList.push({
        ...normalized,
        sessions: normalized.sessions.length > 0 || Array.isArray(raw.sessions) ? normalized.sessions : prev?.sessions ?? []
      });
    }
    state.wslWorkspaces[distro] = nextList;
    touchActivity(distro, hasRunningSessions);
    writeStateImpl(state);
    return true;
  }
  function removeCachedWorkspace(distro, { workspaceId = null, path = null } = {}) {
    const list = Array.isArray(state.wslWorkspaces[distro]) ? state.wslWorkspaces[distro] : [];
    if (list.length === 0) return false;
    const normPath = typeof path === "string" && path.trim() !== "" ? normalizeLinuxPath(path) : null;
    const next = list.filter((item) => {
      if (workspaceId !== null && item.workspaceId === workspaceId) return false;
      if (normPath !== null && item.path === normPath) return false;
      return true;
    });
    if (next.length === list.length) return false;
    if (next.length === 0) delete state.wslWorkspaces[distro];
    else state.wslWorkspaces[distro] = next;
    writeStateImpl(state);
    return true;
  }
  async function inspectDistro(distro) {
    await assertValidDistro(distro);
    const script = [
      LINUX_CLEAN_PATH_SH,
      "node_bin=$(command -v node 2>/dev/null || true)",
      'node_ver=""',
      '[ -n "$node_bin" ] && node_ver=$("$node_bin" -v 2>/dev/null || true)',
      "npm_bin=$(command -v npm 2>/dev/null || true)",
      "pnpm_bin=$(command -v pnpm 2>/dev/null || true)",
      'dsh_bin=""',
      'if [ -x "$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh" ]; then dsh_bin="$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh"; else dsh_bin=$(command -v dsh 2>/dev/null || true); fi',
      'dsh_ver=""',
      `if [ -f "$HOME/.dsh-wsl/runtime/node_modules/@deepseek-ai/dsh/package.json" ]; then dsh_ver=$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\\([^"]*\\)".*/\\1/p' "$HOME/.dsh-wsl/runtime/node_modules/@deepseek-ai/dsh/package.json" | head -n1); fi`,
      'web_pkg="$HOME/.dsh/profiles/web/package.json"',
      "has_cli_bridge=0",
      "has_wsl_bridge=0",
      'if [ -f "$web_pkg" ]; then grep -q "@dsh-workbench/cli-bridge" "$web_pkg" 2>/dev/null && has_cli_bridge=1; grep -q "@dsh-workbench/wsl-bridge" "$web_pkg" 2>/dev/null && has_wsl_bridge=1; fi',
      'clis=""',
      "for c in claude codex agy cursor-agent agent grok; do",
      '  p=$(command -v "$c" 2>/dev/null || true)',
      '  if [ -n "$p" ]; then',
      '    out=$("$p" --version 2>&1 || true)',
      '    case "$out" in',
      '      *"binary is not installed"*|*"not installed at"*|*"cannot execute binary"*) continue ;;',
      "    esac",
      '    clis="${clis:+$clis,}$c:$p"',
      "  fi",
      "done",
      'printf "HOME=%s\\nARCH=%s\\nNODE=%s\\nNODE_VER=%s\\nNPM=%s\\nPNPM=%s\\nDSH=%s\\nDSH_VER=%s\\nCLI_BRIDGE=%s\\nWSL_BRIDGE=%s\\nCLIS=%s\\n" "$HOME" "$(uname -m)" "$node_bin" "$node_ver" "$npm_bin" "$pnpm_bin" "$dsh_bin" "$dsh_ver" "$has_cli_bridge" "$has_wsl_bridge" "$clis"'
    ].join("\n");
    const res = await runWslImpl(["-d", distro, "--", "sh", "-s"], { timeoutMs: 12e3, stdinText: script });
    if (!res.ok) {
      const info2 = { probedAt: Date.now(), ok: false, error: res.err || "Probe failed", home: null, arch: null, nodeBin: null, nodeVersion: null, nodeReady: false, dshBin: null, dshVersion: null, dshReady: false, hasCliBridge: false, hasWslBridge: false, clis: [] };
      probeByDistro.set(distro, info2);
      return info2;
    }
    const kv = {};
    for (const line of res.out.split("\n")) {
      const idx = line.indexOf("=");
      if (idx > 0) kv[line.slice(0, idx)] = line.slice(idx + 1).trim();
    }
    const clis = (kv.CLIS ?? "").split(",").filter(Boolean).map((pair) => {
      const sep = pair.indexOf(":");
      return sep > 0 ? { id: pair.slice(0, sep), bin: pair.slice(sep + 1) } : null;
    }).filter(Boolean);
    const info = {
      probedAt: Date.now(),
      ok: true,
      error: null,
      home: kv.HOME || null,
      arch: kv.ARCH || "x86_64",
      nodeBin: kv.NODE || null,
      nodeVersion: kv.NODE_VER || null,
      nodeReady: Boolean(kv.NODE) && nodeSupportsDsh(kv.NODE_VER),
      npmBin: kv.NPM || null,
      pnpmBin: kv.PNPM || null,
      dshBin: kv.DSH || null,
      dshVersion: kv.DSH_VER || null,
      dshReady: Boolean(kv.DSH) && nodeSupportsDsh(kv.NODE_VER),
      hasCliBridge: kv.CLI_BRIDGE === "1",
      hasWslBridge: kv.WSL_BRIDGE === "1",
      clis
    };
    probeByDistro.set(distro, info);
    return info;
  }
  async function syncGuestConfig(distro) {
    const guestCfg = {
      iconColorMode: state.iconColorMode,
      iconColor: resolveColor(state, distro),
      distroColors: state.distroColors,
      showDistroBadge: state.showDistroBadge
    };
    const script = 'mkdir -p "$HOME/.dsh/dsh-workbench" && cat > "$HOME/.dsh/dsh-workbench/wsl-bridge.json"';
    await runWslImpl(["-d", distro, "--", "sh", "-c", script], {
      timeoutMs: 8e3,
      stdinText: JSON.stringify(guestCfg, null, 2)
    });
  }
  function runWslStep(distro, shScript, { timeoutMs = 10 * 6e4, envVars = {} } = {}) {
    if (typeof deps.runWslStep === "function") {
      return deps.runWslStep(distro, shScript, { timeoutMs, envVars, appendLog: (line) => appendLog(distro, line) });
    }
    return new Promise((resolveStep) => {
      const envPrefix = Object.entries(envVars).map(([k, v]) => `export ${k}=${JSON.stringify(String(v))}`).join("\n");
      const fullScript = `${envPrefix}
set -e
${LINUX_CLEAN_PATH_SH}
${shScript}`.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      let child;
      try {
        child = spawnImpl("wsl.exe", ["-d", distro, "--", "bash", "-s"], {
          stdio: ["pipe", "pipe", "pipe"],
          windowsHide: true,
          env: { ...process.env, WSL_UTF8: "1" }
        });
        child.stdin.on("error", () => {
        });
        child.stdin.end(fullScript, "utf8");
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        appendLog(distro, `ERROR: ${msg}`);
        resolveStep({ ok: false, error: msg });
        return;
      }
      let tailErr = "";
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        try {
          child.kill();
        } catch {
        }
        appendLog(distro, "ERROR: step timed out");
        resolveStep({ ok: false, error: "Setup step timed out" });
      }, timeoutMs);
      if (typeof timer.unref === "function") timer.unref();
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk) => appendLog(distro, chunk));
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (chunk) => {
        appendLog(distro, chunk);
        tailErr = (tailErr + chunk).slice(-4e3);
      });
      child.on("error", (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        appendLog(distro, `ERROR: ${error.message}`);
        resolveStep({ ok: false, error: error.message });
      });
      child.on("close", (code) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (code === 0) resolveStep({ ok: true });
        else resolveStep({ ok: false, error: tailErr.trim() || `Exited with code ${code}` });
      });
    });
  }
  async function setupDistro(distro, { syncPluginsOnly = false, preserveStatusOnError = false, reason = null } = {}) {
    await assertValidDistro(distro);
    if (setupInFlight.has(distro)) return setupInFlight.get(distro);
    const host = getOrCreateHostEntry(distro);
    const prevStatus = host.status;
    const isUpdate = reason === "version-sync";
    if (!syncPluginsOnly) {
      host.status = isUpdate ? "updating" : "deploying";
      host.lastError = null;
      if (!preserveStatusOnError) host.logs = [];
    }
    const job = (async () => {
      try {
        const wslPluginSrc = toWslMountPath(PLUGIN_DIR);
        const cliPluginSrc = existsSync(CLI_BRIDGE_DIR) ? toWslMountPath(CLI_BRIDGE_DIR) : null;
        const winCreds = join3(DSH_HOME, ".credentials.yaml");
        const wslCredsSrc = state.syncCredentials && existsSync(winCreds) ? toWslMountPath(winCreds) : null;
        const dshVer = getTargetDshVersion();
        if (!syncPluginsOnly) {
          if (reason === "version-sync") {
            appendLog(distro, `=== Aligning Linux DSH Host in WSL "${distro}" to ${dshVer} ===`);
          } else {
            appendLog(distro, `=== Deploying Linux DSH Host in WSL "${distro}" ===`);
          }
          const probe = await inspectDistro(distro);
          if (!probe.nodeReady) {
            const nodeVer = nodeSupportsDsh(state.nodeVersion) ? state.nodeVersion : DEFAULT_NODE_VERSION;
            appendLog(distro, `Linux Node.js >= 24.9 not found; downloading portable Node.js v${nodeVer}...`);
            const nodeStep = await runWslStep(distro, `
ARCH=$(uname -m)
case "$ARCH" in
  x86_64|amd64) NARCH="x64" ;;
  aarch64|arm64) NARCH="arm64" ;;
  *) echo "Unsupported architecture: $ARCH" >&2; exit 1 ;;
esac
mkdir -p "$HOME/.dsh-wsl/tmp" "$HOME/.dsh-wsl/node"
URL="https://nodejs.org/dist/v${nodeVer}/node-v${nodeVer}-linux-\${NARCH}.tar.gz"
TAR="$HOME/.dsh-wsl/tmp/node.tar.gz"
echo "Downloading $URL ..."
if command -v curl >/dev/null 2>&1; then
  curl -fsSL "$URL" -o "$TAR"
elif command -v wget >/dev/null 2>&1; then
  wget -qO "$TAR" "$URL"
elif command -v python3 >/dev/null 2>&1; then
  python3 -c "import urllib.request, sys; urllib.request.urlretrieve(sys.argv[1], sys.argv[2])" "$URL" "$TAR"
else
  echo "Neither curl, wget, nor python3 is available to download Node.js" >&2
  exit 1
fi
rm -rf "$HOME/.dsh-wsl/node"
mkdir -p "$HOME/.dsh-wsl/node"
tar -xzf "$TAR" --strip-components=1 -C "$HOME/.dsh-wsl/node"
rm -f "$TAR"
"$HOME/.dsh-wsl/node/bin/node" -v
`, { timeoutMs: 5 * 6e4 });
            if (!nodeStep.ok) throw new Error(`Node.js bootstrap failed: ${nodeStep.error}`);
          } else {
            appendLog(distro, `Using Linux Node.js ${probe.nodeVersion} (${probe.nodeBin})`);
          }
          appendLog(distro, `Installing @deepseek-ai/dsh@${dshVer} into ~/.dsh-wsl/runtime ...`);
          const dshStep = await runWslStep(distro, `
mkdir -p "$HOME/.dsh-wsl/runtime"
cd "$HOME/.dsh-wsl/runtime"
if [ ! -f package.json ]; then
  printf '{"name":"dsh-wsl-runtime","private":true}\\n' > package.json
fi
npm install --no-audit --no-fund --save-exact "@deepseek-ai/dsh@${dshVer}"
"$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh" --version || true
`, { timeoutMs: 10 * 6e4 });
          if (!dshStep.ok) throw new Error(`@deepseek-ai/dsh install failed: ${dshStep.error}`);
        }
        if (wslPluginSrc !== null) {
          appendLog(distro, 'Syncing dsh-workbench plugins into WSL profile "web"...');
          const copyPlugin = (srcPath, name) => [
            `rm -rf "$HOME/.dsh-wsl/plugins/${name}" && mkdir -p "$HOME/.dsh-wsl/plugins/${name}"`,
            `for _item in package.json index.js client.js cordis.patch.yml icon.svg README.md locale docs; do [ -e ${JSON.stringify(srcPath)}/"$_item" ] && cp -R ${JSON.stringify(srcPath)}/"$_item" "$HOME/.dsh-wsl/plugins/${name}/"; done`,
            `_nm="$HOME/.dsh/profiles/web/node_modules/@dsh-workbench/${name}"`,
            'if [ -d "$_nm" ]; then',
            '  _target=$(readlink -f "$_nm" 2>/dev/null || echo "$_nm")',
            `  _src_real=$(readlink -f "$HOME/.dsh-wsl/plugins/${name}" 2>/dev/null || echo "$HOME/.dsh-wsl/plugins/${name}")`,
            '  if [ "$_target" != "$_src_real" ]; then',
            `    for _item in package.json index.js client.js cordis.patch.yml icon.svg README.md locale docs; do [ -e "$HOME/.dsh-wsl/plugins/${name}/$_item" ] && rm -rf "$_target/$_item" && cp -R "$HOME/.dsh-wsl/plugins/${name}/$_item" "$_target/"; done`,
            "  fi",
            "fi"
          ].join("\n");
          const syncCmds = [
            'mkdir -p "$HOME/.dsh-wsl/plugins"',
            copyPlugin(wslPluginSrc, "wsl-bridge")
          ];
          const pkgsToAdd = ['"$HOME/.dsh-wsl/plugins/wsl-bridge"'];
          if (state.syncCliBridge && cliPluginSrc !== null) {
            syncCmds.push(copyPlugin(cliPluginSrc, "cli-bridge"));
            pkgsToAdd.push('"$HOME/.dsh-wsl/plugins/cli-bridge"');
          }
          if (!syncPluginsOnly) {
            syncCmds.push(
              'DSH_BIN="$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh"',
              '[ -x "$DSH_BIN" ] || DSH_BIN=$(command -v dsh)',
              'if ! command -v pnpm >/dev/null 2>&1; then npm install --no-audit --no-fund --prefix "$HOME/.dsh-wsl/runtime" pnpm; fi',
              `"$DSH_BIN" plugin --profile web add ${pkgsToAdd.join(" ")}`
            );
          }
          const pluginStep = await runWslStep(distro, syncCmds.join("\n"), { timeoutMs: 5 * 6e4 });
          if (!pluginStep.ok) throw new Error(`Plugin installation failed: ${pluginStep.error}`);
        }
        if (!syncPluginsOnly && wslCredsSrc !== null) {
          await runWslStep(distro, `
mkdir -p "$HOME/.dsh"
if [ ! -f "$HOME/.dsh/.credentials.yaml" ] && [ -f ${JSON.stringify(wslCredsSrc)} ]; then
  cp ${JSON.stringify(wslCredsSrc)} "$HOME/.dsh/.credentials.yaml"
  chmod 600 "$HOME/.dsh/.credentials.yaml" || true
  echo "Synced DeepSeek credentials to WSL ~/.dsh/.credentials.yaml"
fi
`, { timeoutMs: 15e3 });
        }
        await syncGuestConfig(distro);
        const refreshed = await inspectDistro(distro);
        if (!syncPluginsOnly) {
          host.status = prevStatus === "running" ? "running" : prevStatus === "starting" ? "starting" : "stopped";
          appendLog(distro, isUpdate ? "=== Update complete ===" : "=== Deployment complete ===");
        }
        return { ok: true, probe: refreshed };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!syncPluginsOnly) {
          if (preserveStatusOnError) {
            host.status = prevStatus === "running" ? "running" : prevStatus === "starting" ? "starting" : "stopped";
          } else {
            host.status = "error";
            host.lastError = message;
          }
        }
        appendLog(distro, `ERROR: ${message}`);
        return { ok: false, error: message };
      } finally {
        setupInFlight.delete(distro);
      }
    })();
    setupInFlight.set(distro, job);
    return job;
  }
  async function registerRemoteWorkspace(distro, linuxPath) {
    return callGuest(distro, { action: "guest-create-workspace", path: linuxPath }, 1e4);
  }
  async function deleteRemoteWorkspace(distro, workspaceId) {
    if (typeof workspaceId !== "string" || workspaceId.trim() === "") return { ok: false, skipped: true };
    return callGuest(distro, { action: "guest-delete-workspace", workspaceId }, 1e4);
  }
  async function syncWorkspacesFromGuest(distro) {
    const res = await callGuest(distro, { action: "guest-list-workspaces" }, 1e4);
    if (!res.ok || !Array.isArray(res.body?.workspaces)) return { ok: false };
    const prevList = Array.isArray(state.wslWorkspaces[distro]) ? state.wslWorkspaces[distro] : [];
    const merged = res.body.workspaces.map((item) => {
      const normalized = normalizeCachedWorkspace(item);
      if (normalized === null) return null;
      const prev = prevList.find(
        (p) => normalized.workspaceId !== null && p.workspaceId === normalized.workspaceId || p.path === normalized.path
      );
      return {
        ...normalized,
        sessions: normalized.sessions.length > 0 ? normalized.sessions : prev?.sessions ?? []
      };
    }).filter(Boolean);
    state.wslWorkspaces[distro] = merged;
    writeStateImpl(state);
    return { ok: true, workspaces: merged };
  }
  async function addWslWorkspace(distro, rawLinuxPath) {
    await assertValidDistro(distro);
    const linuxPath = normalizeLinuxPath(rawLinuxPath);
    if (!isHostRunning(distro)) {
      const started = await startHost(distro);
      if (!started.ok) {
        return { ok: false, error: started.error ?? `Failed to start Linux DSH Host for "${distro}".` };
      }
    }
    const remote = await registerRemoteWorkspace(distro, linuxPath);
    if (!remote.ok || remote.body?.ok !== true) {
      return { ok: false, error: remote.body?.error ?? `Failed to create workspace "${linuxPath}" inside "${distro}".` };
    }
    const created = remote.body.workspace ?? { workspaceId: null, path: linuxPath, title: workspaceTitleFromPath(linuxPath) };
    const saved = upsertCachedWorkspace(distro, {
      workspaceId: created.workspaceId ?? null,
      path: created.path ?? linuxPath,
      title: created.title ?? workspaceTitleFromPath(created.path ?? linuxPath)
    });
    state.lastDistro = distro;
    state.lastPickerTab = "wsl";
    state.lastPathByDistro[distro] = saved?.path ?? linuxPath;
    writeStateImpl(state);
    return { ok: true, distro, workspace: saved, host: serializeHost(distro) };
  }
  async function removeWslWorkspace(distro, { workspaceId = null, path = null } = {}) {
    await assertValidDistro(distro);
    let targetId = typeof workspaceId === "string" && workspaceId.trim() !== "" ? workspaceId.trim() : null;
    if (targetId === null && typeof path === "string" && path.trim() !== "") {
      const normPath = normalizeLinuxPath(path);
      const cached = (state.wslWorkspaces[distro] ?? []).find((item) => item.path === normPath);
      if (typeof cached?.workspaceId === "string" && cached.workspaceId !== "") {
        targetId = cached.workspaceId;
      }
    }
    if (isHostRunning(distro) && targetId !== null) {
      await deleteRemoteWorkspace(distro, targetId).catch(() => {
      });
    }
    removeCachedWorkspace(distro, { workspaceId: targetId, path });
    return { ok: true };
  }
  async function startHost(distro) {
    const existing = startInFlight.get(distro);
    if (existing !== void 0) return existing;
    await assertValidDistro(distro);
    const inFlight = startInFlight.get(distro);
    if (inFlight !== void 0) return inFlight;
    const host = getOrCreateHostEntry(distro);
    if (host.status === "running" && host.url !== null) {
      const alive = await probeHttpImpl(`${host.url}/`);
      if (alive.ok) {
        if (alive.status === 401 && (host.authUrl === null || host.authCookie === null)) {
          await ensureGuestCookie(distro, { forceRefresh: host.authCookie === null });
        }
        notifyHostChange(distro, true);
        touchActivity(distro);
        return { ok: true, host: serializeHost(distro) };
      }
    }
    if (host.status === "deploying" || host.status === "updating") {
      return { ok: false, error: `WSL Host for "${distro}" is already ${host.status}.` };
    }
    host.status = "starting";
    host.lastError = null;
    appendLog(distro, `Preparing Linux DSH Host in WSL "${distro}" ...`);
    const job = (async () => {
      try {
        let probe = await inspectDistro(distro);
        if (host.status === "stopped") {
          return { ok: false, error: "Linux DSH Host startup was cancelled." };
        }
        if (!probe.dshReady) {
          const deployed = await setupDistro(distro);
          if (!deployed.ok) return { ok: false, error: deployed.error ?? "Failed to deploy Linux DSH Host." };
          probe = deployed.probe;
          if (host.status === "stopped") {
            return { ok: false, error: "Linux DSH Host startup was cancelled." };
          }
          host.status = "starting";
        } else if (shouldAutoSyncDsh(probe)) {
          const targetVer = getTargetDshVersion();
          appendLog(
            distro,
            `Windows DSH is ${targetVer}, while WSL "${distro}" has ${probe.dshVersion ?? "unknown"}; auto-updating Linux DSH to align versions...`
          );
          const aligned = await setupDistro(distro, { preserveStatusOnError: true, reason: "version-sync" });
          if (host.status === "stopped") {
            return { ok: false, error: "Linux DSH Host startup was cancelled." };
          }
          if (aligned.ok) {
            probe = aligned.probe ?? probe;
            appendLog(distro, `Aligned Linux DSH Host to ${probe.dshVersion ?? targetVer}.`);
          } else {
            appendLog(
              distro,
              `WARN: Auto-update to @deepseek-ai/dsh@${targetVer} failed (${aligned.error ?? "unknown error"}); continuing with installed ${probe.dshVersion ?? "version"}.`
            );
            await syncGuestConfig(distro).catch(() => {
            });
            if (probe.hasWslBridge || probe.hasCliBridge) {
              await setupDistro(distro, { syncPluginsOnly: true }).catch(() => {
              });
            }
          }
          host.status = "starting";
        } else {
          await syncGuestConfig(distro).catch(() => {
          });
          if (probe.hasWslBridge || probe.hasCliBridge) {
            await setupDistro(distro, { syncPluginsOnly: true }).catch(() => {
            });
          }
        }
        if (host.status === "stopped") {
          return { ok: false, error: "Linux DSH Host startup was cancelled." };
        }
        const existingPref = state.portByDistro[distro];
        const usedPorts = new Set([...hostsByDistro.values()].map((item) => item.port).filter(Boolean));
        let desired = Number.isInteger(existingPref) ? existingPref : cfg.portBase ?? DEFAULT_PORT_BASE;
        while (usedPorts.has(desired)) desired += 1;
        const port = await findFreePortImpl(desired);
        state.portByDistro[distro] = port;
        writeStateImpl(state);
        const token = randomBytes(16).toString("hex");
        const color = resolveColor(state, distro);
        host.status = "starting";
        host.port = port;
        host.url = `http://127.0.0.1:${port}`;
        host.authUrl = null;
        host.authCookie = null;
        host.token = token;
        host.lastError = null;
        host.hasRunningSessions = false;
        appendLog(distro, `Starting Linux DSH Host on http://127.0.0.1:${port} ...`);
        const launchScript = [
          LINUX_CLEAN_PATH_SH,
          `export DSH_WORKBENCH_WSL_DISTRO=${JSON.stringify(distro)}`,
          `export DSH_WORKBENCH_WSL_TOKEN=${JSON.stringify(token)}`,
          `export DSH_WORKBENCH_WSL_COLOR=${JSON.stringify(color)}`,
          `export DSH_WORKBENCH_WSL_BADGE=${state.showDistroBadge ? "1" : "0"}`,
          'DSH_BIN="$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh"',
          '[ -x "$DSH_BIN" ] || DSH_BIN=$(command -v dsh)',
          `exec "$DSH_BIN" --profile web --no-open --host 127.0.0.1 --port ${port}`
        ].join("\n").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
        let child;
        try {
          child = spawnImpl("wsl.exe", ["-d", distro, "--", "bash", "-s"], {
            stdio: ["pipe", "pipe", "pipe"],
            windowsHide: true,
            env: { ...process.env, WSL_UTF8: "1" }
          });
          child.stdin.on("error", () => {
          });
          child.stdin.end(launchScript, "utf8");
        } catch (error) {
          host.status = "error";
          host.lastError = error instanceof Error ? error.message : String(error);
          appendLog(distro, `Failed to spawn WSL Host: ${host.lastError}`);
          return { ok: false, error: host.lastError };
        }
        host.child = child;
        host.pid = child.pid ?? null;
        host.startedAt = Date.now();
        host.lastActivityAt = host.startedAt;
        let stdoutLineBuf = "";
        let stderrLineBuf = "";
        const scanAuthOutput = (chunk, isStderr) => {
          if (host.authUrl !== null) return;
          let buf = (isStderr ? stderrLineBuf : stdoutLineBuf) + chunk;
          const lines = buf.split(/\r?\n/);
          buf = lines.pop() ?? "";
          if (isStderr) stderrLineBuf = buf;
          else stdoutLineBuf = buf;
          for (const line of lines) {
            const found = extractAuthenticatedUrl(line, port);
            if (found !== null) {
              host.authUrl = found;
              break;
            }
          }
        };
        child.stdout.setEncoding("utf8");
        child.stdout.on("data", (chunk) => {
          scanAuthOutput(chunk, false);
          appendLog(distro, chunk);
        });
        child.stderr.setEncoding("utf8");
        child.stderr.on("data", (chunk) => {
          scanAuthOutput(chunk, true);
          appendLog(distro, chunk);
        });
        child.on("error", (error) => {
          if (host.child !== child) return;
          host.status = "error";
          host.lastError = error.message;
          host.authCookie = null;
          host.child = null;
          host.pid = null;
          host.hasRunningSessions = false;
          notifyHostChange(distro, false);
          appendLog(distro, `Process error: ${error.message}`);
        });
        child.on("close", (code, signal) => {
          if (host.child !== child) return;
          const wasStarting = host.status === "starting";
          host.authCookie = null;
          host.child = null;
          host.pid = null;
          host.hasRunningSessions = false;
          if (host.status !== "stopped") {
            host.status = code === 0 ? "stopped" : "error";
            if (code !== 0) {
              host.lastError = `Linux DSH Host exited (${signal ?? `code ${code}`})`;
            } else if (wasStarting) {
              host.lastError = "Linux DSH Host exited before becoming ready";
            }
          }
          notifyHostChange(distro, false);
          appendLog(distro, `Linux DSH Host exited (${signal ?? `code ${code}`})`);
        });
        const deadline = Date.now() + 45e3;
        while (Date.now() < deadline) {
          if (host.child !== child || host.status === "error" || host.status === "stopped") {
            return { ok: false, error: host.lastError ?? "Linux DSH Host exited during startup." };
          }
          const check = await probeHttpImpl(`${host.url}/`, 1200);
          if (check.ok) {
            if (host.authUrl === null) {
              const authRes = await postLoopbackJsonImpl(
                port,
                ROUTE_PATH,
                { action: "guest-auth-url" },
                { "x-dsh-workbench-wsl-token": token },
                1500
              );
              if (authRes.ok && typeof authRes.body?.authUrl === "string" && authRes.body.authUrl.includes("token=")) {
                host.authUrl = authRes.body.authUrl;
              }
            }
            if (check.status !== 401 || host.authUrl !== null) {
              if (host.authUrl !== null) {
                const exchanged = await exchangeLaunchCookieImpl(host.authUrl, 4e3);
                if (exchanged.ok && exchanged.cookie !== null) {
                  host.authCookie = exchanged.cookie;
                }
              }
              await syncDshSettingsToGuest(distro, { allowStarting: true }).catch(() => {
              });
              host.status = "running";
              host.lastActivityAt = Date.now();
              notifyHostChange(distro, true);
              appendLog(distro, `Linux DSH Host is ready at ${host.url}`);
              const cached = Array.isArray(state.wslWorkspaces[distro]) ? [...state.wslWorkspaces[distro]] : [];
              for (const ws of cached) {
                if (ws.workspaceId === null && typeof ws.path === "string") {
                  await registerRemoteWorkspace(distro, ws.path).catch(() => {
                  });
                }
              }
              await syncWorkspacesFromGuest(distro).catch(() => {
              });
              return { ok: true, host: serializeHost(distro) };
            }
          }
          await new Promise((r) => setTimeout(r, 600));
        }
        host.status = "error";
        host.lastError = "Timed out waiting for Linux DSH Host to listen.";
        appendLog(distro, `ERROR: ${host.lastError}`);
        return { ok: false, error: host.lastError };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (host.status !== "stopped") {
          host.status = "error";
          host.lastError = message;
        }
        appendLog(distro, `ERROR: ${message}`);
        return { ok: false, error: message };
      } finally {
        startInFlight.delete(distro);
      }
    })();
    startInFlight.set(distro, job);
    return job;
  }
  async function stopHost(distro) {
    const host = hostsByDistro.get(distro);
    if (host === void 0) return { ok: true, host: serializeHost(distro) };
    const child = host.child;
    const port = host.port;
    host.status = "stopped";
    host.authUrl = null;
    host.authCookie = null;
    host.child = null;
    host.pid = null;
    host.startedAt = null;
    host.hasRunningSessions = false;
    notifyHostChange(distro, false);
    if (child !== null) {
      try {
        child.kill();
      } catch {
      }
    }
    if (Number.isInteger(port)) {
      await runWslImpl(["-d", distro, "--", "sh", "-c", `fuser -k ${port}/tcp 2>/dev/null || pkill -f "dsh.*--port ${port}" 2>/dev/null || true`], { timeoutMs: 5e3 }).catch(() => {
      });
    }
    appendLog(distro, "Linux DSH Host stopped.");
    return { ok: true, host: serializeHost(distro) };
  }
  async function restartHost(distro) {
    await stopHost(distro);
    return startHost(distro);
  }
  async function syncDistroDsh(distro) {
    await assertValidDistro(distro);
    const wasRunning = isHostRunning(distro);
    if (wasRunning) {
      await stopHost(distro);
    }
    const deployed = await setupDistro(distro, { reason: "version-sync" });
    if (!deployed.ok) return deployed;
    if (wasRunning) {
      return startHost(distro);
    }
    return deployed;
  }
  async function checkIdleHosts() {
    if (!isWindowsController) return;
    const limitMinutes = Number(state.idleSleepMinutes);
    if (!Number.isFinite(limitMinutes) || limitMinutes <= 0) return;
    const cutoff = Date.now() - limitMinutes * 6e4;
    for (const [distro, host] of hostsByDistro.entries()) {
      if (host.status !== "running" || host.hasRunningSessions) continue;
      const last = host.lastActivityAt ?? host.startedAt ?? 0;
      if (last > 0 && last < cutoff) {
        appendLog(distro, `Auto-sleeping idle Linux DSH Host after ${limitMinutes}m of inactivity.`);
        await stopHost(distro).catch(() => {
        });
      }
    }
  }
  function serializeHost(distro) {
    const entry = hostsByDistro.get(distro);
    if (entry === void 0) {
      return {
        status: "stopped",
        port: state.portByDistro[distro] ?? null,
        url: null,
        authUrl: null,
        proxyPath: null,
        pid: null,
        startedAt: null,
        lastActivityAt: null,
        hasRunningSessions: false,
        lastError: null,
        logs: []
      };
    }
    return {
      status: entry.status,
      port: entry.port,
      url: entry.status === "running" ? entry.url : null,
      authUrl: entry.status === "running" ? entry.authUrl ?? entry.url : null,
      proxyPath: entry.status === "running" ? buildGuestProxyPath(distro) : null,
      pid: entry.pid,
      startedAt: entry.startedAt,
      lastActivityAt: entry.lastActivityAt,
      hasRunningSessions: entry.hasRunningSessions === true,
      lastError: entry.lastError,
      logs: entry.logs.slice(-120)
    };
  }
  function snapshot() {
    if (isGuest) {
      const envColor = typeof process.env.DSH_WORKBENCH_WSL_COLOR === "string" && process.env.DSH_WORKBENCH_WSL_COLOR !== "" ? normalizeHexColor(process.env.DSH_WORKBENCH_WSL_COLOR, resolveColor(state, guestDistro)) : resolveColor(state, guestDistro);
      const envBadge = process.env.DSH_WORKBENCH_WSL_BADGE !== void 0 ? process.env.DSH_WORKBENCH_WSL_BADGE !== "0" : state.showDistroBadge;
      return {
        mode: "guest",
        platform: process.platform,
        guestDistro,
        settings: {
          iconColorMode: state.iconColorMode,
          iconColor: envColor,
          distroColors: state.distroColors,
          showDistroBadge: envBadge
        },
        distros: [],
        wslWorkspaces: {}
      };
    }
    const hiddenSet = new Set((state.hiddenDistros ?? []).map((item) => item.toLowerCase()));
    const targetDshVersion = getTargetDshVersion();
    const distros = cachedDistros.map((item) => {
      const probe = probeByDistro.get(item.name) ?? null;
      return {
        ...item,
        hidden: hiddenSet.has(item.name.toLowerCase()),
        color: resolveColor(state, item.name),
        defaultColor: defaultColorForDistro(item.name),
        dshVersionOutdated: isDistroDshOutdated(probe),
        probe,
        host: serializeHost(item.name)
      };
    });
    return {
      mode: isWindowsController ? "controller" : "unsupported",
      platform: process.platform,
      guestDistro: null,
      cliBridgeAvailable: existsSync(CLI_BRIDGE_DIR),
      hostDshVersion,
      targetDshVersion,
      settings: {
        iconColorMode: state.iconColorMode,
        iconColor: state.iconColor,
        distroColors: state.distroColors,
        showDistroBadge: state.showDistroBadge,
        defaultPickerTab: state.defaultPickerTab,
        lastPickerTab: state.lastPickerTab,
        lastDistro: state.lastDistro,
        lastPathByDistro: state.lastPathByDistro,
        hiddenDistros: state.hiddenDistros,
        syncCliBridge: state.syncCliBridge,
        syncCredentials: state.syncCredentials,
        syncDshSettings: state.syncDshSettings,
        syncDshVersion: state.syncDshVersion !== false,
        idleSleepMinutes: state.idleSleepMinutes,
        dshVersion: state.dshVersion,
        nodeVersion: state.nodeVersion
      },
      distros,
      wslWorkspaces: state.wslWorkspaces
    };
  }
  function updateSettings(patch) {
    if (patch === null || typeof patch !== "object") return;
    if (patch.iconColorMode === "unified" || patch.iconColorMode === "per-distro") {
      state.iconColorMode = patch.iconColorMode;
    }
    if (typeof patch.iconColor === "string") {
      state.iconColor = normalizeHexColor(patch.iconColor, state.iconColor);
    }
    if (patch.distroColors !== null && typeof patch.distroColors === "object") {
      const next = { ...state.distroColors };
      for (const [k, v] of Object.entries(patch.distroColors)) {
        if (v === null || v === "") delete next[k];
        else if (typeof v === "string") next[k] = normalizeHexColor(v, defaultColorForDistro(k));
      }
      state.distroColors = next;
    }
    if (typeof patch.showDistroBadge === "boolean") state.showDistroBadge = patch.showDistroBadge;
    if (["remember", "wsl", "windows"].includes(patch.defaultPickerTab)) state.defaultPickerTab = patch.defaultPickerTab;
    if (patch.lastPickerTab === "wsl" || patch.lastPickerTab === "windows") state.lastPickerTab = patch.lastPickerTab;
    if (typeof patch.lastDistro === "string" && patch.lastDistro !== "") state.lastDistro = patch.lastDistro;
    const prevSyncDsh = state.syncDshSettings;
    if (typeof patch.syncCliBridge === "boolean") state.syncCliBridge = patch.syncCliBridge;
    if (typeof patch.syncCredentials === "boolean") state.syncCredentials = patch.syncCredentials;
    if (typeof patch.syncDshSettings === "boolean") state.syncDshSettings = patch.syncDshSettings;
    if (typeof patch.syncDshVersion === "boolean") state.syncDshVersion = patch.syncDshVersion;
    if (patch.idleSleepMinutes !== void 0) {
      const n = Number(patch.idleSleepMinutes);
      if (Number.isFinite(n) && n >= 0 && n <= 1440) state.idleSleepMinutes = Math.round(n);
    }
    if (typeof patch.dshVersion === "string" && patch.dshVersion.trim() !== "") state.dshVersion = patch.dshVersion.trim();
    if (typeof patch.nodeVersion === "string" && patch.nodeVersion.trim() !== "") state.nodeVersion = patch.nodeVersion.trim();
    if (Array.isArray(patch.hiddenDistros)) {
      state.hiddenDistros = patch.hiddenDistros.map((d) => String(d).trim()).filter(Boolean);
    }
    writeStateImpl(state);
    if (isWindowsController) {
      for (const [distro, host] of hostsByDistro.entries()) {
        if (host.status === "running") void syncGuestConfig(distro).catch(() => {
        });
      }
      if (state.syncDshSettings && !prevSyncDsh) {
        void syncDshSettingsToAllRunning().catch(() => {
        });
      }
    }
  }
  return {
    getCachedDistros: () => cachedDistros,
    getHostDshVersion: () => hostDshVersion,
    getTargetDshVersion,
    shouldAutoSyncDsh,
    hostsByDistro,
    onHostChange,
    ensureGuestCookie,
    getProxyTarget,
    isHostRunning,
    callGuest,
    touchActivity,
    listDistros,
    assertValidDistro,
    inspectDistro,
    syncGuestConfig,
    syncDshSettingsToGuest,
    syncDshSettingsToAllRunning,
    setupDistro,
    syncDistroDsh,
    startHost,
    stopHost,
    restartHost,
    checkIdleHosts,
    registerRemoteWorkspace,
    deleteRemoteWorkspace,
    syncWorkspacesFromGuest,
    upsertCachedWorkspace,
    replaceCachedWorkspaces,
    removeCachedWorkspace,
    addWslWorkspace,
    removeWslWorkspace,
    serializeHost,
    snapshot,
    updateSettings
  };
}

// shared/http.js
function jsonResponse(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body)
  });
  res.end(body);
}
function readBody(req, maxBytes = 64e3) {
  return new Promise((resolveWait, reject) => {
    let raw = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        reject(new Error("request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolveWait(raw));
    req.on("error", reject);
  });
}
function createRequestAllowed({ ctx, headerName, nonce, extraCheck = null }) {
  return function requestAllowed(req) {
    if (req.method === "GET") return true;
    if (typeof extraCheck === "function" && extraCheck(req) === true) return true;
    const header = req.headers[headerName];
    if (typeof header === "string" && header === nonce) return true;
    const origin = req.headers.origin;
    if (typeof origin !== "string") return false;
    try {
      const webServer = ctx.get("webServer");
      return webServer !== void 0 && origin === webServer.getOrigin();
    } catch {
      return false;
    }
  };
}

// plugins/wsl-bridge/src/host/guest-proxy.js
import http2 from "node:http";
var REMOTE_STREAM_MUX_PATH = "/api/remote.mux";
var WS_HANDSHAKE_TIMEOUT_MS = 1e4;
var PATCHABLE_SCRIPT_PATH_RE = /^(?:\/assets\/.+\.m?js|\/plugins(?:\/|$))/i;
var DESKTOP_PRELOAD_GLOBALS = [
  "dshDesktopBoot",
  "__DSH_LOCALE__",
  "dshOnboarding",
  "dshPlatform",
  "__DSH_DIRECTORY_PICKER__",
  "__DSH_HOST_PATHS__",
  "dshDesktop"
];
var DESKTOP_GLOBALS_ALT = DESKTOP_PRELOAD_GLOBALS.join("|");
var DESKTOP_GLOBAL_IN_RE = new RegExp(
  `(['"\`])(?:${DESKTOP_GLOBALS_ALT})\\1\\s*in\\s+(?:globalThis|window|self)\\b`,
  "g"
);
var DESKTOP_GLOBAL_PROP_RE = new RegExp(
  `\\b(?:globalThis|window|self)(?:(?:\\?\\.|\\.)(?:${DESKTOP_GLOBALS_ALT})\\b|(?:\\?\\.)?\\[(['"\`])(?:${DESKTOP_GLOBALS_ALT})\\1\\])(?!\\s*=(?!=))`,
  "g"
);
var HOP_BY_HOP_REQ_HEADERS = /* @__PURE__ */ new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "origin",
  "referer",
  "cookie",
  "sec-fetch-site",
  "accept-encoding"
]);
var STRIPPED_RES_HEADERS = /* @__PURE__ */ new Set([
  "set-cookie",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade"
]);
var FORWARDED_WS_HEADERS = [
  "sec-websocket-key",
  "sec-websocket-version",
  "sec-websocket-protocol",
  "sec-websocket-extensions",
  "user-agent"
];
function parseGuestProxyPath(pathname) {
  if (typeof pathname !== "string") return null;
  const prefix = `${GUEST_PROXY_PREFIX}/`;
  if (!pathname.startsWith(prefix)) return null;
  const remainder = pathname.slice(prefix.length);
  if (remainder === "") return null;
  const slashIdx = remainder.indexOf("/");
  const encodedDistro = slashIdx < 0 ? remainder : remainder.slice(0, slashIdx);
  if (encodedDistro === "") return null;
  let distro;
  try {
    distro = decodeURIComponent(encodedDistro);
  } catch {
    return null;
  }
  if (distro.trim() === "") return null;
  const hasTrailingSlash = slashIdx >= 0;
  const upstreamPath = slashIdx < 0 ? "/" : remainder.slice(slashIdx) || "/";
  return { distro, encodedDistro, hasTrailingSlash, upstreamPath };
}
function patchGuestIndexHtml(html, { winOrigin, proxyPrefix }) {
  const streamTarget = JSON.stringify(`${winOrigin}${proxyPrefix}`).replaceAll("<", "\\u003c");
  const headInjection = `<script>(function(){var p=location.protocol;globalThis.__DSH_TRANSPORT__={ownsHost:true,streamBaseUrl:(p==="http:"||p==="https:")?document.baseURI:${streamTarget}};var r=document.documentElement;function c(){if(!r)return;if(r.hasAttribute("data-platform"))r.removeAttribute("data-platform");if(r.hasAttribute("data-windows-titlebar"))r.removeAttribute("data-windows-titlebar");if(r.hasAttribute("data-fullscreen"))r.removeAttribute("data-fullscreen");if(r.style&&r.style.getPropertyValue("--dsh-windows-titlebar-height"))r.style.removeProperty("--dsh-windows-titlebar-height");}c();try{if(r&&typeof MutationObserver==="function")new MutationObserver(c).observe(r,{attributes:true,attributeFilter:["data-platform","data-windows-titlebar","data-fullscreen","style"]});}catch(e){}if(typeof window!=="undefined"&&typeof window.addEventListener==="function")window.addEventListener("DOMContentLoaded",c);})()</script><style>[data-windows-menu]{display:none!important}</style>`;
  const openHead = /<head(?:\s[^>]*)?>/i.exec(html);
  if (openHead === null) return `${headInjection}${html}`;
  const insertAt = openHead.index + openHead[0].length;
  return `${html.slice(0, insertAt)}${headInjection}${html.slice(insertAt)}`;
}
function patchGuestEntryScript(source) {
  if (typeof source !== "string") return source;
  let hasMatch = false;
  for (const name of DESKTOP_PRELOAD_GLOBALS) {
    if (source.includes(name)) {
      hasMatch = true;
      break;
    }
  }
  if (!hasMatch) return source;
  return source.replace(DESKTOP_GLOBAL_IN_RE, "(false)").replace(DESKTOP_GLOBAL_PROP_RE, "undefined");
}
function isLoopbackHostHeader(hostHeader) {
  if (typeof hostHeader !== "string" || hostHeader === "") return false;
  try {
    const parsed = new URL(`http://${hostHeader}`);
    return parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost" || parsed.hostname === "[::1]";
  } catch {
    return false;
  }
}
function admitProxyRequest(ctx, req, peer = void 0) {
  if (peer !== void 0 && peer !== null) {
    if (peer.signal?.aborted) {
      return { ok: false, status: 401 };
    }
    return { ok: true, status: 200 };
  }
  const connection = ctx.get("connection");
  if (connection !== void 0 && typeof connection.admit === "function") {
    const admission = connection.admit(req);
    if (admission !== null && typeof admission === "object" && "rejection" in admission) {
      return { ok: false, status: Number(admission.rejection) || 403 };
    }
    return { ok: true, status: 200 };
  }
  if (!isLoopbackHostHeader(req.headers?.host)) {
    return { ok: false, status: 403 };
  }
  return { ok: true, status: 200 };
}
function buildUpstreamRequestHeaders(reqHeaders, target, { stripConditional = false } = {}) {
  const out = {};
  for (const [rawKey, rawValue] of Object.entries(reqHeaders ?? {})) {
    const key = rawKey.toLowerCase();
    if (HOP_BY_HOP_REQ_HEADERS.has(key) || rawValue === void 0) continue;
    if (stripConditional && (key === "if-none-match" || key === "if-modified-since")) continue;
    out[key] = rawValue;
  }
  out.host = `127.0.0.1:${target.port}`;
  out.origin = target.origin;
  out["sec-fetch-site"] = "same-origin";
  out["accept-encoding"] = "identity";
  if (typeof target.authCookie === "string" && target.authCookie !== "") {
    out.cookie = target.authCookie;
  }
  return out;
}
function filterUpstreamResponseHeaders(upstreamHeaders, { stripCaching = false } = {}) {
  const out = {};
  for (const [rawKey, rawValue] of Object.entries(upstreamHeaders ?? {})) {
    const key = rawKey.toLowerCase();
    if (STRIPPED_RES_HEADERS.has(key) || rawValue === void 0) continue;
    if (stripCaching && (key === "content-length" || key === "content-encoding" || key === "etag" || key === "cache-control")) {
      continue;
    }
    out[key] = rawValue;
  }
  return out;
}
function writeSocketRejection(socket, status) {
  try {
    if (!socket.destroyed) {
      const reason = http2.STATUS_CODES[status] ?? "Error";
      socket.end(`HTTP/1.1 ${status} ${reason}\r
Connection: close\r
Content-Length: 0\r
\r
`);
    }
  } catch {
    socket.destroy();
  }
}
function resolveWinOrigin(webServer, req) {
  try {
    if (typeof webServer?.getOrigin === "function") return webServer.getOrigin();
  } catch {
  }
  const proto = webServer?.protocol ?? "http:";
  if (Number.isInteger(webServer?.port)) return `${proto}//127.0.0.1:${webServer.port}`;
  if (typeof req?.headers?.host === "string" && req.headers.host !== "") return `${proto}//${req.headers.host}`;
  return "http://127.0.0.1";
}
function registerGuestProxy(ctx, { hostManager }) {
  const upgradeDisposers = /* @__PURE__ */ new Map();
  const cookieRefreshes = /* @__PURE__ */ new Map();
  async function refreshProxyTarget(distro, rejected) {
    if (typeof hostManager.ensureGuestCookie !== "function") return null;
    const current = await hostManager.getProxyTarget(distro);
    if (current === null || current.port !== rejected.port) return null;
    if (current.authCookie && current.authCookie !== rejected.authCookie) return current;
    let refresh = cookieRefreshes.get(distro);
    if (refresh?.port !== current.port) {
      const pending = hostManager.ensureGuestCookie(distro, { forceRefresh: true });
      refresh = { port: current.port, pending };
      cookieRefreshes.set(distro, refresh);
    }
    try {
      const freshCookie = await refresh.pending;
      if (!freshCookie || freshCookie === rejected.authCookie) return null;
      const latest = await hostManager.getProxyTarget(distro);
      return latest?.port === current.port ? { ...latest, authCookie: freshCookie } : null;
    } finally {
      if (cookieRefreshes.get(distro) === refresh) cookieRefreshes.delete(distro);
    }
  }
  async function proxyHttpRequest(webServer, req, res, peer) {
    const admitted = admitProxyRequest(ctx, req, peer);
    if (!admitted.ok) {
      res.writeHead(admitted.status, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end(admitted.status === 401 ? "unauthorized" : "forbidden");
      return;
    }
    let parsedUrl;
    try {
      parsedUrl = new URL(req.url ?? "/", "http://dsh.invalid");
    } catch {
      res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
      res.end("bad request");
      return;
    }
    const parsed = parseGuestProxyPath(parsedUrl.pathname);
    if (parsed === null) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("not found");
      return;
    }
    if (!parsed.hasTrailingSlash) {
      res.writeHead(308, {
        location: `${GUEST_PROXY_PREFIX}/${parsed.encodedDistro}/${parsedUrl.search}`,
        "cache-control": "no-store"
      });
      res.end();
      return;
    }
    const target = await hostManager.getProxyTarget(parsed.distro);
    if (target === null) {
      res.writeHead(503, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end(`WSL Linux DSH Host for "${parsed.distro}" is not running.`);
      return;
    }
    const method = req.method ?? "GET";
    const canRetryOn401 = method === "GET" || method === "HEAD";
    const isIndexPath = method === "GET" && (parsed.upstreamPath === "/" || parsed.upstreamPath === "/index.html");
    const isPatchableScriptPath = method === "GET" && PATCHABLE_SCRIPT_PATH_RE.test(parsed.upstreamPath);
    const upstreamPathWithSearch = `${parsed.upstreamPath}${parsedUrl.search}`;
    const proxyPrefix = buildGuestProxyPath(parsed.distro);
    const winOrigin = resolveWinOrigin(webServer, req);
    const forwardOnce = (currentTarget, allowRetry) => new Promise((resolveDone) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolveDone();
      };
      const upstreamReq = http2.request({
        hostname: "127.0.0.1",
        port: currentTarget.port,
        path: upstreamPathWithSearch,
        method,
        headers: buildUpstreamRequestHeaders(req.headers, currentTarget, {
          stripConditional: isIndexPath || isPatchableScriptPath
        })
      }, (upstreamRes) => {
        const status = upstreamRes.statusCode ?? 502;
        if (status === 401 && allowRetry && typeof hostManager.ensureGuestCookie === "function") {
          upstreamRes.resume();
          void refreshProxyTarget(parsed.distro, currentTarget).then((freshTarget) => {
            if (freshTarget !== null) {
              return forwardOnce(freshTarget, false);
            }
            if (!res.headersSent) {
              res.writeHead(401, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
              res.end("WSL Linux DSH Host authentication failed; restart the WSL Host in Settings.");
            }
            return void 0;
          }).catch(() => {
            if (!res.headersSent) {
              res.writeHead(502, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
              res.end("Failed to refresh WSL Linux DSH Host session.");
            }
          }).finally(done);
          return;
        }
        const contentType = String(upstreamRes.headers["content-type"] ?? "").toLowerCase();
        const isIndexHtml = isIndexPath && status === 200 && contentType.includes("text/html");
        const isPatchableScript = isPatchableScriptPath && status === 200 && (contentType.includes("javascript") || contentType.includes("ecmascript"));
        if (isIndexHtml || isPatchableScript) {
          const chunks = [];
          upstreamRes.on("data", (chunk) => chunks.push(chunk));
          upstreamRes.on("error", () => {
            if (!res.headersSent) {
              res.writeHead(502, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
              res.end("WSL Linux DSH Host response error.");
            } else {
              res.destroy();
            }
            done();
          });
          upstreamRes.on("end", () => {
            const rawText = Buffer.concat(chunks).toString("utf8");
            const patched = isIndexHtml ? patchGuestIndexHtml(rawText, { winOrigin, proxyPrefix }) : patchGuestEntryScript(rawText);
            const buf = Buffer.from(patched, "utf8");
            const headers2 = filterUpstreamResponseHeaders(upstreamRes.headers, { stripCaching: true });
            headers2["cache-control"] = "no-store";
            headers2["content-length"] = String(buf.byteLength);
            if (!res.headersSent) {
              res.writeHead(200, headers2);
              res.end(buf);
            }
            done();
          });
          return;
        }
        const headers = filterUpstreamResponseHeaders(upstreamRes.headers);
        if (!res.headersSent) res.writeHead(status, headers);
        upstreamRes.pipe(res);
        upstreamRes.on("end", done);
        upstreamRes.on("error", () => {
          try {
            res.destroy();
          } catch {
          }
          done();
        });
      });
      upstreamReq.on("error", () => {
        if (!res.headersSent) {
          res.writeHead(502, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
          res.end(`Failed to reach WSL Linux DSH Host for "${parsed.distro}".`);
        } else {
          try {
            res.destroy();
          } catch {
          }
        }
        done();
      });
      res.on("close", () => {
        if (!res.writableEnded) {
          try {
            upstreamReq.destroy();
          } catch {
          }
        }
      });
      if (method === "GET" || method === "HEAD") {
        upstreamReq.end();
      } else {
        req.pipe(upstreamReq);
      }
    });
    await forwardOnce(target, canRetryOn401);
  }
  async function proxyUpgradeRequest(distro, req, clientSocket, head, peer) {
    const admitted = admitProxyRequest(ctx, req, peer);
    if (!admitted.ok) {
      writeSocketRejection(clientSocket, admitted.status);
      return;
    }
    const target = await hostManager.getProxyTarget(distro);
    if (target === null) {
      writeSocketRejection(clientSocket, 503);
      return;
    }
    const search = new URL(req.url ?? "/", "http://dsh.invalid").search;
    const connect = (currentTarget, retryAuth) => {
      if (clientSocket.destroyed) return;
      const headers = {
        host: `127.0.0.1:${currentTarget.port}`,
        origin: currentTarget.origin,
        "sec-fetch-site": "same-origin",
        upgrade: "websocket",
        connection: "Upgrade"
      };
      if (currentTarget.authCookie) headers.cookie = currentTarget.authCookie;
      for (const key of FORWARDED_WS_HEADERS) {
        const value = req.headers?.[key];
        if (typeof value === "string" && value !== "") headers[key] = value;
      }
      const handshake = http2.request({
        hostname: "127.0.0.1",
        port: currentTarget.port,
        path: `${REMOTE_STREAM_MUX_PATH}${search}`,
        headers,
        agent: false,
        timeout: WS_HANDSHAKE_TIMEOUT_MS
      });
      const cancelHandshake = () => handshake.destroy();
      clientSocket.once("close", cancelHandshake);
      handshake.once("close", () => clientSocket.off("close", cancelHandshake));
      handshake.once("timeout", cancelHandshake);
      handshake.once("error", () => writeSocketRejection(clientSocket, 502));
      handshake.once("response", (response) => {
        response.resume();
        const status = response.statusCode ?? 502;
        if (status === 401 && retryAuth && !clientSocket.destroyed) {
          void refreshProxyTarget(distro, currentTarget).then((freshTarget) => {
            if (freshTarget === null) writeSocketRejection(clientSocket, status);
            else connect(freshTarget, false);
          }).catch(() => writeSocketRejection(clientSocket, 502));
        } else {
          writeSocketRejection(clientSocket, status >= 400 ? status : 502);
        }
      });
      handshake.once("upgrade", (response, upstream, upstreamHead) => {
        clientSocket.off("close", cancelHandshake);
        if (clientSocket.destroyed) {
          upstream.destroy();
          return;
        }
        const cleanup = () => {
          upstream.destroy();
          clientSocket.destroy();
        };
        upstream.setTimeout(0);
        upstream.setNoDelay(true);
        clientSocket.setNoDelay?.(true);
        upstream.once("error", cleanup);
        clientSocket.once("error", cleanup);
        upstream.once("close", cleanup);
        clientSocket.once("close", cleanup);
        const lines = ["HTTP/1.1 101 Switching Protocols"];
        for (let i = 0; i < response.rawHeaders.length; i += 2) {
          const name = response.rawHeaders[i];
          if (name.toLowerCase() !== "set-cookie") lines.push(`${name}: ${response.rawHeaders[i + 1]}`);
        }
        clientSocket.write(`${lines.join("\r\n")}\r
\r
`);
        if (upstreamHead.length > 0) clientSocket.write(upstreamHead);
        if (head.length > 0) upstream.write(head);
        upstream.pipe(clientSocket);
        clientSocket.pipe(upstream);
      });
      handshake.end();
    };
    connect(target, true);
  }
  ctx.effect(() => {
    let activeWebServer = null;
    let disposePrefix = null;
    const clearAllUpgrades = () => {
      for (const dispose of upgradeDisposers.values()) {
        try {
          dispose();
        } catch {
        }
      }
      upgradeDisposers.clear();
    };
    const syncUpgradeRoute = (distro, running) => {
      const existing = upgradeDisposers.get(distro);
      if (!running || activeWebServer === null || typeof activeWebServer.registerUpgrade !== "function") {
        if (existing !== void 0) {
          upgradeDisposers.delete(distro);
          try {
            existing();
          } catch {
          }
        }
        return;
      }
      if (existing !== void 0) return;
      const upgradePath = `${GUEST_PROXY_PREFIX}/${encodeURIComponent(distro)}${REMOTE_STREAM_MUX_PATH}`;
      try {
        const dispose = activeWebServer.registerUpgrade({
          path: upgradePath,
          handler: (req, socket, head, peer) => proxyUpgradeRequest(distro, req, socket, head, peer)
        });
        upgradeDisposers.set(distro, dispose);
      } catch {
      }
    };
    const attach = () => {
      const webServer = ctx.get("webServer");
      if (webServer === void 0) {
        if (disposePrefix !== null) {
          try {
            disposePrefix();
          } catch {
          }
          disposePrefix = null;
        }
        clearAllUpgrades();
        activeWebServer = null;
        return;
      }
      if (activeWebServer === webServer && disposePrefix !== null) return;
      if (disposePrefix !== null) {
        try {
          disposePrefix();
        } catch {
        }
        disposePrefix = null;
      }
      clearAllUpgrades();
      activeWebServer = webServer;
      disposePrefix = webServer.register({
        kind: "prefix",
        path: GUEST_PROXY_PREFIX,
        handler: (req, res, peer) => proxyHttpRequest(webServer, req, res, peer)
      });
      if (hostManager.hostsByDistro instanceof Map) {
        for (const [distro, entry] of hostManager.hostsByDistro.entries()) {
          if (entry?.status === "running") syncUpgradeRoute(distro, true);
        }
      }
    };
    const offHostChange = typeof hostManager.onHostChange === "function" ? hostManager.onHostChange((distro, running) => syncUpgradeRoute(distro, running)) : () => {
    };
    const onService = (name) => {
      if (name === "webServer") attach();
    };
    attach();
    const offService = ctx.on("internal/service", onService);
    return () => {
      offHostChange();
      offService();
      clearAllUpgrades();
      if (disposePrefix !== null) {
        try {
          disposePrefix();
        } catch {
        }
        disposePrefix = null;
      }
      activeWebServer = null;
    };
  }, "dsh-workbench-wsl-bridge: guest reverse proxy");
}

// plugins/wsl-bridge/src/host/linux-fs.js
import { mkdirSync as mkdirSync2, readdirSync, realpathSync, statSync } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { dirname as dirname3, join as join4, resolve as resolve2 } from "node:path";
function listLocalLinuxDir(rawPath, showHidden = false) {
  const home = homedir2();
  const raw = typeof rawPath === "string" ? rawPath.trim() : "";
  let target;
  if (raw === "" || raw === "~") target = home;
  else if (raw.startsWith("~/")) target = join4(home, raw.slice(2));
  else target = raw;
  target = resolve2(target);
  let st;
  try {
    st = statSync(target);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : `Not accessible: ${target}`, home };
  }
  if (!st.isDirectory()) {
    return { ok: false, error: `Not a directory: ${target}`, home };
  }
  let dirEntries;
  try {
    dirEntries = readdirSync(target, { withFileTypes: true });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error), home };
  }
  const entries = [];
  let truncated = false;
  for (const dirent of dirEntries) {
    const name = dirent.name;
    if (!showHidden && name.startsWith(".")) continue;
    const full = join4(target, name);
    let isDir = dirent.isDirectory();
    const isSymlink = dirent.isSymbolicLink();
    if (!isDir && isSymlink) {
      try {
        isDir = statSync(full).isDirectory();
      } catch {
        continue;
      }
    }
    if (!isDir) continue;
    entries.push({
      name,
      path: full,
      isSymlink,
      hidden: name.startsWith(".")
    });
    if (entries.length >= 500) {
      truncated = true;
      break;
    }
  }
  entries.sort((a, b) => Number(a.hidden) - Number(b.hidden) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  const parent = target === "/" ? null : dirname3(target);
  return {
    ok: true,
    path: target,
    parent,
    home,
    truncated,
    entries
  };
}
function createLocalLinuxDir(parentPath, folderName) {
  const cleanName = String(folderName ?? "").trim();
  if (cleanName === "" || cleanName === "." || cleanName === ".." || /[/\\\0]/.test(cleanName)) {
    throw new Error("Invalid folder name.");
  }
  const home = homedir2();
  const rawBase = typeof parentPath === "string" ? parentPath.trim() : "";
  const base = rawBase === "" || rawBase === "~" ? home : rawBase.startsWith("~/") ? join4(home, rawBase.slice(2)) : rawBase;
  const target = resolve2(base, cleanName);
  mkdirSync2(target, { recursive: true });
  let canonical = target;
  try {
    canonical = realpathSync(target);
  } catch {
  }
  return { path: canonical };
}
function createLinuxFs({ assertValidDistro, callGuest, isHostRunning }) {
  async function listLinuxDir(distro, rawPath, showHidden = false) {
    await assertValidDistro(distro);
    const targetArg = typeof rawPath === "string" && rawPath.trim() !== "" ? rawPath.trim() : "~";
    if (typeof isHostRunning === "function" && isHostRunning(distro) && typeof callGuest === "function") {
      const remote = await callGuest(distro, {
        action: "guest-list-dir",
        path: targetArg,
        showHidden: showHidden === true
      }, 1e4);
      if (remote.ok && remote.body !== null && typeof remote.body === "object") {
        if (remote.body.ok === true) {
          return {
            ok: true,
            distro,
            path: remote.body.path,
            parent: remote.body.parent ?? null,
            home: remote.body.home ?? "~",
            truncated: remote.body.truncated === true,
            entries: Array.isArray(remote.body.entries) ? remote.body.entries : [],
            viaGuestHost: true
          };
        }
        return { ok: false, error: remote.body.error || "Directory not accessible", home: remote.body.home };
      }
    }
    const pyScript = `
import os, json, sys
raw = sys.argv[1]
show_hidden = sys.argv[2] == '1'
home = os.path.expanduser('~')
if raw == '~' or raw == '':
    target = home
elif raw.startswith('~/'):
    target = os.path.join(home, raw[2:])
else:
    target = raw
target = os.path.abspath(target)
if not os.path.isdir(target):
    print(json.dumps({"ok": False, "error": f"Not a directory: {target}", "home": home}))
    sys.exit(0)
entries = []
truncated = False
try:
    with os.scandir(target) as it:
        for entry in it:
            name = entry.name
            if not show_hidden and name.startswith('.'):
                continue
            try:
                is_dir = entry.is_dir(follow_symlinks=True)
                is_link = entry.is_symlink()
            except OSError:
                continue
            if not is_dir:
                continue
            entries.append({
                "name": name,
                "path": os.path.join(target, name),
                "isSymlink": is_link,
                "hidden": name.startswith('.'),
            })
            if len(entries) >= 500:
                truncated = True
                break
except OSError as e:
    print(json.dumps({"ok": False, "error": str(e), "home": home}))
    sys.exit(0)
entries.sort(key=lambda item: (item["hidden"], item["name"].lower()))
parent = os.path.dirname(target) if target != '/' else None
print(json.dumps({
    "ok": True,
    "path": target,
    "parent": parent,
    "home": home,
    "truncated": truncated,
    "entries": entries,
}))
`;
    const shFallback = `
raw="$1"
show_hidden="$2"
if [ -z "$raw" ] || [ "$raw" = "~" ]; then
  target="$HOME"
elif [ "\${raw#~/}" != "$raw" ]; then
  target="$HOME/\${raw#~/}"
else
  target="$raw"
fi
cd "$target" 2>/dev/null || { echo "ERR:Not a directory: $target"; exit 0; }
target=$(pwd -P)
parent=$(dirname "$target")
[ "$target" = "/" ] && parent=""
printf "PATH=%s\\nPARENT=%s\\nHOME=%s\\n" "$target" "$parent" "$HOME"
for entry in "$target"/* "$target"/.[!.]* "$target"/..?*; do
  [ -e "$entry" ] || continue
  [ -d "$entry" ] || continue
  base=$(basename "$entry")
  case "$base" in
    .*) [ "$show_hidden" = "1" ] || continue ;;
  esac
  link=0
  [ -L "$entry" ] && link=1
  printf "DIR=%s\\t%s\\n" "$link" "$base"
done
`;
    let res = await runWsl(["-d", distro, "--", "python3", "-", targetArg, showHidden ? "1" : "0"], { timeoutMs: 12e3, stdinText: pyScript });
    if (res.ok && res.out.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(res.out.trim());
        if (parsed.ok) {
          return {
            ok: true,
            distro,
            path: parsed.path,
            parent: parsed.parent,
            home: parsed.home,
            truncated: parsed.truncated === true,
            entries: parsed.entries,
            viaGuestHost: false
          };
        }
        return { ok: false, error: parsed.error || "Directory not accessible", home: parsed.home };
      } catch {
      }
    }
    res = await runWsl(["-d", distro, "--", "sh", "-s", "--", targetArg, showHidden ? "1" : "0"], { timeoutMs: 12e3, stdinText: shFallback });
    if (!res.ok) return { ok: false, error: res.err || "Failed to list directory." };
    const lines = res.out.split("\n");
    if (lines[0]?.startsWith("ERR:")) return { ok: false, error: lines[0].slice(4) };
    let curPath = targetArg;
    let parent = null;
    let home = "/";
    const entries = [];
    for (const line of lines) {
      if (line.startsWith("PATH=")) curPath = line.slice(5);
      else if (line.startsWith("PARENT=")) parent = line.slice(7) || null;
      else if (line.startsWith("HOME=")) home = line.slice(5);
      else if (line.startsWith("DIR=")) {
        const tab = line.indexOf("	");
        if (tab > 4) {
          const isSymlink = line.slice(4, tab) === "1";
          const name = line.slice(tab + 1);
          const full = curPath === "/" ? `/${name}` : `${curPath}/${name}`;
          entries.push({ name, path: full, isSymlink, hidden: name.startsWith(".") });
        }
      }
    }
    entries.sort((a, b) => Number(a.hidden) - Number(b.hidden) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    return {
      ok: true,
      distro,
      path: curPath,
      parent,
      home,
      truncated: false,
      entries,
      viaGuestHost: false
    };
  }
  async function createLinuxDir(distro, parentPath, folderName) {
    await assertValidDistro(distro);
    const cleanName = String(folderName ?? "").trim();
    if (cleanName === "" || cleanName === "." || cleanName === ".." || /[/\\\0]/.test(cleanName)) {
      throw new Error("Invalid folder name.");
    }
    const base = typeof parentPath === "string" && parentPath.trim() !== "" ? parentPath.trim() : "~";
    if (typeof isHostRunning === "function" && isHostRunning(distro) && typeof callGuest === "function") {
      const remote = await callGuest(distro, {
        action: "guest-mkdir",
        parentPath: base,
        name: cleanName
      }, 1e4);
      if (remote.ok && remote.body?.ok === true && typeof remote.body.path === "string") {
        return { path: remote.body.path, viaGuestHost: true };
      }
    }
    const sh = 'base="$1"; name="$2"; [ "$base" = "~" ] && base="$HOME"; target="${base%/}/$name"; mkdir -p -- "$target" && cd "$target" && pwd -P';
    const res = await runWsl(["-d", distro, "--", "sh", "-s", "--", base, cleanName], { timeoutMs: 1e4, stdinText: sh });
    if (!res.ok) throw new Error(res.err || "Failed to create directory.");
    const createdPath = res.out.trim().split("\n").pop() ?? `${base.replace(/\/+$/, "")}/${cleanName}`;
    return { path: createdPath, viaGuestHost: false };
  }
  return { listLinuxDir, createLinuxDir };
}

// plugins/wsl-bridge/src/host/http.js
function registerHttpRoute(ctx, {
  nonce,
  guestToken,
  isGuest,
  isWindowsController,
  guestDistro,
  hostManager,
  linuxFs
}) {
  const requestAllowed = createRequestAllowed({
    ctx,
    headerName: "x-dsh-workbench-wsl-bridge",
    nonce,
    extraCheck: (req) => {
      if (!isGuest || guestToken === null) return false;
      const provided = req.headers["x-dsh-workbench-wsl-token"];
      return typeof provided === "string" && provided === guestToken;
    }
  });
  ctx.effect(() => {
    let detach = null;
    const attach = () => {
      const webServer = ctx.get("webServer");
      if (webServer === void 0) {
        if (detach !== null) {
          detach();
          detach = null;
        }
        return;
      }
      if (detach !== null) return;
      const disposeRoute = webServer.register({
        kind: "exact",
        path: ROUTE_PATH,
        auth: isGuest ? (req) => {
          const provided = req?.headers instanceof Headers ? req.headers.get("x-dsh-workbench-wsl-token") : req?.headers?.["x-dsh-workbench-wsl-token"];
          return guestToken !== null && typeof provided === "string" && provided === guestToken ? "anonymous" : "required";
        } : "required",
        handler: async (req, res) => {
          if (!requestAllowed(req)) {
            jsonResponse(res, 403, { ok: false, error: "forbidden" });
            return;
          }
          try {
            if (req.method === "GET") {
              if (isWindowsController && hostManager.getCachedDistros().length === 0) {
                await hostManager.listDistros();
              }
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() });
              return;
            }
            if (req.method !== "POST") {
              jsonResponse(res, 405, { ok: false, error: "method not allowed" });
              return;
            }
            const raw = await readBody(req, 512e3);
            let payload;
            try {
              payload = raw === "" ? {} : JSON.parse(raw);
            } catch {
              jsonResponse(res, 400, { ok: false, error: "invalid JSON body" });
              return;
            }
            const action = payload?.action;
            if (isGuest && action === "guest-list-dir") {
              const result = listLocalLinuxDir(payload?.path, payload?.showHidden === true);
              jsonResponse(res, 200, result);
              return;
            }
            if (isGuest && action === "guest-mkdir") {
              const created = createLocalLinuxDir(payload?.parentPath, payload?.name);
              jsonResponse(res, 200, { ok: true, ...created });
              return;
            }
            if (isGuest && action === "guest-create-workspace") {
              const targetPath = typeof payload.path === "string" ? payload.path.trim() : "";
              if (targetPath === "" || !targetPath.startsWith("/")) {
                jsonResponse(res, 400, { ok: false, error: "Invalid Linux workspace path." });
                return;
              }
              const registry = ctx.get("workspaceRegistry");
              if (registry === void 0 || typeof registry.create !== "function") {
                jsonResponse(res, 503, { ok: false, error: "workspaceRegistry unavailable" });
                return;
              }
              const title = typeof payload.title === "string" && payload.title.trim() !== "" ? payload.title.trim() : void 0;
              const created = await registry.create(targetPath, title);
              jsonResponse(res, 200, {
                ok: true,
                workspace: {
                  workspaceId: created?.workspaceId ?? created?.id ?? null,
                  path: created?.path ?? targetPath,
                  title: created?.title ?? workspaceTitleFromPath(created?.path ?? targetPath)
                }
              });
              return;
            }
            if (isGuest && action === "guest-delete-workspace") {
              const workspaceId = typeof payload.workspaceId === "string" ? payload.workspaceId.trim() : "";
              if (workspaceId === "") {
                jsonResponse(res, 400, { ok: false, error: "workspaceId is required." });
                return;
              }
              const registry = ctx.get("workspaceRegistry");
              if (registry === void 0 || typeof registry.delete !== "function") {
                jsonResponse(res, 503, { ok: false, error: "workspaceRegistry unavailable" });
                return;
              }
              const deleted = await registry.delete(workspaceId);
              jsonResponse(res, 200, { ok: true, deleted: deleted === true });
              return;
            }
            if (isGuest && action === "guest-list-workspaces") {
              const registry = ctx.get("workspaceRegistry");
              if (registry === void 0 || typeof registry.list !== "function") {
                jsonResponse(res, 503, { ok: false, error: "workspaceRegistry unavailable" });
                return;
              }
              const entities = registry.list() ?? [];
              const workspaces = entities.map((entity) => ({
                workspaceId: entity?.workspaceId ?? entity?.id ?? null,
                path: entity?.path ?? "",
                title: entity?.title ?? workspaceTitleFromPath(entity?.path ?? ""),
                sessionIds: Array.isArray(entity?.sessionIds) ? [...entity.sessionIds] : []
              }));
              jsonResponse(res, 200, { ok: true, distro: guestDistro, workspaces });
              return;
            }
            if (isGuest && action === "guest-auth-url") {
              const webServer2 = ctx.get("webServer");
              const connection = ctx.get("connection");
              const origin = typeof webServer2?.getOrigin === "function" ? webServer2.getOrigin() : Number.isInteger(webServer2?.port) ? `${webServer2.protocol ?? "http:"}//127.0.0.1:${webServer2.port}` : null;
              let authUrl = origin !== null && typeof connection?.authenticatedUrl === "function" ? connection.authenticatedUrl(origin) : null;
              if (authUrl === null && origin !== null && webServer2 !== void 0 && typeof ctx.emit === "function") {
                const entries = [];
                ctx.emit(webServer2, "webserver/entry-url", origin, entries);
                const matched = entries.find((entry) => typeof entry?.url === "string" && entry.url.includes("token="));
                authUrl = matched?.url ?? entries.find((entry) => typeof entry?.url === "string")?.url ?? null;
              }
              authUrl ??= origin;
              jsonResponse(res, 200, { ok: authUrl !== null, url: origin, authUrl });
              return;
            }
            if (isGuest && action === "guest-sync-settings") {
              const result = await applyGuestSettingsSync(ctx, payload?.sections);
              jsonResponse(res, result.ok ? 200 : 400, result);
              return;
            }
            if (action === "settings") {
              hostManager.updateSettings(payload?.patch);
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() });
              return;
            }
            if (!isWindowsController) {
              jsonResponse(res, 400, { ok: false, error: "WSL Host management is only available on Windows." });
              return;
            }
            if (action === "refresh") {
              const distros = await hostManager.listDistros();
              if (payload?.deep === true) {
                const hiddenSet = new Set((hostManager.snapshot().settings?.hiddenDistros ?? []).map((h) => h.toLowerCase()));
                const visible = distros.filter((d) => !hiddenSet.has(d.name.toLowerCase()));
                await Promise.all(visible.map((d) => hostManager.inspectDistro(d.name).catch(() => null)));
              }
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "inspect") {
              const probe = await hostManager.inspectDistro(payload?.distro);
              jsonResponse(res, 200, { ok: true, nonce, probe, state: hostManager.snapshot() });
              return;
            }
            if (action === "list-dir") {
              const result = await linuxFs.listLinuxDir(payload?.distro, payload?.path, payload?.showHidden === true);
              jsonResponse(res, 200, { ...result, nonce });
              return;
            }
            if (action === "mkdir") {
              const created = await linuxFs.createLinuxDir(payload?.distro, payload?.parentPath, payload?.name);
              jsonResponse(res, 200, { ok: true, nonce, ...created });
              return;
            }
            if (action === "add-wsl-workspace") {
              const result = await hostManager.addWslWorkspace(payload?.distro, payload?.linuxPath);
              jsonResponse(res, result.ok ? 200 : 500, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "remove-wsl-workspace") {
              const result = await hostManager.removeWslWorkspace(payload?.distro, {
                workspaceId: typeof payload?.workspaceId === "string" ? payload.workspaceId : null,
                path: typeof payload?.path === "string" ? payload.path : null
              });
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "sync-wsl-snapshot") {
              hostManager.replaceCachedWorkspaces(payload?.distro, payload?.workspaces, {
                hasRunningSessions: typeof payload?.hasRunningSessions === "boolean" ? payload.hasRunningSessions : void 0
              });
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "sync-workspaces-from-host") {
              const result = await hostManager.syncWorkspacesFromGuest(payload?.distro);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "setup-host") {
              const result = await hostManager.setupDistro(payload?.distro);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "sync-dsh-version") {
              const result = await hostManager.syncDistroDsh(payload?.distro);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "start-host") {
              const result = await hostManager.startHost(payload?.distro);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "stop-host") {
              const result = await hostManager.stopHost(payload?.distro);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "restart-host") {
              const result = await hostManager.restartHost(payload?.distro);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "sync-dsh-settings") {
              const result = typeof payload?.distro === "string" && payload.distro.trim() !== "" ? await hostManager.syncDshSettingsToGuest(payload.distro.trim()) : await hostManager.syncDshSettingsToAllRunning();
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "sync-workspace") {
              const result = await hostManager.registerRemoteWorkspace(payload?.distro, payload?.linuxPath);
              if (result.ok && result.body?.workspace) {
                hostManager.upsertCachedWorkspace(payload?.distro, result.body.workspace);
              }
              jsonResponse(res, 200, { ok: result.ok === true, skipped: result.skipped === true, nonce, state: hostManager.snapshot() });
              return;
            }
            jsonResponse(res, 400, { ok: false, error: `unknown action "${String(action)}"` });
          } catch (error) {
            jsonResponse(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) });
          }
        }
      });
      const disposeInject = ctx.on("webserver/index-inject", (table) => {
        table.push({
          kind: "global",
          name: "__DSH_WORKBENCH_WSL_BRIDGE__",
          value: {
            endpoint: ROUTE_PATH,
            nonce,
            mode: isGuest ? "guest" : isWindowsController ? "controller" : "unsupported",
            guestDistro
          }
        });
      });
      detach = () => {
        try {
          disposeInject();
        } catch {
        }
        try {
          disposeRoute();
        } catch {
        }
      };
    };
    const onService = (name) => {
      if (name === "webServer") attach();
    };
    attach();
    const off = ctx.on("internal/service", onService);
    return () => {
      off();
      if (detach !== null) {
        detach();
        detach = null;
      }
    };
  }, "dsh-workbench-wsl-bridge: http route");
  if (isWindowsController) {
    registerGuestProxy(ctx, { hostManager });
  }
}

// plugins/wsl-bridge/src/host/index.js
var inject = [];
function apply(ctx, config) {
  const cfg = config !== null && typeof config === "object" ? config : {};
  const guestDistro = detectCurrentWslDistro();
  const isWindowsController = process.platform === "win32";
  const isGuest = guestDistro !== null;
  const state = readState(cfg);
  const nonce = randomBytes2(16).toString("hex");
  const guestToken = typeof process.env.DSH_WORKBENCH_WSL_TOKEN === "string" && process.env.DSH_WORKBENCH_WSL_TOKEN !== "" ? process.env.DSH_WORKBENCH_WSL_TOKEN : null;
  const hostManager = createHostManager({ ctx, cfg, state, isWindowsController, isGuest, guestDistro });
  const linuxFs = createLinuxFs({
    assertValidDistro: hostManager.assertValidDistro,
    callGuest: hostManager.callGuest,
    isHostRunning: hostManager.isHostRunning
  });
  registerHttpRoute(ctx, {
    nonce,
    guestToken,
    isGuest,
    isWindowsController,
    guestDistro,
    hostManager,
    linuxFs
  });
  ctx.effect(() => {
    let disposed = false;
    let idleTimer = null;
    let settingsSyncTimer = null;
    let offSettings = null;
    if (isWindowsController) {
      void (async () => {
        const distros = await hostManager.listDistros();
        if (disposed) return;
        const hiddenSet = new Set(state.hiddenDistros.map((item) => item.toLowerCase()));
        const autoConnect = cfg.autoConnectOnBoot !== false;
        for (const item of distros) {
          if (hiddenSet.has(item.name.toLowerCase())) continue;
          const savedWorkspaces = state.wslWorkspaces?.[item.name];
          const hasWorkspaces = Array.isArray(savedWorkspaces) && savedWorkspaces.length > 0;
          if (autoConnect && hasWorkspaces) {
            void hostManager.startHost(item.name).catch(() => {
            });
          } else if (item.running) {
            void hostManager.inspectDistro(item.name).then((probe) => {
              if (disposed) return null;
              if (probe?.dshReady && hostManager.shouldAutoSyncDsh(probe) && !hostManager.isHostRunning(item.name)) {
                return hostManager.setupDistro(item.name, { preserveStatusOnError: true, reason: "version-sync" });
              }
              return null;
            }).catch(() => {
            });
          }
        }
      })().catch(() => {
      });
      idleTimer = setInterval(() => {
        void hostManager.checkIdleHosts().catch(() => {
        });
      }, 6e4);
      if (typeof idleTimer.unref === "function") idleTimer.unref();
      if (typeof ctx.on === "function") {
        offSettings = ctx.on("settings/document-updated", (ns) => {
          if (state.syncDshSettings === false || isExcludedSettingsNamespace(ns)) return;
          if (settingsSyncTimer !== null) clearTimeout(settingsSyncTimer);
          settingsSyncTimer = setTimeout(() => {
            settingsSyncTimer = null;
            void hostManager.syncDshSettingsToAllRunning().catch(() => {
            });
          }, 250);
          if (typeof settingsSyncTimer.unref === "function") settingsSyncTimer.unref();
        });
      }
    }
    return () => {
      disposed = true;
      if (idleTimer !== null) clearInterval(idleTimer);
      if (settingsSyncTimer !== null) clearTimeout(settingsSyncTimer);
      if (typeof offSettings === "function") offSettings();
      for (const distro of [...hostManager.hostsByDistro.keys()]) {
        void hostManager.stopHost(distro).catch(() => {
        });
      }
    };
  }, "dsh-workbench-wsl-bridge: lifecycle");
}
export {
  apply,
  inject,
  parseWslUncPath,
  toWslUncPath
};
