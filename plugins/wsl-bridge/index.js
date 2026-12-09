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
import { join as join2 } from "node:path";

// plugins/wsl-bridge/src/host/state.js
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
var ROUTE_PATH = "/plugin/dsh-workbench/wsl-bridge";
var DSH_HOME = process.env.DSH_HOME ?? join(homedir(), ".dsh");
var STATE_FILE = join(DSH_HOME, "dsh-workbench", "wsl-bridge.json");
var PLUGIN_DIR = dirname(fileURLToPath(import.meta.url));
var PLUGINS_ROOT = resolve(PLUGIN_DIR, "..");
var CLI_BRIDGE_DIR = join(PLUGINS_ROOT, "cli-bridge");
var DEFAULT_HIDDEN_DISTROS = DEFAULT_HIDDEN_WSL_DISTROS;
var DEFAULT_PORT_BASE = 17820;
var DEFAULT_NODE_VERSION = "24.23.0";
var DEFAULT_DSH_VERSION = "0.2.2-rc.5";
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
    autoOpenHostOnAdd: false,
    dshVersion: typeof cfg?.dshVersion === "string" && cfg.dshVersion.trim() !== "" ? cfg.dshVersion.trim() : DEFAULT_DSH_VERSION,
    nodeVersion: typeof cfg?.nodeVersion === "string" && cfg.nodeVersion.trim() !== "" ? cfg.nodeVersion.trim() : DEFAULT_NODE_VERSION,
    portByDistro: {},
    workspaces: {}
    // uncPathLower -> { distro, linuxPath, uncPath }
  };
}
function readState(cfg) {
  const base = defaultState(cfg);
  const raw = readJson(STATE_FILE);
  if (raw === null || typeof raw !== "object") return base;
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
    autoOpenHostOnAdd: typeof raw.autoOpenHostOnAdd === "boolean" ? raw.autoOpenHostOnAdd : base.autoOpenHostOnAdd,
    dshVersion: typeof raw.dshVersion === "string" && raw.dshVersion.trim() !== "" ? raw.dshVersion.trim() : base.dshVersion,
    nodeVersion: typeof raw.nodeVersion === "string" && raw.nodeVersion.trim() !== "" ? raw.nodeVersion.trim() : base.nodeVersion,
    portByDistro: raw.portByDistro !== null && typeof raw.portByDistro === "object" ? { ...raw.portByDistro } : {},
    workspaces: raw.workspaces !== null && typeof raw.workspaces === "object" ? { ...raw.workspaces } : {}
  };
}
function writeState(state) {
  try {
    mkdirSync(dirname(STATE_FILE), { recursive: true });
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
function createHostManager({ cfg, state, isWindowsController, isGuest, guestDistro }) {
  let cachedDistros = [];
  const probeByDistro = /* @__PURE__ */ new Map();
  const hostsByDistro = /* @__PURE__ */ new Map();
  const setupInFlight = /* @__PURE__ */ new Map();
  function getOrCreateHostEntry(distro) {
    let entry = hostsByDistro.get(distro);
    if (entry === void 0) {
      entry = {
        status: "stopped",
        // 'stopped' | 'deploying' | 'starting' | 'running' | 'error'
        port: null,
        url: null,
        pid: null,
        token: null,
        child: null,
        startedAt: null,
        lastError: null,
        logs: []
      };
      hostsByDistro.set(distro, entry);
    }
    return entry;
  }
  function appendLog(distro, line) {
    const entry = getOrCreateHostEntry(distro);
    const clean = cleanOutput(line).replace(/\n+$/, "");
    if (clean === "") return;
    const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(11, 19);
    for (const part of clean.split("\n")) {
      entry.logs.push(`[${stamp}] ${part}`);
    }
    if (entry.logs.length > MAX_LOG_LINES) {
      entry.logs.splice(0, entry.logs.length - MAX_LOG_LINES);
    }
  }
  async function listDistros() {
    if (!isWindowsController) return [];
    const res = await runWsl(["-l", "-v"], { timeoutMs: 8e3 });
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
    const res = await runWsl(["-d", distro, "--", "sh", "-s"], { timeoutMs: 12e3, stdinText: script });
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
    await runWsl(["-d", distro, "--", "sh", "-c", script], {
      timeoutMs: 8e3,
      stdinText: JSON.stringify(guestCfg, null, 2)
    });
  }
  function runWslStep(distro, shScript, { timeoutMs = 10 * 6e4, envVars = {} } = {}) {
    return new Promise((resolveStep) => {
      const envPrefix = Object.entries(envVars).map(([k, v]) => `export ${k}=${JSON.stringify(String(v))}`).join("\n");
      const fullScript = `${envPrefix}
set -e
${LINUX_CLEAN_PATH_SH}
${shScript}`.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      let child;
      try {
        child = spawn2("wsl.exe", ["-d", distro, "--", "bash", "-s"], {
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
  async function setupDistro(distro, { syncPluginsOnly = false } = {}) {
    await assertValidDistro(distro);
    if (setupInFlight.has(distro)) return setupInFlight.get(distro);
    const host = getOrCreateHostEntry(distro);
    const prevStatus = host.status;
    if (!syncPluginsOnly) {
      host.status = "deploying";
      host.lastError = null;
      host.logs = [];
    }
    const job = (async () => {
      try {
        const wslPluginSrc = toWslMountPath(PLUGIN_DIR);
        const cliPluginSrc = existsSync(CLI_BRIDGE_DIR) ? toWslMountPath(CLI_BRIDGE_DIR) : null;
        const winCreds = join2(DSH_HOME, ".credentials.yaml");
        const wslCredsSrc = state.syncCredentials && existsSync(winCreds) ? toWslMountPath(winCreds) : null;
        if (!syncPluginsOnly) {
          appendLog(distro, `=== Deploying Linux DSH Host in WSL "${distro}" ===`);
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
          const dshVer = state.dshVersion || DEFAULT_DSH_VERSION;
          appendLog(distro, `Installing @deepseek-ai/dsh@${dshVer} into ~/.dsh-wsl/runtime ...`);
          const dshStep = await runWslStep(distro, `
mkdir -p "$HOME/.dsh-wsl/runtime"
cd "$HOME/.dsh-wsl/runtime"
if [ ! -f package.json ]; then
  printf '{"name":"dsh-wsl-runtime","private":true}\\n' > package.json
fi
npm install --no-audit --no-fund "@deepseek-ai/dsh@${dshVer}"
"$HOME/.dsh-wsl/runtime/node_modules/.bin/dsh" --version || true
`, { timeoutMs: 10 * 6e4 });
          if (!dshStep.ok) throw new Error(`@deepseek-ai/dsh install failed: ${dshStep.error}`);
        }
        if (wslPluginSrc !== null) {
          appendLog(distro, 'Syncing dsh-workbench plugins into WSL profile "web"...');
          const copyPlugin = (srcPath, name) => [
            `rm -rf "$HOME/.dsh-wsl/plugins/${name}" && mkdir -p "$HOME/.dsh-wsl/plugins/${name}"`,
            `for _item in package.json index.js client.js cordis.patch.yml icon.svg README.md locale docs; do [ -e ${JSON.stringify(srcPath)}/"$_item" ] && cp -R ${JSON.stringify(srcPath)}/"$_item" "$HOME/.dsh-wsl/plugins/${name}/"; done`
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
          host.status = prevStatus === "running" ? "running" : "stopped";
          appendLog(distro, "=== Deployment complete ===");
        }
        return { ok: true, probe: refreshed };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!syncPluginsOnly) {
          host.status = "error";
          host.lastError = message;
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
    const host = hostsByDistro.get(distro);
    if (host === void 0 || host.status !== "running" || !Number.isInteger(host.port) || host.token === null) {
      return { ok: false, skipped: true };
    }
    return postLoopbackJson(
      host.port,
      ROUTE_PATH,
      { action: "guest-create-workspace", path: linuxPath },
      { "x-dsh-workbench-wsl-token": host.token },
      1e4
    );
  }
  async function startHost(distro) {
    await assertValidDistro(distro);
    const host = getOrCreateHostEntry(distro);
    if (host.status === "running" && host.url !== null) {
      const alive = await probeHttp(`${host.url}/`);
      if (alive.ok) return { ok: true, host: serializeHost(distro) };
    }
    if (host.status === "starting" || host.status === "deploying") {
      return { ok: false, error: `WSL Host for "${distro}" is already ${host.status}.` };
    }
    let probe = await inspectDistro(distro);
    if (!probe.dshReady) {
      const deployed = await setupDistro(distro);
      if (!deployed.ok) return { ok: false, error: deployed.error ?? "Failed to deploy Linux DSH Host." };
      probe = deployed.probe;
    } else {
      await syncGuestConfig(distro).catch(() => {
      });
      if (probe.hasWslBridge || probe.hasCliBridge) {
        await setupDistro(distro, { syncPluginsOnly: true }).catch(() => {
        });
      }
    }
    const existingPref = state.portByDistro[distro];
    const usedPorts = new Set([...hostsByDistro.values()].map((item) => item.port).filter(Boolean));
    let desired = Number.isInteger(existingPref) ? existingPref : cfg.portBase ?? DEFAULT_PORT_BASE;
    while (usedPorts.has(desired)) desired += 1;
    const port = await findFreePort(desired);
    state.portByDistro[distro] = port;
    writeState(state);
    const token = randomBytes(16).toString("hex");
    const color = resolveColor(state, distro);
    host.status = "starting";
    host.port = port;
    host.url = `http://127.0.0.1:${port}`;
    host.token = token;
    host.lastError = null;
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
      child = spawn2("wsl.exe", ["-d", distro, "--", "bash", "-s"], {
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
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => appendLog(distro, chunk));
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => appendLog(distro, chunk));
    child.on("error", (error) => {
      if (host.child !== child) return;
      host.status = "error";
      host.lastError = error.message;
      host.child = null;
      host.pid = null;
      appendLog(distro, `Process error: ${error.message}`);
    });
    child.on("close", (code, signal) => {
      if (host.child !== child) return;
      const wasStarting = host.status === "starting";
      host.child = null;
      host.pid = null;
      if (host.status !== "stopped") {
        host.status = code === 0 ? "stopped" : "error";
        if (code !== 0) {
          host.lastError = `Linux DSH Host exited (${signal ?? `code ${code}`})`;
        } else if (wasStarting) {
          host.lastError = "Linux DSH Host exited before becoming ready";
        }
      }
      appendLog(distro, `Linux DSH Host exited (${signal ?? `code ${code}`})`);
    });
    const deadline = Date.now() + 45e3;
    while (Date.now() < deadline) {
      if (host.child !== child || host.status === "error" || host.status === "stopped") {
        return { ok: false, error: host.lastError ?? "Linux DSH Host exited during startup." };
      }
      const check = await probeHttp(`${host.url}/`, 1200);
      if (check.ok) {
        host.status = "running";
        appendLog(distro, `Linux DSH Host is ready at ${host.url}`);
        for (const ws of Object.values(state.workspaces)) {
          if (ws?.distro === distro && typeof ws.linuxPath === "string") {
            void registerRemoteWorkspace(distro, ws.linuxPath).catch(() => {
            });
          }
        }
        return { ok: true, host: serializeHost(distro) };
      }
      await new Promise((r) => setTimeout(r, 600));
    }
    host.status = "error";
    host.lastError = "Timed out waiting for Linux DSH Host to listen.";
    appendLog(distro, `ERROR: ${host.lastError}`);
    return { ok: false, error: host.lastError };
  }
  async function stopHost(distro) {
    const host = hostsByDistro.get(distro);
    if (host === void 0) return { ok: true, host: serializeHost(distro) };
    const child = host.child;
    const port = host.port;
    host.status = "stopped";
    host.child = null;
    host.pid = null;
    host.startedAt = null;
    if (child !== null) {
      try {
        child.kill();
      } catch {
      }
    }
    if (Number.isInteger(port)) {
      await runWsl(["-d", distro, "--", "sh", "-c", `fuser -k ${port}/tcp 2>/dev/null || pkill -f "dsh.*--port ${port}" 2>/dev/null || true`], { timeoutMs: 5e3 }).catch(() => {
      });
    }
    appendLog(distro, "Linux DSH Host stopped.");
    return { ok: true, host: serializeHost(distro) };
  }
  async function restartHost(distro) {
    await stopHost(distro);
    return startHost(distro);
  }
  function serializeHost(distro) {
    const entry = hostsByDistro.get(distro);
    if (entry === void 0) {
      return {
        status: "stopped",
        port: state.portByDistro[distro] ?? null,
        url: null,
        pid: null,
        startedAt: null,
        lastError: null,
        logs: []
      };
    }
    return {
      status: entry.status,
      port: entry.port,
      url: entry.status === "running" ? entry.url : null,
      pid: entry.pid,
      startedAt: entry.startedAt,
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
        distros: []
      };
    }
    const hiddenSet = new Set((state.hiddenDistros ?? []).map((item) => item.toLowerCase()));
    const distros = cachedDistros.map((item) => {
      const probe = probeByDistro.get(item.name) ?? null;
      return {
        ...item,
        hidden: hiddenSet.has(item.name.toLowerCase()),
        color: resolveColor(state, item.name),
        defaultColor: defaultColorForDistro(item.name),
        probe,
        host: serializeHost(item.name)
      };
    });
    return {
      mode: isWindowsController ? "controller" : "unsupported",
      platform: process.platform,
      guestDistro: null,
      cliBridgeAvailable: existsSync(CLI_BRIDGE_DIR),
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
        autoOpenHostOnAdd: state.autoOpenHostOnAdd,
        dshVersion: state.dshVersion,
        nodeVersion: state.nodeVersion
      },
      distros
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
    if (typeof patch.syncCliBridge === "boolean") state.syncCliBridge = patch.syncCliBridge;
    if (typeof patch.syncCredentials === "boolean") state.syncCredentials = patch.syncCredentials;
    if (typeof patch.autoOpenHostOnAdd === "boolean") state.autoOpenHostOnAdd = patch.autoOpenHostOnAdd;
    if (typeof patch.dshVersion === "string" && patch.dshVersion.trim() !== "") state.dshVersion = patch.dshVersion.trim();
    if (typeof patch.nodeVersion === "string" && patch.nodeVersion.trim() !== "") state.nodeVersion = patch.nodeVersion.trim();
    if (Array.isArray(patch.hiddenDistros)) {
      state.hiddenDistros = patch.hiddenDistros.map((d) => String(d).trim()).filter(Boolean);
    }
    writeState(state);
    if (isWindowsController) {
      for (const [distro, host] of hostsByDistro.entries()) {
        if (host.status === "running") void syncGuestConfig(distro).catch(() => {
        });
      }
    }
  }
  return {
    getCachedDistros: () => cachedDistros,
    hostsByDistro,
    listDistros,
    assertValidDistro,
    inspectDistro,
    syncGuestConfig,
    setupDistro,
    startHost,
    stopHost,
    restartHost,
    registerRemoteWorkspace,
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

// plugins/wsl-bridge/src/host/http.js
function registerHttpRoute(ctx, {
  nonce,
  guestToken,
  isGuest,
  isWindowsController,
  guestDistro,
  state,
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
            const raw = await readBody(req, 128e3);
            let payload;
            try {
              payload = raw === "" ? {} : JSON.parse(raw);
            } catch {
              jsonResponse(res, 400, { ok: false, error: "invalid JSON body" });
              return;
            }
            const action = payload?.action;
            if (action === "guest-create-workspace" && isGuest) {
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
              const created = await registry.create({ path: targetPath });
              jsonResponse(res, 200, { ok: true, workspace: { workspaceId: created?.id ?? created?.workspaceId, path: created?.path ?? targetPath } });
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
                const hiddenSet = new Set(state.hiddenDistros.map((h) => h.toLowerCase()));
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
            if (action === "prepare-workspace") {
              const distro = payload?.distro;
              const linuxPath = typeof payload?.linuxPath === "string" && payload.linuxPath.trim() !== "" ? payload.linuxPath.trim() : "/";
              await linuxFs.wakeDistro(distro);
              const uncPath = toWslUncPath(distro, linuxPath);
              state.lastDistro = distro;
              state.lastPickerTab = "wsl";
              state.lastPathByDistro[distro] = linuxPath;
              state.workspaces[uncPath.toLowerCase()] = { distro, linuxPath, uncPath };
              writeState(state);
              let remoteSynced = false;
              const host = hostManager.hostsByDistro.get(distro);
              if (host?.status === "running") {
                const synced = await hostManager.registerRemoteWorkspace(distro, linuxPath);
                remoteSynced = synced.ok === true;
              }
              jsonResponse(res, 200, { ok: true, nonce, uncPath, linuxPath, distro, remoteSynced, state: hostManager.snapshot() });
              return;
            }
            if (action === "setup-host") {
              const result = await hostManager.setupDistro(payload?.distro);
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
            if (action === "sync-workspace") {
              const result = await hostManager.registerRemoteWorkspace(payload?.distro, payload?.linuxPath);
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
}

// plugins/wsl-bridge/src/host/linux-fs.js
function createLinuxFs({ assertValidDistro, listDistros }) {
  async function wakeDistro(distro) {
    await assertValidDistro(distro);
    const res = await runWsl(["-d", distro, "--", "true"], { timeoutMs: 2e4 });
    if (!res.ok) throw new Error(res.err || `Failed to start WSL distro "${distro}".`);
    await listDistros();
    return true;
  }
  async function listLinuxDir(distro, rawPath, showHidden = false) {
    await assertValidDistro(distro);
    const targetArg = typeof rawPath === "string" && rawPath.trim() !== "" ? rawPath.trim() : "~";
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
            uncPath: toWslUncPath(distro, parsed.path)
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
      uncPath: toWslUncPath(distro, curPath)
    };
  }
  async function createLinuxDir(distro, parentPath, folderName) {
    await assertValidDistro(distro);
    const cleanName = String(folderName ?? "").trim();
    if (cleanName === "" || cleanName === "." || cleanName === ".." || /[/\\\0]/.test(cleanName)) {
      throw new Error("Invalid folder name.");
    }
    const base = typeof parentPath === "string" && parentPath.trim() !== "" ? parentPath.trim() : "~";
    const sh = 'base="$1"; name="$2"; [ "$base" = "~" ] && base="$HOME"; target="${base%/}/$name"; mkdir -p -- "$target" && cd "$target" && pwd -P';
    const res = await runWsl(["-d", distro, "--", "sh", "-s", "--", base, cleanName], { timeoutMs: 1e4, stdinText: sh });
    if (!res.ok) throw new Error(res.err || "Failed to create directory.");
    const createdPath = res.out.trim().split("\n").pop() ?? `${base.replace(/\/+$/, "")}/${cleanName}`;
    return { path: createdPath, uncPath: toWslUncPath(distro, createdPath) };
  }
  return { wakeDistro, listLinuxDir, createLinuxDir };
}

// plugins/wsl-bridge/src/host/routing.js
function registerWslWorkspaceRouting(ctx, { isWindowsController }) {
  ctx.effect(() => {
    if (!isWindowsController) return void 0;
    let patchedShell = null;
    let originalExecute = null;
    const attachShell = () => {
      const shell = ctx.get("shell");
      if (shell === void 0 || typeof shell.execute !== "function" || typeof shell.executeArgv !== "function") {
        if (patchedShell !== null && originalExecute !== null) {
          patchedShell.execute = originalExecute;
          patchedShell = null;
          originalExecute = null;
        }
        return;
      }
      if (patchedShell === shell) return;
      if (patchedShell !== null && originalExecute !== null) {
        patchedShell.execute = originalExecute;
      }
      patchedShell = shell;
      originalExecute = shell.execute;
      shell.execute = async function wslAwareExecute(spec) {
        const unc = parseWslUncPath(spec?.workdir);
        if (unc === null) {
          return originalExecute.call(this, spec);
        }
        const rawCmd = String(spec?.command ?? "").replace(/\r\n/g, "\n");
        const wslSpec = {
          ...spec,
          workdir: process.cwd(),
          env: { ...spec?.env ?? {}, WSL_UTF8: "1" }
        };
        const argv = [
          "wsl.exe",
          "-d",
          unc.distro,
          "--cd",
          unc.linuxPath,
          "--",
          "bash",
          "-lc",
          rawCmd
        ];
        const ex = await this.executeArgv(wslSpec, argv);
        const mode = spec?.sandboxPolicy?.mode ?? "danger-full-access";
        if (typeof ex?.result === "function") {
          const baseResult = ex.result.bind(ex);
          let decorated;
          ex.result = () => {
            decorated ??= baseResult().then((result) => ({
              ...result,
              sandbox: result?.sandbox ?? { mode, denied: false }
            }));
            return decorated;
          };
        }
        return ex;
      };
    };
    attachShell();
    const off = ctx.on("internal/service", (name) => {
      if (name === "shell") attachShell();
    });
    return () => {
      off();
      if (patchedShell !== null && originalExecute !== null) {
        try {
          patchedShell.execute = originalExecute;
        } catch {
        }
      }
      patchedShell = null;
      originalExecute = null;
    };
  }, "dsh-workbench-wsl-bridge: shell routing");
  ctx.effect(() => {
    if (!isWindowsController) return void 0;
    let patchedSubprocess = null;
    let originalSpawnTerminal = null;
    const attachSubprocess = () => {
      const subprocess = ctx.get("subprocess");
      if (subprocess === void 0 || typeof subprocess.spawnTerminal !== "function") {
        if (patchedSubprocess !== null && originalSpawnTerminal !== null) {
          patchedSubprocess.spawnTerminal = originalSpawnTerminal;
          patchedSubprocess = null;
          originalSpawnTerminal = null;
        }
        return;
      }
      if (patchedSubprocess === subprocess) return;
      if (patchedSubprocess !== null && originalSpawnTerminal !== null) {
        patchedSubprocess.spawnTerminal = originalSpawnTerminal;
      }
      patchedSubprocess = subprocess;
      originalSpawnTerminal = subprocess.spawnTerminal;
      subprocess.spawnTerminal = function wslAwareSpawnTerminal(spec) {
        const unc = parseWslUncPath(spec?.cwd);
        if (unc === null) {
          return originalSpawnTerminal.call(this, spec);
        }
        return originalSpawnTerminal.call(this, {
          ...spec,
          argv: ["wsl.exe", "-d", unc.distro, "--cd", unc.linuxPath],
          cwd: process.cwd(),
          env: { ...spec?.env ?? {}, WSL_UTF8: "1" }
        });
      };
    };
    attachSubprocess();
    const off = ctx.on("internal/service", (name) => {
      if (name === "subprocess") attachSubprocess();
    });
    return () => {
      off();
      if (patchedSubprocess !== null && originalSpawnTerminal !== null) {
        try {
          patchedSubprocess.spawnTerminal = originalSpawnTerminal;
        } catch {
        }
      }
      patchedSubprocess = null;
      originalSpawnTerminal = null;
    };
  }, "dsh-workbench-wsl-bridge: terminal routing");
  ctx.effect(() => {
    if (!isWindowsController) return void 0;
    let disposeContext = null;
    const attachSystemPrompt = () => {
      const systemPrompt = ctx.get("systemPrompt");
      if (systemPrompt === void 0 || typeof systemPrompt.context !== "function") {
        if (disposeContext !== null) {
          try {
            disposeContext();
          } catch {
          }
          disposeContext = null;
        }
        return;
      }
      if (disposeContext !== null) return;
      try {
        disposeContext = systemPrompt.context({
          name: "dsh-workbench:wsl-workspace",
          order: 105,
          required: true,
          interpolate: false,
          text: (promptCtx) => {
            try {
              const session = promptCtx?.agent?.session;
              const wd = ctx.get("workingDirectory");
              const cwd = (session !== void 0 && typeof wd?.get === "function" ? wd.get(session) : null) ?? session?.header?.cwd ?? null;
              const unc = parseWslUncPath(cwd);
              if (unc === null) return "";
              return [
                `WSL Workspace Environment: This session's workspace is inside WSL distribution "${unc.distro}" at Linux path "${unc.linuxPath}" (Windows UNC path: "${cwd}").`,
                `Shell tool commands and interactive terminals for this workspace automatically execute natively inside WSL "${unc.distro}" with Linux bash at "${unc.linuxPath}" (not Windows PowerShell).`,
                `Use Linux bash syntax and Linux paths (e.g. "${unc.linuxPath}") in shell commands.`
              ].join(" ");
            } catch {
              return "";
            }
          }
        });
      } catch {
        disposeContext = null;
      }
    };
    attachSystemPrompt();
    const off = ctx.on("internal/service", (name) => {
      if (name === "systemPrompt") attachSystemPrompt();
    });
    return () => {
      off();
      if (disposeContext !== null) {
        try {
          disposeContext();
        } catch {
        }
        disposeContext = null;
      }
    };
  }, "dsh-workbench-wsl-bridge: system prompt context");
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
  const hostManager = createHostManager({ cfg, state, isWindowsController, isGuest, guestDistro });
  const linuxFs = createLinuxFs({
    assertValidDistro: hostManager.assertValidDistro,
    listDistros: hostManager.listDistros
  });
  registerHttpRoute(ctx, {
    nonce,
    guestToken,
    isGuest,
    isWindowsController,
    guestDistro,
    state,
    hostManager,
    linuxFs
  });
  registerWslWorkspaceRouting(ctx, { isWindowsController });
  ctx.effect(() => {
    if (isWindowsController) {
      void (async () => {
        const distros = await hostManager.listDistros();
        const hiddenSet = new Set(state.hiddenDistros.map((item) => item.toLowerCase()));
        for (const item of distros) {
          if (item.running && !hiddenSet.has(item.name.toLowerCase())) {
            void hostManager.inspectDistro(item.name).catch(() => {
            });
          }
        }
      })().catch(() => {
      });
    }
    return () => {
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
