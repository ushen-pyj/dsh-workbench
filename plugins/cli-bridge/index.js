// Auto-generated from plugins/cli-bridge/src/host/ — run `pnpm build` after editing src/.

// plugins/cli-bridge/src/host/acp.js
import { spawn as spawn2 } from "node:child_process";
import { readFileSync as readFileSync3 } from "node:fs";
import { homedir as homedir3 } from "node:os";
import { join as join3 } from "node:path";

// plugins/cli-bridge/src/host/constants.js
import { homedir } from "node:os";
import { join } from "node:path";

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
function isWindowsInteropDir(dir) {
  return /^\/mnt\/[a-z](?:\/|$)/i.test(String(dir ?? ""));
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
function toWslLinuxPath(distro, rawCwd) {
  const unc = parseWslUncPath(rawCwd);
  if (unc !== null && unc.distro.toLowerCase() === String(distro).toLowerCase()) {
    return unc.linuxPath;
  }
  const normalized = String(rawCwd ?? "").replace(/\\/g, "/");
  const drive = /^([A-Za-z]):\/(.*)$/.exec(normalized);
  if (drive !== null) return `/mnt/${drive[1].toLowerCase()}/${drive[2]}`;
  if (normalized.startsWith("/")) return normalized;
  return "~";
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

// plugins/cli-bridge/src/host/constants.js
var CURRENT_WSL_DISTRO2 = detectCurrentWslDistro();
var ROUTE_PREFIX = "dsh-workbench-";
var STATE_FILE = join(process.env.DSH_HOME ?? join(homedir(), ".dsh"), "dsh-workbench", "cli-bridge.json");
var ROUTE_PATH = "/plugin/dsh-workbench/cli-bridge";
var DEFAULT_TIMEOUT_MS = 30 * 6e4;
var INSTALL_TIMEOUT_MS = 5 * 6e4;
var DEFAULT_CONTEXT_WINDOW = 2e5;
var DEFAULT_MAX_TOKENS = 32e3;
var DEFAULT_MAX_PROMPT_CHARS = 12e4;
var DEFAULT_ACP_IDLE_TTL_MS = 10 * 6e4;
var DEFAULT_MAX_ACP_POOL_SIZE = 8;
var MAX_TRACKED_SESSIONS = 64;
var SANDBOX_MODES = /* @__PURE__ */ new Set(["read-only", "workspace-write", "danger-full-access"]);
var CLAUDE_PERMISSION_MODE = {
  "read-only": "plan",
  "workspace-write": "acceptEdits",
  "danger-full-access": "bypassPermissions"
};
function effectiveSandboxMode(mode) {
  return SANDBOX_MODES.has(mode) ? mode : "danger-full-access";
}

// plugins/cli-bridge/src/host/parsers.js
import { readFileSync as readFileSync2 } from "node:fs";

// plugins/cli-bridge/src/host/process.js
import { spawn } from "node:child_process";
import { accessSync, constants, readdirSync, statSync } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { delimiter, join as join2 } from "node:path";
function isDefaultModel(model) {
  return model === void 0 || model === null || model === "" || model === "default";
}
function isFile(path) {
  try {
    if (!statSync(path).isFile()) return false;
    if (process.platform !== "win32") accessSync(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}
function isAnyFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}
function isDir(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}
function extraBinDirs() {
  const home = homedir2();
  const dirs = [
    join2(home, ".local", "bin"),
    join2(home, ".cargo", "bin"),
    join2(home, ".npm-global", "bin"),
    join2(home, ".bun", "bin"),
    join2(home, ".volta", "bin"),
    join2(home, ".grok", "bin"),
    join2(home, ".gemini", "bin"),
    join2(home, "bin")
  ];
  if (process.platform === "win32") {
    const local = process.env.LOCALAPPDATA ?? join2(home, "AppData", "Local");
    const roaming = process.env.APPDATA ?? join2(home, "AppData", "Roaming");
    dirs.push(
      join2(roaming, "npm"),
      join2(local, "Antigravity", "bin"),
      join2(local, "Antigravity"),
      join2(local, "Programs", "antigravity-cli"),
      join2(local, "Programs", "Antigravity", "bin"),
      join2(local, "Programs", "codex"),
      join2(local, "Programs", "grok-build"),
      join2(local, "grok-build"),
      join2(local, "grok"),
      join2(local, "Microsoft", "WinGet", "Links")
    );
  } else {
    dirs.push(
      join2(home, ".local", "share", "pnpm"),
      join2(home, ".pnpm-global", "bin"),
      join2(home, ".claude", "local"),
      join2(home, ".claude", "bin"),
      join2(home, ".opencode", "bin"),
      join2(home, ".asdf", "shims"),
      join2(home, ".local", "share", "mise", "shims"),
      join2(home, ".pyenv", "shims")
    );
    for (const codexRoot of [join2(home, ".local", "share", "codex", "desktop-cli", "public"), join2(home, ".local", "share", "codex")]) {
      try {
        const runtimes = readdirSync(codexRoot).filter((entry) => entry.startsWith("runtime-")).map((entry) => {
          const full = join2(codexRoot, entry);
          try {
            const st = statSync(full);
            return st.isDirectory() ? { full, mtimeMs: st.mtimeMs } : null;
          } catch {
            return null;
          }
        }).filter(Boolean).sort((a, b) => b.mtimeMs - a.mtimeMs);
        for (const rt of runtimes) dirs.push(rt.full);
      } catch {
      }
    }
    for (const root of [join2(home, ".nvm", "versions", "node"), join2(home, ".fnm", "node-versions")]) {
      try {
        for (const entry of readdirSync(root)) {
          const cand1 = join2(root, entry, "bin");
          const cand2 = join2(root, entry, "installation", "bin");
          if (isDir(cand1)) dirs.push(cand1);
          if (isDir(cand2)) dirs.push(cand2);
        }
      } catch {
      }
    }
    dirs.push("/usr/local/bin", "/opt/homebrew/bin", "/usr/bin", "/snap/bin");
  }
  return dirs;
}
function whichSync(names, searchDirs) {
  const exts = process.platform === "win32" ? (process.env.PATHEXT ?? ".EXE;.CMD;.BAT;.COM").split(";").filter(Boolean) : [""];
  for (const dir of searchDirs) {
    for (const name of names) {
      for (const ext of exts) {
        const candidate = join2(dir, name + ext);
        if (isFile(candidate)) return candidate;
      }
    }
  }
  return void 0;
}
var discoveredPathDirs2 = [];
function pathDirs() {
  const raw = process.env.PATH ?? process.env.Path ?? "";
  const fromPath = raw.split(delimiter).filter((entry) => entry.trim() !== "").filter((entry) => CURRENT_WSL_DISTRO2 === null || !isWindowsInteropDir(entry));
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const dir of [...fromPath, ...discoveredPathDirs2, ...extraBinDirs()]) {
    if (CURRENT_WSL_DISTRO2 !== null && isWindowsInteropDir(dir)) continue;
    const key = process.platform === "win32" ? dir.toLowerCase() : dir;
    if (seen.has(key)) continue;
    seen.add(key);
    if (isDir(dir)) out.push(dir);
  }
  return out;
}
function setDiscoveredPathDirs(next) {
  discoveredPathDirs2 = Array.isArray(next) ? next : [];
}
function psSingleQuote(value) {
  return `'${String(value ?? "").replace(/'/g, "''")}'`;
}
function shSingleQuote(value) {
  return `'${String(value ?? "").replace(/'/g, "'\\''")}'`;
}
function posixDirname(rawPath) {
  const normalized = String(rawPath ?? "").replace(/\/+$/, "");
  const idx = normalized.lastIndexOf("/");
  if (idx <= 0) return idx === 0 ? "/" : ".";
  return normalized.slice(0, idx);
}
function sameArgs(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);
}
function displayLoginCommand(provider, distro = null) {
  const loginArgs = Array.isArray(provider.loginArgs) ? provider.loginArgs : [];
  const localCmd = loginArgs.length > 0 ? `${provider.bin[0]} ${loginArgs.join(" ")}` : provider.loginHint || provider.bin[0];
  return distro !== null ? `wsl -d ${distro} -- ${localCmd}` : localCmd;
}
function spawnDescriptor(binPath, argv) {
  if (process.platform === "win32" && /\.(cmd|bat)$/i.test(binPath)) {
    const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;
    return { command: [binPath, ...argv].map(quote).join(" "), shell: true };
  }
  return { file: binPath, args: argv, shell: false };
}
async function* runCli({ binPath, argv, cwd, env, timeoutMs, signal, stdinText, idleMs = 15e3, controller = null }) {
  let child;
  const stdio = stdinText === void 0 ? ["ignore", "pipe", "pipe"] : ["pipe", "pipe", "pipe"];
  try {
    const descriptor = spawnDescriptor(binPath, argv);
    child = descriptor.shell ? spawn(descriptor.command, { cwd, env, stdio, windowsHide: true, shell: true }) : spawn(descriptor.file, descriptor.args, { cwd, env, stdio, windowsHide: true });
  } catch (error) {
    yield { kind: "error", error };
    return;
  }
  if (stdinText !== void 0 && child.stdin !== null) {
    try {
      child.stdin.on("error", () => {
      });
      child.stdin.end(stdinText, "utf8");
    } catch {
    }
  }
  const queue = [];
  let notify = null;
  let settled = false;
  let outcome;
  let stderr = "";
  let idleTimer;
  let finishTimer;
  let finishedCleanly = false;
  let pendingIdle = false;
  const startedAt = Date.now();
  const wake = () => {
    if (notify !== null) {
      const resolveWait = notify;
      notify = null;
      resolveWait();
    }
  };
  const armIdle = () => {
    if (!(idleMs > 0)) return;
    if (idleTimer !== void 0) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      pendingIdle = true;
      wake();
    }, idleMs);
    if (typeof idleTimer.unref === "function") idleTimer.unref();
  };
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    pendingIdle = false;
    armIdle();
    queue.push(chunk);
    wake();
  });
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    stderr = (stderr + chunk).slice(-16e3);
  });
  let timer;
  const settle = (next) => {
    if (settled) return;
    settled = true;
    outcome = next;
    if (timer !== void 0) clearTimeout(timer);
    if (idleTimer !== void 0) clearTimeout(idleTimer);
    if (finishTimer !== void 0) clearTimeout(finishTimer);
    wake();
  };
  if (controller !== null && typeof controller === "object") {
    controller.finishSoon = (graceMs = 1500) => {
      if (settled || finishedCleanly) return;
      finishedCleanly = true;
      finishTimer = setTimeout(() => {
        settle({ kind: "exit", code: 0, signalName: null, stderr });
        try {
          child.kill();
        } catch {
        }
      }, graceMs);
      if (typeof finishTimer.unref === "function") finishTimer.unref();
    };
  }
  child.on("error", (error) => settle({ kind: "error", error }));
  child.on("close", (code, signalName) => settle({
    kind: "exit",
    code: finishedCleanly ? 0 : code,
    signalName: finishedCleanly ? null : signalName,
    stderr
  }));
  armIdle();
  const onAbort = () => {
    settle({ kind: "abort" });
    try {
      child.kill();
    } catch {
    }
  };
  if (signal !== void 0) {
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  if (timeoutMs > 0) {
    timer = setTimeout(() => {
      settle({ kind: "timeout" });
      try {
        child.kill();
      } catch {
      }
    }, timeoutMs);
    if (typeof timer.unref === "function") timer.unref();
  }
  try {
    while (true) {
      if (queue.length > 0) {
        yield { kind: "data", text: queue.shift() };
        continue;
      }
      if (settled) {
        while (queue.length > 0) yield { kind: "data", text: queue.shift() };
        yield outcome;
        return;
      }
      if (pendingIdle) {
        pendingIdle = false;
        armIdle();
        yield { kind: "idle", elapsedMs: Date.now() - startedAt };
        continue;
      }
      await new Promise((resolveWait) => {
        notify = resolveWait;
      });
    }
  } finally {
    if (timer !== void 0) clearTimeout(timer);
    if (idleTimer !== void 0) clearTimeout(idleTimer);
    if (finishTimer !== void 0) clearTimeout(finishTimer);
    if (signal !== void 0) signal.removeEventListener("abort", onAbort);
    if (!settled) {
      try {
        child.kill();
      } catch {
      }
    }
  }
}
function installCommandFor(provider) {
  return process.platform === "win32" ? provider.install ?? null : provider.installUnix ?? provider.install ?? null;
}
function updateCommandFor(provider) {
  return process.platform === "win32" ? provider.update ?? provider.install ?? null : provider.updateUnix ?? provider.update ?? provider.installUnix ?? provider.install ?? null;
}
function parseVersionLine(text) {
  return cleanOutput(text ?? "").split("\n").map((line) => line.trim()).find((line) => line !== "")?.slice(0, 120) ?? null;
}
function extractSemver(text) {
  if (typeof text !== "string") return null;
  const match = /\bv?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\b/.exec(text);
  return match !== null ? match[1] : null;
}
function compareSemver(a, b) {
  const parse = (value) => {
    const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(value ?? "").trim());
    if (match === null) return null;
    return {
      nums: [Number(match[1]), Number(match[2]), Number(match[3])],
      pre: match[4] !== void 0 ? match[4].split(".") : null
    };
  };
  const pa = parse(a);
  const pb = parse(b);
  if (pa === null || pb === null) return null;
  for (let i = 0; i < 3; i += 1) {
    if (pa.nums[i] !== pb.nums[i]) return pa.nums[i] < pb.nums[i] ? -1 : 1;
  }
  if (pa.pre === null && pb.pre === null) return 0;
  if (pa.pre === null) return 1;
  if (pb.pre === null) return -1;
  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i += 1) {
    if (i >= pa.pre.length) return -1;
    if (i >= pb.pre.length) return 1;
    const ia = pa.pre[i];
    const ib = pb.pre[i];
    if (ia === ib) continue;
    const na = /^\d+$/.test(ia) ? Number(ia) : null;
    const nb = /^\d+$/.test(ib) ? Number(ib) : null;
    if (na !== null && nb !== null) return na < nb ? -1 : 1;
    if (na !== null) return -1;
    if (nb !== null) return 1;
    return ia < ib ? -1 : 1;
  }
  return 0;
}
function isNpmManaged(binPath) {
  if (typeof binPath !== "string" || binPath === "") return false;
  const normalized = binPath.replace(/\\/g, "/").toLowerCase();
  return normalized.includes("/npm/") || normalized.includes("/.npm-global/") || normalized.includes("/node_modules/") || normalized.includes("/nvm/") || normalized.includes("/fnm/") || normalized.includes("/volta/") || normalized.includes("/pnpm/") || normalized.endsWith(".cmd");
}
function conciseError(text, fallback) {
  const lines = cleanOutput(text ?? "").split("\n").map((line) => line.trim()).filter((line) => line !== "");
  if (lines.length === 0) return fallback;
  const errorLine = [...lines].reverse().find(
    (line) => /\b(error|err!|failed|denied|not recognized|not found|cannot|unable|exception)\b/i.test(line)
  );
  const chosen = errorLine ?? lines.slice(-3).join(" \xB7 ");
  return chosen.length > 360 ? `${chosen.slice(0, 360)}\u2026` : chosen;
}
var UP_TO_DATE_RE = /already\s+(?:up[- ]to[- ]date|on\s+the\s+latest|at\s+the\s+latest|the\s+latest|latest\s+version|newest)|no\s+updates?\s+(?:available|found)|up[- ]to[- ]date|is\s+the\s+latest\s+version|已经是最新|已是最新|无需更新/i;
var UPDATED_RE = /updated\s+to|upgraded\s+to|successfully\s+updated|installed\s+version|new\s+version\s+installed|更新成功|已更新/i;
var UNKNOWN_UPDATE_CMD_RE = /unknown\s+(?:sub)?command|unrecognized\s+(?:sub)?command|invalid\s+(?:sub)?command|no\s+such\s+(?:sub)?command|unexpected\s+argument\s+['"`]?update\b/i;
function classifyUpdateOutcome({ beforeVersion, afterVersion, output }) {
  if (beforeVersion !== null && afterVersion !== null) {
    return beforeVersion === afterVersion ? "up-to-date" : "updated";
  }
  if (UP_TO_DATE_RE.test(output)) return "up-to-date";
  if (UPDATED_RE.test(output)) return "updated";
  return "up-to-date";
}

// plugins/cli-bridge/src/host/parsers.js
function parseCodexServiceTierValue(value) {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "priority" || normalized === "fast") return true;
  if (normalized === "default" || normalized === "standard" || normalized === "flex") return false;
  return null;
}
function readCodexConfigFastMode(configPath) {
  try {
    const raw = readFileSync2(configPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed === "" || trimmed.startsWith("#")) continue;
      if (trimmed.startsWith("[")) break;
      const match = /^service_tier\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s#]+))/.exec(trimmed);
      if (match !== null) {
        return parseCodexServiceTierValue(match[1] ?? match[2] ?? match[3] ?? "");
      }
    }
  } catch {
  }
  return null;
}
function parseCodexFastTier(item) {
  if (item === null || typeof item !== "object") return void 0;
  if (item.fastTier === null) return null;
  if (item.fastTier !== void 0 && typeof item.fastTier === "object" && typeof item.fastTier.id === "string" && item.fastTier.id.trim() !== "") {
    return {
      id: item.fastTier.id.trim(),
      name: typeof item.fastTier.name === "string" && item.fastTier.name.trim() !== "" ? item.fastTier.name.trim() : "Fast",
      description: typeof item.fastTier.description === "string" && item.fastTier.description.trim() !== "" ? item.fastTier.description.trim() : null
    };
  }
  const hasTierFields = Array.isArray(item.service_tiers) || Array.isArray(item.additional_speed_tiers);
  if (!hasTierFields) return void 0;
  const serviceTiers = Array.isArray(item.service_tiers) ? item.service_tiers : [];
  const picked = serviceTiers.find((tier) => {
    if (tier === null || typeof tier !== "object") return false;
    const id = typeof tier.id === "string" ? tier.id.trim().toLowerCase() : "";
    const name = typeof tier.name === "string" ? tier.name.trim().toLowerCase() : "";
    return id === "priority" || id === "fast" || name === "fast";
  }) ?? serviceTiers.find((tier) => tier !== null && typeof tier === "object" && typeof tier.id === "string" && tier.id.trim() !== "");
  if (picked !== void 0) {
    return {
      id: String(picked.id).trim(),
      name: typeof picked.name === "string" && picked.name.trim() !== "" ? picked.name.trim() : "Fast",
      description: typeof picked.description === "string" && picked.description.trim() !== "" ? picked.description.trim() : null
    };
  }
  const speedTiers = Array.isArray(item.additional_speed_tiers) ? item.additional_speed_tiers : [];
  if (speedTiers.some((tier) => typeof tier === "string" && tier.trim().toLowerCase() === "fast")) {
    return { id: "fast", name: "Fast", description: null };
  }
  return null;
}
function parseCodexModelsCache(raw) {
  let parsed = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw.charCodeAt(0) === 65279 ? raw.slice(1) : raw);
    } catch {
      return [];
    }
  }
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.models) ? parsed.models : [];
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of list) {
    if (item === null || typeof item !== "object") continue;
    if (item.visibility === "hide") continue;
    const id = typeof item.slug === "string" && item.slug.trim() !== "" ? item.slug.trim() : typeof item.id === "string" && item.id.trim() !== "" ? item.id.trim() : null;
    if (id === null || seen.has(id)) continue;
    seen.add(id);
    const name = typeof item.display_name === "string" && item.display_name.trim() !== "" ? item.display_name.trim() : typeof item.name === "string" && item.name.trim() !== "" ? item.name.trim() : id;
    const efforts = Array.isArray(item.reasoningEfforts) ? item.reasoningEfforts.filter((e) => typeof e === "string" && e !== "") : Array.isArray(item.supported_reasoning_levels) ? item.supported_reasoning_levels.map((lvl) => typeof lvl === "string" ? lvl : lvl?.effort).filter((e) => typeof e === "string" && e !== "") : [];
    const cw = Number(item.contextWindow ?? item.context_window);
    const fastTier = parseCodexFastTier(item);
    const entry = { id, name };
    if (efforts.length > 0) entry.reasoningEfforts = efforts;
    if (Number.isFinite(cw) && cw > 0) entry.contextWindow = cw;
    if (fastTier !== void 0) entry.fastTier = fastTier;
    out.push(entry);
  }
  return out;
}
function parseModelList(text) {
  const cleaned = cleanOutput(text).trim();
  if (cleaned === "") return [];
  if (cleaned.startsWith("[") || cleaned.startsWith("{")) {
    try {
      const parsed = JSON.parse(cleaned);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.models) ? parsed.models : [];
      const out = [];
      const seen2 = /* @__PURE__ */ new Set();
      for (const item of list) {
        if (typeof item === "string" && item.trim() !== "") {
          const id = item.trim();
          if (!seen2.has(id)) {
            seen2.add(id);
            out.push({ id, name: id });
          }
        } else if (item !== null && typeof item === "object") {
          const id = String(item.id ?? item.model ?? item.slug ?? "").trim();
          if (id === "" || seen2.has(id)) continue;
          seen2.add(id);
          const name = String(item.name ?? item.display_name ?? item.label ?? id).trim() || id;
          out.push({ id, name });
        }
      }
      if (out.length > 0) return out;
    } catch {
    }
  }
  const models = [];
  const seen = /* @__PURE__ */ new Set();
  for (const line of cleaned.split("\n")) {
    const trimmed = line.replace(/^[\s*•\-]+/, "").trim();
    if (trimmed === "" || /^[-─═|+]+$/.test(trimmed)) continue;
    if (/^(usage|error|fetching|loading|available models?|models?|model\s+id|id\s+name|default\s+model|sign ?in|not (?:logged|signed) in)/i.test(trimmed)) continue;
    const match = /^(\S+)(?:\s{2,}(.*))?$/.exec(trimmed) ?? /^(\S+)\s+(.*)$/.exec(trimmed);
    if (match === null) continue;
    const id = match[1].replace(/,$/, "");
    if (!/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(id)) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    const label = (match[2] ?? "").replace(/^\(default\)\s*/i, "").trim();
    models.push({ id, name: label || id });
  }
  return models;
}
var SKILL_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function normalizeSkillName(raw) {
  const normalized = String(raw ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return SKILL_NAME_RE.test(normalized) ? normalized : null;
}
function parseYamlBool(value) {
  const lower = String(value ?? "").trim().toLowerCase();
  if (lower === "true" || lower === "yes" || lower === "on" || lower === "1") return true;
  if (lower === "false" || lower === "no" || lower === "off" || lower === "0") return false;
  return null;
}
function unquoteYamlScalar(raw) {
  const value = String(raw ?? "").trim();
  if (value.length >= 2) {
    if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
      return value.slice(1, -1);
    }
  }
  return value;
}
function parseSkillDocument(text) {
  const cleaned = String(text ?? "").replace(/^\uFEFF/, "");
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(cleaned);
  const block = match?.[1] ?? "";
  const body = match !== null ? cleaned.slice(match[0].length).replace(/^\s*\r?\n/, "") : cleaned;
  const fields = {};
  const lines = block.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const entry = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
    if (entry === null) continue;
    const key = entry[1];
    const rawVal = entry[2].trim();
    if (/^[>|][+-]?\d*$/.test(rawVal)) {
      const folded = rawVal.startsWith(">");
      const collected = [];
      let baseIndent = null;
      while (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (nextLine.trim() === "") {
          collected.push("");
          i += 1;
          continue;
        }
        const indentMatch = /^(\s+)/.exec(nextLine);
        if (indentMatch === null) break;
        const indent = indentMatch[1].length;
        if (baseIndent === null) baseIndent = indent;
        if (indent < baseIndent) break;
        collected.push(nextLine.slice(baseIndent));
        i += 1;
      }
      while (collected.length > 0 && collected[collected.length - 1] === "") collected.pop();
      let joined;
      if (folded) {
        const parts = [];
        let para = [];
        for (const l of collected) {
          if (l === "") {
            if (para.length > 0) {
              parts.push(para.join(" "));
              para = [];
            }
          } else {
            para.push(l.trim());
          }
        }
        if (para.length > 0) parts.push(para.join(" "));
        joined = parts.join("\n");
      } else {
        joined = collected.join("\n");
      }
      fields[key] = joined.trim() === "" ? null : joined.trim();
      continue;
    }
    const unquoted = unquoteYamlScalar(rawVal);
    fields[key] = unquoted === "" ? null : unquoted;
  }
  const name = typeof fields.name === "string" && fields.name.trim() !== "" ? fields.name.trim() : null;
  const rawDesc = fields.description ?? fields.description_zh ?? fields.description_en ?? null;
  let description = typeof rawDesc === "string" && rawDesc.trim() !== "" ? rawDesc.trim() : null;
  if (description === null) {
    for (const line of body.split(/\r?\n/)) {
      const trimmed = line.replace(/^#+\s*/, "").trim();
      if (trimmed !== "") {
        description = trimmed.slice(0, 200);
        break;
      }
    }
  }
  const rawWhenToUse = fields["when-to-use"] ?? fields.whenToUse ?? null;
  const whenToUse = typeof rawWhenToUse === "string" && rawWhenToUse.trim() !== "" ? rawWhenToUse.trim() : void 0;
  const disableModel = parseYamlBool(fields["disable-model-invocation"]);
  const modelInv = parseYamlBool(fields["model-invocable"]);
  const userInv = parseYamlBool(fields["user-invocable"]);
  const invocation = {
    modelInvocable: disableModel === true ? false : modelInv !== null ? modelInv : true,
    userInvocable: userInv !== null ? userInv : true
  };
  return { name, description, whenToUse, invocation, content: body };
}
function parseSkillFrontmatter(text) {
  const doc = parseSkillDocument(text);
  return { name: doc.name, description: doc.description };
}
function parsePluginInventory(text) {
  let parsed;
  try {
    parsed = JSON.parse(String(text ?? "").trim());
  } catch {
    return [];
  }
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.plugins) ? parsed.plugins : [];
  const rows = [];
  for (const item of list) {
    if (typeof item === "string") {
      if (item.trim() !== "") rows.push({ name: item.trim(), version: null, enabled: null, source: null });
      continue;
    }
    if (item === null || typeof item !== "object") continue;
    const name = item.name ?? item.id ?? item.plugin ?? item.slug;
    if (typeof name !== "string" || name.trim() === "") continue;
    rows.push({
      name: name.trim(),
      version: typeof item.version === "string" ? item.version : null,
      enabled: typeof item.enabled === "boolean" ? item.enabled : null,
      source: typeof item.marketplace === "string" ? item.marketplace : typeof item.source === "string" ? item.source : null
    });
  }
  return rows;
}
function parseMcpInventory(text) {
  const cleaned = cleanOutput(text ?? "").trim();
  if (cleaned === "") return [];
  if (cleaned.startsWith("[") || cleaned.startsWith("{")) {
    try {
      const parsed = JSON.parse(cleaned);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.servers) ? parsed.servers : Array.isArray(parsed?.mcpServers) ? parsed.mcpServers : [];
      const rows2 = [];
      for (const item of list) {
        if (typeof item === "string" && item.trim() !== "") {
          rows2.push({ name: item.trim(), enabled: null, transport: null });
        } else if (item !== null && typeof item === "object") {
          const name = item.name ?? item.id ?? item.server;
          if (typeof name !== "string" || name.trim() === "") continue;
          const transportType = typeof item.transport === "string" ? item.transport : typeof item.transport?.type === "string" ? item.transport.type : null;
          rows2.push({
            name: name.trim(),
            enabled: typeof item.enabled === "boolean" ? item.enabled : null,
            transport: transportType
          });
        }
      }
      if (rows2.length > 0) return rows2;
    } catch {
    }
  }
  const rows = [];
  for (const rawLine of cleaned.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "" || /^no mcp servers/i.test(line)) continue;
    rows.push({ name: line, enabled: null, transport: null });
  }
  return rows;
}
function parseQuota(text) {
  const quota = [];
  for (const line of cleanOutput(text).split("\n")) {
    const trimmed = line.trim();
    if (trimmed === "") continue;
    const fields = trimmed.split("	").map((field) => field.trim());
    if (fields.length < 3) continue;
    const percentMatch = /^(\d+(?:\.\d+)?)\s*%$/.exec(fields[2]);
    if (percentMatch === null) continue;
    quota.push({
      scope: fields[0],
      label: fields[1],
      percent: Math.max(0, Math.min(100, Number(percentMatch[1]))),
      resetAt: fields[3] !== void 0 && fields[3] !== "" ? fields[3] : null
    });
  }
  return quota;
}
function formatCodexWindowLabel(windowDurationMins, fallbackLabel) {
  const mins = Number(windowDurationMins);
  if (!Number.isFinite(mins) || mins <= 0) return fallbackLabel;
  if (mins === 300) return "5-hour limit";
  if (mins === 10080) return "Weekly limit";
  if (mins >= 40320 && mins <= 44640) return "Monthly limit";
  if (mins % 1440 === 0) {
    const days = mins / 1440;
    return days === 1 ? "Daily limit" : `${days}-day limit`;
  }
  if (mins % 60 === 0) return `${mins / 60}-hour limit`;
  return `${Math.round(mins)}-minute limit`;
}
function parseCodexRateLimits(result) {
  if (result === null || typeof result !== "object") return [];
  const snapshots = [];
  const byId = result.rateLimitsByLimitId;
  if (byId !== null && typeof byId === "object") {
    const entries = Object.entries(byId).filter(([, snap]) => snap !== null && typeof snap === "object");
    entries.sort(([a], [b]) => a === "codex" ? -1 : b === "codex" ? 1 : a.localeCompare(b));
    for (const [key, snap] of entries) {
      snapshots.push({ key, snap });
    }
  }
  if (snapshots.length === 0 && result.rateLimits !== null && typeof result.rateLimits === "object") {
    snapshots.push({ key: result.rateLimits.limitId ?? "codex", snap: result.rateLimits });
  }
  const quota = [];
  for (const { key, snap } of snapshots) {
    const scope = typeof snap.limitName === "string" && snap.limitName.trim() !== "" ? snap.limitName.trim() : typeof snap.normalModelSlug === "string" && snap.normalModelSlug.trim() !== "" ? snap.normalModelSlug.trim() : snap.limitId === "codex" || key === "codex" ? "Codex" : String(snap.limitId || key || "Codex");
    const seenLabels = /* @__PURE__ */ new Set();
    const windows = [
      { win: snap.primary, fallback: "Primary limit" },
      { win: snap.secondary, fallback: "Secondary limit" }
    ];
    for (const { win, fallback } of windows) {
      if (win === null || typeof win !== "object") continue;
      const used = Number(win.usedPercent);
      if (!Number.isFinite(used)) continue;
      const percent = Math.max(0, Math.min(100, 100 - used));
      let label = formatCodexWindowLabel(win.windowDurationMins, fallback);
      if (seenLabels.has(label)) label = `${label} (${fallback === "Primary limit" ? "1" : "2"})`;
      seenLabels.add(label);
      let resetAt = null;
      if (typeof win.resetsAt === "number" && Number.isFinite(win.resetsAt) && win.resetsAt > 0) {
        const ms = win.resetsAt > 1e12 ? win.resetsAt : win.resetsAt * 1e3;
        try {
          const iso = new Date(ms).toISOString();
          if (typeof iso === "string" && iso !== "") resetAt = iso;
        } catch {
          resetAt = null;
        }
      }
      quota.push({ scope, label, percent, resetAt });
    }
  }
  return quota;
}
function shortValue(value) {
  if (value === void 0 || value === null) return "";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (typeof text !== "string") return "";
  return text.replace(/\s+/g, " ").trim().slice(0, 160);
}
function describeToolStep(name, parameters, prefix = "") {
  const args = parameters !== null && typeof parameters === "object" ? Object.values(parameters).map(shortValue).filter((value) => value !== "") : [];
  const detail = args.length === 0 ? "" : ` ${args.slice(0, 2).join(" \xB7 ")}`;
  return `\u25B8 ${prefix}${String(name ?? "tool")}${detail}`;
}
function describeToolOutput(output) {
  if (typeof output !== "string" || output.trim() === "") return "";
  const text = output.replace(/\r/g, "").replace(/\s+/g, " ").trim();
  if (text === "") return "";
  return text.length > 240 ? `${text.slice(0, 240)}\u2026` : text;
}

// plugins/cli-bridge/src/host/acp.js
var DEFAULT_THOUGHT_ROOT = join3(
  process.env.ANTIGRAVITY_GEMINI_DIR ?? join3(homedir3(), ".gemini"),
  "antigravity-cli",
  "brain"
);
function createThoughtTailer(conversationId, root) {
  if (typeof conversationId !== "string" || conversationId === "" || typeof root !== "string") return null;
  const file = join3(root, conversationId, ".system_generated", "logs", "transcript.jsonl");
  let processed = 0;
  let misses = 0;
  return {
    file,
    read() {
      let text;
      try {
        text = readFileSync3(file, "utf8");
      } catch {
        misses += 1;
        return misses > 90 ? null : [];
      }
      const lines = text.split("\n");
      if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
      if (lines.length <= processed) return [];
      const thoughts = [];
      for (let index = processed; index < lines.length; index += 1) {
        const raw = lines[index].trim();
        if (raw === "") continue;
        let entry;
        try {
          entry = JSON.parse(raw);
        } catch {
          continue;
        }
        if (typeof entry.thinking === "string" && entry.thinking.trim() !== "") {
          thoughts.push(entry.thinking.trim());
        }
      }
      processed = lines.length;
      return thoughts;
    }
  };
}
function mapAcpUsage(raw) {
  if (raw === null || typeof raw !== "object") return void 0;
  const input = Number(raw.inputTokens ?? 0);
  const output = Number(raw.outputTokens ?? 0);
  const cacheRead = Number(raw.cachedReadTokens ?? 0);
  const cacheWrite = Number(raw.cachedWriteTokens ?? 0);
  const thought = Number(raw.thoughtTokens ?? 0);
  const total = Number(raw.totalTokens ?? input + output + cacheRead + cacheWrite);
  if (!Number.isFinite(input) && !Number.isFinite(output)) return void 0;
  const round = (value) => Math.max(0, Math.round(Number.isFinite(value) ? value : 0));
  const usage = {
    inputTokens: round(input),
    outputTokens: round(output),
    totalTokens: round(total)
  };
  if (round(cacheRead) > 0) usage.cacheReadTokens = round(cacheRead);
  if (round(cacheWrite) > 0) usage.cacheWriteTokens = round(cacheWrite);
  if (round(thought) > 0) usage.reasoningTokens = round(thought);
  return usage;
}
function messageUsageFor(cumulative, promptTokens) {
  if (cumulative === void 0) return void 0;
  const prompt = Math.max(1, Math.round(promptTokens));
  const cached = Math.max(0, Math.round(cumulative.cacheReadTokens ?? 0));
  const written = Math.max(0, Math.round(cumulative.cacheWriteTokens ?? 0));
  const uncached = Math.max(0, Math.round(cumulative.inputTokens ?? 0));
  const served = uncached + cached + written;
  const hit = served > 0 ? Math.min(1, cached / served) : 0;
  const cacheReadTokens = Math.round(prompt * hit);
  const output = Math.max(0, Math.round(cumulative.outputTokens ?? 0));
  const usage = {
    inputTokens: prompt - cacheReadTokens,
    outputTokens: output,
    totalTokens: prompt + output
  };
  if (cacheReadTokens > 0) usage.cacheReadTokens = cacheReadTokens;
  if (Number.isFinite(cumulative.reasoningTokens) && cumulative.reasoningTokens > 0) {
    usage.reasoningTokens = cumulative.reasoningTokens;
  }
  return usage;
}
function acpToolLine(update) {
  if (typeof update.title === "string" && update.title !== "") return `\u25B8 ${update.title}`;
  const name = typeof update.name === "string" && update.name !== "" ? update.name : "tool";
  const params = update.args !== null && typeof update.args === "object" ? Object.values(update.args).map(shortValue).filter((value) => value !== "") : [];
  const detail = params.length === 0 ? "" : ` ${params.slice(0, 2).join(" \xB7 ")}`;
  return `\u25B8 ${name}${detail}`;
}
function acpToolOutput(rawOutput) {
  if (rawOutput === void 0 || rawOutput === null) return "";
  const text = typeof rawOutput === "string" ? rawOutput : typeof rawOutput.output === "string" ? rawOutput.output : "";
  return describeToolOutput(text);
}
function createAcpSession({
  binPath,
  acpArgv = ["acp"],
  acpAuth = false,
  wslDistro = null,
  cwd,
  env,
  thoughtRoot = void 0,
  onClosed = null
}) {
  let child = null;
  let spawnError = null;
  try {
    if (wslDistro !== null) {
      const wslArgv = [
        "-d",
        wslDistro,
        ...cwd && cwd !== "~" ? ["--cd", cwd] : [],
        "--",
        binPath,
        ...acpArgv
      ];
      child = spawn2("wsl.exe", wslArgv, {
        cwd: process.cwd(),
        env: { ...env, WSL_UTF8: "1" },
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true
      });
    } else {
      const descriptor = spawnDescriptor(binPath, acpArgv);
      child = descriptor.shell ? spawn2(descriptor.command, { cwd, env, stdio: ["pipe", "pipe", "pipe"], windowsHide: true, shell: true }) : spawn2(descriptor.file, descriptor.args, { cwd, env, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    }
  } catch (error) {
    spawnError = error;
  }
  const inbox = [];
  let waiter = null;
  let closed = spawnError !== null ? { error: spawnError } : null;
  let destroyed = spawnError !== null;
  let stderr = "";
  let buffer = "";
  let nextId = 1;
  let sessionReady = false;
  let conversationId = null;
  let currentModelId = null;
  let currentModeId = null;
  let availableModes = [];
  let tailer = null;
  let busy = false;
  let lastUsedAt = Date.now();
  let idleTimer;
  let closedNotified = false;
  const wake = () => {
    const resume = waiter;
    waiter = null;
    if (resume !== null) resume();
  };
  const clearIdleTimer = () => {
    if (idleTimer !== void 0) {
      clearTimeout(idleTimer);
      idleTimer = void 0;
    }
  };
  const notifyClosed = () => {
    if (closedNotified) return;
    closedNotified = true;
    if (typeof onClosed === "function") {
      try {
        onClosed(session);
      } catch {
      }
    }
  };
  const killChild = () => {
    if (child === null) return;
    try {
      child.kill();
    } catch {
    }
  };
  const destroy = () => {
    clearIdleTimer();
    if (destroyed) return;
    destroyed = true;
    killChild();
    wake();
    notifyClosed();
  };
  if (child !== null) {
    if (child.stdin !== null) {
      child.stdin.on("error", () => {
      });
    }
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      let index;
      while ((index = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (line === "") continue;
        try {
          inbox.push(JSON.parse(line));
        } catch {
        }
      }
      wake();
    });
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr = (stderr + chunk).slice(-8e3);
    });
    child.on("error", (error) => {
      closed = { error };
      clearIdleTimer();
      wake();
      notifyClosed();
    });
    child.on("close", (code, signalName) => {
      closed = { code, signalName };
      clearIdleTimer();
      wake();
      notifyClosed();
    });
  }
  const write = (value) => {
    if (child === null || child.stdin === null) return;
    try {
      child.stdin.write(`${JSON.stringify(value)}
`);
    } catch {
    }
  };
  const request = (method, params) => {
    const id = nextId++;
    write({ jsonrpc: "2.0", id, method, params });
    return id;
  };
  const waitForInput = (ms) => new Promise((resolve) => {
    if (inbox.length > 0 || closed !== null || destroyed) {
      resolve();
      return;
    }
    let waitTimer;
    const finish = () => {
      if (waitTimer !== void 0) clearTimeout(waitTimer);
      if (waiter === finish) waiter = null;
      resolve();
    };
    waiter = finish;
    if (ms > 0) waitTimer = setTimeout(finish, ms);
  });
  const targetAcpModeFor = (permissionMode) => {
    if (permissionMode === "read-only") return "plan";
    if (permissionMode === "workspace-write") return "accept-edits";
    if (permissionMode === "danger-full-access") return "auto";
    return null;
  };
  const session = {
    get conversationId() {
      return conversationId;
    },
    get currentModelId() {
      return currentModelId;
    },
    get busy() {
      return busy;
    },
    get lastUsedAt() {
      return lastUsedAt;
    },
    isAlive() {
      return !destroyed && closed === null && sessionReady && !busy;
    },
    armIdle(ttlMs, onExpire) {
      clearIdleTimer();
      if (!(ttlMs > 0) || destroyed || closed !== null || busy) return;
      idleTimer = setTimeout(() => {
        idleTimer = void 0;
        destroy();
        if (typeof onExpire === "function") {
          try {
            onExpire(session);
          } catch {
          }
        }
      }, ttlMs);
      if (typeof idleTimer.unref === "function") idleTimer.unref();
    },
    destroy,
    async *runTurn({
      prompt,
      model = null,
      timeoutMs,
      signal,
      idleMs = 15e3,
      permissionMode = null,
      keepAlive = true
    }) {
      if (spawnError !== null) {
        yield { kind: "error", error: spawnError };
        return;
      }
      if (destroyed || closed !== null || busy) {
        yield {
          kind: "exit",
          code: closed?.code ?? 1,
          signalName: closed?.signalName ?? null,
          stderr,
          failure: { message: `${binPath} ACP session is not available.`, code: "ACP_SESSION_DEAD" }
        };
        return;
      }
      clearIdleTimer();
      busy = true;
      const startedAlreadyReady = sessionReady;
      const startedAt = Date.now();
      let lastActivity = startedAt;
      let initId = null;
      let authId = null;
      let newId = null;
      let setupId = null;
      let activeSetup = null;
      let setupQueue = [];
      let promptId = null;
      let usage;
      let done = false;
      let failure;
      let timedOut = false;
      let aborted = false;
      let turnCompletedCleanly = false;
      if (startedAlreadyReady && inbox.length > 0) {
        inbox.length = 0;
      }
      const queueModelAndMode = () => {
        setupQueue = [];
        if (!isDefaultModel(model) && model !== currentModelId) {
          setupQueue.push({
            kind: "set_model",
            targetModel: model,
            method: "session/set_model",
            params: { sessionId: conversationId, modelId: model }
          });
        }
        const targetMode = targetAcpModeFor(permissionMode);
        if (targetMode !== null && availableModes.includes(targetMode) && currentModeId !== targetMode) {
          setupQueue.push({
            kind: "set_mode",
            targetMode,
            method: "session/set_mode",
            params: { sessionId: conversationId, modeId: targetMode }
          });
        }
      };
      const advanceSetupOrPrompt = () => {
        if (setupQueue.length > 0) {
          activeSetup = setupQueue.shift();
          setupId = request(activeSetup.method, activeSetup.params);
          return;
        }
        activeSetup = null;
        promptId = request("session/prompt", { sessionId: conversationId, prompt: [{ type: "text", text: prompt }] });
      };
      const onAbort = () => {
        aborted = true;
        destroy();
      };
      if (signal !== void 0) {
        if (signal.aborted) onAbort();
        else signal.addEventListener("abort", onAbort, { once: true });
      }
      let timer;
      if (timeoutMs > 0 && !aborted) {
        timer = setTimeout(() => {
          timedOut = true;
          destroy();
        }, timeoutMs);
        if (typeof timer.unref === "function") timer.unref();
      }
      if (!aborted) {
        if (startedAlreadyReady) {
          queueModelAndMode();
          advanceSetupOrPrompt();
        } else {
          initId = request("initialize", {
            protocolVersion: 1,
            clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false }
          });
        }
      }
      try {
        while (!aborted && !timedOut) {
          if ((closed !== null || destroyed) && inbox.length === 0) break;
          const out = [];
          while (inbox.length > 0) {
            const message = inbox.shift();
            if (message.method === "session/request_permission") {
              const options = Array.isArray(message.params?.options) ? message.params.options : [];
              const allow = options.find((option) => option?.kind === "allow_once" || option?.kind === "allow_always") ?? options.find((option) => typeof option?.optionId === "string" && /allow|approve|proceed/i.test(option.optionId)) ?? options[0];
              const reject = permissionMode === "read-only" ? options.find((option) => option?.kind === "reject_once" || option?.kind === "reject_always") ?? options.find((option) => typeof option?.optionId === "string" && /reject|deny/i.test(option.optionId)) : void 0;
              const chosen = reject ?? allow;
              write({ jsonrpc: "2.0", id: message.id, result: { outcome: { outcome: "selected", optionId: chosen?.optionId } } });
              continue;
            }
            if (message.method === "session/update") {
              const update = message.params?.update ?? {};
              if (update.sessionUpdate === "agent_message_chunk") {
                const text = typeof update.content?.text === "string" ? update.content.text : "";
                if (text !== "") {
                  lastActivity = Date.now();
                  out.push({ kind: "acp-text", text });
                }
                continue;
              }
              if (update.sessionUpdate === "agent_thought_chunk") {
                const thought = typeof update.content?.text === "string" ? update.content.text.trim() : "";
                if (thought !== "") {
                  lastActivity = Date.now();
                  out.push({ kind: "acp-note", text: `\u273B ${thought}` });
                }
                continue;
              }
              if (update.sessionUpdate === "tool_call") {
                lastActivity = Date.now();
                out.push({ kind: "acp-tool-start", id: update.toolCallId, text: acpToolLine(update) });
                continue;
              }
              if (update.sessionUpdate === "tool_call_update") {
                lastActivity = Date.now();
                if (update.status === "completed") {
                  const detail = acpToolOutput(update.rawOutput);
                  out.push({ kind: "acp-tool-end", id: update.toolCallId, text: detail === "" ? "\n\u2713" : `
\u2713 \xB7 ${detail}` });
                } else if (update.status === "failed") {
                  out.push({ kind: "acp-tool-end", id: update.toolCallId, text: "\n\u2717" });
                }
                continue;
              }
              if (update.sessionUpdate === "usage_update") {
                usage = mapAcpUsage(update.usage ?? update) ?? usage;
                continue;
              }
              continue;
            }
            if (message.id !== void 0 && message.method === void 0) {
              if (message.id === setupId) {
                const finishedStep = activeSetup;
                setupId = null;
                activeSetup = null;
                if (message.error !== void 0) {
                  if (startedAlreadyReady && finishedStep?.kind === "set_model") {
                    failure = {
                      message: `${binPath} ACP rejected model switch: ${message.error.message ?? JSON.stringify(message.error)}`,
                      code: "ACP_MODEL_SWITCH_FAILED"
                    };
                    done = true;
                    continue;
                  }
                } else {
                  if (finishedStep?.kind === "set_model") currentModelId = finishedStep.targetModel;
                  if (finishedStep?.kind === "set_mode") currentModeId = finishedStep.targetMode;
                }
                advanceSetupOrPrompt();
                continue;
              }
              if (message.error !== void 0) {
                failure = {
                  message: `${binPath} ACP error: ${message.error.message ?? JSON.stringify(message.error)}`,
                  code: "ACP_FAILED"
                };
                done = true;
                continue;
              }
              if (message.id === initId) {
                initId = null;
                if (acpAuth === true) {
                  const methods = new Set((message.result?.authMethods ?? []).map((m) => m?.id).filter(Boolean));
                  const methodId = env?.XAI_API_KEY && methods.has("xai.api_key") ? "xai.api_key" : methods.has("cached_token") ? "cached_token" : null;
                  if (methodId !== null) {
                    authId = request("authenticate", { methodId, _meta: { headless: true } });
                    continue;
                  }
                  if (methods.size > 0) {
                    failure = {
                      message: `${binPath} ACP is not authenticated. Run login first or set XAI_API_KEY.`,
                      code: "CLI_NOT_SIGNED_IN"
                    };
                    done = true;
                    continue;
                  }
                }
                newId = request("session/new", { cwd, mcpServers: [] });
                continue;
              }
              if (message.id === authId) {
                authId = null;
                newId = request("session/new", { cwd, mcpServers: [] });
                continue;
              }
              if (message.id === newId) {
                newId = null;
                const sessionId = message.result?.sessionId;
                if (typeof sessionId !== "string" || sessionId === "") {
                  failure = { message: `${binPath} ACP returned no session id.`, code: "ACP_FAILED" };
                  done = true;
                  continue;
                }
                sessionReady = true;
                conversationId = sessionId;
                currentModelId = message.result?.models?.currentModelId ?? null;
                currentModeId = message.result?.modes?.currentModeId ?? null;
                availableModes = Array.isArray(message.result?.modes?.availableModes) ? message.result.modes.availableModes.map((m) => m?.id).filter(Boolean) : [];
                out.push({ kind: "acp-session", sessionId });
                queueModelAndMode();
                advanceSetupOrPrompt();
                continue;
              }
              if (message.id === promptId) {
                promptId = null;
                usage = mapAcpUsage(message.result?.usage) ?? usage;
                const stopReason = message.result?.stopReason;
                if (typeof stopReason === "string" && stopReason !== "end_turn" && stopReason !== "max_tokens" && stopReason !== "completed") {
                  failure = {
                    message: `${binPath} ended the turn early (${stopReason}).`,
                    code: "CLI_FAILED"
                  };
                } else {
                  turnCompletedCleanly = true;
                }
                done = true;
                continue;
              }
            }
          }
          for (const event of out) yield event;
          if (tailer === null && conversationId !== null && typeof thoughtRoot === "string") {
            tailer = createThoughtTailer(conversationId, thoughtRoot);
          }
          if (tailer !== null) {
            const thoughts = tailer.read();
            if (thoughts === null) {
              tailer = null;
            } else if (thoughts.length > 0) {
              lastActivity = Date.now();
              for (const thought of thoughts) {
                yield { kind: "acp-note", text: `\u273B ${thought}` };
              }
            }
          }
          if (done) break;
          await waitForInput(tailer !== null ? Math.min(idleMs, 1e3) : idleMs);
          if (!done && closed === null && !destroyed && inbox.length === 0 && Date.now() - lastActivity >= idleMs && promptId !== null) {
            yield { kind: "idle", elapsedMs: Date.now() - startedAt };
            lastActivity = Date.now();
          }
        }
      } finally {
        if (timer !== void 0) clearTimeout(timer);
        if (signal !== void 0) signal.removeEventListener("abort", onAbort);
        busy = false;
        lastUsedAt = Date.now();
        if (!keepAlive || !turnCompletedCleanly || aborted || timedOut || closed !== null || failure !== void 0) {
          destroy();
        }
      }
      if (usage !== void 0) yield { kind: "acp-usage", usage };
      if (aborted) {
        yield { kind: "abort" };
        return;
      }
      if (timedOut) {
        yield { kind: "timeout" };
        return;
      }
      if (closed?.error !== void 0) {
        yield { kind: "error", error: closed.error };
        return;
      }
      if (closed !== null && !sessionReady && !done) {
        yield {
          kind: "exit",
          code: closed.code ?? 1,
          signalName: closed.signalName,
          stderr,
          failure: { message: `${binPath} did not start an ACP session.`, code: "ACP_FAILED" }
        };
        return;
      }
      if (closed !== null && startedAlreadyReady && !done) {
        yield {
          kind: "exit",
          code: closed.code ?? 1,
          signalName: closed.signalName,
          stderr,
          failure: { message: `${binPath} ACP session closed unexpectedly.`, code: "ACP_SESSION_DEAD" }
        };
        return;
      }
      if (failure !== void 0) {
        yield { kind: "exit", code: 0, signalName: null, stderr: "", failure };
        return;
      }
      if (closed !== null && closed.code !== 0) {
        yield { kind: "exit", code: closed.code, signalName: closed.signalName, stderr };
      } else {
        yield { kind: "exit", code: 0, signalName: null, stderr, sessionId: conversationId };
      }
    }
  };
  return session;
}
function createAcpSessionPool({ idleTtlMs = DEFAULT_ACP_IDLE_TTL_MS, maxSize = DEFAULT_MAX_ACP_POOL_SIZE } = {}) {
  const sessions = /* @__PURE__ */ new Set();
  function evictIfOverCapacity(exclude = null) {
    while (sessions.size > maxSize) {
      let oldest = null;
      for (const candidate of sessions) {
        if (candidate === exclude || candidate.busy) continue;
        if (oldest === null || candidate.lastUsedAt < oldest.lastUsedAt) oldest = candidate;
      }
      if (oldest === null) break;
      sessions.delete(oldest);
      oldest.destroy();
    }
  }
  return {
    get size() {
      return sessions.size;
    },
    register(session) {
      if (session === null || session === void 0) return;
      sessions.add(session);
      evictIfOverCapacity(session);
    },
    touchIdle(session, onExpire = null) {
      if (session === null || session === void 0 || !sessions.has(session)) return;
      session.armIdle(idleTtlMs, () => {
        sessions.delete(session);
        if (typeof onExpire === "function") onExpire(session);
      });
      evictIfOverCapacity(session);
    },
    release(session) {
      if (session === null || session === void 0) return;
      sessions.delete(session);
      session.destroy();
    },
    destroyAll() {
      const copy = [...sessions];
      sessions.clear();
      for (const session of copy) session.destroy();
    }
  };
}

// plugins/cli-bridge/src/host/providers.js
import { existsSync } from "node:fs";
import { homedir as homedir4 } from "node:os";
import { join as join4 } from "node:path";
var BUILTIN = [
  {
    id: "claude",
    name: "Claude Code",
    vendor: "Anthropic Claude Code CLI",
    blurb: "Anthropic \u7684 Claude Code \u7EC8\u7AEF\u667A\u80FD\u4F53\uFF08claude -p\uFF09\u3002",
    blurbEn: "Anthropic Claude Code terminal agent (claude -p).",
    bin: ["claude"],
    install: "npm install -g @anthropic-ai/claude-code",
    installUnix: "npm install -g @anthropic-ai/claude-code",
    update: "npm install -g @anthropic-ai/claude-code@latest",
    updateUnix: "npm install -g @anthropic-ai/claude-code@latest",
    updateArgs: ["update"],
    npmPackage: "@anthropic-ai/claude-code",
    loginArgs: ["auth", "login"],
    loginHint: "claude auth login",
    docs: "https://docs.anthropic.com/en/docs/claude-code",
    credentialPaths: [".claude/.credentials.json", ".claude/credentials.json"],
    probeArgs: ["auth", "status"],
    streamJson: true,
    /** Claude Code's file-reading tool accepts image files written to disk. */
    supportsImages: true,
    /** Supports `claude -p --resume <session_id>` for same-vendor continuation and model switches. */
    nativeSession: true,
    promptOnStdin: true,
    /** Its `--permission-mode` mirrors the Session's DSH permission preset. */
    permissionAware: true,
    /** `~/.claude/skills` and `~/.agents/skills`. */
    extensions: true,
    models: [
      { id: "sonnet", name: "Claude Sonnet" },
      { id: "opus", name: "Claude Opus" },
      { id: "haiku", name: "Claude Haiku" }
    ],
    args: (model, prompt, options) => {
      const permissionMode = CLAUDE_PERMISSION_MODE[effectiveSandboxMode(options?.permissionMode)];
      const argv = ["-p", "--output-format", "stream-json", "--verbose", "--permission-mode", permissionMode];
      if (typeof options?.resumeSessionId === "string" && options.resumeSessionId !== "") {
        argv.push("--resume", options.resumeSessionId);
      }
      if (!isDefaultModel(model)) argv.push("--model", model);
      return argv;
    }
  },
  {
    id: "codex",
    name: "Codex",
    vendor: "OpenAI Codex CLI",
    blurb: "OpenAI \xB7 Codex \u7EC8\u7AEF\u667A\u80FD\u4F53\uFF08codex exec\uFF09",
    blurbEn: "OpenAI Codex terminal agent (codex exec).",
    bin: ["codex"],
    install: "npm install -g @openai/codex",
    installUnix: "npm install -g @openai/codex",
    update: "npm install -g @openai/codex@latest",
    updateUnix: "npm install -g @openai/codex@latest",
    updateArgs: ["update"],
    npmPackage: "@openai/codex",
    loginArgs: ["login"],
    loginHint: "codex login",
    docs: "https://github.com/openai/codex",
    credentialPaths: [".codex/auth.json"],
    envCredentials: ["OPENAI_API_KEY"],
    modelsCachePath: ".codex/models_cache.json",
    probeArgs: ["login", "status"],
    /** `codex app-server` JSON-RPC `account/rateLimits/read` returns account rate-limit windows. */
    quotaSource: "codex-app-server",
    streamJson: true,
    supportsImages: true,
    supportsFastMode: true,
    /** Supports `codex exec resume <thread_id>` for same-vendor continuation and model/effort switches. */
    nativeSession: true,
    promptOnStdin: true,
    reasoningEfforts: ["low", "medium", "high", "xhigh"],
    /** Its `--sandbox` flag mirrors the Session's DSH permission preset. */
    permissionAware: true,
    /** `codex mcp list --json`, `~/.codex/plugins/cache`, and `~/.codex/skills`. */
    extensions: true,
    models: [],
    args: (model, prompt, options) => {
      const sandbox = effectiveSandboxMode(options?.permissionMode);
      const resumeId = typeof options?.resumeSessionId === "string" && options.resumeSessionId !== "" ? options.resumeSessionId : null;
      const argv = resumeId !== null ? [
        "exec",
        "resume",
        "--skip-git-repo-check",
        "-c",
        `sandbox_mode="${sandbox}"`,
        "-c",
        'approval_policy="never"',
        "--json"
      ] : [
        "exec",
        "--skip-git-repo-check",
        ...options?.persistSession === true ? [] : ["--ephemeral"],
        "--sandbox",
        sandbox,
        "-c",
        'approval_policy="never"',
        "--color",
        "never",
        "--json"
      ];
      if (!isDefaultModel(model)) argv.push("--model", model);
      if (typeof options?.effort === "string" && options.effort !== "") {
        argv.push("-c", `model_reasoning_effort="${options.effort}"`);
      }
      if (typeof options?.serviceTier === "string" && options.serviceTier !== "") {
        argv.push("-c", `service_tier="${options.serviceTier}"`);
      }
      if (Array.isArray(options?.imageFiles)) {
        for (const file of options.imageFiles) argv.push("-i", file);
      }
      if (resumeId !== null) argv.push(resumeId);
      argv.push("-");
      return argv;
    }
  },
  {
    id: "antigravity",
    name: "Antigravity",
    vendor: "Google Antigravity CLI",
    blurb: "Google Antigravity \u7EC8\u7AEF\u667A\u80FD\u4F53\uFF08agy -p\uFF09",
    blurbEn: "Google Antigravity terminal agent (agy -p).",
    bin: ["agy"],
    install: "irm https://antigravity.google/cli/install.ps1 | iex",
    installUnix: "curl -fsSL https://antigravity.google/cli/install.sh | bash",
    updateArgs: ["update"],
    loginArgs: [],
    loginHint: "agy",
    docs: "https://antigravity.google/product/antigravity-cli",
    credentialPaths: [".gemini/antigravity-cli/settings.json", ".gemini/antigravity-cli/auth.json"],
    probeArgs: ["usage"],
    discoverArgs: ["models"],
    /** `agy usage` prints one tab-separated quota row per limit. */
    quotaArgs: ["usage"],
    /** `--output-format stream-json` falls back when the ACP transport is unavailable. */
    streamJson: true,
    /** `agy acp` streams answer text, tool calls, permissions and real usage. */
    acp: true,
    /** Supports pooled ACP sessions (`session/set_model`) and `--resume <conversation_id>` fallback. */
    nativeSession: true,
    acpArgs: (options) => {
      const argv = ["acp"];
      const mode = effectiveSandboxMode(options?.permissionMode);
      if (mode === "read-only" || mode === "workspace-write") argv.push("--sandbox");
      else argv.push("--dangerously-skip-permissions");
      return argv;
    },
    /** Read on-disk thought summaries from `~/.gemini/antigravity-cli/brain`. */
    thoughtSummaries: true,
    /** Its file-reading tool accepts images, so image blocks become real files. */
    supportsImages: true,
    /**
     * The prompt goes to stdin instead of argv: a real session transcript easily
     * exceeds the Windows command-line limit, and that limit killed every turn
     * once the conversation grew.
     */
    promptOnStdin: true,
    /** Let the CLI end its own turn just before the Host's hard timeout. */
    printTimeout: true,
    /**
     * No `--effort` here: `agy` bakes the reasoning effort into the model id
     * (`gemini-4-neon-high`), and passing both is rejected as a conflict. The
     * effort is therefore chosen by picking the model.
     */
    reasoningEfforts: [],
    /** Its `--mode` / `--sandbox` flags mirror the Session's DSH permission preset. */
    permissionAware: true,
    /** `agy plugin` / `agy mcp` / `~/.gemini` inventory can be read into the UI. */
    extensions: true,
    models: [],
    args: (model, prompt, options) => {
      const argv = ["--output-format", "stream-json"];
      const mode = effectiveSandboxMode(options?.permissionMode);
      if (mode === "read-only") argv.push("--mode", "plan", "--sandbox");
      else if (mode === "workspace-write") argv.push("--mode", "accept-edits", "--sandbox");
      else argv.push("--dangerously-skip-permissions");
      if (typeof options?.printTimeout === "string" && options.printTimeout !== "") {
        argv.push("--print-timeout", options.printTimeout);
      }
      if (typeof options?.resumeSessionId === "string" && options.resumeSessionId !== "") {
        argv.push("--resume", options.resumeSessionId);
      }
      if (!isDefaultModel(model)) argv.push("--model", model);
      return argv;
    }
  },
  {
    id: "grok",
    name: "Grok Build",
    vendor: "xAI Grok Build CLI",
    blurb: "xAI \xB7 Grok Build \u7EC8\u7AEF\u667A\u80FD\u4F53\uFF08grok -p / ACP\uFF09",
    blurbEn: "xAI Grok Build terminal agent (grok -p / ACP).",
    bin: ["grok"],
    install: "irm https://x.ai/cli/unified/install.ps1 | iex",
    installUnix: "curl -fsSL https://x.ai/cli/unified/install.sh | bash",
    updateArgs: ["update"],
    loginArgs: ["login"],
    loginHint: "grok login",
    docs: "https://docs.grok.com/build/cli/reference",
    credentialPaths: [".grok/auth.json", ".grok/credentials.json", ".grok/session.json", ".config/grok/auth.json"],
    envCredentials: ["XAI_API_KEY"],
    discoverArgs: ["models"],
    /** Primary transport: `grok agent stdio` ACP JSON-RPC over stdio (no argv length limit). */
    acp: true,
    acpAuth: true,
    /** Supports pooled ACP sessions with `session/set_model` for same-vendor continuation. */
    nativeSession: true,
    acpArgs: (options) => {
      const argv = ["--no-auto-update"];
      const mode = effectiveSandboxMode(options?.permissionMode);
      if (mode === "read-only") argv.push("--sandbox", "read-only");
      else if (mode === "workspace-write") argv.push("--sandbox", "workspace", "--always-approve");
      else argv.push("--sandbox", "off", "--always-approve");
      argv.push("agent", "stdio");
      return argv;
    },
    /** Fallback headless transport: `--output-format streaming-json`. */
    streamJson: true,
    /** Its file-reading tool accepts image files written to the request temp dir. */
    supportsImages: true,
    reasoningEfforts: ["low", "medium", "high", "xhigh"],
    /** Its `--sandbox` and `--always-approve` flags mirror the Session's DSH permission preset. */
    permissionAware: true,
    /** `grok inspect --json`, `grok plugin list`, `grok mcp list`, and `~/.grok/skills`. */
    extensions: true,
    models: [],
    args: (model, prompt, options) => {
      const argv = ["--no-auto-update", "--no-alt-screen", "--output-format", "streaming-json"];
      const mode = effectiveSandboxMode(options?.permissionMode);
      if (mode === "read-only") argv.push("--sandbox", "read-only");
      else if (mode === "workspace-write") argv.push("--sandbox", "workspace", "--always-approve");
      else argv.push("--sandbox", "off", "--always-approve");
      if (!isDefaultModel(model)) argv.push("--model", model);
      if (typeof options?.effort === "string" && options.effort !== "") argv.push("--effort", options.effort);
      argv.push("-p", prompt);
      return argv;
    }
  }
];
function buildProviders(config) {
  const overrides = config?.providers !== null && typeof config?.providers === "object" ? config.providers : {};
  return BUILTIN.map((base) => {
    const extra = overrides[base.id] !== null && typeof overrides[base.id] === "object" ? overrides[base.id] : {};
    const bin = Array.isArray(extra.bin) && extra.bin.length > 0 ? extra.bin.filter((name) => typeof name === "string" && name !== "") : base.bin;
    let models = base.models;
    if (Array.isArray(extra.models) && extra.models.length > 0) {
      const parsed = [];
      for (const entry of extra.models) {
        if (typeof entry === "string" && !isDefaultModel(entry)) parsed.push({ id: entry, name: entry });
        else if (entry !== null && typeof entry === "object" && typeof entry.id === "string" && !isDefaultModel(entry.id)) {
          parsed.push({ id: entry.id, name: typeof entry.name === "string" && entry.name !== "" ? entry.name : entry.id });
        }
      }
      if (parsed.length > 0) models = parsed;
    }
    return {
      ...base,
      bin,
      models,
      install: typeof extra.install === "string" && extra.install.trim() !== "" ? extra.install.trim() : base.install,
      installUnix: typeof extra.installUnix === "string" && extra.installUnix.trim() !== "" ? extra.installUnix.trim() : base.installUnix,
      update: typeof extra.update === "string" && extra.update.trim() !== "" ? extra.update.trim() : base.update,
      updateUnix: typeof extra.updateUnix === "string" && extra.updateUnix.trim() !== "" ? extra.updateUnix.trim() : base.updateUnix,
      customUpdate: typeof extra.update === "string" && extra.update.trim() !== "" || typeof extra.updateUnix === "string" && extra.updateUnix.trim() !== "",
      updateArgs: Array.isArray(extra.updateArgs) ? extra.updateArgs.filter((arg) => typeof arg === "string" && arg !== "") : base.updateArgs,
      loginArgs: Array.isArray(extra.loginArgs) ? extra.loginArgs.filter((arg) => typeof arg === "string") : base.loginArgs ?? [],
      npmPackage: typeof extra.npmPackage === "string" && extra.npmPackage.trim() !== "" ? extra.npmPackage.trim() : base.npmPackage,
      command: typeof extra.command === "string" && extra.command !== "" ? extra.command : void 0,
      extraArgs: Array.isArray(extra.extraArgs) ? extra.extraArgs.filter((arg) => typeof arg === "string") : [],
      credentialPaths: Array.isArray(extra.credentialPaths) ? extra.credentialPaths : base.credentialPaths,
      env: extra.env !== null && typeof extra.env === "object" ? extra.env : {},
      supportsImages: typeof extra.images === "boolean" ? extra.images : base.supportsImages === true,
      supportsFastMode: typeof extra.fastMode === "boolean" ? true : base.supportsFastMode === true,
      defaultFastMode: typeof extra.fastMode === "boolean" ? extra.fastMode : void 0,
      streamJson: typeof extra.streamJson === "boolean" ? extra.streamJson : base.streamJson === true,
      acp: typeof extra.acp === "boolean" ? extra.acp : base.acp === true,
      nativeSession: typeof extra.nativeSession === "boolean" ? extra.nativeSession : base.nativeSession === true,
      promptOnStdin: typeof extra.promptOnStdin === "boolean" ? extra.promptOnStdin : base.promptOnStdin === true,
      printTimeout: typeof extra.printTimeout === "boolean" ? extra.printTimeout : base.printTimeout === true,
      quotaArgs: Array.isArray(extra.quotaArgs) ? extra.quotaArgs.filter((arg) => typeof arg === "string") : base.quotaArgs,
      reasoningEfforts: Array.isArray(extra.reasoningEfforts) ? extra.reasoningEfforts.filter((id) => typeof id === "string" && id !== "") : base.reasoningEfforts ?? [],
      route: ROUTE_PREFIX + base.id
    };
  });
}
function quickDetect(provider) {
  const binPath = provider.command !== void 0 ? provider.command : whichSync(provider.bin, pathDirs());
  const home = homedir4();
  let credentialPath = (provider.credentialPaths ?? []).map((entry) => isAnyFile(entry) || isDir(entry) ? entry : join4(home, entry)).find((candidate) => existsSync(candidate));
  if (credentialPath === void 0 && Array.isArray(provider.envCredentials)) {
    const envVar = provider.envCredentials.find((name) => {
      const val = provider.env?.[name] ?? process.env[name];
      return typeof val === "string" && val.trim() !== "";
    });
    if (envVar !== void 0) credentialPath = `env:${envVar}`;
  }
  return { binPath: binPath ?? null, credentialPath: credentialPath ?? null };
}
var BROKEN_STUB_RE = /binary is not installed|not installed at|cannot execute binary/i;
function parseSignInProbe(probe) {
  const rawOut = cleanOutput(probe.out ?? "").trim();
  if (rawOut.startsWith("{")) {
    try {
      const parsed = JSON.parse(rawOut);
      if (typeof parsed?.loggedIn === "boolean") return parsed.loggedIn;
      if (typeof parsed?.authenticated === "boolean") return parsed.authenticated;
    } catch {
    }
  }
  const text = cleanOutput(`${probe.out}
${probe.err}`);
  return probe.ok && !/not (?:signed|logged) in|sign in|log ?in required|unauthorized|no account|"loggedIn"\s*:\s*false/i.test(text);
}

// plugins/cli-bridge/src/host/state.js
import { mkdirSync, writeFileSync } from "node:fs";
import { join as join5 } from "node:path";
function readState() {
  const knownIds = new Set(BUILTIN.map((provider) => provider.id));
  const knownRoutes = new Set(BUILTIN.map((provider) => `${ROUTE_PREFIX}${provider.id}`));
  const fastCapableIds = new Set(BUILTIN.filter((provider) => provider.supportsFastMode === true).map((provider) => provider.id));
  const isFastRoute = (route) => {
    if (typeof route !== "string" || !route.startsWith(ROUTE_PREFIX)) return false;
    for (const id of fastCapableIds) {
      if (route === `${ROUTE_PREFIX}${id}`) return true;
      if (route.startsWith(`${ROUTE_PREFIX}wsl-`) && route.endsWith(`-${id}`)) return true;
    }
    return false;
  };
  const raw = readJson(STATE_FILE);
  const state = { connected: {}, wslConnected: {}, fastMode: {} };
  const connected = raw?.connected;
  if (connected !== null && typeof connected === "object") {
    for (const [route, value] of Object.entries(connected)) {
      if (value === true && knownRoutes.has(route)) state.connected[route] = true;
    }
  }
  const wslConnected = raw?.wslConnected;
  if (wslConnected !== null && typeof wslConnected === "object") {
    for (const [distro, map] of Object.entries(wslConnected)) {
      if (map === null || typeof map !== "object") continue;
      const clean = {};
      for (const [providerId, value] of Object.entries(map)) {
        if (value === true && knownIds.has(providerId)) clean[providerId] = true;
      }
      if (Object.keys(clean).length > 0) state.wslConnected[distro] = clean;
    }
  }
  const fastMode = raw?.fastMode;
  if (fastMode !== null && typeof fastMode === "object") {
    for (const [route, value] of Object.entries(fastMode)) {
      if (typeof value === "boolean" && isFastRoute(route)) state.fastMode[route] = value;
    }
  }
  return state;
}
function writeState(state) {
  try {
    mkdirSync(join5(STATE_FILE, ".."), { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

// plugins/cli-bridge/src/host/controller.js
function createStateController(rt) {
  const {
    ctx: ctx2,
    providers,
    byRoute,
    state,
    sessionStore,
    probeCache,
    inFlightActions,
    wslProbeCache,
    wslRouteMap,
    services,
    forgetModels,
    isConnected,
    availableModelsOf,
    effectiveFastMode,
    modelsOf,
    wslRouteFor,
    isWslConnected,
    wslAvailableModelsOf,
    wslModelsOf,
    resolveRoute
  } = rt;
  function snapshotWslDistro(distro) {
    const cachedDistro = wslProbeCache.get(distro);
    return providers.map((provider) => {
      const info = cachedDistro?.providers?.[provider.id] ?? null;
      const route = wslRouteFor(distro, provider.id);
      const binPath = info?.broken ? null : info?.binPath ?? null;
      const credentialPath = info?.credentialPath ?? null;
      const signedIn = info?.signedIn === true ? true : credentialPath !== null && info?.signedIn !== false ? true : info?.signedIn === false ? false : null;
      const status = binPath === null ? "missing" : signedIn === true ? "ready" : "found";
      return {
        id: provider.id,
        route,
        distro,
        name: provider.name,
        vendor: provider.vendor,
        blurb: provider.blurb,
        blurbEn: provider.blurbEn,
        install: provider.installUnix ?? provider.install,
        busyAction: inFlightActions.get(`wsl:${distro}:${provider.id}`) ?? null,
        loginHint: displayLoginCommand(provider, distro),
        probeCommand: provider.probeArgs === void 0 ? null : `${provider.bin[0]} ${provider.probeArgs.join(" ")}`,
        docs: provider.docs,
        binPath,
        version: info?.version ?? null,
        credentialPath,
        signedIn,
        discovered: info?.discovered ?? [],
        connected: isWslConnected(distro, provider.id),
        models: wslModelsOf(distro, provider),
        availableModels: wslAvailableModelsOf(distro, provider),
        quota: Array.isArray(info?.quota) ? info.quota : null,
        quotaUpdatedAt: typeof info?.quotaUpdatedAt === "number" ? info.quotaUpdatedAt : null,
        supportsQuota: services.detection.providerSupportsQuota(provider),
        images: provider.supportsImages === true,
        supportsFastMode: provider.supportsFastMode === true,
        fastMode: effectiveFastMode(provider, distro),
        streamJson: provider.streamJson === true,
        acp: provider.acp === true,
        permissionAware: provider.permissionAware === true,
        extensions: provider.extensions === true,
        probed: info !== null,
        status
      };
    });
  }
  function snapshot() {
    return providers.map((provider) => {
      const detected = quickDetect(provider);
      const cached = probeCache.get(provider.id);
      const binPath = cached?.broken ? null : detected.binPath;
      const signedIn = cached?.signedIn === true ? true : detected.credentialPath !== null && cached?.signedIn !== false ? true : cached?.signedIn === false ? false : null;
      const status = binPath === null ? "missing" : signedIn === true ? "ready" : "found";
      return {
        id: provider.id,
        route: provider.route,
        name: provider.name,
        vendor: provider.vendor,
        blurb: provider.blurb,
        blurbEn: provider.blurbEn,
        install: installCommandFor(provider),
        busyAction: inFlightActions.get(provider.id) ?? null,
        loginHint: displayLoginCommand(provider, null),
        probeCommand: provider.probeArgs === void 0 ? null : `${provider.bin[0]} ${provider.probeArgs.join(" ")}`,
        docs: provider.docs,
        binPath,
        version: cached?.version ?? null,
        credentialPath: detected.credentialPath,
        signedIn,
        discovered: cached?.discovered ?? [],
        connected: isConnected(provider.route),
        models: modelsOf(provider),
        availableModels: availableModelsOf(provider),
        quota: Array.isArray(cached?.quota) ? cached.quota : null,
        quotaUpdatedAt: typeof cached?.quotaUpdatedAt === "number" ? cached.quotaUpdatedAt : null,
        supportsQuota: services.detection.providerSupportsQuota(provider),
        images: provider.supportsImages === true,
        supportsFastMode: provider.supportsFastMode === true,
        fastMode: effectiveFastMode(provider, null),
        streamJson: provider.streamJson === true,
        acp: provider.acp === true,
        permissionAware: provider.permissionAware === true,
        extensions: provider.extensions === true,
        probed: cached !== void 0,
        status
      };
    });
  }
  function fullStateSnapshot() {
    const wslProviders = {};
    for (const item of rt.getCachedWslDistros()) {
      wslProviders[item.name] = snapshotWslDistro(item.name);
    }
    return {
      env: {
        platform: process.platform,
        wslDistro: CURRENT_WSL_DISTRO2
      },
      providers: snapshot(),
      wslDistros: rt.getCachedWslDistros().map((d) => ({
        ...d,
        probed: wslProbeCache.has(d.name)
      })),
      wslProviders
    };
  }
  function announceModels() {
    for (const provider of providers) {
      try {
        ctx2.emit("llm/models-updated", provider.route);
      } catch {
      }
    }
    for (const route of wslRouteMap.keys()) {
      try {
        ctx2.emit("llm/models-updated", route);
      } catch {
      }
    }
  }
  function setConnected(route, connected) {
    const provider = byRoute.get(route);
    if (provider === void 0) return { ok: false, error: `Unknown provider "${String(route)}".` };
    if (connected) state.connected[route] = true;
    else delete state.connected[route];
    if (!connected) {
      forgetModels(route);
      sessionStore.invalidateAllForVendor(provider.id, null);
    }
    const saved = writeState(state);
    announceModels();
    return { ok: true, saved, state: fullStateSnapshot() };
  }
  async function setWslConnected(distro, route, connected) {
    if (!services.wslEnv.validWslDistro(distro)) return { ok: false, error: `Unknown WSL distro "${String(distro)}".` };
    const target = resolveRoute(route);
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route);
    if (provider === void 0) return { ok: false, error: `Unknown provider "${String(route)}".` };
    state.wslConnected[distro] = state.wslConnected[distro] ?? {};
    if (connected) state.wslConnected[distro][provider.id] = true;
    else delete state.wslConnected[distro][provider.id];
    if (Object.keys(state.wslConnected[distro]).length === 0) delete state.wslConnected[distro];
    if (!connected) {
      forgetModels(wslRouteFor(distro, provider.id));
      sessionStore.invalidateAllForVendor(provider.id, distro);
    }
    const saved = writeState(state);
    services.stream.registerWslRoutes();
    announceModels();
    await services.wslEnv.syncWslRemoteState(distro).catch(() => {
    });
    return { ok: true, saved, state: fullStateSnapshot() };
  }
  async function setFastMode(route, enabled, explicitDistro = null) {
    if (typeof enabled !== "boolean") {
      return { ok: false, error: "enabled must be a boolean" };
    }
    let target = resolveRoute(route);
    let distro = target?.distro ?? explicitDistro;
    let provider = target?.provider ?? null;
    if (provider === null && distro !== null) {
      provider = providers.find((p) => p.route === route || p.id === route) ?? null;
    }
    if (provider === null) {
      return { ok: false, error: `Unknown provider "${String(route)}".` };
    }
    if (provider.supportsFastMode !== true) {
      return { ok: false, error: `${provider.name} does not support Fast mode.` };
    }
    if (distro !== null && !services.wslEnv.validWslDistro(distro)) {
      return { ok: false, error: `Unknown WSL distro "${String(distro)}".` };
    }
    const resolvedRoute = distro !== null ? wslRouteFor(distro, provider.id) : provider.route;
    state.fastMode = state.fastMode ?? {};
    state.fastMode[resolvedRoute] = enabled;
    const saved = writeState(state);
    if (distro !== null) {
      await services.wslEnv.syncWslRemoteState(distro).catch(() => {
      });
    }
    return { ok: true, saved, route: resolvedRoute, fastMode: enabled, state: fullStateSnapshot() };
  }
  return {
    snapshotWslDistro,
    snapshot,
    fullStateSnapshot,
    announceModels,
    setConnected,
    setWslConnected,
    setFastMode
  };
}

// plugins/cli-bridge/src/host/detection.js
import { spawn as spawn3 } from "node:child_process";
import { homedir as homedir5 } from "node:os";
import { join as join6 } from "node:path";
function createDetectionService(rt) {
  const {
    providers,
    byRoute,
    state,
    timeoutMs,
    probeCache,
    inFlightActions,
    wslProbeCache,
    services,
    forgetModels,
    isConnected,
    spawnEnv,
    wslRouteFor,
    resolveRoute
  } = rt;
  function runCapture(binPath, argv, timeout, provider) {
    return new Promise((resolveWait) => {
      let out = "";
      let err = "";
      let child;
      const descriptor = spawnDescriptor(binPath, argv);
      try {
        child = descriptor.shell ? spawn3(descriptor.command, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true, shell: true, env: spawnEnv(provider) }) : spawn3(descriptor.file, descriptor.args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true, env: spawnEnv(provider) });
      } catch (error) {
        resolveWait({ ok: false, out: "", err: error instanceof Error ? error.message : String(error) });
        return;
      }
      const timer = setTimeout(() => {
        try {
          child.kill();
        } catch {
        }
      }, timeout);
      if (typeof timer.unref === "function") timer.unref();
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk) => {
        out = (out + chunk).slice(-64e3);
      });
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (chunk) => {
        err = (err + chunk).slice(-16e3);
      });
      child.on("error", (error) => {
        clearTimeout(timer);
        resolveWait({ ok: false, out, err: error.message });
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        resolveWait({ ok: code === 0, out, err });
      });
    });
  }
  function runShellCommand(command, timeout, provider) {
    if (process.platform === "win32") {
      const script = [
        "try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}",
        "[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12",
        "$ErrorActionPreference = 'Continue'",
        command,
        "if (-not $?) { if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { exit $LASTEXITCODE } else { exit 1 } }"
      ].join("\n");
      return runCapture(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script],
        timeout,
        provider
      );
    }
    const shellBin = isFile("/bin/bash") ? "/bin/bash" : "/bin/sh";
    const shellArgs = shellBin === "/bin/bash" ? ["-lc", command] : ["-c", command];
    return runCapture(shellBin, shellArgs, timeout, provider);
  }
  async function refreshSystemPath() {
    if (process.platform !== "win32") return;
    try {
      const psCmd = [
        "$paths = @([Environment]::GetEnvironmentVariable('Path','Machine'), [Environment]::GetEnvironmentVariable('Path','User')) -join ';'",
        "$codexDirs = @(Get-ItemProperty 'HKCU:\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\CurrentVersion\\AppModel\\Repository\\Packages\\OpenAI.Codex_*' -ErrorAction SilentlyContinue | Sort-Object PSChildName -Descending | ForEach-Object { if ($_.PackageRootFolder) { Join-Path $_.PackageRootFolder 'app\\resources' } })",
        "($paths + ';' + ($codexDirs -join ';'))"
      ].join("; ");
      const run = await runCapture(
        "powershell.exe",
        [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          psCmd
        ],
        5e3
      );
      if (!run.ok) return;
      const entries = cleanOutput(run.out).split(/\r?\n/).join(";").split(";").map((entry) => entry.trim()).filter((entry) => entry !== "");
      const seen = /* @__PURE__ */ new Set();
      const next = [];
      for (const dir of entries) {
        const key = dir.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(dir);
      }
      setDiscoveredPathDirs(next);
    } catch {
    }
  }
  async function probeVersion(binPath, provider) {
    if (binPath === null || binPath === void 0) return { version: null, broken: false };
    const run = await runCapture(binPath, ["--version"], 5e3, provider);
    const combined = cleanOutput(`${run.out}
${run.err}`);
    if (!run.ok && BROKEN_STUB_RE.test(combined)) {
      return { version: null, broken: true };
    }
    return { version: parseVersionLine(run.out || run.err), broken: false };
  }
  function fetchCodexQuota(binPath, provider, distro = null, timeoutMs2 = 2e4) {
    if (typeof binPath !== "string" || binPath.trim() === "") return Promise.resolve([]);
    return new Promise((resolveWait) => {
      let child;
      try {
        if (distro !== null) {
          child = spawn3("wsl.exe", ["-d", distro, "--", binPath, "app-server", "--listen", "stdio://"], {
            stdio: ["pipe", "pipe", "pipe"],
            windowsHide: true,
            env: { ...process.env, WSL_UTF8: "1" }
          });
        } else {
          const descriptor = spawnDescriptor(binPath, ["app-server", "--listen", "stdio://"]);
          child = descriptor.shell ? spawn3(descriptor.command, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true, shell: true, env: spawnEnv(provider) }) : spawn3(descriptor.file, descriptor.args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true, env: spawnEnv(provider) });
        }
      } catch {
        resolveWait([]);
        return;
      }
      let settled = false;
      let requestedLimits = false;
      let buf = "";
      let killTimer = null;
      const finish = (quota) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          child.stdin?.end();
        } catch {
        }
        killTimer = setTimeout(() => {
          try {
            child.kill();
          } catch {
          }
        }, 500);
        if (typeof killTimer.unref === "function") killTimer.unref();
        resolveWait(quota);
      };
      const timer = setTimeout(() => finish([]), timeoutMs2);
      if (typeof timer.unref === "function") timer.unref();
      if (child.stdin !== null) {
        child.stdin.on("error", () => {
        });
      }
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk) => {
        if (settled) return;
        buf += chunk;
        let idx;
        while ((idx = buf.indexOf("\n")) !== -1) {
          const line = buf.slice(0, idx).replace(/\r$/, "").trim();
          buf = buf.slice(idx + 1);
          if (line === "" || line[0] !== "{") continue;
          let msg;
          try {
            msg = JSON.parse(line);
          } catch {
            continue;
          }
          if (msg === null || typeof msg !== "object") continue;
          if (msg.id === 1 && !requestedLimits) {
            requestedLimits = true;
            if (msg.error !== void 0) {
              finish([]);
              return;
            }
            try {
              child.stdin?.write(
                `${JSON.stringify({ jsonrpc: "2.0", method: "initialized", params: {} })}
${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "account/rateLimits/read", params: {} })}
`,
                "utf8"
              );
            } catch {
              finish([]);
              return;
            }
          } else if (msg.id === 2) {
            finish(msg.error !== void 0 ? [] : parseCodexRateLimits(msg.result));
            return;
          }
        }
      });
      child.stderr.on("data", () => {
      });
      child.on("error", () => finish([]));
      child.on("close", () => {
        if (killTimer !== null) clearTimeout(killTimer);
        finish([]);
      });
      try {
        child.stdin?.write(
          `${JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "initialize",
            params: {
              clientInfo: { name: "dsh-cli-bridge", version: "1.0.0" },
              capabilities: { experimentalApi: true }
            }
          })}
`,
          "utf8"
        );
      } catch {
        finish([]);
      }
    });
  }
  async function refreshProvider(provider) {
    const detected = quickDetect(provider);
    let version = null;
    let broken = false;
    let discovered = [];
    let signedIn = null;
    let quota = [];
    if (detected.binPath !== null) {
      const verProbe = await probeVersion(detected.binPath, provider);
      version = verProbe.version;
      broken = verProbe.broken;
      if (!broken) {
        let discoverRun = null;
        if (provider.discoverArgs !== void 0) {
          discoverRun = await runCapture(detected.binPath, provider.discoverArgs, 15e3, provider);
          if (discoverRun.ok) discovered = parseModelList(discoverRun.out);
        }
        if (discovered.length === 0 && typeof provider.modelsCachePath === "string" && provider.modelsCachePath !== "") {
          const cacheFile = join6(homedir5(), provider.modelsCachePath);
          const rawCache = readJson(cacheFile);
          if (rawCache !== void 0) discovered = parseCodexModelsCache(rawCache);
        }
        let probeRun = null;
        if (provider.probeArgs !== void 0) {
          probeRun = await runCapture(detected.binPath, provider.probeArgs, 2e4, provider);
          signedIn = parseSignInProbe(probeRun);
        } else if (discoverRun !== null) {
          const discoverText = cleanOutput(`${discoverRun.out}
${discoverRun.err}`);
          if (!discoverRun.ok && /not (?:signed|logged) in|sign in|log ?in|unauthorized|api[_ ]key|authenticate|no account/i.test(discoverText)) {
            signedIn = false;
          } else if (discoverRun.ok && discovered.length > 0) {
            signedIn = true;
          }
        }
        if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
          const usageRun = probeRun !== null && sameArgs(provider.probeArgs, provider.quotaArgs) ? probeRun : await runCapture(detected.binPath, provider.quotaArgs, 2e4, provider);
          if (usageRun.ok) quota = parseQuota(usageRun.out);
        } else if (provider.quotaSource === "codex-app-server" && signedIn !== false) {
          quota = await fetchCodexQuota(detected.binPath, provider);
        }
      }
    }
    const configFastMode = provider.id === "codex" ? readCodexConfigFastMode(join6(homedir5(), ".codex", "config.toml")) : null;
    probeCache.set(provider.id, {
      discovered,
      version,
      broken,
      signedIn,
      quota,
      quotaUpdatedAt: quota.length > 0 ? Date.now() : null,
      configFastMode
    });
    if (signedIn === false) forgetModels(provider.route);
    if (discovered.length > 0 || isConnected(provider.route)) {
      try {
        ctx.emit("llm/models-updated", provider.route);
      } catch {
      }
    }
    return { provider, detected, version, broken, discovered, signedIn, quota };
  }
  function providerSupportsQuota(provider) {
    return Array.isArray(provider?.quotaArgs) && provider.quotaArgs.length > 0 || provider?.quotaSource === "codex-app-server";
  }
  const QUOTA_REFRESH_MIN_INTERVAL_MS = 2e4;
  const quotaInFlight = /* @__PURE__ */ new Map();
  async function refreshProviderQuota(route, explicitDistro = null, { force = false } = {}) {
    let target = resolveRoute(route);
    let distro = target?.distro ?? explicitDistro;
    let provider = target?.provider ?? null;
    if (provider === null && distro !== null) {
      provider = providers.find((p) => p.route === route || p.id === route) ?? null;
    }
    if (provider === null) {
      return { ok: false, error: `Unknown provider "${String(route)}".` };
    }
    if (distro !== null && !services.wslEnv.validWslDistro(distro)) {
      return { ok: false, error: `Unknown WSL distro "${String(distro)}".` };
    }
    const resolvedRoute = distro !== null ? wslRouteFor(distro, provider.id) : provider.route;
    if (!providerSupportsQuota(provider)) {
      return { ok: true, route: resolvedRoute, quota: [], state: services.controller.fullStateSnapshot() };
    }
    const existingEntry = distro !== null ? wslProbeCache.get(distro)?.providers?.[provider.id] ?? null : probeCache.get(provider.id) ?? null;
    const now = Date.now();
    if (!force && existingEntry !== null && typeof existingEntry.quotaUpdatedAt === "number" && now - existingEntry.quotaUpdatedAt < QUOTA_REFRESH_MIN_INTERVAL_MS && Array.isArray(existingEntry.quota) && existingEntry.quota.length > 0) {
      return { ok: true, route: resolvedRoute, quota: existingEntry.quota, state: services.controller.fullStateSnapshot() };
    }
    const inflight = quotaInFlight.get(resolvedRoute);
    if (inflight !== void 0) return inflight;
    const operation = (async () => {
      let quota = [];
      if (distro !== null) {
        let cacheEntry = wslProbeCache.get(distro);
        if (cacheEntry === void 0) {
          cacheEntry = await services.wslEnv.probeWslDistro(distro);
        }
        const info = cacheEntry?.providers?.[provider.id] ?? null;
        const binPath = info?.broken ? null : info?.binPath ?? null;
        if (binPath !== null && info?.signedIn !== false) {
          if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
            const usageRun = await services.wslEnv.runWslCapture(["-d", distro, "--", binPath, ...provider.quotaArgs], 2e4);
            if (usageRun.ok) quota = parseQuota(usageRun.out);
          } else if (provider.quotaSource === "codex-app-server") {
            quota = await fetchCodexQuota(binPath, provider, distro);
          }
          if (cacheEntry !== void 0 && info !== null) {
            const nextQuota = quota.length > 0 ? quota : Array.isArray(info.quota) ? info.quota : [];
            cacheEntry.providers = {
              ...cacheEntry.providers ?? {},
              [provider.id]: { ...info, quota: nextQuota, quotaUpdatedAt: Date.now() }
            };
          }
        }
      } else {
        const detected = quickDetect(provider);
        const cached = probeCache.get(provider.id);
        const binPath = cached?.broken ? null : detected.binPath;
        if (binPath !== null && cached?.signedIn !== false) {
          if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
            const usageRun = await runCapture(binPath, provider.quotaArgs, 2e4, provider);
            if (usageRun.ok) quota = parseQuota(usageRun.out);
          } else if (provider.quotaSource === "codex-app-server") {
            quota = await fetchCodexQuota(binPath, provider);
          }
          const nextQuota = quota.length > 0 ? quota : Array.isArray(cached?.quota) ? cached.quota : [];
          if (cached !== void 0) {
            probeCache.set(provider.id, { ...cached, quota: nextQuota, quotaUpdatedAt: Date.now() });
          } else {
            probeCache.set(provider.id, {
              discovered: [],
              version: null,
              broken: false,
              signedIn: detected.credentialPath !== null ? true : null,
              quota: nextQuota,
              quotaUpdatedAt: Date.now(),
              configFastMode: null
            });
          }
        }
      }
      const nextEntry = distro !== null ? wslProbeCache.get(distro)?.providers?.[provider.id] ?? null : probeCache.get(provider.id) ?? null;
      return {
        ok: true,
        route: resolvedRoute,
        quota: Array.isArray(nextEntry?.quota) ? nextEntry.quota : quota,
        state: services.controller.fullStateSnapshot()
      };
    })();
    quotaInFlight.set(resolvedRoute, operation);
    const clear = () => {
      if (quotaInFlight.get(resolvedRoute) === operation) quotaInFlight.delete(resolvedRoute);
    };
    operation.then(clear, clear);
    return operation;
  }
  let versionsInFlight = null;
  function refreshVersions() {
    if (versionsInFlight !== null) return versionsInFlight;
    const operation = (async () => {
      await refreshSystemPath();
      return Promise.all(providers.map((provider) => refreshProvider(provider)));
    })();
    versionsInFlight = operation;
    const clear = () => {
      if (versionsInFlight === operation) versionsInFlight = null;
    };
    operation.then(clear, clear);
    return operation;
  }
  async function installProvider(route) {
    const provider = byRoute.get(route);
    if (provider === void 0) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` };
    if (inFlightActions.has(provider.id)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} is already busy.` };
    }
    inFlightActions.set(provider.id, "install");
    try {
      const existing = quickDetect(provider);
      if (existing.binPath !== null) {
        const refreshed2 = await refreshProvider(provider);
        return {
          httpStatus: 200,
          ok: true,
          result: {
            action: "install",
            status: "already-installed",
            afterVersion: refreshed2.version,
            loginHint: provider.loginHint ?? null
          },
          state: { providers: services.controller.snapshot() }
        };
      }
      const installCmd = installCommandFor(provider);
      if (installCmd === null || installCmd.trim() === "") {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: "install", status: "failed", error: `No install command is configured for ${provider.name}.` },
          state: { providers: services.controller.snapshot() }
        };
      }
      const run = await runShellCommand(installCmd, INSTALL_TIMEOUT_MS, provider);
      const combined = cleanOutput(`${run.out}
${run.err}`);
      if (!run.ok) {
        return {
          httpStatus: 200,
          ok: true,
          result: {
            action: "install",
            status: "failed",
            error: conciseError(combined, `Failed to install ${provider.name}.`)
          },
          state: { providers: services.controller.snapshot() }
        };
      }
      await refreshSystemPath();
      const refreshed = await refreshProvider(provider);
      const status = refreshed.detected.binPath !== null ? "installed" : "installed-restart-needed";
      return {
        httpStatus: 200,
        ok: true,
        result: {
          action: "install",
          status,
          afterVersion: refreshed.version,
          loginHint: provider.loginHint ?? null
        },
        state: { providers: services.controller.snapshot() }
      };
    } finally {
      inFlightActions.delete(provider.id);
    }
  }
  async function updateProvider(route) {
    const provider = byRoute.get(route);
    if (provider === void 0) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` };
    if (inFlightActions.has(provider.id)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} is already busy.` };
    }
    inFlightActions.set(provider.id, "update");
    try {
      await refreshSystemPath();
      const detected = quickDetect(provider);
      if (detected.binPath === null) {
        await refreshProvider(provider);
        return {
          httpStatus: 200,
          ok: true,
          result: { action: "update", status: "not-installed", beforeVersion: null, afterVersion: null },
          state: { providers: services.controller.snapshot() }
        };
      }
      const beforeVersion = (await probeVersion(detected.binPath, provider)).version;
      const beforeSemver = extractSemver(beforeVersion);
      const hasUpdateArgs = Array.isArray(provider.updateArgs) && provider.updateArgs.length > 0;
      const updateCmd = updateCommandFor(provider);
      if (!provider.customUpdate && provider.npmPackage !== void 0 && (isNpmManaged(detected.binPath) || !hasUpdateArgs)) {
        const npmBin = whichSync(["npm"], pathDirs());
        if (npmBin !== void 0) {
          let latestVersion = null;
          const viewRun = await runCapture(npmBin, ["view", provider.npmPackage, "version"], 15e3, provider);
          if (viewRun.ok) {
            latestVersion = parseVersionLine(viewRun.out);
            const latestSemver = extractSemver(latestVersion);
            if (beforeSemver !== null && latestSemver !== null) {
              const cmp = compareSemver(beforeSemver, latestSemver);
              if (cmp !== null && cmp >= 0) {
                const refreshed3 = await refreshProvider(provider);
                return {
                  httpStatus: 200,
                  ok: true,
                  result: {
                    action: "update",
                    status: "up-to-date",
                    beforeVersion,
                    afterVersion: refreshed3.version ?? beforeVersion,
                    latestVersion: latestSemver
                  },
                  state: { providers: services.controller.snapshot() }
                };
              }
            }
          }
          const upgradeRun = await runCapture(npmBin, ["install", "-g", `${provider.npmPackage}@latest`], INSTALL_TIMEOUT_MS, provider);
          const combined2 = cleanOutput(`${upgradeRun.out}
${upgradeRun.err}`);
          if (!upgradeRun.ok) {
            return {
              httpStatus: 200,
              ok: true,
              result: {
                action: "update",
                status: "failed",
                beforeVersion,
                error: conciseError(combined2, `Failed to update ${provider.name}.`)
              },
              state: { providers: services.controller.snapshot() }
            };
          }
          await refreshSystemPath();
          const refreshed2 = await refreshProvider(provider);
          const status2 = classifyUpdateOutcome({ beforeVersion, afterVersion: refreshed2.version, output: combined2 });
          return {
            httpStatus: 200,
            ok: true,
            result: {
              action: "update",
              status: status2,
              beforeVersion,
              afterVersion: refreshed2.version,
              latestVersion
            },
            state: { providers: services.controller.snapshot() }
          };
        }
      }
      let run;
      let combined = "";
      if (!provider.customUpdate && hasUpdateArgs) {
        run = await runCapture(detected.binPath, provider.updateArgs, INSTALL_TIMEOUT_MS, provider);
        combined = cleanOutput(`${run.out}
${run.err}`);
        if (!run.ok && UNKNOWN_UPDATE_CMD_RE.test(combined) && updateCmd !== null) {
          run = await runShellCommand(updateCmd, INSTALL_TIMEOUT_MS, provider);
          combined = cleanOutput(`${run.out}
${run.err}`);
        }
      } else if (updateCmd !== null) {
        run = await runShellCommand(updateCmd, INSTALL_TIMEOUT_MS, provider);
        combined = cleanOutput(`${run.out}
${run.err}`);
      } else {
        return {
          httpStatus: 200,
          ok: true,
          result: {
            action: "update",
            status: "failed",
            beforeVersion,
            error: `No update command is configured for ${provider.name}.`
          },
          state: { providers: services.controller.snapshot() }
        };
      }
      if (!run.ok) {
        return {
          httpStatus: 200,
          ok: true,
          result: {
            action: "update",
            status: "failed",
            beforeVersion,
            error: conciseError(combined, `Failed to update ${provider.name}.`)
          },
          state: { providers: services.controller.snapshot() }
        };
      }
      await refreshSystemPath();
      const refreshed = await refreshProvider(provider);
      const status = classifyUpdateOutcome({ beforeVersion, afterVersion: refreshed.version, output: combined });
      return {
        httpStatus: 200,
        ok: true,
        result: {
          action: "update",
          status,
          beforeVersion,
          afterVersion: refreshed.version,
          latestVersion: null
        },
        state: { providers: services.controller.snapshot() }
      };
    } finally {
      inFlightActions.delete(provider.id);
    }
  }
  return {
    runCapture,
    runShellCommand,
    refreshSystemPath,
    probeVersion,
    fetchCodexQuota,
    refreshProvider,
    providerSupportsQuota,
    refreshProviderQuota,
    refreshVersions,
    installProvider,
    updateProvider
  };
}

// plugins/cli-bridge/src/host/http.js
import { randomBytes } from "node:crypto";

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
function createRequestAllowed({ ctx: ctx2, headerName, nonce, extraCheck = null }) {
  return function requestAllowed(req) {
    if (req.method === "GET") return true;
    if (typeof extraCheck === "function" && extraCheck(req) === true) return true;
    const header = req.headers[headerName];
    if (typeof header === "string" && header === nonce) return true;
    const origin = req.headers.origin;
    if (typeof origin !== "string") return false;
    try {
      const webServer = ctx2.get("webServer");
      return webServer !== void 0 && origin === webServer.getOrigin();
    } catch {
      return false;
    }
  };
}

// plugins/cli-bridge/src/host/http.js
function registerHttpRoute(rt) {
  const { ctx: ctx2, cfg, services, currentFastModeMap } = rt;
  const nonce = randomBytes(16).toString("hex");
  const requestAllowed = createRequestAllowed({
    ctx: ctx2,
    headerName: "x-dsh-workbench-cli-bridge",
    nonce
  });
  ctx2.effect(() => {
    let detach = null;
    const attach = () => {
      const webServer = ctx2.get("webServer");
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
        handler: async (req, res) => {
          if (!requestAllowed(req)) {
            jsonResponse(res, 403, { ok: false, error: "forbidden" });
            return;
          }
          try {
            if (req.method === "GET") {
              if (process.platform === "win32" && rt.getCachedWslDistros().length === 0) {
                await services.wslEnv.refreshWslDistros().catch(() => {
                });
              }
              jsonResponse(res, 200, { ok: true, nonce, state: services.controller.fullStateSnapshot() });
              return;
            }
            if (req.method !== "POST") {
              jsonResponse(res, 405, { ok: false, error: "method not allowed" });
              return;
            }
            const raw = await readBody(req, 64e3);
            let payload;
            try {
              payload = raw === "" ? {} : JSON.parse(raw);
            } catch {
              jsonResponse(res, 400, { ok: false, error: "invalid JSON body" });
              return;
            }
            const targetDistro = typeof payload?.distro === "string" && payload.distro.trim() !== "" ? payload.distro.trim() : null;
            if (payload?.action === "refresh") {
              if (targetDistro !== null) {
                await services.wslEnv.refreshWslDistros();
                await services.wslEnv.probeWslDistro(targetDistro);
              } else {
                await services.detection.refreshVersions();
                if (process.platform === "win32") await services.wslEnv.refreshWslDistros();
              }
              jsonResponse(res, 200, { ok: true, nonce, state: services.controller.fullStateSnapshot() });
              return;
            }
            if (payload?.action === "extensions") {
              const result = await services.skills.readExtensions(payload?.route, targetDistro);
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce });
              return;
            }
            if (payload?.action === "connect" || payload?.action === "disconnect") {
              const result = targetDistro !== null ? await services.controller.setWslConnected(targetDistro, payload?.route, payload.action === "connect") : services.controller.setConnected(payload?.route, payload.action === "connect");
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce });
              return;
            }
            if (payload?.action === "set-fast-mode") {
              const result = await services.controller.setFastMode(payload?.route, payload?.enabled, targetDistro);
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce });
              return;
            }
            if (payload?.action === "quota") {
              const result = await services.detection.refreshProviderQuota(payload?.route, targetDistro, { force: payload?.force === true });
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce });
              return;
            }
            if (payload?.action === "install") {
              const { httpStatus, ...body } = targetDistro !== null ? await services.wslEnv.installWslProvider(targetDistro, payload?.route) : await services.detection.installProvider(payload?.route);
              if (targetDistro === null && body.state) body.state = services.controller.fullStateSnapshot();
              jsonResponse(res, httpStatus, { ...body, nonce });
              return;
            }
            if (payload?.action === "update") {
              const { httpStatus, ...body } = targetDistro !== null ? await services.wslEnv.updateWslProvider(targetDistro, payload?.route) : await services.detection.updateProvider(payload?.route);
              if (targetDistro === null && body.state) body.state = services.controller.fullStateSnapshot();
              jsonResponse(res, httpStatus, { ...body, nonce });
              return;
            }
            if (payload?.action === "login") {
              const { httpStatus, ...body } = targetDistro !== null ? await services.wslEnv.loginWslProvider(targetDistro, payload?.route) : await services.wslEnv.loginProvider(payload?.route);
              jsonResponse(res, httpStatus, { ...body, nonce });
              return;
            }
            if (payload?.action === "check-login") {
              const { httpStatus, ...body } = await services.wslEnv.checkLoginProvider(payload?.route, targetDistro);
              jsonResponse(res, httpStatus, { ...body, nonce });
              return;
            }
            jsonResponse(res, 400, { ok: false, error: `unknown action "${String(payload?.action)}"` });
          } catch (error) {
            jsonResponse(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) });
          }
        }
      });
      const disposeInject = ctx2.on("webserver/index-inject", (table) => {
        table.push({
          kind: "global",
          name: "__DSH_WORKBENCH_CLI_BRIDGE__",
          value: {
            endpoint: ROUTE_PATH,
            nonce,
            envFilter: cfg.envFilter !== false,
            fastMode: currentFastModeMap()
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
    const off = ctx2.on("internal/service", onService);
    return () => {
      off();
      if (detach !== null) {
        detach();
        detach = null;
      }
    };
  }, "dsh-workbench: settings route");
}

// plugins/cli-bridge/src/host/prompt.js
import { createHash } from "node:crypto";
import { copyFileSync, existsSync as existsSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { join as join7 } from "node:path";
function normalizeTextForHash(text) {
  return String(text ?? "").replace(/\r\n/g, "\n").trim();
}
function hashText(text) {
  return createHash("sha256").update(normalizeTextForHash(text), "utf8").digest("hex");
}
function extractAssistantPlainText(message) {
  if (message === null || typeof message !== "object") return "";
  if (typeof message.content === "string") return normalizeTextForHash(message.content);
  if (!Array.isArray(message.content)) return "";
  const parts = [];
  for (const block of message.content) {
    if (block?.type === "text") parts.push(String(block.text ?? ""));
  }
  return normalizeTextForHash(parts.join(""));
}
function hashMessages(messages) {
  const hash = createHash("sha256");
  const list = Array.isArray(messages) ? messages : [];
  hash.update(`len:${list.length}
`, "utf8");
  for (const message of list) {
    if (message === null || typeof message !== "object") {
      hash.update("null\n", "utf8");
      continue;
    }
    const role = String(message.role ?? "");
    const canonicalBlocks = [];
    if (typeof message.content === "string") {
      canonicalBlocks.push(["text", message.content.replace(/\r\n/g, "\n")]);
    } else if (Array.isArray(message.content)) {
      for (const block of message.content) {
        if (block === null || typeof block !== "object") continue;
        if (block.type === "text") {
          canonicalBlocks.push(["text", String(block.text ?? "").replace(/\r\n/g, "\n")]);
        } else if (block.type === "tool-call") {
          canonicalBlocks.push(["tool-call", String(block.name ?? ""), String(block.arguments ?? "")]);
        } else if (block.type === "image") {
          const att = block.attachment ?? {};
          canonicalBlocks.push(["image", String(att.id ?? att.path ?? att.name ?? att.mediaType ?? "")]);
        } else if (block.type === "file") {
          const att = block.attachment ?? {};
          canonicalBlocks.push(["file", String(att.id ?? att.path ?? att.name ?? "")]);
        }
      }
    }
    hash.update(JSON.stringify([role, canonicalBlocks]) + "\n", "utf8");
  }
  return hash.digest("hex");
}
function estimateMessagesChars(options, includeSystemPrompt = true) {
  let chars = 0;
  if (includeSystemPrompt && typeof options?.system === "string") chars += options.system.length;
  for (const message of options?.messages ?? []) {
    if (message === null || typeof message !== "object") continue;
    if (typeof message.content === "string") {
      chars += message.content.length;
      continue;
    }
    if (!Array.isArray(message.content)) continue;
    for (const block of message.content) {
      if (block?.type === "text") chars += String(block.text ?? "").length;
      else if (block?.type === "tool-call") chars += String(block.name ?? "").length + String(block.arguments ?? "").length;
      else if (block?.type === "reasoning") {
        const raw = String(block.text ?? "").trim();
        if (raw.startsWith("\u25B8")) chars += Math.min(raw.length, 320);
      }
    }
  }
  return chars;
}
function extractCliActionLine(reasoningText) {
  if (typeof reasoningText !== "string") return null;
  const trimmed = reasoningText.trim();
  if (!trimmed.startsWith("\u25B8")) return null;
  const lines = trimmed.split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter((line) => line !== "");
  if (lines.length === 0) return null;
  const joined = lines.length === 1 ? lines[0] : `${lines[0]} => ${lines.slice(1).join(" | ")}`;
  return joined.length > 320 ? `${joined.slice(0, 320)}\u2026` : joined;
}
var MAX_ACTION_LEDGER_LINES = 24;
var MAX_ACTION_LEDGER_CHARS = 4e3;
function blocksToText(blocks, { images, imageSlots, preserveToolLedger = true } = {}) {
  if (typeof blocks === "string") return blocks.trim();
  if (!Array.isArray(blocks)) return "";
  const parts = [];
  const actions = [];
  for (const block of blocks) {
    switch (block?.type) {
      case "text":
        parts.push(String(block.text ?? ""));
        break;
      case "tool-call":
        parts.push(`[assistant called tool "${block.name}" with ${String(block.arguments ?? "").slice(0, 2e3)}]`);
        break;
      case "image":
        if (imageSlots !== void 0 && block?.attachment !== void 0) {
          const slotIndex = imageSlots.length + 1;
          const token = `[[DSH_IMAGE_${slotIndex}]]`;
          imageSlots.push({ index: slotIndex, token, attachment: block.attachment });
          parts.push(token);
        } else if (images !== void 0 && block?.attachment !== void 0) {
          images.push(block.attachment);
        } else {
          parts.push("[image attachment omitted: this route accepts text only]");
        }
        break;
      case "file": {
        const name = String(block.attachment?.name ?? "unnamed");
        const pathHint = typeof block.attachment?.path === "string" && block.attachment.path !== "" ? ` (${block.attachment.path})` : "";
        parts.push(`[file attachment: ${name}${pathHint}]`);
        break;
      }
      case "reasoning":
        if (preserveToolLedger) {
          const action = extractCliActionLine(block.text);
          if (action !== null) actions.push(action);
        }
        break;
      default:
        break;
    }
  }
  if (actions.length > 0) {
    let selected = actions;
    if (selected.length > MAX_ACTION_LEDGER_LINES) {
      const head = selected.slice(0, 6);
      const tail = selected.slice(-18);
      selected = [...head, `[... ${selected.length - head.length - tail.length} tool steps omitted ...]`, ...tail];
    }
    const ledgerLines = [];
    let ledgerChars = 0;
    for (const line of selected) {
      if (ledgerChars + line.length + 3 > MAX_ACTION_LEDGER_CHARS && ledgerLines.length > 0) {
        ledgerLines.push("- [... additional tool steps truncated ...]");
        break;
      }
      ledgerLines.push(`- ${line}`);
      ledgerChars += line.length + 3;
    }
    parts.unshift(`[CLI tool actions in this turn:
${ledgerLines.join("\n")}
]`);
  }
  return parts.filter((part) => part.trim() !== "").join("\n").trim();
}
var IMAGE_EXTENSIONS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif"
};
async function saveImageToDisk(attachments, ref, dir, index) {
  const extension = IMAGE_EXTENSIONS[ref?.mediaType] ?? "png";
  const file = join7(dir, `image-${index}.${extension}`);
  try {
    const hostPath = attachments !== void 0 && typeof attachments.imageHostPath === "function" ? attachments.imageHostPath(ref) : void 0;
    if (typeof hostPath === "string" && hostPath !== "" && existsSync2(hostPath)) {
      copyFileSync(hostPath, file);
      return file;
    }
    if (attachments !== void 0 && typeof attachments.readImage === "function") {
      const stored = await attachments.readImage(ref);
      if (stored?.data !== void 0 && stored.data !== null) {
        writeFileSync2(file, stored.data);
        return file;
      }
    }
  } catch {
  }
  return void 0;
}
function sliceOversizedText(text, budget) {
  if (text.length <= budget) return text;
  if (budget <= 120) return text.slice(Math.max(0, text.length - budget));
  const headSize = Math.floor(budget * 0.3);
  const tailSize = Math.max(0, budget - headSize - 120);
  let head = text.slice(0, headSize);
  const headNl = head.lastIndexOf("\n");
  if (headNl > headSize * 0.6) head = head.slice(0, headNl);
  let tail = text.slice(text.length - tailSize);
  const tailNl = tail.indexOf("\n");
  if (tailNl >= 0 && tailNl < tailSize * 0.3) tail = tail.slice(tailNl + 1);
  const omitted = Math.max(0, text.length - head.length - tail.length);
  return `${head}

[... trimmed by CLI Bridge: ${omitted} characters omitted ...]

${tail}`;
}
function trimTranscriptEntries(entries, budget) {
  if (entries.length === 0) return "";
  const full = entries.map((entry) => entry.text).join("\n\n");
  if (full.length <= budget) return full;
  const lastIndex = entries.length - 1;
  const lastEntry = entries[lastIndex];
  if (lastEntry.text.length >= budget) {
    return sliceOversizedText(lastEntry.text, budget);
  }
  const firstUserIndex = entries.findIndex((entry) => entry.role === "user");
  const includeFirstUser = firstUserIndex >= 0 && firstUserIndex < lastIndex;
  const markerReserve = 120;
  let headText = null;
  let remaining = budget - markerReserve;
  if (includeFirstUser) {
    const headCap = Math.min(Math.floor(budget * 0.2), 6e3);
    const rawFirst = entries[firstUserIndex].text;
    if (rawFirst.length <= headCap && rawFirst.length + lastEntry.text.length + 4 <= remaining) {
      headText = rawFirst;
      remaining -= headText.length + 2;
    } else if (headCap > 300 && headCap + lastEntry.text.length + 4 <= remaining) {
      headText = sliceOversizedText(rawFirst, headCap);
      remaining -= headText.length + 2;
    }
  }
  const tailEntries = [];
  let tailChars = 0;
  const stopAt = headText !== null ? firstUserIndex + 1 : 0;
  for (let i = lastIndex; i >= stopAt; i -= 1) {
    const candidate = entries[i].text;
    const addLen = candidate.length + (tailEntries.length > 0 ? 2 : 0);
    if (tailEntries.length > 0 && tailChars + addLen > remaining) break;
    tailEntries.push(candidate);
    tailChars += addLen;
  }
  tailEntries.reverse();
  const keptStartIndex = lastIndex - tailEntries.length + 1;
  const omittedCount = keptStartIndex - (headText !== null ? firstUserIndex + 1 : 0);
  const parts = [];
  if (headText !== null) parts.push(headText);
  if (omittedCount > 0) {
    parts.push(`[... ${omittedCount} earlier message(s) omitted by CLI Bridge to stay within prompt budget ...]`);
  }
  parts.push(...tailEntries);
  const joined = parts.join("\n\n");
  return joined.length <= budget ? joined : sliceOversizedText(joined, budget);
}
function formatHandoffSection(handoff) {
  if (handoff === null || handoff === void 0 || typeof handoff !== "object") return null;
  const toLabel = handoff.toModel ? `${handoff.toProviderName} (${handoff.toModel})` : String(handoff.toProviderName ?? "this CLI");
  const fromLabel = handoff.fromModel ? `${handoff.fromProviderName} (${handoff.fromModel})` : String(handoff.fromProviderName ?? "another agent");
  if (handoff.kind === "cross-vendor") {
    return [
      "### HANDOFF CONTEXT",
      `Earlier turns in this conversation were handled by ${fromLabel}. You (${toLabel}) are now continuing this session.`,
      "Concise summaries of prior CLI tool actions are included inline where available. Workspace files on disk may already reflect earlier edits; rely on your own tools and inspect current files directly rather than assuming the previous agent's tools, MCP servers, or internal state."
    ].join("\n");
  }
  if (handoff.kind === "cross-vendor-return") {
    return [
      "### HANDOFF CONTEXT",
      `Your native CLI session is being resumed. Between your previous turn and now, intervening turn(s) were handled by ${fromLabel} (shown below).`,
      "Workspace files on disk may have changed during those intervening turns; inspect current file contents before making further edits."
    ].join("\n");
  }
  if (handoff.kind === "external-history") {
    return [
      "### HANDOFF CONTEXT",
      `Earlier turns in this conversation were handled by another model or agent in DeepSeek Harness. You (${toLabel}) are now continuing this session.`,
      "Workspace files on disk may already reflect earlier changes; rely on your own tools and inspect current files directly rather than assuming the previous agent's tools or internal state."
    ].join("\n");
  }
  return null;
}
async function materializeImageSlots(entries, imageSlots, { images, tempDir, attachments, savedImages, translatePath }) {
  if (images !== true || imageSlots.length === 0 || tempDir === void 0) {
    return null;
  }
  const saved = [];
  const replacements = /* @__PURE__ */ new Map();
  for (const slot of imageSlots) {
    const rawFile = await saveImageToDisk(attachments, slot.attachment, tempDir, slot.index);
    if (rawFile !== void 0) {
      const displayFile = typeof translatePath === "function" ? translatePath(rawFile) : rawFile;
      saved.push(displayFile);
      replacements.set(slot.token, `[Attached image #${slot.index}: ${displayFile}]`);
    } else {
      replacements.set(slot.token, `[image attachment #${slot.index} unavailable]`);
    }
  }
  for (const entry of entries) {
    for (const [token, replacement] of replacements) {
      if (entry.text.includes(token)) entry.text = entry.text.split(token).join(replacement);
    }
  }
  if (Array.isArray(savedImages)) savedImages.push(...saved);
  if (saved.length === 0) return null;
  return [
    `### IMAGES (${saved.length})`,
    "The user attached these image files to the conversation (also referenced inline at each turn). Open each one with",
    "your file-reading tool before answering, and describe what it shows instead of talking about the file itself:",
    ...saved.map((file, index) => `${index + 1}. ${file}`)
  ].join("\n");
}
function formatTranscriptEntries(messages, { includeSystemPrompt, images, imageSlots, preserveToolLedger }) {
  const entries = [];
  for (const message of messages ?? []) {
    if (message === null || typeof message !== "object") continue;
    const blockOpts = {
      imageSlots: images === true ? imageSlots : void 0,
      preserveToolLedger
    };
    if (message.role === "system" || message.role === "developer") {
      if (!includeSystemPrompt) continue;
      const text = blocksToText(message.content, blockOpts);
      if (text !== "") entries.push({ role: "system", text: `### SYSTEM
${text}` });
      continue;
    }
    if (message.role === "user") {
      const text = blocksToText(message.content, blockOpts);
      if (text !== "") entries.push({ role: "user", text: `### USER
${text}` });
      continue;
    }
    if (message.role === "assistant") {
      const text = blocksToText(message.content, blockOpts);
      if (text !== "") entries.push({ role: "assistant", text: `### ASSISTANT
${text}` });
      continue;
    }
    if (message.role === "tool") {
      const text = blocksToText(message.content, blockOpts);
      if (text !== "") entries.push({ role: "tool", text: `### TOOL RESULT
${text}` });
    }
  }
  return entries;
}
function formatPermissionSection(permissionMode) {
  if (permissionMode === "read-only") {
    return [
      "### PERMISSION MODE: READ-ONLY",
      "This session is read-only. Do not create, modify, or delete files, and do not run",
      "commands that change system or repository state. Investigate and answer only."
    ].join("\n");
  }
  if (permissionMode === "workspace-write") {
    return [
      "### PERMISSION MODE: WORKSPACE WRITE",
      "You may change files inside the session workspace, but not outside it, and not the",
      "system configuration it depends on."
    ].join("\n");
  }
  return null;
}
async function buildPrompt(options, {
  cwd,
  includeSystemPrompt,
  maxPromptChars,
  attachments,
  images,
  tempDir,
  translatePath = null,
  permissionMode = null,
  savedImages = null,
  preserveToolLedger = true,
  handoff = null
}) {
  const limit = Number.isFinite(maxPromptChars) && maxPromptChars > 0 ? maxPromptChars : DEFAULT_MAX_PROMPT_CHARS;
  const imageSlots = [];
  const entries = formatTranscriptEntries(options.messages, {
    includeSystemPrompt,
    images,
    imageSlots,
    preserveToolLedger
  });
  const imageSection = await materializeImageSlots(entries, imageSlots, {
    images,
    tempDir,
    attachments,
    savedImages,
    translatePath
  });
  const prefixSections = [];
  const systemText = typeof options.system === "string" ? options.system.trim() : "";
  if (includeSystemPrompt && systemText !== "") {
    const sysCap = Math.max(4e3, Math.floor(limit * 0.25));
    const boundedSystem = systemText.length > sysCap ? sliceOversizedText(systemText, sysCap) : systemText;
    prefixSections.push(`<harness_system_prompt>
${boundedSystem}
</harness_system_prompt>`);
  }
  const handoffSection = formatHandoffSection(handoff);
  if (handoffSection !== null) prefixSections.push(handoffSection);
  const suffixSections = [];
  if (imageSection !== null) suffixSections.push(imageSection);
  const permSection = formatPermissionSection(permissionMode);
  if (permSection !== null) suffixSections.push(permSection);
  suffixSections.push([
    "DeepSeek Harness is routing one model turn to you.",
    `Session workspace: ${cwd}`,
    "Reply with the assistant message for this session, in the language of the last USER message.",
    "Do not echo the transcript, do not print section headers, and do not ask interactive follow-up questions.",
    "If the request needs file edits or commands, do them in the session workspace."
  ].join("\n"));
  const overheadChars = [...prefixSections, ...suffixSections].join("\n\n").length + 4;
  const transcriptBudget = Math.max(1e3, limit - overheadChars);
  const transcriptText = trimTranscriptEntries(entries, transcriptBudget);
  const sections = [...prefixSections];
  if (transcriptText !== "") sections.push(transcriptText);
  sections.push(...suffixSections);
  const prompt = sections.join("\n\n");
  return prompt.length > limit ? sliceOversizedText(prompt, limit) : prompt;
}
async function buildDeltaPrompt(deltaMessages, {
  cwd,
  includeSystemPrompt,
  maxPromptChars,
  attachments,
  images,
  tempDir,
  translatePath = null,
  permissionMode = null,
  savedImages = null,
  preserveToolLedger = true,
  handoff = null
}) {
  const limit = Number.isFinite(maxPromptChars) && maxPromptChars > 0 ? maxPromptChars : DEFAULT_MAX_PROMPT_CHARS;
  const list = Array.isArray(deltaMessages) ? deltaMessages : [];
  const hasInterveningTurns = handoff !== null || list.some((m) => m?.role === "assistant" || m?.role === "tool");
  const imageSlots = [];
  let entries;
  if (hasInterveningTurns) {
    entries = formatTranscriptEntries(list, {
      includeSystemPrompt,
      images,
      imageSlots,
      preserveToolLedger
    });
  } else {
    entries = [];
    for (const message of list) {
      if (message === null || typeof message !== "object") continue;
      if ((message.role === "system" || message.role === "developer") && !includeSystemPrompt) continue;
      const text = blocksToText(message.content, {
        imageSlots: images === true ? imageSlots : void 0,
        preserveToolLedger
      });
      if (text !== "") entries.push({ role: message.role, text });
    }
  }
  const imageSection = await materializeImageSlots(entries, imageSlots, {
    images,
    tempDir,
    attachments,
    savedImages,
    translatePath
  });
  const prefixSections = [];
  const handoffSection = formatHandoffSection(handoff);
  if (handoffSection !== null) prefixSections.push(handoffSection);
  const suffixSections = [];
  if (imageSection !== null) suffixSections.push(imageSection);
  const permSection = formatPermissionSection(permissionMode);
  if (permSection !== null) suffixSections.push(permSection);
  suffixSections.push([
    "DeepSeek Harness is continuing this session with one model turn.",
    `Session workspace: ${cwd}`,
    "Reply with the assistant message for this session, in the language of the latest user request.",
    "Do not echo headers or transcripts, and do not ask interactive follow-up questions."
  ].join("\n"));
  const overheadChars = [...prefixSections, ...suffixSections].join("\n\n").length + 4;
  const bodyBudget = Math.max(1e3, limit - overheadChars);
  const bodyText = trimTranscriptEntries(entries, bodyBudget);
  const sections = [...prefixSections];
  if (bodyText !== "") sections.push(bodyText);
  sections.push(...suffixSections);
  const prompt = sections.join("\n\n");
  return prompt.length > limit ? sliceOversizedText(prompt, limit) : prompt;
}

// plugins/cli-bridge/src/host/runtime-context.js
import { existsSync as existsSync3, rmSync } from "node:fs";
import { homedir as homedir6 } from "node:os";
import { delimiter as delimiter2, join as join8 } from "node:path";

// plugins/cli-bridge/src/host/session-continuity.js
function createSessionContinuityStore({ acpPool, maxSessions = MAX_TRACKED_SESSIONS } = {}) {
  const sessions = /* @__PURE__ */ new Map();
  const vendorKeyOf = (providerId, wslDistro = null) => `${providerId}:${wslDistro ?? "local"}`;
  function releaseEntry(entry) {
    if (entry?.acpSession !== null && entry?.acpSession !== void 0) {
      acpPool?.release?.(entry.acpSession);
      entry.acpSession = null;
    }
  }
  function evictOldSessions(keepId = null) {
    while (sessions.size > maxSessions) {
      let oldestId = null;
      let oldestAt = Infinity;
      for (const [id, rec] of sessions) {
        if (id === keepId) continue;
        if (rec.updatedAt < oldestAt) {
          oldestAt = rec.updatedAt;
          oldestId = id;
        }
      }
      if (oldestId === null) break;
      const evicted = sessions.get(oldestId);
      sessions.delete(oldestId);
      if (evicted !== void 0) {
        for (const entry of evicted.byVendor.values()) releaseEntry(entry);
        evicted.byVendor.clear();
      }
    }
  }
  function invalidateVendor(dshSessionId, vendorKey) {
    if (!dshSessionId) return;
    const record = sessions.get(dshSessionId);
    if (record === void 0) return;
    const existing = record.byVendor.get(vendorKey);
    if (existing !== void 0) {
      releaseEntry(existing);
      record.byVendor.delete(vendorKey);
    }
  }
  function planTurn({
    dshSessionId,
    provider,
    model,
    wslDistro = null,
    cwd,
    permissionMode = null,
    systemHash = "",
    messages = [],
    allowNative = true
  }) {
    const list = Array.isArray(messages) ? messages : [];
    const record = typeof dshSessionId === "string" && dshSessionId !== "" ? sessions.get(dshSessionId) : void 0;
    const vendorKey = vendorKeyOf(provider.id, wslDistro);
    const lastTurn = record?.lastTurn ?? null;
    if (allowNative && record !== void 0 && record.byVendor.has(vendorKey)) {
      const entry = record.byVendor.get(vendorKey);
      const transportAlive = entry.transport === "acp" ? entry.acpSession !== null && entry.acpSession.isAlive() : typeof entry.nativeSessionId === "string" && entry.nativeSessionId !== "";
      const envMatches = entry.cwd === cwd && entry.wslDistro === wslDistro && entry.permissionMode === permissionMode && entry.systemHash === systemHash;
      const strictAppend = list.length > entry.syncedTotalLen && hashMessages(list.slice(0, entry.syncedInputLen)) === entry.syncedInputHash && list[entry.syncedInputLen]?.role === "assistant" && hashText(extractAssistantPlainText(list[entry.syncedInputLen])) === entry.assistantTextHash;
      if (transportAlive && envMatches && strictAppend) {
        const deltaMessages = list.slice(entry.syncedTotalLen);
        const hasInterveningAssistant = deltaMessages.some((m) => m?.role === "assistant" || m?.role === "tool");
        const returnedFromOtherVendor = hasInterveningAssistant || lastTurn !== null && (lastTurn.vendor !== provider.id || lastTurn.wslDistro !== wslDistro);
        const handoff2 = returnedFromOtherVendor ? {
          kind: "cross-vendor-return",
          fromProviderName: lastTurn?.providerName ?? "another model",
          fromModel: lastTurn?.model ?? null,
          toProviderName: provider.name,
          toModel: model ?? null
        } : null;
        return { mode: "delta", resumeEntry: entry, deltaMessages, handoff: handoff2 };
      }
      invalidateVendor(dshSessionId, vendorKey);
    }
    const hasPriorAssistant = list.some((m) => m?.role === "assistant");
    let handoff = null;
    if (hasPriorAssistant) {
      if (lastTurn !== null && (lastTurn.vendor !== provider.id || lastTurn.wslDistro !== wslDistro)) {
        handoff = {
          kind: "cross-vendor",
          fromProviderName: lastTurn.providerName,
          fromModel: lastTurn.model,
          toProviderName: provider.name,
          toModel: model ?? null
        };
      } else if (lastTurn === null) {
        handoff = {
          kind: "external-history",
          fromProviderName: null,
          fromModel: null,
          toProviderName: provider.name,
          toModel: model ?? null
        };
      }
    }
    return { mode: "full", resumeEntry: null, deltaMessages: null, handoff };
  }
  function recordSuccess({
    dshSessionId,
    provider,
    model,
    wslDistro = null,
    cwd,
    permissionMode = null,
    systemHash = "",
    messages = [],
    assistantText = "",
    transport,
    nativeSessionId = null,
    acpSession = null
  }) {
    if (typeof dshSessionId !== "string" || dshSessionId === "") {
      if (acpSession !== null) acpPool?.release?.(acpSession);
      return;
    }
    const now = Date.now();
    let record = sessions.get(dshSessionId);
    if (record === void 0) {
      record = { lastTurn: null, byVendor: /* @__PURE__ */ new Map(), updatedAt: now };
      sessions.set(dshSessionId, record);
    }
    record.updatedAt = now;
    record.lastTurn = {
      vendor: provider.id,
      providerName: provider.name,
      model: model ?? null,
      wslDistro,
      updatedAt: now
    };
    const vendorKey = vendorKeyOf(provider.id, wslDistro);
    const previous = record.byVendor.get(vendorKey);
    if (previous?.acpSession !== null && previous?.acpSession !== void 0 && previous.acpSession !== acpSession) {
      acpPool?.release?.(previous.acpSession);
    }
    const list = Array.isArray(messages) ? messages : [];
    const canKeepAcp = transport === "acp" && acpSession !== null && acpSession.isAlive();
    const canKeepCli = transport === "cli" && typeof nativeSessionId === "string" && nativeSessionId !== "";
    if (canKeepAcp || canKeepCli) {
      const entry = {
        vendor: provider.id,
        wslDistro,
        transport,
        nativeSessionId: canKeepAcp ? acpSession.conversationId ?? nativeSessionId ?? null : nativeSessionId,
        acpSession: canKeepAcp ? acpSession : null,
        cwd,
        permissionMode,
        systemHash,
        lastModel: model ?? null,
        syncedInputLen: list.length,
        syncedInputHash: hashMessages(list),
        assistantTextHash: hashText(assistantText),
        syncedTotalLen: list.length + 1,
        updatedAt: now
      };
      record.byVendor.set(vendorKey, entry);
      if (canKeepAcp) {
        acpPool?.touchIdle?.(acpSession, () => {
          const current = record.byVendor.get(vendorKey);
          if (current?.acpSession === acpSession) {
            current.acpSession = null;
            record.byVendor.delete(vendorKey);
          }
        });
      }
    } else {
      if (acpSession !== null) acpPool?.release?.(acpSession);
      record.byVendor.delete(vendorKey);
    }
    evictOldSessions(dshSessionId);
  }
  function invalidateAllForVendor(providerId, wslDistro = null) {
    const key = vendorKeyOf(providerId, wslDistro);
    for (const [id] of sessions) {
      invalidateVendor(id, key);
    }
  }
  function clear() {
    for (const record of sessions.values()) {
      for (const entry of record.byVendor.values()) releaseEntry(entry);
      record.byVendor.clear();
    }
    sessions.clear();
    acpPool?.destroyAll?.();
  }
  return {
    get size() {
      return sessions.size;
    },
    vendorKeyOf,
    planTurn,
    recordSuccess,
    invalidateVendor,
    invalidateAllForVendor,
    clear
  };
}

// plugins/cli-bridge/src/host/runtime-context.js
function createRuntimeContext(ctx2, config) {
  const cfg = config !== null && typeof config === "object" ? config : {};
  const providers = buildProviders(cfg);
  const byRoute = new Map(providers.map((provider) => [provider.route, provider]));
  const state = readState();
  const includeSystemPrompt = cfg.includeSystemPrompt !== false;
  const strictWorkspaceIsolation = cfg.strictWorkspaceIsolation !== false;
  const nativeSessionsEnabled = cfg.nativeSessions !== false;
  const preserveToolLedger = cfg.preserveToolLedger !== false;
  const acpIdleTtlMs = Number.isFinite(cfg.acpIdleTtlMs) && cfg.acpIdleTtlMs >= 0 ? cfg.acpIdleTtlMs : DEFAULT_ACP_IDLE_TTL_MS;
  const maxAcpPoolSize = Number.isFinite(cfg.maxAcpPoolSize) && cfg.maxAcpPoolSize >= 1 ? Math.floor(cfg.maxAcpPoolSize) : DEFAULT_MAX_ACP_POOL_SIZE;
  const timeoutMs = Number.isFinite(cfg.timeoutMs) ? cfg.timeoutMs : DEFAULT_TIMEOUT_MS;
  const maxPromptChars = Number.isFinite(cfg.maxPromptChars) ? cfg.maxPromptChars : DEFAULT_MAX_PROMPT_CHARS;
  const contextWindow = Number.isFinite(cfg.contextWindow) ? cfg.contextWindow : DEFAULT_CONTEXT_WINDOW;
  const maxTokens = Number.isFinite(cfg.maxOutputTokens) ? cfg.maxOutputTokens : DEFAULT_MAX_TOKENS;
  const estimateUsage = cfg.estimateUsage !== false;
  const thoughtRoot = cfg.thoughts === false ? null : typeof cfg.thoughtDir === "string" && cfg.thoughtDir !== "" ? cfg.thoughtDir : DEFAULT_THOUGHT_ROOT;
  const acpPool = createAcpSessionPool({ idleTtlMs: acpIdleTtlMs, maxSize: maxAcpPoolSize });
  const sessionStore = createSessionContinuityStore({ acpPool, maxSessions: MAX_TRACKED_SESSIONS });
  const probeCache = /* @__PURE__ */ new Map();
  const advertisedCache = /* @__PURE__ */ new Map();
  const ADVERTISED_TTL_MS = 10 * 60 * 1e3;
  function rememberModels(route, models) {
    const now = Date.now();
    const remembered = advertisedCache.get(route) ?? /* @__PURE__ */ new Map();
    for (const model of models) {
      if (isDefaultModel(model?.id)) continue;
      remembered.set(model.id, {
        name: model.name || model.id,
        reasoningEfforts: Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0 ? model.reasoningEfforts : void 0,
        contextWindow: Number.isFinite(model.contextWindow) && model.contextWindow > 0 ? model.contextWindow : void 0,
        fastTier: model.fastTier !== void 0 ? model.fastTier : void 0,
        seenAt: now
      });
    }
    for (const [id, entry] of remembered) {
      if (isDefaultModel(id) || now - entry.seenAt > ADVERTISED_TTL_MS) remembered.delete(id);
    }
    advertisedCache.set(route, remembered);
    return [...remembered].map(([id, entry]) => {
      const item = { id, name: entry.name };
      if (entry.reasoningEfforts !== void 0) item.reasoningEfforts = entry.reasoningEfforts;
      if (entry.contextWindow !== void 0) item.contextWindow = entry.contextWindow;
      if (entry.fastTier !== void 0) item.fastTier = entry.fastTier;
      return item;
    });
  }
  function forgetModels(route) {
    advertisedCache.delete(route);
  }
  const inFlightActions = /* @__PURE__ */ new Map();
  const isConnected = (route) => state.connected[route] === true;
  function spawnEnv(provider) {
    const env = { ...process.env };
    if (discoveredPathDirs.length > 0) {
      const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "PATH";
      const current = String(env[pathKey] ?? "").split(delimiter2).filter((entry) => entry.trim() !== "");
      const seen = new Set(current.map((entry) => process.platform === "win32" ? entry.toLowerCase() : entry));
      const merged = [...current];
      for (const dir of discoveredPathDirs) {
        const key = process.platform === "win32" ? dir.toLowerCase() : dir;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(dir);
        }
      }
      env[pathKey] = merged.join(delimiter2);
    }
    for (const [key, value] of Object.entries(provider?.env ?? {})) {
      if (typeof value === "string") env[key] = value;
    }
    env.CI = env.CI ?? "1";
    env.NO_COLOR = env.NO_COLOR ?? "1";
    env.FORCE_COLOR = "0";
    return env;
  }
  function sessionCwd(options) {
    if (typeof cfg.cwd === "string" && cfg.cwd.trim() !== "") return cfg.cwd;
    try {
      const sessions = ctx2.get("sessions");
      const session = options?.sessionId !== void 0 && sessions !== void 0 ? sessions.get(options.sessionId) : void 0;
      const cwd = session?.header?.cwd;
      if (typeof cwd === "string" && cwd !== "") return cwd;
    } catch {
    }
    try {
      const directory = ctx2.get("workingDirectory");
      if (typeof directory?.defaultDirectory === "string") return directory.defaultDirectory;
    } catch {
    }
    return process.cwd();
  }
  function permissionModeOf(options) {
    if (cfg.respectPermissionPresets === false) return null;
    try {
      const sessions = ctx2.get("sessions");
      const session = options?.sessionId !== void 0 && sessions !== void 0 ? sessions.get(options.sessionId) : void 0;
      if (session === void 0) return null;
      const policy = ctx2.get("sandboxPolicy");
      const own = policy?.overrideOf?.(session);
      if (typeof own === "string" && own !== "") return own;
      const fallback = policy?.defaultMode;
      return typeof fallback === "string" && fallback !== "" ? fallback : null;
    } catch {
      return null;
    }
  }
  function availableModelsOf(provider) {
    const cached = probeCache.get(provider.id);
    let discovered = cached?.discovered;
    if (cached === void 0 && typeof provider.modelsCachePath === "string" && provider.modelsCachePath !== "") {
      if (quickDetect(provider).binPath !== null) {
        const rawCache = readJson(join8(homedir6(), provider.modelsCachePath));
        if (rawCache !== void 0) discovered = parseCodexModelsCache(rawCache);
      }
    }
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models;
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const model of list) {
      if (isDefaultModel(model?.id) || seen.has(model.id)) continue;
      seen.add(model.id);
      const item = { id: model.id, name: model.name || model.id };
      if (Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0) {
        item.reasoningEfforts = model.reasoningEfforts;
      }
      if (Number.isFinite(model.contextWindow) && model.contextWindow > 0) {
        item.contextWindow = model.contextWindow;
      }
      if (model.fastTier !== void 0) {
        item.fastTier = model.fastTier;
      }
      out.push(item);
    }
    return out;
  }
  function configFastModeFor(provider, distro = null) {
    if (provider.supportsFastMode !== true) return null;
    if (distro !== null) {
      const cached2 = wslProbeCache.get(distro)?.providers?.[provider.id];
      if (typeof cached2?.configFastMode === "boolean") return cached2.configFastMode;
      return null;
    }
    const cached = probeCache.get(provider.id);
    if (typeof cached?.configFastMode === "boolean") return cached.configFastMode;
    if (provider.id === "codex") {
      return readCodexConfigFastMode(join8(homedir6(), ".codex", "config.toml"));
    }
    return null;
  }
  function effectiveFastMode(provider, distro = null) {
    if (provider.supportsFastMode !== true) return false;
    const route = distro !== null ? wslRouteFor(distro, provider.id) : provider.route;
    if (typeof state.fastMode?.[route] === "boolean") return state.fastMode[route];
    if (typeof provider.defaultFastMode === "boolean") return provider.defaultFastMode;
    const fromConfig = configFastModeFor(provider, distro);
    return fromConfig === true;
  }
  function resolveServiceTier(provider, modelId, distro = null) {
    if (provider.supportsFastMode !== true) return void 0;
    const route = distro !== null ? wslRouteFor(distro, provider.id) : provider.route;
    const enabled = effectiveFastMode(provider, distro);
    const models = distro !== null ? wslAvailableModelsOf(distro, provider) : availableModelsOf(provider);
    const match = rememberModels(route, models).find((entry) => entry.id === modelId);
    if (enabled) {
      if (match?.fastTier === null) return void 0;
      return match?.fastTier?.id || "fast";
    }
    if (state.fastMode?.[route] === false || provider.defaultFastMode === false || configFastModeFor(provider, distro) === true) {
      return "default";
    }
    return void 0;
  }
  function currentFastModeMap() {
    const out = {};
    for (const provider of providers) {
      if (provider.supportsFastMode === true) {
        out[provider.route] = effectiveFastMode(provider, null);
      }
    }
    for (const [route, info] of wslRouteMap.entries()) {
      if (info.provider.supportsFastMode === true) {
        out[route] = effectiveFastMode(info.provider, info.distro);
      }
    }
    return out;
  }
  function modalitiesOf(provider) {
    return provider.supportsImages === true ? ["text", "image"] : ["text"];
  }
  function modelsOf(provider) {
    if (!isConnected(provider.route)) return [];
    if (probeCache.get(provider.id)?.signedIn === false) return [];
    return rememberModels(provider.route, availableModelsOf(provider)).map((model) => ({
      provider: provider.route,
      id: model.id,
      name: model.name,
      inputModalities: modalitiesOf(provider)
    }));
  }
  function modelInfo(provider, modelId) {
    const match = rememberModels(provider.route, availableModelsOf(provider)).find((entry) => entry.id === modelId);
    const info = {
      provider: provider.route,
      id: modelId,
      name: match?.name ?? modelId,
      inputModalities: modalitiesOf(provider),
      context: { contextWindow: match?.contextWindow ?? contextWindow },
      defaultMaxTokens: maxTokens
    };
    const efforts = Array.isArray(match?.reasoningEfforts) && match.reasoningEfforts.length > 0 ? match.reasoningEfforts : Array.isArray(provider.reasoningEfforts) ? provider.reasoningEfforts : [];
    if (efforts.length > 0) {
      info.reasoning = {
        efforts: efforts.map((id) => ({ id, name: id }))
      };
    }
    return info;
  }
  function attachmentsService() {
    try {
      return ctx2.get("attachments");
    } catch {
      return void 0;
    }
  }
  function mapUsage(raw) {
    if (raw === null || typeof raw !== "object") return void 0;
    const input = Number(raw.input_tokens ?? raw.prompt_tokens ?? 0);
    const output = Number(raw.output_tokens ?? raw.completion_tokens ?? 0);
    const cacheReadRaw = Number(raw.cache_read_tokens ?? raw.cached_input_tokens ?? raw.cache_read_input_tokens ?? 0);
    const cacheRead = Number.isFinite(cacheReadRaw) && cacheReadRaw > 0 ? cacheReadRaw : 0;
    const cacheWriteRaw = Number(raw.cache_write_tokens ?? raw.cache_write_input_tokens ?? 0);
    const cacheWrite = Number.isFinite(cacheWriteRaw) && cacheWriteRaw > 0 ? cacheWriteRaw : 0;
    const total = Number(raw.total_tokens ?? input + output);
    if (!Number.isFinite(input) && !Number.isFinite(output)) return void 0;
    const usage = {
      inputTokens: Math.max(0, Math.round((Number.isFinite(input) ? input : 0) - cacheRead)),
      outputTokens: Math.max(0, Math.round(Number.isFinite(output) ? output : 0)),
      totalTokens: Math.max(0, Math.round(Number.isFinite(total) ? total : 0))
    };
    const reasoning = Number(raw.thinking_tokens ?? raw.reasoning_tokens ?? raw.reasoning_output_tokens);
    if (Number.isFinite(reasoning) && reasoning > 0) usage.reasoningTokens = Math.round(reasoning);
    if (cacheRead > 0) usage.cacheReadTokens = Math.round(cacheRead);
    if (cacheWrite > 0) usage.cacheWriteTokens = Math.round(cacheWrite);
    return usage;
  }
  function removeTempDir(dir) {
    if (dir === void 0) return;
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
    }
  }
  let cachedWslDistros = [];
  const wslProbeCache = /* @__PURE__ */ new Map();
  const wslRouteMap = /* @__PURE__ */ new Map();
  function wslRouteFor(distro, providerId) {
    return `${ROUTE_PREFIX}wsl-${wslDistroSlug(distro)}-${providerId}`;
  }
  function isWslConnected(distro, providerId) {
    return state.wslConnected?.[distro]?.[providerId] === true;
  }
  function wslAvailableModelsOf(distro, provider) {
    const discovered = wslProbeCache.get(distro)?.providers?.[provider.id]?.discovered;
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models;
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const model of list) {
      if (isDefaultModel(model?.id) || seen.has(model.id)) continue;
      seen.add(model.id);
      const item = { id: model.id, name: model.name || model.id };
      if (Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0) {
        item.reasoningEfforts = model.reasoningEfforts;
      }
      if (Number.isFinite(model.contextWindow) && model.contextWindow > 0) {
        item.contextWindow = model.contextWindow;
      }
      if (model.fastTier !== void 0) {
        item.fastTier = model.fastTier;
      }
      out.push(item);
    }
    return out;
  }
  function wslModelsOf(distro, provider) {
    if (!isWslConnected(distro, provider.id)) return [];
    if (wslProbeCache.get(distro)?.providers?.[provider.id]?.signedIn === false) return [];
    const route = wslRouteFor(distro, provider.id);
    return rememberModels(route, wslAvailableModelsOf(distro, provider)).map((model) => ({
      provider: route,
      id: model.id,
      name: model.name,
      inputModalities: modalitiesOf(provider)
    }));
  }
  function wslModelInfo(distro, provider, modelId) {
    const route = wslRouteFor(distro, provider.id);
    const match = rememberModels(route, wslAvailableModelsOf(distro, provider)).find((entry) => entry.id === modelId);
    const info = {
      provider: route,
      id: modelId,
      name: match?.name ?? modelId,
      inputModalities: modalitiesOf(provider),
      context: { contextWindow: match?.contextWindow ?? contextWindow },
      defaultMaxTokens: maxTokens
    };
    const efforts = Array.isArray(match?.reasoningEfforts) && match.reasoningEfforts.length > 0 ? match.reasoningEfforts : Array.isArray(provider.reasoningEfforts) ? provider.reasoningEfforts : [];
    if (efforts.length > 0) {
      info.reasoning = {
        efforts: efforts.map((id) => ({ id, name: id }))
      };
    }
    return info;
  }
  function resolveRoute(route) {
    const local = byRoute.get(route);
    if (local !== void 0) return { provider: local, distro: null };
    const wsl = wslRouteMap.get(route);
    if (wsl !== void 0) return { provider: wsl.provider, distro: wsl.distro };
    return null;
  }
  const services = {};
  return {
    ctx: ctx2,
    cfg,
    providers,
    byRoute,
    state,
    includeSystemPrompt,
    strictWorkspaceIsolation,
    nativeSessionsEnabled,
    preserveToolLedger,
    acpIdleTtlMs,
    maxAcpPoolSize,
    timeoutMs,
    maxPromptChars,
    contextWindow,
    maxTokens,
    estimateUsage,
    thoughtRoot,
    acpPool,
    sessionStore,
    probeCache,
    advertisedCache,
    inFlightActions,
    wslProbeCache,
    wslRouteMap,
    services,
    getCachedWslDistros: () => cachedWslDistros,
    setCachedWslDistros: (rows) => {
      cachedWslDistros = rows;
    },
    rememberModels,
    forgetModels,
    isConnected,
    isWslConnected,
    wslRouteFor,
    spawnEnv,
    sessionCwd,
    permissionModeOf,
    availableModelsOf,
    wslAvailableModelsOf,
    configFastModeFor,
    effectiveFastMode,
    resolveServiceTier,
    currentFastModeMap,
    modalitiesOf,
    modelsOf,
    modelInfo,
    wslModelsOf,
    wslModelInfo,
    resolveRoute,
    attachmentsService,
    mapUsage,
    removeTempDir
  };
}

// plugins/cli-bridge/src/host/skills.js
import { existsSync as existsSync4, readdirSync as readdirSync2, readFileSync as readFileSync4, statSync as statSync2 } from "node:fs";
import { homedir as homedir7 } from "node:os";
import { dirname, join as join9 } from "node:path";
function createSkillsService(rt) {
  const {
    ctx: ctx2,
    cfg,
    providers,
    wslProbeCache,
    services,
    resolveRoute
  } = rt;
  function scanSkillRoots(roots) {
    const found = [];
    const seen = /* @__PURE__ */ new Set();
    for (const root of roots) {
      let entries;
      try {
        entries = readdirSync2(root.dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (entry.name.startsWith(".")) continue;
        const entryDir = join9(root.dir, entry.name);
        if (!entry.isDirectory()) {
          if (!entry.isSymbolicLink()) continue;
          try {
            if (!statSync2(entryDir).isDirectory()) continue;
          } catch {
            continue;
          }
        }
        let text;
        try {
          text = readFileSync4(join9(entryDir, "SKILL.md"), "utf8");
        } catch {
          continue;
        }
        const meta = parseSkillFrontmatter(text);
        const key = `${root.builtin ? "b" : "c"}:${entry.name}`;
        if (seen.has(key)) continue;
        seen.add(key);
        found.push({
          id: entry.name,
          name: meta.name || entry.name,
          description: meta.description,
          builtin: root.builtin
        });
      }
    }
    return found.sort((a, b) => Number(a.builtin) - Number(b.builtin) || a.name.localeCompare(b.name));
  }
  function scanCodexPlugins(rootHome) {
    const cacheDir = join9(rootHome, ".codex", "plugins", "cache");
    const found = [];
    const seen = /* @__PURE__ */ new Set();
    let markets;
    try {
      markets = readdirSync2(cacheDir, { withFileTypes: true });
    } catch {
      return [];
    }
    for (const market of markets) {
      if (!market.isDirectory() || market.name.startsWith(".")) continue;
      const marketDir = join9(cacheDir, market.name);
      let plugins;
      try {
        plugins = readdirSync2(marketDir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const plugin of plugins) {
        if (!plugin.isDirectory() || plugin.name.startsWith(".")) continue;
        const pluginDir = join9(marketDir, plugin.name);
        let versions = [];
        try {
          versions = readdirSync2(pluginDir, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith(".")).map((d) => d.name).sort();
        } catch {
          versions = [];
        }
        const version = versions.length > 0 ? versions[versions.length - 1] : null;
        const key = `${market.name}/${plugin.name}`;
        if (seen.has(key)) continue;
        seen.add(key);
        found.push({
          name: plugin.name,
          version,
          enabled: true,
          source: market.name
        });
      }
    }
    return found.sort((a, b) => a.name.localeCompare(b.name));
  }
  function parseGrokInspect(text) {
    let parsed;
    try {
      parsed = JSON.parse(cleanOutput(text ?? "").trim());
    } catch {
      return null;
    }
    if (parsed === null || typeof parsed !== "object") return null;
    const rawPlugins = Array.isArray(parsed.plugins) ? parsed.plugins : [];
    const plugins = parsePluginInventory(JSON.stringify(rawPlugins));
    const rawMcp = parsed.mcp_servers ?? parsed.mcpServers ?? parsed.mcps ?? parsed.mcp ?? [];
    const mcp = Array.isArray(rawMcp) ? parseMcpInventory(JSON.stringify(rawMcp)) : rawMcp !== null && typeof rawMcp === "object" ? Object.entries(rawMcp).map(([name, val]) => ({
      name,
      enabled: typeof val?.enabled === "boolean" ? val.enabled : null,
      transport: typeof val?.transport === "string" ? val.transport : val?.url ? "http" : val?.command ? "stdio" : null
    })) : [];
    const rawSkills = Array.isArray(parsed.skills) ? parsed.skills : [];
    const skills = [];
    for (const item of rawSkills) {
      if (typeof item === "string" && item.trim() !== "") {
        skills.push({ id: item.trim(), name: item.trim(), description: null, builtin: false });
      } else if (item !== null && typeof item === "object") {
        const name = item.name ?? item.id ?? item.slug;
        if (typeof name !== "string" || name.trim() === "") continue;
        skills.push({
          id: String(item.id ?? name).trim(),
          name: name.trim(),
          description: typeof item.description === "string" ? item.description : null,
          builtin: item.builtin === true || item.scope === "builtin" || item.source === "builtin"
        });
      }
    }
    return { plugins, mcp, skills };
  }
  function scanSkills(rootHome, providerId = "antigravity") {
    if (providerId === "codex") {
      return scanSkillRoots([
        { dir: join9(rootHome, ".codex", "skills"), builtin: false },
        { dir: join9(rootHome, ".agents", "skills"), builtin: false },
        { dir: join9(rootHome, ".codex", "skills", ".system"), builtin: true }
      ]);
    }
    if (providerId === "claude") {
      return scanSkillRoots([
        { dir: join9(rootHome, ".claude", "skills"), builtin: false },
        { dir: join9(rootHome, ".agents", "skills"), builtin: false }
      ]);
    }
    if (providerId === "grok") {
      return scanSkillRoots([
        { dir: join9(rootHome, ".grok", "skills"), builtin: false },
        { dir: join9(rootHome, ".agents", "skills"), builtin: false }
      ]);
    }
    return scanSkillRoots([
      { dir: join9(rootHome, ".gemini", "config", "skills"), builtin: false },
      { dir: join9(rootHome, ".gemini", "skills"), builtin: false },
      { dir: join9(rootHome, ".gemini", "antigravity", "skills"), builtin: false },
      { dir: join9(rootHome, ".agents", "skills"), builtin: false },
      { dir: join9(rootHome, ".gemini", "antigravity-cli", "builtin", "skills"), builtin: true },
      { dir: join9(rootHome, ".gemini", "antigravity-cli", "builtin", "contrib", "skills"), builtin: true },
      { dir: join9(rootHome, ".gemini", "antigravity", "builtin", "skills"), builtin: true },
      { dir: join9(rootHome, ".gemini", "antigravity", "builtin", "contrib", "skills"), builtin: true }
    ]);
  }
  const WSL_SKILL_SCAN_SH = `
scan_root() {
  _rank="$1"
  _src="$2"
  _root="$3"
  [ -d "$_root" ] || return 0
  for _entry in "$_root"/*; do
    [ -e "$_entry" ] || continue
    _base="$(basename "$_entry")"
    case "$_base" in .*) continue ;; esac
    _file="$_entry/SKILL.md"
    [ -f "$_file" ] || continue
    _real_file="$(readlink -f "$_file" 2>/dev/null || printf '%s' "$_file")"
    _real_dir="$(dirname "$_real_file")"
    printf '%s\\t%s\\t%s\\t%s\\t%s\\n' "$_rank" "$_src" "$_base" "$_real_file" "$_real_dir"
  done
}

_cwd="$1"
_top=""
if [ -n "$_cwd" ] && [ -d "$_cwd" ]; then
  if command -v git >/dev/null 2>&1; then
    _top="$(git -C "$_cwd" rev-parse --show-toplevel 2>/dev/null || true)"
  fi
  scan_root 115 project-dsh-wsl "$_cwd/.dsh/skills"
  scan_root 215 project-agents-wsl "$_cwd/.agents/skills"
  scan_root 220 project-codex "$_cwd/.codex/skills"
  scan_root 225 project-claude "$_cwd/.claude/skills"
  scan_root 230 project-antigravity "$_cwd/.gemini/skills"
  scan_root 235 project-grok "$_cwd/.grok/skills"
  if [ -n "$_top" ] && [ "$_top" != "$_cwd" ]; then
    scan_root 116 project-dsh-wsl "$_top/.dsh/skills"
    scan_root 216 project-agents-wsl "$_top/.agents/skills"
    scan_root 221 project-codex "$_top/.codex/skills"
    scan_root 226 project-claude "$_top/.claude/skills"
    scan_root 231 project-antigravity "$_top/.gemini/skills"
    scan_root 236 project-grok "$_top/.grok/skills"
  fi
fi

if [ -n "$HOME" ] && [ -d "$HOME" ]; then
  scan_root 415 user-dsh-wsl "$HOME/.dsh/skills"
  scan_root 515 user-agents-wsl "$HOME/.agents/skills"
  scan_root 520 user-codex "$HOME/.codex/skills"
  scan_root 525 user-claude "$HOME/.claude/skills"
  scan_root 530 user-antigravity "$HOME/.gemini/config/skills"
  scan_root 531 user-antigravity "$HOME/.gemini/skills"
  scan_root 532 user-antigravity "$HOME/.gemini/antigravity/skills"
  scan_root 535 user-grok "$HOME/.grok/skills"
fi
`;
  const SKILL_PROVIDER_NAME = "dsh-workbench-cli-bridge";
  function findGitRootLocal(cwd) {
    if (typeof cwd !== "string" || cwd.trim() === "") return null;
    let cur = cwd;
    for (let depth = 0; depth < 20; depth += 1) {
      try {
        if (existsSync4(join9(cur, ".git"))) return cur;
      } catch {
        break;
      }
      const parent = dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
    return null;
  }
  function buildSkillCandidate({ entryName, hostPath, resourceDir, source, rank, distro = null, linuxFile = null }) {
    let text;
    try {
      text = readFileSync4(hostPath, "utf8");
    } catch {
      return null;
    }
    const doc = parseSkillDocument(text);
    const name = normalizeSkillName(doc.name || entryName);
    if (name === null) return null;
    const description = doc.description && doc.description.trim() !== "" ? doc.description.trim() : `Skill ${name}`;
    return {
      name,
      path: hostPath,
      description,
      ...doc.whenToUse !== void 0 ? { whenToUse: doc.whenToUse } : {},
      invocation: doc.invocation,
      source,
      provider: SKILL_PROVIDER_NAME,
      resourceBase: { kind: "directory", path: resourceDir },
      rank,
      locator: { hostPath, resourceDir, distro, linuxFile, entryName, name }
    };
  }
  async function discoverWslSkillCandidates(distro, linuxCwd) {
    const run = await services.wslEnv.runWslCapture(["-d", distro, "--", "sh", "-s", "--", linuxCwd ?? ""], 8e3, WSL_SKILL_SCAN_SH);
    if (!run.ok || typeof run.out !== "string") return [];
    const byName = /* @__PURE__ */ new Map();
    for (const rawLine of run.out.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (line === "") continue;
      const parts = line.split("	");
      if (parts.length < 5) continue;
      const rank = Number.parseInt(parts[0], 10);
      const source = parts[1];
      const entryName = parts[2];
      const realLinuxFile = parts[3];
      const realLinuxDir = parts[4];
      if (!Number.isFinite(rank) || !realLinuxFile.startsWith("/")) continue;
      const hostPath = toWslUncPath(distro, realLinuxFile);
      if (hostPath === null) continue;
      const candidate = buildSkillCandidate({
        entryName,
        hostPath,
        resourceDir: realLinuxDir,
        source,
        rank,
        distro,
        linuxFile: realLinuxFile
      });
      if (candidate === null) continue;
      const prev = byName.get(candidate.name);
      if (prev === void 0 || candidate.rank < prev.rank) {
        byName.set(candidate.name, candidate);
      }
    }
    return [...byName.values()];
  }
  function discoverLocalSkillCandidates(cwd) {
    const roots = [];
    if (typeof cwd === "string" && cwd.trim() !== "") {
      const addProject = (base, offset) => {
        roots.push(
          { dir: join9(base, ".codex", "skills"), source: "project-codex", rank: 220 + offset },
          { dir: join9(base, ".claude", "skills"), source: "project-claude", rank: 225 + offset },
          { dir: join9(base, ".gemini", "skills"), source: "project-antigravity", rank: 230 + offset },
          { dir: join9(base, ".grok", "skills"), source: "project-grok", rank: 235 + offset }
        );
      };
      addProject(cwd, 0);
      const gitRoot = findGitRootLocal(cwd);
      if (gitRoot !== null && gitRoot.toLowerCase() !== cwd.toLowerCase()) {
        addProject(gitRoot, 1);
      }
    }
    const home = homedir7();
    if (typeof home === "string" && home !== "") {
      roots.push(
        { dir: join9(home, ".codex", "skills"), source: "user-codex", rank: 520 },
        { dir: join9(home, ".claude", "skills"), source: "user-claude", rank: 525 },
        { dir: join9(home, ".gemini", "config", "skills"), source: "user-antigravity", rank: 530 },
        { dir: join9(home, ".gemini", "skills"), source: "user-antigravity", rank: 531 },
        { dir: join9(home, ".gemini", "antigravity", "skills"), source: "user-antigravity", rank: 532 },
        { dir: join9(home, ".grok", "skills"), source: "user-grok", rank: 535 }
      );
    }
    const byName = /* @__PURE__ */ new Map();
    for (const root of roots) {
      let entries;
      try {
        entries = readdirSync2(root.dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (entry.name.startsWith(".")) continue;
        const entryDir = join9(root.dir, entry.name);
        if (!entry.isDirectory()) {
          if (!entry.isSymbolicLink()) continue;
          try {
            if (!statSync2(entryDir).isDirectory()) continue;
          } catch {
            continue;
          }
        }
        const hostPath = join9(entryDir, "SKILL.md");
        const candidate = buildSkillCandidate({
          entryName: entry.name,
          hostPath,
          resourceDir: entryDir,
          source: root.source,
          rank: root.rank
        });
        if (candidate === null) continue;
        const prev = byName.get(candidate.name);
        if (prev === void 0 || candidate.rank < prev.rank) {
          byName.set(candidate.name, candidate);
        }
      }
    }
    return [...byName.values()];
  }
  async function readExtensions(route, distro) {
    const target = resolveRoute(route);
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route);
    if (provider === void 0) return { ok: false, error: `Unknown provider "${String(route)}".` };
    if (provider.extensions !== true) {
      return { ok: false, error: `${provider.name} does not expose an extensions inventory.` };
    }
    let binPath = null;
    let rootHome = null;
    const execExt = (args, timeout = 12e3) => distro !== null ? services.wslEnv.runWslCapture(["-d", distro, "--", binPath, ...args], timeout) : services.detection.runCapture(binPath, args, timeout, provider);
    if (distro !== null) {
      let cached = wslProbeCache.get(distro);
      if (cached === void 0) cached = await services.wslEnv.probeWslDistro(distro).catch(() => null);
      binPath = cached?.providers?.[provider.id]?.binPath ?? null;
      rootHome = cached?.home ? toWslUncPath(distro, cached.home) : null;
    } else {
      binPath = quickDetect(provider).binPath;
      rootHome = homedir7();
    }
    if (binPath === null) {
      return { ok: true, env: distro, extensions: { plugins: [], mcp: [], skills: [], missing: true } };
    }
    if (provider.id === "claude") {
      return {
        ok: true,
        env: distro,
        extensions: {
          plugins: [],
          mcp: [],
          skills: rootHome === null ? [] : scanSkills(rootHome, "claude"),
          missing: false
        }
      };
    }
    if (provider.id === "codex") {
      const mcpRun2 = await execExt(["mcp", "list", "--json"], 12e3);
      return {
        ok: true,
        env: distro,
        extensions: {
          plugins: rootHome === null ? [] : scanCodexPlugins(rootHome),
          mcp: mcpRun2.ok ? parseMcpInventory(mcpRun2.out) : [],
          skills: rootHome === null ? [] : scanSkills(rootHome, "codex"),
          missing: false
        }
      };
    }
    if (provider.id === "grok") {
      const inspectRun = await execExt(["--no-auto-update", "inspect", "--json"], 12e3);
      const inspected = inspectRun.ok ? parseGrokInspect(inspectRun.out) : null;
      let plugins = inspected?.plugins ?? [];
      let mcp = inspected?.mcp ?? [];
      let skills = inspected?.skills ?? [];
      if (inspected === null) {
        const [pluginsRun2, mcpRun2] = await Promise.all([
          execExt(["--no-auto-update", "plugin", "list", "--json"], 12e3),
          execExt(["--no-auto-update", "mcp", "list", "--json"], 12e3)
        ]);
        if (pluginsRun2.ok) plugins = parsePluginInventory(pluginsRun2.out);
        if (mcpRun2.ok) mcp = parseMcpInventory(mcpRun2.out);
      }
      if (skills.length === 0 && rootHome !== null) {
        skills = scanSkills(rootHome, "grok");
      }
      return {
        ok: true,
        env: distro,
        extensions: { plugins, mcp, skills, missing: false }
      };
    }
    const [pluginsRun, mcpRun] = await Promise.all([
      execExt(["plugin", "list", "--json"], 15e3),
      execExt(["mcp", "list"], 1e4)
    ]);
    return {
      ok: true,
      env: distro,
      extensions: {
        plugins: pluginsRun.ok ? parsePluginInventory(pluginsRun.out) : [],
        mcp: mcpRun.ok ? parseMcpInventory(mcpRun.out) : [],
        skills: rootHome === null ? [] : scanSkills(rootHome, "antigravity"),
        missing: false
      }
    };
  }
  let invalidateSkillCatalog = null;
  if (cfg.exposeSkills !== false) {
    ctx2.effect(() => {
      let detach = null;
      const attach = () => {
        if (detach !== null) return;
        const skillsService = ctx2.get("skills");
        if (skillsService === void 0 || typeof skillsService.registerProvider !== "function") return;
        try {
          detach = skillsService.registerProvider((control) => {
            invalidateSkillCatalog = () => {
              try {
                control.invalidate();
              } catch {
              }
            };
            return {
              name: SKILL_PROVIDER_NAME,
              async list(options) {
                options?.signal?.throwIfAborted?.();
                const cwd = typeof options?.cwd === "string" && options.cwd.trim() !== "" ? options.cwd.trim() : void 0;
                if (process.platform === "win32" && cwd !== void 0) {
                  const unc = parseWslUncPath(cwd);
                  if (unc !== null) {
                    const candidates = await discoverWslSkillCandidates(unc.distro, unc.linuxPath);
                    options?.signal?.throwIfAborted?.();
                    return candidates;
                  }
                }
                return discoverLocalSkillCandidates(cwd);
              },
              async get(candidate, options) {
                options?.signal?.throwIfAborted?.();
                const locator = candidate?.locator;
                if (locator === null || typeof locator !== "object" || typeof locator.hostPath !== "string") {
                  return void 0;
                }
                let text = null;
                try {
                  text = readFileSync4(locator.hostPath, "utf8");
                } catch {
                  if (typeof locator.distro === "string" && typeof locator.linuxFile === "string") {
                    const cat = await services.wslEnv.runWslCapture(["-d", locator.distro, "--", "cat", locator.linuxFile], 6e3);
                    if (cat.ok && typeof cat.out === "string") text = cat.out;
                  }
                }
                if (text === null) return void 0;
                options?.signal?.throwIfAborted?.();
                const doc = parseSkillDocument(text);
                const name = normalizeSkillName(doc.name || locator.entryName || candidate.name) ?? candidate.name;
                const description = doc.description && doc.description.trim() !== "" ? doc.description.trim() : candidate.description;
                return {
                  name,
                  path: locator.hostPath,
                  description,
                  ...doc.whenToUse !== void 0 ? { whenToUse: doc.whenToUse } : {},
                  invocation: doc.invocation,
                  source: candidate.source,
                  provider: SKILL_PROVIDER_NAME,
                  ...candidate.resourceBase !== void 0 ? { resourceBase: candidate.resourceBase } : {},
                  content: doc.content
                };
              }
            };
          });
        } catch (error) {
          ctx2.logger?.warn?.(`dsh-workbench-cli-bridge: skill provider registration failed: ${error instanceof Error ? error.message : String(error)}`);
        }
      };
      const onService = (name) => {
        if (name === "skills") attach();
      };
      attach();
      const off = ctx2.on("internal/service", onService);
      return () => {
        off();
        invalidateSkillCatalog = null;
        if (detach !== null) {
          try {
            detach();
          } catch {
          }
          detach = null;
        }
      };
    }, "dsh-workbench: skill provider");
  }
  return {
    readExtensions,
    invalidateSkillCatalog: () => invalidateSkillCatalog?.()
  };
}

// plugins/cli-bridge/src/host/stream.js
import { randomBytes as randomBytes2 } from "node:crypto";
import { mkdirSync as mkdirSync2 } from "node:fs";
import { tmpdir } from "node:os";
import { join as join10 } from "node:path";
function createStreamService(rt) {
  const {
    ctx: ctx2,
    providers,
    state,
    includeSystemPrompt,
    strictWorkspaceIsolation,
    nativeSessionsEnabled,
    preserveToolLedger,
    timeoutMs,
    maxPromptChars,
    estimateUsage,
    thoughtRoot,
    acpPool,
    sessionStore,
    wslProbeCache,
    wslRouteMap,
    services,
    spawnEnv,
    sessionCwd,
    permissionModeOf,
    resolveServiceTier,
    modelsOf,
    modelInfo,
    attachmentsService,
    mapUsage,
    removeTempDir,
    wslRouteFor,
    wslModelsOf,
    wslModelInfo,
    resolveRoute
  } = rt;
  let wslAdapterHandle = null;
  async function* stream(provider, options, explicitWslDistro = null) {
    const hostCwd = sessionCwd(options);
    const uncWorkspace = process.platform === "win32" ? parseWslUncPath(hostCwd) : null;
    let wslDistro = explicitWslDistro;
    if (process.platform === "win32") {
      if (uncWorkspace !== null) {
        const wsDistro = uncWorkspace.distro;
        if (wslDistro === null) {
          let cachedDistro = wslProbeCache.get(wsDistro);
          if (cachedDistro === void 0) {
            await services.wslEnv.probeWslDistro(wsDistro).catch(() => {
            });
            cachedDistro = wslProbeCache.get(wsDistro);
          }
          const matchingWsl = cachedDistro?.providers?.[provider.id];
          if (matchingWsl?.binPath && !matchingWsl.broken && matchingWsl.signedIn !== false) {
            wslDistro = wsDistro;
          } else if (strictWorkspaceIsolation) {
            const availableNames = providers.filter((p) => {
              const info = cachedDistro?.providers?.[p.id];
              return info?.binPath && !info.broken;
            }).map((p) => `${p.name} (WSL: ${wsDistro})`);
            const hint = availableNames.length > 0 ? `\u8BE5 WSL \u53D1\u884C\u7248\u5DF2\u68C0\u6D4B\u5230\uFF1A${availableNames.join("\u3001")}\u3002\u8BF7\u5728\u8F93\u5165\u6846\u6A21\u578B\u9009\u62E9\u5668\u4E2D\u5207\u6362\u5230\u5BF9\u5E94 WSL \u6A21\u578B\uFF08\u9700\u5148\u5728\u300C\u8BBE\u7F6E \u2192 CLI \u8FDE\u63A5 \u2192 WSL \xB7 ${wsDistro}\u300D\u8FDE\u63A5\uFF09\u3002` : `\u8BF7\u5148\u5728\u300C\u8BBE\u7F6E \u2192 CLI \u8FDE\u63A5 \u2192 WSL \xB7 ${wsDistro}\u300D\u5B89\u88C5\u5E76\u8FDE\u63A5\u8BE5\u53D1\u884C\u7248\u5185\u7684 CLI\uFF0C\u6216\u4F7F\u7528 DeepSeek \u5B98\u65B9\u6A21\u578B\uFF08Shell/\u7EC8\u7AEF\u4F1A\u81EA\u52A8\u5728 WSL \u4E2D\u6267\u884C\uFF09\u3002`;
            yield {
              type: "finish",
              reason: {
                kind: "error",
                failure: {
                  message: `\u5F53\u524D\u5DE5\u4F5C\u533A\u4F4D\u4E8E WSL\u300C${wsDistro}\u300D\uFF08${uncWorkspace.linuxPath}\uFF09\uFF0C\u4E0D\u4F1A\u4F7F\u7528 Windows \u672C\u673A\u7684 ${provider.name} CLI \u6267\u884C\u3002${hint}`,
                  code: "WSL_WORKSPACE_ISOLATION"
                }
              }
            };
            return;
          }
        } else if (wslDistro.toLowerCase() !== wsDistro.toLowerCase() && strictWorkspaceIsolation) {
          yield {
            type: "finish",
            reason: {
              kind: "error",
              failure: {
                message: `\u5F53\u524D\u5DE5\u4F5C\u533A\u4F4D\u4E8E WSL\u300C${wsDistro}\u300D\uFF0C\u4F46\u9009\u4E2D\u7684\u6A21\u578B\u5C5E\u4E8E WSL\u300C${wslDistro}\u300D\u3002\u8BF7\u5207\u6362\u5230 WSL\u300C${wsDistro}\u300D\u7684\u6A21\u578B\u4EE5\u4FDD\u8BC1\u5728\u5BF9\u5E94\u53D1\u884C\u7248\u5185\u5DE5\u4F5C\u3002`,
                code: "WSL_DISTRO_MISMATCH"
              }
            }
          };
          return;
        }
      } else if (wslDistro !== null && strictWorkspaceIsolation) {
        yield {
          type: "finish",
          reason: {
            kind: "error",
            failure: {
              message: `\u5F53\u524D\u5DE5\u4F5C\u533A\u662F Windows \u672C\u5730\u76EE\u5F55\uFF08${hostCwd}\uFF09\uFF0C\u4F46\u9009\u4E2D\u7684\u6A21\u578B\u5C5E\u4E8E WSL\u300C${wslDistro}\u300D\u3002Windows \u5DE5\u4F5C\u533A\u5E94\u5728 Windows \u4E2D\u5DE5\u4F5C\uFF0C\u8BF7\u5207\u6362\u5230 Windows \u672C\u673A\u6A21\u578B\u3002`,
              code: "WINDOWS_WORKSPACE_ISOLATION"
            }
          }
        };
        return;
      }
    }
    let resolvedBinPath = null;
    if (wslDistro !== null) {
      let cachedDistro = wslProbeCache.get(wslDistro);
      if (cachedDistro === void 0) {
        await services.wslEnv.probeWslDistro(wslDistro);
        cachedDistro = wslProbeCache.get(wslDistro);
      }
      resolvedBinPath = cachedDistro?.providers?.[provider.id]?.binPath ?? null;
      if (resolvedBinPath === null) {
        yield {
          type: "finish",
          reason: {
            kind: "error",
            failure: {
              message: `${provider.vendor} was not found in WSL "${wslDistro}". Install it inside WSL (${provider.installUnix ?? provider.install}).`,
              code: "CLI_NOT_FOUND"
            }
          }
        };
        return;
      }
    } else {
      const detected = quickDetect(provider);
      if (detected.binPath === null) {
        yield {
          type: "finish",
          reason: {
            kind: "error",
            failure: {
              message: `${provider.vendor} was not found on this machine. Install it (${installCommandFor(provider) ?? provider.install}) or set config.providers.${provider.id}.bin.`,
              code: "CLI_NOT_FOUND"
            }
          }
        };
        return;
      }
      resolvedBinPath = detected.binPath;
    }
    const cwd = wslDistro !== null ? toWslLinuxPath(wslDistro, hostCwd) : hostCwd;
    const acceptsImages = provider.supportsImages === true;
    const permissionMode = permissionModeOf(options);
    const dshSessionId = typeof options?.sessionId === "string" && options.sessionId.trim() !== "" ? options.sessionId.trim() : null;
    const allowNative = nativeSessionsEnabled && provider.nativeSession === true && dshSessionId !== null;
    const messages = Array.isArray(options?.messages) ? options.messages : [];
    const systemHash = includeSystemPrompt ? hashText(typeof options?.system === "string" ? options.system : "") : "";
    const fullContextChars = estimateMessagesChars(options, includeSystemPrompt);
    const vendorKey = sessionStore.vendorKeyOf(provider.id, wslDistro);
    const translatePath = wslDistro !== null ? (file) => toWslLinuxPath(wslDistro, file) : null;
    const activeThoughtRoot = provider.thoughtSummaries === true ? wslDistro !== null ? wslProbeCache.get(wslDistro)?.home ? toWslUncPath(wslDistro, `${wslProbeCache.get(wslDistro).home}/.gemini/antigravity-cli/brain`) : null : thoughtRoot : null;
    let plan = sessionStore.planTurn({
      dshSessionId,
      provider,
      model: options.model,
      wslDistro,
      cwd,
      permissionMode,
      systemHash,
      messages,
      allowNative
    });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const attemptPlan = plan;
      const isDeltaAttempt = attemptPlan.mode === "delta";
      const tempDir = acceptsImages ? join10(tmpdir(), "dsh-cli-bridge", randomBytes2(6).toString("hex")) : void 0;
      let nextIndex = 0;
      let open = null;
      let openTool = null;
      let deferredNotes = [];
      let emittedAnyOutput = false;
      let text = "";
      let cliUsage;
      let failure;
      let aborted = false;
      let buffer = "";
      let streamConversationId = null;
      let capturedNativeSessionId = isDeltaAttempt ? attemptPlan.resumeEntry?.nativeSessionId ?? null : null;
      let thoughtTailer = null;
      let lastThoughtPoll = 0;
      let activeAcpSession = null;
      let usedTransport = null;
      let retryFullAfterFinally = false;
      const cliController = {};
      function* endBlock() {
        if (open === null) return;
        const block = open.type === "text" ? { type: "text", text: open.text } : { type: "reasoning", text: open.text };
        emittedAnyOutput = true;
        yield { type: "block-end", index: open.index, block };
        open = null;
        openTool = null;
      }
      function* beginBlock(type) {
        open = { type, index: nextIndex++, text: "" };
        openTool = null;
        emittedAnyOutput = true;
        yield { type: "block-start", index: open.index, blockType: type };
      }
      function* appendOpen(chunk) {
        if (chunk === "" || open === null) return;
        open.text += chunk;
        emittedAnyOutput = true;
        yield { type: open.type === "text" ? "text-delta" : "reasoning-delta", index: open.index, text: chunk };
      }
      function* emitNote(chunk) {
        if (chunk === "") return;
        for (const event of endBlock()) yield event;
        for (const event of beginBlock("reasoning")) yield event;
        for (const event of appendOpen(chunk)) yield event;
        for (const event of endBlock()) yield event;
      }
      function* flushNotes() {
        if (deferredNotes.length === 0) return;
        const notes = deferredNotes;
        deferredNotes = [];
        for (const note of notes) {
          for (const event of emitNote(note)) yield event;
        }
      }
      function* emitProcess(chunk) {
        if (chunk === "") return;
        if (openTool !== null) {
          deferredNotes.push(chunk);
          return;
        }
        for (const event of emitNote(chunk)) yield event;
      }
      function* closeRows() {
        for (const event of endBlock()) yield event;
        for (const event of flushNotes()) yield event;
      }
      function* beginTool(id, chunk) {
        if (chunk === "") return;
        for (const event of closeRows()) yield event;
        for (const event of beginBlock("reasoning")) yield event;
        openTool = id;
        for (const event of appendOpen(chunk)) yield event;
      }
      function* endTool(id, chunk) {
        if (open !== null && open.type === "reasoning" && openTool === id) {
          for (const event of appendOpen(chunk)) yield event;
          for (const event of closeRows()) yield event;
          return;
        }
        for (const event of emitProcess(chunk)) yield event;
      }
      function* emitText(chunk) {
        if (chunk === "") return;
        if (open === null || open.type !== "text") {
          for (const event of closeRows()) yield event;
          for (const event of beginBlock("text")) yield event;
        }
        text += chunk;
        for (const event of appendOpen(chunk)) yield event;
      }
      function* consumeLine(line) {
        const trimmed = line.trim();
        if (trimmed === "") return;
        let payload;
        try {
          payload = JSON.parse(trimmed);
        } catch {
          for (const event of emitText(cleanOutput(line))) yield event;
          return;
        }
        if (typeof payload?.session_id === "string" && payload.session_id !== "") {
          capturedNativeSessionId = payload.session_id;
        }
        if (payload?.event === "init") {
          if (typeof payload.conversation_id === "string" && payload.conversation_id !== "") {
            streamConversationId = payload.conversation_id;
            capturedNativeSessionId = payload.conversation_id;
          }
          return;
        }
        if (payload?.event === "step_update" && payload.step_update !== null && typeof payload.step_update === "object") {
          const step = payload.step_update;
          if (step.step_type === "agent_response" && typeof step.text_delta === "string" && step.text_delta !== "") {
            for (const event of emitText(cleanOutput(step.text_delta))) yield event;
            return;
          }
          const toolName = step.tool_name ?? step.tool_info?.name;
          const stepKey = Number.isFinite(step.step_index) ? `step:${step.step_index}` : "step";
          if (step.step_type === "tool" && step.state === "ACTIVE" && toolName !== void 0) {
            const stepLabel = Number.isFinite(step.step_index) ? `[${step.step_index}] ` : "";
            const lineText = `${describeToolStep(toolName, step.tool_info?.parameters, stepLabel)}
`;
            for (const event of beginTool(stepKey, lineText)) yield event;
            return;
          }
          if (step.step_type === "tool" && step.state === "DONE") {
            const detail = describeToolOutput(step.tool_info?.output);
            const duration = Number.isFinite(step.duration_seconds) ? `\u2713 ${step.duration_seconds.toFixed(1)}s` : "\u2713";
            for (const event of endTool(stepKey, detail === "" ? `
${duration}` : `
${duration} \xB7 ${detail}`)) yield event;
            return;
          }
          return;
        }
        if (payload?.event === "result" && payload.result !== null && typeof payload.result === "object") {
          const result = payload.result;
          cliUsage = mapUsage(result.usage) ?? cliUsage;
          if (typeof result.status === "string" && result.status !== "SUCCESS" && failure === void 0) {
            failure = {
              message: `${provider.vendor} reported ${result.status}.${typeof result.error === "string" && result.error !== "" ? ` ${result.error}` : ""}`,
              code: "CLI_FAILED"
            };
          }
          return;
        }
        if (payload?.type === "stream_event" && payload.event !== null && typeof payload.event === "object") {
          const delta = payload.event?.delta;
          if (delta?.type === "text_delta" && typeof delta.text === "string" && delta.text !== "") {
            for (const event of emitText(cleanOutput(delta.text))) yield event;
          } else if (delta?.type === "thinking_delta" && typeof delta.thinking === "string" && delta.thinking !== "") {
            for (const event of emitProcess(`\u273B ${cleanOutput(delta.thinking)}`)) yield event;
          }
          return;
        }
        if (payload?.type === "assistant" && Array.isArray(payload.message?.content)) {
          for (const block of payload.message.content) {
            if (block?.type === "thinking" && typeof block.thinking === "string" && block.thinking.trim() !== "") {
              for (const event of emitProcess(`\u273B ${cleanOutput(block.thinking.trim())}`)) yield event;
            } else if (block?.type === "tool_use") {
              const toolId = typeof block.id === "string" && block.id !== "" ? block.id : `tool:${nextIndex}`;
              const lineText = `${describeToolStep(block.name, block.input)}
`;
              for (const event of beginTool(toolId, lineText)) yield event;
            } else if (block?.type === "text" && typeof block.text === "string" && block.text !== "") {
              for (const event of emitText(cleanOutput(block.text))) yield event;
            }
          }
          if (payload.message?.usage !== void 0) {
            cliUsage = mapUsage(payload.message.usage) ?? cliUsage;
          }
          return;
        }
        if (payload?.type === "user" && Array.isArray(payload.message?.content)) {
          for (const block of payload.message.content) {
            if (block?.type === "tool_result") {
              const toolId = typeof block.tool_use_id === "string" ? block.tool_use_id : "tool";
              const rawContent = typeof block.content === "string" ? block.content : Array.isArray(block.content) ? block.content.map((c) => typeof c?.text === "string" ? c.text : "").join(" ") : "";
              const detail = describeToolOutput(rawContent);
              const mark = block.is_error ? "\u2717" : "\u2713";
              for (const event of endTool(toolId, detail === "" ? `
${mark}` : `
${mark} \xB7 ${detail}`)) yield event;
            }
          }
          return;
        }
        if (payload?.type === "result") {
          if (payload.usage !== void 0) {
            const u = payload.usage;
            const mapped = mapUsage({
              input_tokens: Number(u.input_tokens ?? 0) + Number(u.cache_read_input_tokens ?? 0),
              output_tokens: Number(u.output_tokens ?? 0),
              cache_read_tokens: Number(u.cache_read_input_tokens ?? 0)
            });
            if (mapped !== void 0) cliUsage = mapped;
          }
          if (payload.is_error === true && failure === void 0) {
            failure = {
              message: typeof payload.result === "string" && payload.result !== "" ? payload.result : `${provider.vendor} reported an error.`,
              code: "CLI_FAILED"
            };
          } else if (text.trim() === "" && typeof payload.result === "string" && payload.result !== "") {
            for (const event of emitText(cleanOutput(payload.result))) yield event;
          }
          return;
        }
        if (payload?.type === "thread.started") {
          if (typeof payload.thread_id === "string" && payload.thread_id !== "") {
            capturedNativeSessionId = payload.thread_id;
          }
          return;
        }
        if (payload?.type === "turn.started") {
          return;
        }
        if (payload?.type === "item.started" && payload.item !== null && typeof payload.item === "object") {
          const item = payload.item;
          const itemId = typeof item.id === "string" && item.id !== "" ? item.id : `item:${nextIndex}`;
          if (item.type === "command_execution") {
            const cmd = shortValue(item.command);
            for (const event of beginTool(itemId, `\u25B8 ${cmd || "command"}
`)) yield event;
          } else if (item.type === "mcp_tool_call") {
            const toolName = item.server ? `${item.server}/${item.tool ?? "tool"}` : item.tool ?? "mcp";
            for (const event of beginTool(itemId, `${describeToolStep(toolName, item.arguments)}
`)) yield event;
          } else if (item.type === "file_change") {
            for (const event of beginTool(itemId, "\u25B8 file_change\n")) yield event;
          } else if (item.type === "web_search") {
            const q = shortValue(item.query);
            for (const event of beginTool(itemId, `\u25B8 web_search${q ? ` ${q}` : ""}
`)) yield event;
          }
          return;
        }
        if (payload?.type === "item.updated") {
          return;
        }
        if (payload?.type === "item.completed" && payload.item !== null && typeof payload.item === "object") {
          const item = payload.item;
          const itemId = typeof item.id === "string" && item.id !== "" ? item.id : `item:${nextIndex}`;
          if (item.type === "agent_message" && typeof item.text === "string" && item.text !== "") {
            const chunk = cleanOutput(item.text);
            const prefix = text !== "" && !text.endsWith("\n") && !chunk.startsWith("\n") ? "\n\n" : "";
            for (const event of emitText(prefix + chunk)) yield event;
            return;
          }
          if (item.type === "reasoning" && typeof item.text === "string" && item.text.trim() !== "") {
            for (const event of emitProcess(`\u273B ${cleanOutput(item.text.trim())}`)) yield event;
            return;
          }
          if (item.type === "command_execution") {
            const failed = Number.isFinite(item.exit_code) && item.exit_code !== 0;
            const mark = failed ? `\u2717 (exit ${item.exit_code})` : "\u2713";
            const detail = describeToolOutput(item.aggregated_output);
            for (const event of endTool(itemId, detail === "" ? `
${mark}` : `
${mark} \xB7 ${detail}`)) yield event;
            return;
          }
          if (item.type === "mcp_tool_call") {
            const failed = item.status === "failed" || item.error !== void 0 && item.error !== null;
            const mark = failed ? "\u2717" : "\u2713";
            const rawOut = typeof item.error?.message === "string" ? item.error.message : typeof item.result === "string" ? item.result : item.result ? JSON.stringify(item.result) : "";
            const detail = describeToolOutput(rawOut);
            for (const event of endTool(itemId, detail === "" ? `
${mark}` : `
${mark} \xB7 ${detail}`)) yield event;
            return;
          }
          if (item.type === "file_change") {
            const changes = Array.isArray(item.changes) ? item.changes.map((c) => `${c?.kind ?? "edit"} ${c?.path ?? ""}`.trim()).filter(Boolean).slice(0, 4).join(", ") : "";
            const detail = describeToolOutput(changes);
            for (const event of endTool(itemId, detail === "" ? "\n\u2713" : `
\u2713 \xB7 ${detail}`)) yield event;
            return;
          }
          if (item.type === "web_search") {
            for (const event of endTool(itemId, "\n\u2713")) yield event;
            return;
          }
          return;
        }
        if (payload?.type === "turn.completed") {
          if (payload.usage !== void 0) {
            cliUsage = mapUsage(payload.usage) ?? cliUsage;
          }
          cliController.finishSoon?.(1500);
          return;
        }
        if (payload?.type === "turn.failed") {
          if (failure === void 0) {
            const msg = typeof payload.error?.message === "string" && payload.error.message !== "" ? payload.error.message : `${provider.vendor} turn failed.`;
            failure = { message: msg, code: "CLI_FAILED" };
          }
          cliController.finishSoon?.(1e3);
          return;
        }
        if (payload?.type === "text" || payload?.type === "text_delta" || payload?.type === "content") {
          const chunk = typeof payload.text === "string" ? payload.text : typeof payload.delta === "string" ? payload.delta : typeof payload.content === "string" ? payload.content : "";
          if (chunk !== "") {
            for (const event of emitText(cleanOutput(chunk))) yield event;
          }
          return;
        }
        if (payload?.type === "thought" || payload?.type === "thinking" || payload?.type === "reasoning") {
          const thought = typeof payload.text === "string" ? payload.text : typeof payload.thought === "string" ? payload.thought : typeof payload.thinking === "string" ? payload.thinking : "";
          if (thought.trim() !== "") {
            for (const event of emitProcess(`\u273B ${cleanOutput(thought.trim())}`)) yield event;
          }
          return;
        }
        if (payload?.type === "tool_call" || payload?.type === "tool_use") {
          const toolId = String(payload.id ?? payload.toolCallId ?? payload.tool_call_id ?? `tool:${nextIndex}`);
          const toolName = payload.name ?? payload.tool ?? payload.function?.name ?? "tool";
          const toolParams = payload.args ?? payload.input ?? payload.parameters ?? payload.function?.arguments;
          const lineText = typeof payload.title === "string" && payload.title !== "" ? `\u25B8 ${payload.title}
` : `${describeToolStep(toolName, toolParams)}
`;
          for (const event of beginTool(toolId, lineText)) yield event;
          return;
        }
        if (payload?.type === "tool_call_update" || payload?.type === "tool_result") {
          const toolId = String(payload.id ?? payload.toolCallId ?? payload.tool_call_id ?? "tool");
          const status = payload.status;
          if (status === void 0 || status === "completed" || status === "failed" || payload.type === "tool_result") {
            const failed = status === "failed" || payload.is_error === true || Boolean(payload.error);
            const mark = failed ? "\u2717" : "\u2713";
            const rawOut = typeof payload.output === "string" ? payload.output : typeof payload.content === "string" ? payload.content : typeof payload.error === "string" ? payload.error : acpToolOutput(payload.rawOutput);
            const detail = describeToolOutput(rawOut);
            for (const event of endTool(toolId, detail === "" ? `
${mark}` : `
${mark} \xB7 ${detail}`)) yield event;
          }
          return;
        }
        if (payload?.type === "usage" || payload?.type === "end" || payload?.type === "done" || payload?.type === "step_finish") {
          const rawUsage = payload.usage ?? (payload.type === "usage" ? payload : void 0);
          if (rawUsage !== void 0) cliUsage = mapUsage(rawUsage) ?? cliUsage;
          if (typeof payload.text === "string" && payload.text !== "" && text.trim() === "") {
            for (const event of emitText(cleanOutput(payload.text))) yield event;
          }
          return;
        }
        if (payload?.type === "error" && failure === void 0) {
          const msg = typeof payload.message === "string" ? payload.message : typeof payload.error === "string" ? payload.error : typeof payload.error?.message === "string" ? payload.error.message : "";
          if (msg !== "") failure = { message: msg, code: "CLI_FAILED" };
          return;
        }
      }
      try {
        if (tempDir !== void 0) mkdirSync2(tempDir, { recursive: true });
        const savedImages = [];
        let prompt;
        try {
          prompt = isDeltaAttempt ? await buildDeltaPrompt(attemptPlan.deltaMessages, {
            cwd,
            includeSystemPrompt,
            maxPromptChars,
            attachments: attachmentsService(),
            images: acceptsImages,
            tempDir,
            translatePath,
            permissionMode,
            savedImages,
            preserveToolLedger,
            handoff: attemptPlan.handoff
          }) : await buildPrompt(options, {
            cwd,
            includeSystemPrompt,
            maxPromptChars,
            attachments: attachmentsService(),
            images: acceptsImages,
            tempDir,
            translatePath,
            permissionMode,
            savedImages,
            preserveToolLedger,
            handoff: attemptPlan.handoff
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          yield { type: "finish", reason: { kind: "error", failure: { message: `Could not build the prompt: ${message}`, code: "PROMPT_FAILED" } } };
          return;
        }
        const resumeCliOnly = isDeltaAttempt && attemptPlan.resumeEntry?.transport === "cli";
        const useAcp = provider.acp === true && !resumeCliOnly;
        let acpProduced = false;
        if (useAcp) {
          const acpArgv = typeof provider.acpArgs === "function" ? [...provider.extraArgs, ...provider.acpArgs({ permissionMode, model: options.model, effort: options.reasoningEffort })] : [...provider.extraArgs, "acp"];
          const reusedAcp = isDeltaAttempt && attemptPlan.resumeEntry?.transport === "acp" && attemptPlan.resumeEntry.acpSession?.isAlive() ? attemptPlan.resumeEntry.acpSession : null;
          activeAcpSession = reusedAcp ?? createAcpSession({
            binPath: resolvedBinPath,
            acpArgv,
            acpAuth: provider.acpAuth === true,
            wslDistro,
            cwd,
            env: spawnEnv(provider),
            thoughtRoot: activeThoughtRoot ?? void 0,
            onClosed: (closedSession) => acpPool.release(closedSession)
          });
          if (reusedAcp === null && allowNative) {
            acpPool.register(activeAcpSession);
          }
          usedTransport = "acp";
          for await (const event of activeAcpSession.runTurn({
            prompt,
            model: options.model,
            timeoutMs,
            signal: options.signal,
            permissionMode,
            keepAlive: allowNative
          })) {
            if (event.kind === "acp-session") {
              if (typeof event.sessionId === "string" && event.sessionId !== "") {
                capturedNativeSessionId = event.sessionId;
              }
              continue;
            }
            if (event.kind === "acp-text") {
              acpProduced = true;
              for (const chunk of emitText(cleanOutput(event.text))) yield chunk;
              continue;
            }
            if (event.kind === "acp-tool-start") {
              acpProduced = true;
              for (const chunk of beginTool(event.id, event.text)) yield chunk;
              continue;
            }
            if (event.kind === "acp-tool-end") {
              acpProduced = true;
              for (const chunk of endTool(event.id, event.text)) yield chunk;
              continue;
            }
            if (event.kind === "acp-note") {
              acpProduced = true;
              for (const chunk of emitProcess(event.text)) yield chunk;
              continue;
            }
            if (event.kind === "acp-usage") {
              cliUsage = event.usage ?? cliUsage;
              continue;
            }
            if (event.kind === "idle") continue;
            if (event.kind === "abort") {
              aborted = true;
              continue;
            }
            if (event.kind === "timeout") {
              failure = {
                message: `${provider.vendor} did not finish within ${Math.round(timeoutMs / 1e3)}s and was stopped. It may already have changed files in the workspace; raise config.timeoutMs to give it longer.`,
                code: "CLI_TIMEOUT"
              };
              continue;
            }
            if (event.kind === "error") {
              const message = event.error instanceof Error ? event.error.message : String(event.error);
              failure = { message: `Could not start ${provider.vendor}: ${message}`, code: "CLI_START_FAILED" };
              continue;
            }
            if (event.kind === "exit") {
              if (typeof event.sessionId === "string" && event.sessionId !== "") {
                capturedNativeSessionId = event.sessionId;
              }
              if (event.failure !== void 0) {
                failure = event.failure;
              } else if (!aborted && event.code !== 0) {
                const stderrText = cleanOutput(event.stderr ?? "").trim();
                failure = {
                  message: `${provider.vendor} ACP session exited with ${event.signalName ?? `code ${event.code}`}.${stderrText === "" ? "" : `
${stderrText.slice(-1500)}`}`,
                  code: "CLI_FAILED"
                };
              }
              continue;
            }
          }
          if (isDeltaAttempt && !emittedAnyOutput && !aborted && (failure !== void 0 || text.trim() === "")) {
            acpPool.release(activeAcpSession);
            activeAcpSession = null;
            retryFullAfterFinally = true;
          } else {
            const acpRefused = !isDeltaAttempt && !acpProduced && failure !== void 0 && (failure.code === "ACP_FAILED" || failure.code === "CLI_START_FAILED") && !aborted && failure.code !== "CLI_TIMEOUT";
            if (acpRefused) {
              acpPool.release(activeAcpSession);
              activeAcpSession = null;
              failure = void 0;
              usedTransport = null;
              for (const chunk of emitProcess(`\u22EF ACP unavailable, falling back to headless mode`)) yield chunk;
            }
          }
        }
        const useLegacy = !retryFullAfterFinally && (!useAcp || !acpProduced && failure === void 0);
        if (useLegacy) {
          usedTransport = "cli";
          const printTimeout = provider.printTimeout === true && timeoutMs > 2e3 ? `${Math.max(1, Math.round((timeoutMs - 2e3) / 1e3))}s` : void 0;
          const serviceTier = resolveServiceTier(provider, options.model, wslDistro);
          const resumeSessionId = resumeCliOnly ? attemptPlan.resumeEntry?.nativeSessionId : void 0;
          const persistSession = allowNative && resumeSessionId === void 0;
          const argv = [
            ...provider.extraArgs,
            ...provider.args(options.model, prompt, {
              effort: options.reasoningEffort,
              serviceTier,
              printTimeout,
              permissionMode,
              imageFiles: savedImages,
              resumeSessionId,
              persistSession
            })
          ];
          const stdinText = provider.promptOnStdin === true ? prompt : void 0;
          const cliExecTarget = wslDistro !== null ? {
            binPath: "wsl.exe",
            argv: [
              "-d",
              wslDistro,
              ...cwd && cwd !== "~" ? ["--cd", cwd] : [],
              "--",
              resolvedBinPath,
              ...argv
            ],
            cwd: process.cwd(),
            env: { ...spawnEnv(provider), WSL_UTF8: "1" }
          } : {
            binPath: resolvedBinPath,
            argv,
            cwd,
            env: spawnEnv(provider)
          };
          for await (const event of runCli({
            binPath: cliExecTarget.binPath,
            argv: cliExecTarget.argv,
            cwd: cliExecTarget.cwd,
            env: cliExecTarget.env,
            timeoutMs,
            signal: options.signal,
            stdinText,
            controller: cliController
          })) {
            if (event.kind === "data") {
              if (provider.streamJson === true) {
                buffer += event.text;
                const lines = buffer.split("\n");
                buffer = lines.pop() ?? "";
                for (const line of lines) {
                  for (const chunk of consumeLine(line)) yield chunk;
                }
              } else {
                const clean = cleanOutput(event.text);
                for (const chunk of emitText(clean)) yield chunk;
              }
              if (thoughtTailer === null && streamConversationId !== null && typeof activeThoughtRoot === "string") {
                thoughtTailer = createThoughtTailer(streamConversationId, activeThoughtRoot);
              }
              if (thoughtTailer !== null && Date.now() - lastThoughtPoll >= 1e3) {
                lastThoughtPoll = Date.now();
                const thoughts = thoughtTailer.read();
                if (thoughts === null) {
                  thoughtTailer = null;
                } else {
                  for (const thought of thoughts) {
                    for (const chunk of emitProcess(`\u273B ${thought}`)) yield chunk;
                  }
                }
              }
              continue;
            }
            if (event.kind === "idle") continue;
            if (event.kind === "abort") {
              aborted = true;
              continue;
            }
            if (event.kind === "timeout") {
              failure = {
                message: `${provider.vendor} did not finish within ${Math.round(timeoutMs / 1e3)}s and was stopped. It may already have changed files in the workspace; raise config.timeoutMs to give it longer.`,
                code: "CLI_TIMEOUT"
              };
              continue;
            }
            if (event.kind === "error") {
              const message = event.error instanceof Error ? event.error.message : String(event.error);
              failure = { message: `Could not start ${provider.vendor}: ${message}`, code: "CLI_START_FAILED" };
              continue;
            }
            if (event.kind === "exit" && !aborted && event.code !== 0) {
              const stderr = cleanOutput(event.stderr ?? "").trim();
              failure = {
                message: `${provider.vendor} exited with ${event.signalName ?? `code ${event.code}`}.${stderr === "" ? "" : `
${stderr.slice(-1500)}`}`,
                code: "CLI_FAILED"
              };
            }
          }
          if (buffer.trim() !== "" && provider.streamJson === true) {
            for (const chunk of consumeLine(buffer)) yield chunk;
            buffer = "";
          }
          if (isDeltaAttempt && !emittedAnyOutput && !aborted && (failure !== void 0 || text.trim() === "")) {
            retryFullAfterFinally = true;
          }
        }
        if (retryFullAfterFinally && attempt === 0) {
          sessionStore.invalidateVendor(dshSessionId, vendorKey);
          plan = sessionStore.planTurn({
            dshSessionId,
            provider,
            model: options.model,
            wslDistro,
            cwd,
            permissionMode,
            systemHash,
            messages,
            allowNative: false
          });
          continue;
        }
        for (const event of endBlock()) yield event;
        for (const event of flushNotes()) yield event;
        if (!aborted) {
          const estimatedPromptChars = Math.max(prompt.length, Math.min(fullContextChars, maxPromptChars));
          const estimatedPromptTokens = Math.max(1, Math.ceil(estimatedPromptChars / 4));
          const usage = cliUsage !== void 0 ? messageUsageFor(cliUsage, estimatedPromptTokens) : estimateUsage ? {
            inputTokens: estimatedPromptTokens,
            outputTokens: Math.ceil(text.length / 4),
            totalTokens: estimatedPromptTokens + Math.ceil(text.length / 4)
          } : void 0;
          if (usage !== void 0) yield { type: "usage", usage };
        }
        if (aborted) {
          if (activeAcpSession !== null) acpPool.release(activeAcpSession);
          if (isDeltaAttempt) sessionStore.invalidateVendor(dshSessionId, vendorKey);
          yield { type: "finish", reason: { kind: "aborted", failure: { message: "Request aborted.", code: "ABORTED" } } };
          return;
        }
        if (failure !== void 0) {
          if (activeAcpSession !== null) acpPool.release(activeAcpSession);
          if (isDeltaAttempt) sessionStore.invalidateVendor(dshSessionId, vendorKey);
          yield { type: "finish", reason: { kind: "error", failure } };
          return;
        }
        if (text.trim() === "") {
          if (activeAcpSession !== null) acpPool.release(activeAcpSession);
          if (isDeltaAttempt) sessionStore.invalidateVendor(dshSessionId, vendorKey);
          yield {
            type: "finish",
            reason: {
              kind: "error",
              failure: {
                message: `${provider.vendor} returned no output. Check that the CLI is signed in (${provider.loginHint}).`,
                code: "CLI_NO_OUTPUT"
              }
            }
          };
          return;
        }
        if (dshSessionId !== null) {
          sessionStore.recordSuccess({
            dshSessionId,
            provider,
            model: options.model,
            wslDistro,
            cwd,
            permissionMode,
            systemHash,
            messages,
            assistantText: text,
            transport: usedTransport,
            nativeSessionId: allowNative ? capturedNativeSessionId : null,
            acpSession: allowNative && usedTransport === "acp" ? activeAcpSession : null
          });
        } else if (activeAcpSession !== null) {
          acpPool.release(activeAcpSession);
        }
        if (services.detection.providerSupportsQuota(provider)) {
          const completedRoute = wslDistro !== null ? wslRouteFor(wslDistro, provider.id) : provider.route;
          void services.detection.refreshProviderQuota(completedRoute, wslDistro, { force: true }).catch(() => {
          });
        }
        yield { type: "finish", reason: { kind: "stop" } };
        return;
      } finally {
        removeTempDir(tempDir);
      }
    }
  }
  const adapter = {
    providerInfo(route) {
      const target = resolveRoute(route);
      if (target === null) return { id: route, name: route };
      if (target.distro !== null) {
        return { id: route, name: `${target.provider.name} (WSL: ${target.distro})` };
      }
      const suffix = CURRENT_WSL_DISTRO2 !== null ? `WSL: ${CURRENT_WSL_DISTRO2}` : "CLI";
      return { id: route, name: `${target.provider.name} (${suffix})` };
    },
    providerRetryPolicy() {
      return void 0;
    },
    imageRequestPricing() {
      return void 0;
    },
    imageRequestTarget(_route, _model, image) {
      return { width: image.width, height: image.height, maxBytes: 4 * 1024 * 1024 };
    },
    async listModels(route) {
      const target = resolveRoute(route);
      if (target === null) return [];
      return target.distro !== null ? wslModelsOf(target.distro, target.provider) : modelsOf(target.provider);
    },
    async resolveModel(route, modelId) {
      const target = resolveRoute(route);
      if (target === null) throw new Error(`CLI Bridge does not serve the provider route "${route}".`);
      return target.distro !== null ? wslModelInfo(target.distro, target.provider, modelId) : modelInfo(target.provider, modelId);
    },
    async prepareCall(route, modelId) {
      const target = resolveRoute(route);
      if (target === null) throw new Error(`CLI Bridge does not serve the provider route "${route}".`);
      const model = target.distro !== null ? wslModelInfo(target.distro, target.provider, modelId) : modelInfo(target.provider, modelId);
      return { model, stream: (options) => stream(target.provider, options, target.distro) };
    },
    stream(options) {
      const target = resolveRoute(options.provider);
      if (target === null) {
        return (async function* unknownRoute() {
          yield {
            type: "finish",
            reason: {
              kind: "error",
              failure: { message: `Unknown provider route "${options.provider}".`, code: "NO_ADAPTER" }
            }
          };
        })();
      }
      return stream(target.provider, options, target.distro);
    }
  };
  function registerWslRoutes() {
    if (process.platform !== "win32") return;
    wslRouteMap.clear();
    const distroNames = /* @__PURE__ */ new Set([
      ...rt.getCachedWslDistros().map((d) => d.name),
      ...Object.keys(state.wslConnected ?? {})
    ]);
    const routes = [];
    for (const distro of distroNames) {
      for (const provider of providers) {
        const route = wslRouteFor(distro, provider.id);
        if (wslRouteMap.has(route)) continue;
        wslRouteMap.set(route, { distro, provider });
        routes.push(route);
      }
    }
    if (wslAdapterHandle === null) {
      if (routes.length === 0) return;
      try {
        wslAdapterHandle = ctx2.llm.registerAdapter(routes, adapter);
      } catch {
        wslAdapterHandle = null;
      }
      return;
    }
    try {
      wslAdapterHandle.replace(routes);
    } catch {
      try {
        wslAdapterHandle();
      } catch {
      }
      wslAdapterHandle = null;
      if (routes.length > 0) {
        try {
          wslAdapterHandle = ctx2.llm.registerAdapter(routes, adapter);
        } catch {
          wslAdapterHandle = null;
        }
      }
    }
  }
  ctx2.effect(() => {
    const disposeLocal = ctx2.llm.registerAdapter(providers.map((provider) => provider.route), adapter);
    registerWslRoutes();
    return () => {
      if (wslAdapterHandle !== null) {
        try {
          wslAdapterHandle();
        } catch {
        }
        wslAdapterHandle = null;
      }
      try {
        disposeLocal();
      } catch {
      }
    };
  }, "dsh-workbench: adapter");
  return {
    stream,
    adapter,
    registerWslRoutes
  };
}

// plugins/cli-bridge/src/host/wsl-env.js
import { spawn as spawn4 } from "node:child_process";
import { randomBytes as randomBytes3 } from "node:crypto";
import { chmodSync, existsSync as existsSync5, mkdirSync as mkdirSync3, readdirSync as readdirSync3, readFileSync as readFileSync5, rmSync as rmSync2, statSync as statSync3, writeFileSync as writeFileSync3 } from "node:fs";
import { tmpdir as tmpdir2 } from "node:os";
import { delimiter as delimiter3, dirname as dirname2, join as join11 } from "node:path";
function createWslEnvService(rt) {
  const {
    providers,
    byRoute,
    state,
    timeoutMs,
    contextWindow,
    inFlightActions,
    wslProbeCache,
    services,
    forgetModels,
    wslRouteFor,
    isWslConnected,
    resolveRoute
  } = rt;
  function runWslCapture(args, timeoutMs2 = 15e3, stdinText) {
    const cleanArgs = args.map((arg) => typeof arg === "string" ? arg.replace(/\r\n/g, "\n").replace(/\r/g, "\n") : arg);
    return new Promise((resolveWait) => {
      const outChunks = [];
      const errChunks = [];
      let child;
      try {
        child = spawn4("wsl.exe", cleanArgs, {
          stdio: [stdinText === void 0 ? "ignore" : "pipe", "pipe", "pipe"],
          windowsHide: true,
          env: { ...process.env, WSL_UTF8: "1" }
        });
      } catch (error) {
        resolveWait({ ok: false, out: "", err: error instanceof Error ? error.message : String(error) });
        return;
      }
      if (stdinText !== void 0 && child.stdin !== null) {
        child.stdin.on("error", () => {
        });
        child.stdin.end(String(stdinText).replace(/\r\n/g, "\n").replace(/\r/g, "\n"), "utf8");
      }
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        try {
          child.kill();
        } catch {
        }
        resolveWait({
          ok: false,
          out: cleanOutput(decodeWslBuffer(Buffer.concat(outChunks))),
          err: `Timed out after ${Math.round(timeoutMs2 / 1e3)}s`
        });
      }, timeoutMs2);
      if (typeof timer.unref === "function") timer.unref();
      child.stdout.on("data", (chunk) => outChunks.push(chunk));
      child.stderr.on("data", (chunk) => errChunks.push(chunk));
      child.on("error", (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolveWait({ ok: false, out: "", err: error.message });
      });
      child.on("close", (code) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolveWait({
          ok: code === 0,
          out: cleanOutput(decodeWslBuffer(Buffer.concat(outChunks))),
          err: cleanOutput(decodeWslBuffer(Buffer.concat(errChunks)))
        });
      });
    });
  }
  async function refreshWslDistros() {
    if (process.platform !== "win32") return [];
    const res = await runWslCapture(["-l", "-v"], 8e3);
    if (!res.ok) return rt.getCachedWslDistros();
    const rows = [];
    for (const rawLine of res.out.split("\n")) {
      const trimmed = rawLine.trim();
      const match = /^(\*)?\s*(.+?)\s{2,}(\S+)\s+(\d+)\s*$/.exec(trimmed);
      if (match === null) continue;
      const name = match[2].trim();
      if (name === "" || HIDDEN_WSL_DISTROS.has(name.toLowerCase())) continue;
      rows.push({
        name,
        state: match[3].trim(),
        running: /^running$/i.test(match[3].trim()),
        version: Number(match[4]),
        isDefault: match[1] === "*"
      });
    }
    rt.setCachedWslDistros(rows);
    services.stream.registerWslRoutes();
    return rows;
  }
  function validWslDistro(distro) {
    return typeof distro === "string" && rt.getCachedWslDistros().some((d) => d.name === distro);
  }
  async function syncWslRemoteState(distro) {
    if (!validWslDistro(distro)) return;
    const connectedMap = {};
    for (const [providerId, enabled] of Object.entries(state.wslConnected?.[distro] ?? {})) {
      if (enabled === true) connectedMap[`${ROUTE_PREFIX}${providerId}`] = true;
    }
    const fastModeMap = {};
    for (const provider of providers) {
      if (provider.supportsFastMode !== true) continue;
      const wslRoute = wslRouteFor(distro, provider.id);
      if (typeof state.fastMode?.[wslRoute] === "boolean") {
        fastModeMap[provider.route] = state.fastMode[wslRoute];
      }
    }
    const payload = Object.keys(fastModeMap).length > 0 ? { connected: connectedMap, fastMode: fastModeMap } : { connected: connectedMap };
    const script = 'mkdir -p "$HOME/.dsh/dsh-workbench" && cat > "$HOME/.dsh/dsh-workbench/cli-bridge.json"';
    await runWslCapture(["-d", distro, "--", "sh", "-c", script], 8e3, JSON.stringify(payload, null, 2));
  }
  async function probeWslDistro(distro) {
    if (process.platform !== "win32") return null;
    if (!validWslDistro(distro)) await refreshWslDistros();
    if (!validWslDistro(distro)) return null;
    const lines = [WSL_CLEAN_PATH_SH, 'printf "HOME=%s\\n" "$HOME"'];
    for (const provider of providers) {
      const bins = provider.bin.map((b) => JSON.stringify(b)).join(" ");
      const creds = (provider.credentialPaths ?? []).map((c) => JSON.stringify(c)).join(" ");
      const envCreds = (provider.envCredentials ?? []).map((e) => JSON.stringify(e)).join(" ");
      lines.push(
        `b=""`,
        `for n in ${bins}; do p=$(command -v "$n" 2>/dev/null || true); if [ -n "$p" ]; then b="$p"; break; fi; done`,
        `c=""`,
        `for rel in ${creds}; do if [ -e "$HOME/$rel" ]; then c="$HOME/$rel"; break; fi; done`,
        ...envCreds ? [`if [ -z "$c" ]; then for ev in ${envCreds}; do eval "_val=\\$$ev"; if [ -n "$_val" ]; then c="env:$ev"; break; fi; done; fi`] : [],
        `printf "PROV=%s\\t%s\\t%s\\n" ${JSON.stringify(provider.id)} "$b" "$c"`
      );
    }
    lines.push(
      'if [ -f "$HOME/.dsh/dsh-workbench/cli-bridge.json" ]; then printf "STATE_JSON="; tr -d "\\n" < "$HOME/.dsh/dsh-workbench/cli-bridge.json"; printf "\\n"; fi',
      'if [ -f "$HOME/.codex/models_cache.json" ]; then',
      '  _cm=""',
      "  if command -v python3 >/dev/null 2>&1; then",
      `    _cm=$(python3 -c 'import json,os; d=json.load(open(os.path.expanduser("~/.codex/models_cache.json"))); print(json.dumps([{"id":m["slug"],"name":m.get("display_name") or m["slug"],"reasoningEfforts":[x.get("effort") for x in (m.get("supported_reasoning_levels") or []) if isinstance(x,dict) and x.get("effort")],"contextWindow":m.get("context_window"),"service_tiers":m.get("service_tiers"),"additional_speed_tiers":m.get("additional_speed_tiers")} for m in d.get("models",[]) if isinstance(m,dict) and m.get("slug") and m.get("visibility")!="hide"]))' 2>/dev/null || true)`,
      "  elif command -v node >/dev/null 2>&1; then",
      `    _cm=$(node -e 'const fs=require("fs"),os=require("os"); const d=JSON.parse(fs.readFileSync(os.homedir()+"/.codex/models_cache.json","utf8")); console.log(JSON.stringify((d.models||[]).filter(m=>m&&m.slug&&m.visibility!=="hide").map(m=>({id:m.slug,name:m.display_name||m.slug,reasoningEfforts:(m.supported_reasoning_levels||[]).map(x=>x&&x.effort).filter(Boolean),contextWindow:m.context_window,service_tiers:m.service_tiers,additional_speed_tiers:m.additional_speed_tiers}))))' 2>/dev/null || true)`,
      "  fi",
      '  [ -n "$_cm" ] && printf "CODEX_MODELS=%s\\n" "$_cm"',
      "fi",
      'if [ -f "$HOME/.codex/config.toml" ]; then',
      `  _cst=$(awk '/^[[:space:]]*\\[/{exit} /^[[:space:]]*service_tier[[:space:]]*=/{sub(/^[^=]*=[[:space:]]*/,""); sub(/[[:space:]]*(#.*)?$/,""); gsub(/["\\047[:space:]]/,""); print; exit}' "$HOME/.codex/config.toml" 2>/dev/null || true)`,
      '  [ -n "$_cst" ] && printf "CODEX_SERVICE_TIER=%s\\n" "$_cst"',
      "fi"
    );
    const batch = await runWslCapture(["-d", distro, "--", "sh", "-s"], 15e3, lines.join("\n"));
    if (!batch.ok) return null;
    let wslHome = null;
    let wslCodexModels = [];
    let wslCodexConfigFastMode = null;
    const foundById = /* @__PURE__ */ new Map();
    for (const line of batch.out.split("\n")) {
      if (line.startsWith("HOME=")) {
        wslHome = line.slice(5).trim();
      } else if (line.startsWith("CODEX_MODELS=")) {
        wslCodexModels = parseCodexModelsCache(line.slice(13).trim());
      } else if (line.startsWith("CODEX_SERVICE_TIER=")) {
        wslCodexConfigFastMode = parseCodexServiceTierValue(line.slice(19).trim());
      } else if (line.startsWith("PROV=")) {
        const parts = line.slice(5).split("	");
        foundById.set(parts[0], {
          binPath: parts[1] ? parts[1].trim() : null,
          credentialPath: parts[2] ? parts[2].trim() : null
        });
      } else if (line.startsWith("STATE_JSON=")) {
        try {
          const remoteState = JSON.parse(line.slice(11));
          let changed = false;
          if (remoteState?.connected !== null && typeof remoteState?.connected === "object") {
            for (const provider of providers) {
              if (remoteState.connected[provider.route] === true && !isWslConnected(distro, provider.id)) {
                state.wslConnected[distro] = state.wslConnected[distro] ?? {};
                state.wslConnected[distro][provider.id] = true;
                changed = true;
              }
            }
          }
          if (remoteState?.fastMode !== null && typeof remoteState?.fastMode === "object") {
            state.fastMode = state.fastMode ?? {};
            for (const provider of providers) {
              if (provider.supportsFastMode !== true) continue;
              const wslRoute = wslRouteFor(distro, provider.id);
              if (typeof remoteState.fastMode[provider.route] === "boolean" && typeof state.fastMode[wslRoute] !== "boolean") {
                state.fastMode[wslRoute] = remoteState.fastMode[provider.route];
                changed = true;
              }
            }
          }
          if (changed) {
            writeState(state);
            services.stream.registerWslRoutes();
          }
        } catch {
        }
      }
    }
    const resultMap = {};
    await Promise.all(providers.map(async (provider) => {
      const base = foundById.get(provider.id) ?? { binPath: null, credentialPath: null };
      let binPath = base.binPath;
      let version = null;
      let broken = false;
      let discovered = [];
      let signedIn = null;
      let quota = [];
      if (binPath !== null) {
        const verRun = await runWslCapture(["-d", distro, "--", binPath, "--version"], 8e3);
        const verCombined = cleanOutput(`${verRun.out}
${verRun.err}`);
        if (!verRun.ok && BROKEN_STUB_RE.test(verCombined)) {
          broken = true;
          binPath = null;
        } else {
          version = parseVersionLine(verRun.out || verRun.err);
          let discoverRun = null;
          if (provider.discoverArgs !== void 0) {
            discoverRun = await runWslCapture(["-d", distro, "--", binPath, ...provider.discoverArgs], 15e3);
            if (discoverRun.ok) discovered = parseModelList(discoverRun.out);
          }
          if (discovered.length === 0 && provider.id === "codex" && wslCodexModels.length > 0) {
            discovered = wslCodexModels;
          }
          let probeRun = null;
          if (provider.probeArgs !== void 0) {
            probeRun = await runWslCapture(["-d", distro, "--", binPath, ...provider.probeArgs], 2e4);
            signedIn = parseSignInProbe(probeRun);
          } else if (discoverRun !== null) {
            const discoverText = cleanOutput(`${discoverRun.out}
${discoverRun.err}`);
            if (!discoverRun.ok && /not (?:signed|logged) in|sign in|log ?in|unauthorized|api[_ ]key|authenticate|no account/i.test(discoverText)) {
              signedIn = false;
            } else if (discoverRun.ok && discovered.length > 0) {
              signedIn = true;
            }
          }
          if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
            const usageRun = probeRun !== null && sameArgs(provider.probeArgs, provider.quotaArgs) ? probeRun : await runWslCapture(["-d", distro, "--", binPath, ...provider.quotaArgs], 2e4);
            if (usageRun.ok) quota = parseQuota(usageRun.out);
          } else if (provider.quotaSource === "codex-app-server" && signedIn !== false) {
            quota = await services.detection.fetchCodexQuota(binPath, provider, distro);
          }
        }
      }
      resultMap[provider.id] = {
        binPath,
        credentialPath: base.credentialPath,
        version,
        broken,
        discovered,
        signedIn,
        quota,
        quotaUpdatedAt: quota.length > 0 ? Date.now() : null,
        configFastMode: provider.id === "codex" ? wslCodexConfigFastMode : null
      };
      if (signedIn === false) forgetModels(wslRouteFor(distro, provider.id));
    }));
    const entry = { probedAt: Date.now(), home: wslHome, providers: resultMap };
    wslProbeCache.set(distro, entry);
    for (const provider of providers) {
      const info = resultMap[provider.id];
      if ((info?.discovered?.length ?? 0) > 0 || isWslConnected(distro, provider.id)) {
        try {
          ctx.emit("llm/models-updated", wslRouteFor(distro, provider.id));
        } catch {
        }
      }
    }
    return entry;
  }
  async function refreshWslProvider(distro, provider) {
    if (process.platform !== "win32") return null;
    if (!validWslDistro(distro)) await refreshWslDistros();
    if (!validWslDistro(distro)) return null;
    const existingEntry = wslProbeCache.get(distro);
    if (existingEntry === void 0) {
      const full = await probeWslDistro(distro);
      return full?.providers?.[provider.id] ?? null;
    }
    const bins = provider.bin.map((b) => JSON.stringify(b)).join(" ");
    const creds = (provider.credentialPaths ?? []).map((c) => JSON.stringify(c)).join(" ");
    const lines = [
      WSL_CLEAN_PATH_SH,
      'b=""',
      `for n in ${bins}; do p=$(command -v "$n" 2>/dev/null || true); if [ -n "$p" ]; then b="$p"; break; fi; done`,
      'c=""',
      `for rel in ${creds}; do if [ -e "$HOME/$rel" ]; then c="$HOME/$rel"; break; fi; done`,
      'printf "PROV=%s\\t%s\\n" "$b" "$c"'
    ];
    if (provider.id === "codex") {
      lines.push(
        'if [ -f "$HOME/.codex/models_cache.json" ]; then',
        '  _cm=""',
        "  if command -v python3 >/dev/null 2>&1; then",
        `    _cm=$(python3 -c 'import json,os; d=json.load(open(os.path.expanduser("~/.codex/models_cache.json"))); print(json.dumps([{"id":m["slug"],"name":m.get("display_name") or m["slug"],"reasoningEfforts":[x.get("effort") for x in (m.get("supported_reasoning_levels") or []) if isinstance(x,dict) and x.get("effort")],"contextWindow":m.get("context_window"),"service_tiers":m.get("service_tiers"),"additional_speed_tiers":m.get("additional_speed_tiers")} for m in d.get("models",[]) if isinstance(m,dict) and m.get("slug") and m.get("visibility")!="hide"]))' 2>/dev/null || true)`,
        "  elif command -v node >/dev/null 2>&1; then",
        `    _cm=$(node -e 'const fs=require("fs"),os=require("os"); const d=JSON.parse(fs.readFileSync(os.homedir()+"/.codex/models_cache.json","utf8")); console.log(JSON.stringify((d.models||[]).filter(m=>m&&m.slug&&m.visibility!=="hide").map(m=>({id:m.slug,name:m.display_name||m.slug,reasoningEfforts:(m.supported_reasoning_levels||[]).map(x=>x&&x.effort).filter(Boolean),contextWindow:m.context_window,service_tiers:m.service_tiers,additional_speed_tiers:m.additional_speed_tiers}))))' 2>/dev/null || true)`,
        "  fi",
        '  [ -n "$_cm" ] && printf "CODEX_MODELS=%s\\n" "$_cm"',
        "fi",
        'if [ -f "$HOME/.codex/config.toml" ]; then',
        `  _cst=$(awk '/^[[:space:]]*\\[/{exit} /^[[:space:]]*service_tier[[:space:]]*=/{sub(/^[^=]*=[[:space:]]*/,""); sub(/[[:space:]]*(#.*)?$/,""); gsub(/["\\047[:space:]]/,""); print; exit}' "$HOME/.codex/config.toml" 2>/dev/null || true)`,
        '  [ -n "$_cst" ] && printf "CODEX_SERVICE_TIER=%s\\n" "$_cst"',
        "fi"
      );
    }
    const batch = await runWslCapture(["-d", distro, "--", "sh", "-s"], 12e3, lines.join("\n"));
    if (!batch.ok) return existingEntry.providers?.[provider.id] ?? null;
    let binPath = null;
    let credentialPath = null;
    let wslCodexModels = [];
    let wslCodexConfigFastMode = existingEntry.providers?.[provider.id]?.configFastMode ?? null;
    for (const line of batch.out.split("\n")) {
      if (line.startsWith("PROV=")) {
        const parts = line.slice(5).split("	");
        binPath = parts[0] ? parts[0].trim() : null;
        credentialPath = parts[1] ? parts[1].trim() : null;
      } else if (line.startsWith("CODEX_MODELS=")) {
        wslCodexModels = parseCodexModelsCache(line.slice(13).trim());
      } else if (line.startsWith("CODEX_SERVICE_TIER=")) {
        wslCodexConfigFastMode = parseCodexServiceTierValue(line.slice(19).trim());
      }
    }
    let version = existingEntry.providers?.[provider.id]?.version ?? null;
    let broken = false;
    let discovered = [];
    let signedIn = null;
    let quota = [];
    if (binPath !== null) {
      if (version === null) {
        const verRun = await runWslCapture(["-d", distro, "--", binPath, "--version"], 8e3);
        const verCombined = cleanOutput(`${verRun.out}
${verRun.err}`);
        if (!verRun.ok && BROKEN_STUB_RE.test(verCombined)) {
          broken = true;
          binPath = null;
        } else {
          version = parseVersionLine(verRun.out || verRun.err);
        }
      }
      if (!broken && binPath !== null) {
        let probeRun = null;
        if (provider.probeArgs !== void 0) {
          probeRun = await runWslCapture(["-d", distro, "--", binPath, ...provider.probeArgs], 2e4);
          signedIn = parseSignInProbe(probeRun);
        }
        if (signedIn !== false) {
          let discoverRun = null;
          if (provider.discoverArgs !== void 0) {
            discoverRun = await runWslCapture(["-d", distro, "--", binPath, ...provider.discoverArgs], 15e3);
            if (discoverRun.ok) discovered = parseModelList(discoverRun.out);
          }
          if (provider.probeArgs === void 0 && discoverRun !== null) {
            const discoverText = cleanOutput(`${discoverRun.out}
${discoverRun.err}`);
            if (!discoverRun.ok && /not (?:signed|logged) in|sign in|log ?in|unauthorized|api[_ ]key|authenticate|no account/i.test(discoverText)) {
              signedIn = false;
            } else if (discoverRun.ok && discovered.length > 0) {
              signedIn = true;
            }
          }
          if (discovered.length === 0 && provider.id === "codex" && wslCodexModels.length > 0) {
            discovered = wslCodexModels;
          }
          if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
            const usageRun = probeRun !== null && sameArgs(provider.probeArgs, provider.quotaArgs) ? probeRun : await runWslCapture(["-d", distro, "--", binPath, ...provider.quotaArgs], 2e4);
            if (usageRun.ok) quota = parseQuota(usageRun.out);
          } else if (provider.quotaSource === "codex-app-server" && signedIn !== false) {
            quota = await services.detection.fetchCodexQuota(binPath, provider, distro);
          }
        }
      }
    }
    const updated = {
      binPath,
      credentialPath,
      version,
      broken,
      discovered,
      signedIn,
      quota,
      quotaUpdatedAt: quota.length > 0 ? Date.now() : null,
      configFastMode: provider.id === "codex" ? wslCodexConfigFastMode : null
    };
    existingEntry.providers = { ...existingEntry.providers ?? {}, [provider.id]: updated };
    existingEntry.probedAt = Date.now();
    if (signedIn === false) forgetModels(wslRouteFor(distro, provider.id));
    if (discovered.length > 0 || signedIn === true || isWslConnected(distro, provider.id)) {
      try {
        ctx.emit("llm/models-updated", wslRouteFor(distro, provider.id));
      } catch {
      }
    }
    return updated;
  }
  function interactiveEnv(provider) {
    const env = { ...process.env };
    delete env.CI;
    if (discoveredPathDirs.length > 0) {
      const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "PATH";
      const current = String(env[pathKey] ?? "").split(delimiter3).filter((entry) => entry.trim() !== "");
      const seen = new Set(current.map((entry) => process.platform === "win32" ? entry.toLowerCase() : entry));
      const merged = [...current];
      for (const dir of discoveredPathDirs) {
        const key = process.platform === "win32" ? dir.toLowerCase() : dir;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(dir);
        }
      }
      env[pathKey] = merged.join(delimiter3);
    }
    for (const [key, value] of Object.entries(provider?.env ?? {})) {
      if (typeof value === "string") env[key] = value;
    }
    return env;
  }
  function sweepOldLoginScripts(dir) {
    try {
      const cutoff = Date.now() - 60 * 6e4;
      for (const entry of readdirSync3(dir)) {
        const full = join11(dir, entry);
        try {
          if (statSync3(full).mtimeMs < cutoff) rmSync2(full, { force: true });
        } catch {
        }
      }
    } catch {
    }
  }
  function buildLinuxLoginShellCommand(binPath, loginArgs) {
    const binDir = posixDirname(binPath);
    const cmdParts = [shSingleQuote(binPath), ...(loginArgs ?? []).map(shSingleQuote)].join(" ");
    return [
      "unset CI",
      `export PATH=${shSingleQuote(binDir)}:"$HOME/.local/bin:$HOME/.npm-global/bin:$HOME/.local/share/pnpm:$HOME/.pnpm-global/bin:$HOME/.bun/bin:$HOME/.volta/bin:$HOME/.cargo/bin:$HOME/.grok/bin:$HOME/.gemini/bin:$HOME/.claude/local:$HOME/.claude/bin:$HOME/bin:$PATH"`,
      `exec ${cmdParts}`
    ].join("; ");
  }
  async function launchLoginTerminal({ provider, binPath, distro, displayCommand }) {
    const loginArgs = Array.isArray(provider.loginArgs) ? provider.loginArgs : [];
    const label = distro !== null ? `${provider.name} (WSL: ${distro})` : provider.name;
    const loginDir = join11(tmpdir2(), "dsh-cli-bridge", "login");
    mkdirSync3(loginDir, { recursive: true });
    sweepOldLoginScripts(loginDir);
    const stamp = `${provider.id}-${Date.now()}-${randomBytes3(3).toString("hex")}`;
    if (process.platform === "win32") {
      const scriptPath2 = join11(loginDir, `login-${stamp}.ps1`);
      const psArgs = loginArgs.map(psSingleQuote).join(", ");
      const invokeLines = distro !== null ? [
        `$env:WSL_UTF8 = '1'`,
        `$linuxCmd = ${psSingleQuote(buildLinuxLoginShellCommand(binPath, loginArgs))}`,
        `& wsl.exe -d ${psSingleQuote(distro)} -- sh -c $linuxCmd`
      ] : [
        `$bin = ${psSingleQuote(binPath)}`,
        `$argsList = @(${psArgs})`,
        "& $bin @argsList"
      ];
      const psScript = [
        "[Console]::InputEncoding = [System.Text.Encoding]::UTF8",
        "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8",
        "Remove-Item Env:CI -ErrorAction SilentlyContinue",
        `$Host.UI.RawUI.WindowTitle = ${psSingleQuote(`Sign in \xB7 ${label}`)}`,
        "try {",
        '  Write-Host ""',
        `  Write-Host ${psSingleQuote(`DeepSeek Harness \xB7 CLI Bridge`)} -ForegroundColor Cyan`,
        `  Write-Host ${psSingleQuote(`Sign in to ${label}`)} -ForegroundColor White`,
        `  Write-Host ${psSingleQuote(`Command: ${displayCommand}`)} -ForegroundColor DarkGray`,
        `  Write-Host 'Complete sign-in below. DeepSeek Harness will detect it automatically.' -ForegroundColor DarkGray`,
        '  Write-Host ""',
        ...invokeLines.map((line) => `  ${line}`),
        "  $exitCode = $LASTEXITCODE",
        '  Write-Host ""',
        "  if ($null -eq $exitCode -or $exitCode -eq 0) {",
        '    Write-Host "Sign-in finished. You can return to DeepSeek Harness." -ForegroundColor Green',
        "    Start-Sleep -Seconds 2",
        "  } else {",
        '    Write-Host "Sign-in command exited with code $exitCode. Review the output above, then press Enter to close." -ForegroundColor Yellow',
        '    Read-Host "Press Enter to close" | Out-Null',
        "  }",
        "} finally {",
        "  Remove-Item -LiteralPath $MyInvocation.MyCommand.Path -Force -ErrorAction SilentlyContinue",
        "}"
      ].join("\r\n");
      writeFileSync3(scriptPath2, `\uFEFF${psScript}`, "utf8");
      const launchCmd = `$argStr = '-NoLogo -NoProfile -ExecutionPolicy Bypass -File "' + ${psSingleQuote(scriptPath2)} + '"'; Start-Process -FilePath 'powershell.exe' -ArgumentList $argStr -WindowStyle Normal`;
      const launch = await new Promise((resolveWait) => {
        let err = "";
        let child;
        try {
          child = spawn4(
            "powershell.exe",
            ["-NoLogo", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", launchCmd],
            { stdio: ["ignore", "ignore", "pipe"], windowsHide: true, env: interactiveEnv(provider) }
          );
        } catch (error) {
          resolveWait({ ok: false, err: error instanceof Error ? error.message : String(error) });
          return;
        }
        const timer = setTimeout(() => {
          try {
            child.kill();
          } catch {
          }
          resolveWait({ ok: false, err: "Timed out launching terminal." });
        }, 1e4);
        if (typeof timer.unref === "function") timer.unref();
        child.stderr.setEncoding("utf8");
        child.stderr.on("data", (chunk) => {
          err = (err + chunk).slice(-4e3);
        });
        child.on("error", (error) => {
          clearTimeout(timer);
          resolveWait({ ok: false, err: error.message });
        });
        child.on("close", (code) => {
          clearTimeout(timer);
          resolveWait({ ok: code === 0, err });
        });
      });
      if (launch.ok) return { status: "launched", terminal: "powershell" };
      try {
        rmSync2(scriptPath2, { force: true });
      } catch {
      }
      return { status: "failed", error: conciseError(launch.err, "Failed to open PowerShell terminal.") };
    }
    if (process.platform === "linux" && CURRENT_WSL_DISTRO !== null) {
      const winPs = "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe";
      const exactDistro = process.env.DSH_WORKBENCH_WSL_DISTRO?.trim() || process.env.WSL_DISTRO_NAME?.trim() || null;
      if (isFile(winPs) && exactDistro !== null) {
        const linuxCmd = buildLinuxLoginShellCommand(binPath, loginArgs);
        const psInner = [
          "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8",
          `$Host.UI.RawUI.WindowTitle = ${psSingleQuote(`Sign in \xB7 ${label}`)}`,
          `$env:WSL_UTF8 = '1'`,
          `& wsl.exe -d ${psSingleQuote(exactDistro)} -- sh -c ${psSingleQuote(linuxCmd)}`,
          'if ($LASTEXITCODE -ne 0) { Read-Host "Press Enter to close" | Out-Null }'
        ].join("; ");
        const encoded = Buffer.from(psInner, "utf16le").toString("base64");
        const launchCmd = `Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoLogo -NoProfile -EncodedCommand ${encoded}' -WindowStyle Normal`;
        const launch = await services.detection.runCapture(winPs, ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", launchCmd], 1e4, provider);
        if (launch.ok) return { status: "launched", terminal: "powershell" };
      }
    }
    const scriptPath = join11(loginDir, `login-${stamp}.sh`);
    const shCmd = [shSingleQuote(binPath), ...loginArgs.map(shSingleQuote)].join(" ");
    const binDir = dirname2(binPath);
    const shScript = [
      "#!/usr/bin/env sh",
      `trap 'rm -f "$0"' EXIT`,
      "unset CI",
      `export PATH=${shSingleQuote(binDir)}:"$PATH"`,
      'printf "\\nDeepSeek Harness \xB7 CLI Bridge\\n"',
      `printf "Sign in to %s\\n" ${shSingleQuote(label)}`,
      `printf "Command: %s\\n\\n" ${shSingleQuote(displayCommand)}`,
      shCmd,
      "_code=$?",
      'printf "\\n"',
      'if [ "$_code" -eq 0 ]; then',
      '  printf "Sign-in finished. You can return to DeepSeek Harness.\\n"',
      "  sleep 2",
      "else",
      '  printf "Sign-in exited with code %s. Press Enter to close...\\n" "$_code"',
      "  read -r _dummy",
      "fi"
    ].join("\n");
    writeFileSync3(scriptPath, shScript, "utf8");
    try {
      chmodSync(scriptPath, 448);
    } catch {
    }
    if (process.platform === "darwin") {
      const osa = await services.detection.runCapture("osascript", [
        "-e",
        `tell application "Terminal" to do script ${JSON.stringify(shSingleQuote(scriptPath))}`,
        "-e",
        'tell application "Terminal" to activate'
      ], 1e4, provider);
      if (osa.ok) return { status: "launched", terminal: "terminal" };
      try {
        rmSync2(scriptPath, { force: true });
      } catch {
      }
      return { status: "manual" };
    }
    if (process.env.DISPLAY || process.env.WAYLAND_DISPLAY) {
      const candidates = [
        { bin: "x-terminal-emulator", args: ["-e", scriptPath] },
        { bin: "gnome-terminal", args: ["--", scriptPath] },
        { bin: "konsole", args: ["-e", scriptPath] },
        { bin: "xfce4-terminal", args: ["-e", scriptPath] },
        { bin: "alacritty", args: ["-e", scriptPath] },
        { bin: "kitty", args: [scriptPath] },
        { bin: "xterm", args: ["-e", scriptPath] }
      ];
      for (const cand of candidates) {
        const found = whichSync([cand.bin], pathDirs());
        if (found === void 0) continue;
        try {
          const child = spawn4(found, cand.args, { detached: true, stdio: "ignore", env: interactiveEnv(provider) });
          child.unref();
          return { status: "launched", terminal: cand.bin };
        } catch {
        }
      }
    }
    try {
      rmSync2(scriptPath, { force: true });
    } catch {
    }
    return { status: "manual" };
  }
  async function loginProvider(route) {
    const provider = byRoute.get(route);
    if (provider === void 0) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` };
    if (inFlightActions.has(provider.id)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} is already busy.` };
    }
    inFlightActions.set(provider.id, "login");
    try {
      let detected = quickDetect(provider);
      if (detected.binPath === null) {
        await services.detection.refreshSystemPath();
        detected = quickDetect(provider);
      }
      const command = displayLoginCommand(provider, null);
      if (detected.binPath === null) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: "login", status: "not-installed", command },
          state: services.controller.fullStateSnapshot()
        };
      }
      const launch = await launchLoginTerminal({
        provider,
        binPath: detected.binPath,
        distro: null,
        displayCommand: command
      });
      return {
        httpStatus: 200,
        ok: true,
        result: {
          action: "login",
          status: launch.status,
          command,
          terminal: launch.terminal ?? null,
          error: launch.error ?? null
        },
        state: services.controller.fullStateSnapshot()
      };
    } finally {
      inFlightActions.delete(provider.id);
    }
  }
  async function loginWslProvider(distro, route) {
    const target = resolveRoute(route);
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route);
    if (provider === void 0) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` };
    if (!validWslDistro(distro)) return { httpStatus: 400, ok: false, error: `Unknown WSL distro "${String(distro)}".` };
    const lockKey = `wsl:${distro}:${provider.id}`;
    if (inFlightActions.has(lockKey)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} in ${distro} is already busy.` };
    }
    inFlightActions.set(lockKey, "login");
    try {
      let cached = wslProbeCache.get(distro);
      if (cached === void 0) cached = await probeWslDistro(distro);
      const info = cached?.providers?.[provider.id];
      const command = displayLoginCommand(provider, distro);
      if (!info?.binPath || info.broken) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: "login", status: "not-installed", command },
          state: services.controller.fullStateSnapshot()
        };
      }
      const launch = await launchLoginTerminal({
        provider,
        binPath: info.binPath,
        distro,
        displayCommand: command
      });
      return {
        httpStatus: 200,
        ok: true,
        result: {
          action: "login",
          status: launch.status,
          command,
          terminal: launch.terminal ?? null,
          error: launch.error ?? null
        },
        state: services.controller.fullStateSnapshot()
      };
    } finally {
      inFlightActions.delete(lockKey);
    }
  }
  async function checkLoginProvider(route, distro) {
    const target = resolveRoute(route);
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route);
    if (provider === void 0) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` };
    if (distro !== null) {
      if (!validWslDistro(distro)) return { httpStatus: 400, ok: false, error: `Unknown WSL distro "${String(distro)}".` };
      await refreshWslProvider(distro, provider);
      const full2 = services.controller.fullStateSnapshot();
      const item2 = (full2.wslProviders?.[distro] ?? []).find((p) => p.id === provider.id);
      return {
        httpStatus: 200,
        ok: true,
        signedIn: item2?.status === "ready" || item2?.signedIn === true,
        status: item2?.status ?? "missing",
        state: full2
      };
    }
    await services.detection.refreshProvider(provider);
    const full = services.controller.fullStateSnapshot();
    const item = full.providers.find((p) => p.id === provider.id);
    return {
      httpStatus: 200,
      ok: true,
      signedIn: item?.status === "ready" || item?.signedIn === true,
      status: item?.status ?? "missing",
      state: full
    };
  }
  async function installWslProvider(distro, route) {
    const target = resolveRoute(route);
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route);
    if (provider === void 0) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` };
    if (!validWslDistro(distro)) return { httpStatus: 400, ok: false, error: `Unknown WSL distro "${String(distro)}".` };
    const lockKey = `wsl:${distro}:${provider.id}`;
    if (inFlightActions.has(lockKey)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} in ${distro} is already busy.` };
    }
    inFlightActions.set(lockKey, "install");
    try {
      const cmd = provider.installUnix ?? provider.install;
      if (!cmd) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: "install", status: "failed", error: `No Linux install command configured for ${provider.name}.` },
          state: services.controller.fullStateSnapshot()
        };
      }
      const run = await runWslCapture(["-d", distro, "--", "bash", "-s"], INSTALL_TIMEOUT_MS, `${WSL_CLEAN_PATH_SH}
${cmd}`);
      const combined = cleanOutput(`${run.out}
${run.err}`);
      if (!run.ok) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: "install", status: "failed", error: conciseError(combined, `Failed to install ${provider.name} in ${distro}.`) },
          state: services.controller.fullStateSnapshot()
        };
      }
      const refreshed = await probeWslDistro(distro);
      const info = refreshed?.providers?.[provider.id];
      return {
        httpStatus: 200,
        ok: true,
        result: {
          action: "install",
          status: info?.binPath ? "installed" : "installed-restart-needed",
          afterVersion: info?.version ?? null,
          loginHint: displayLoginCommand(provider, distro)
        },
        state: services.controller.fullStateSnapshot()
      };
    } finally {
      inFlightActions.delete(lockKey);
    }
  }
  async function updateWslProvider(distro, route) {
    const target = resolveRoute(route);
    const provider = target?.provider ?? providers.find((p) => p.route === route || p.id === route);
    if (provider === void 0) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` };
    if (!validWslDistro(distro)) return { httpStatus: 400, ok: false, error: `Unknown WSL distro "${String(distro)}".` };
    const lockKey = `wsl:${distro}:${provider.id}`;
    if (inFlightActions.has(lockKey)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} in ${distro} is already busy.` };
    }
    inFlightActions.set(lockKey, "update");
    try {
      const before = (await probeWslDistro(distro))?.providers?.[provider.id];
      if (!before?.binPath) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: "update", status: "not-installed", beforeVersion: null, afterVersion: null },
          state: services.controller.fullStateSnapshot()
        };
      }
      const updateCmd = provider.updateUnix ?? provider.installUnix ?? null;
      let run;
      let combined = "";
      if (Array.isArray(provider.updateArgs) && provider.updateArgs.length > 0 && !provider.customUpdate) {
        run = await runWslCapture(["-d", distro, "--", before.binPath, ...provider.updateArgs], INSTALL_TIMEOUT_MS);
        combined = cleanOutput(`${run.out}
${run.err}`);
        if (!run.ok && UNKNOWN_UPDATE_CMD_RE.test(combined) && updateCmd !== null) {
          run = await runWslCapture(["-d", distro, "--", "bash", "-s"], INSTALL_TIMEOUT_MS, `${WSL_CLEAN_PATH_SH}
${updateCmd}`);
          combined = cleanOutput(`${run.out}
${run.err}`);
        }
      } else if (updateCmd !== null) {
        run = await runWslCapture(["-d", distro, "--", "bash", "-s"], INSTALL_TIMEOUT_MS, `${WSL_CLEAN_PATH_SH}
${updateCmd}`);
        combined = cleanOutput(`${run.out}
${run.err}`);
      } else {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: "update", status: "failed", beforeVersion: before.version, error: `No update command configured for ${provider.name}.` },
          state: services.controller.fullStateSnapshot()
        };
      }
      if (!run.ok) {
        return {
          httpStatus: 200,
          ok: true,
          result: { action: "update", status: "failed", beforeVersion: before.version, error: conciseError(combined, `Failed to update ${provider.name} in ${distro}.`) },
          state: services.controller.fullStateSnapshot()
        };
      }
      const after = (await probeWslDistro(distro))?.providers?.[provider.id];
      const status = classifyUpdateOutcome({ beforeVersion: before.version, afterVersion: after?.version ?? null, output: combined });
      return {
        httpStatus: 200,
        ok: true,
        result: { action: "update", status, beforeVersion: before.version, afterVersion: after?.version ?? null, latestVersion: null },
        state: services.controller.fullStateSnapshot()
      };
    } finally {
      inFlightActions.delete(lockKey);
    }
  }
  return {
    runWslCapture,
    refreshWslDistros,
    validWslDistro,
    syncWslRemoteState,
    probeWslDistro,
    refreshWslProvider,
    loginProvider,
    loginWslProvider,
    checkLoginProvider,
    installWslProvider,
    updateWslProvider
  };
}

// plugins/cli-bridge/src/host/index.js
var inject = ["llm"];
function apply(ctx2, config) {
  const rt = createRuntimeContext(ctx2, config);
  const stream = createStreamService(rt);
  const detection = createDetectionService(rt);
  const wslEnv = createWslEnvService(rt);
  const skills = createSkillsService(rt);
  const controller = createStateController(rt);
  rt.services.stream = stream;
  rt.services.detection = detection;
  rt.services.wslEnv = wslEnv;
  rt.services.skills = skills;
  rt.services.controller = controller;
  registerHttpRoute(rt);
  ctx2.effect(() => {
    void detection.refreshVersions().catch(() => {
    });
    if (process.platform === "win32") {
      void (async () => {
        const distros = await wslEnv.refreshWslDistros();
        for (const item of distros) {
          if (item.running || rt.state.wslConnected?.[item.name] !== void 0) {
            await wslEnv.probeWslDistro(item.name).catch(() => {
            });
          }
        }
        controller.announceModels();
        skills.invalidateSkillCatalog();
      })().catch(() => {
      });
    }
    return () => {
      rt.sessionStore.clear();
      rt.probeCache.clear();
      rt.wslProbeCache.clear();
    };
  }, "dsh-workbench: warmup");
}
var __internals = {
  BUILTIN,
  buildProviders,
  hashText,
  hashMessages,
  extractAssistantPlainText,
  extractCliActionLine,
  blocksToText,
  trimTranscriptEntries,
  buildPrompt,
  buildDeltaPrompt,
  createAcpSession,
  createAcpSessionPool,
  createSessionContinuityStore
};
export {
  __internals,
  apply,
  inject
};
