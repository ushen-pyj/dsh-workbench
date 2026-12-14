// Auto-generated from plugins/remote-ssh/src/host/ — run `pnpm build` after editing src/.

// plugins/remote-ssh/src/host/index.js
import { randomBytes as randomBytes2 } from "node:crypto";

// shared/ssh.js
import { existsSync, readdirSync, readFileSync as readFileSync2, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, posix, resolve } from "node:path";
import { gzipSync } from "node:zlib";

// shared/wsl.js
import { readFileSync } from "node:fs";
var DEFAULT_HIDDEN_WSL_DISTROS = [
  "docker-desktop",
  "docker-desktop-data",
  "rancher-desktop",
  "rancher-desktop-data"
];
var HIDDEN_WSL_DISTROS = new Set(DEFAULT_HIDDEN_WSL_DISTROS);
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

// shared/ssh.js
function detectCurrentSshHost() {
  if (process.platform !== "linux") return null;
  const raw = process.env.DSH_WORKBENCH_SSH_HOST;
  if (typeof raw === "string" && raw.trim() !== "") return raw.trim();
  return null;
}
function detectCurrentSshHostLabel() {
  const host = detectCurrentSshHost();
  if (host === null) return null;
  const label = process.env.DSH_WORKBENCH_SSH_HOST_LABEL;
  if (typeof label === "string" && label.trim() !== "") return label.trim();
  return host;
}
function buildRemoteLinuxPathSh(extraBins) {
  return `
_extra="${extraBins.join(":")}"
[ -d "$HOME/.local/share/codex/desktop-cli/public/current" ] && _extra="$_extra:$HOME/.local/share/codex/desktop-cli/public/current"
for _codex_rt in $(ls -1dt "$HOME"/.local/share/codex/desktop-cli/public/runtime-* "$HOME"/.local/share/codex/runtime-* 2>/dev/null); do
  [ -d "$_codex_rt" ] && _extra="$_extra:$_codex_rt"
done
for _nvm in $(ls -1dt "$HOME"/.nvm/versions/node/*/bin "$HOME"/.fnm/node-versions/*/installation/bin 2>/dev/null); do
  [ -d "$_nvm" ] && _extra="$_extra:$_nvm"
done
export PATH="$_extra:/usr/local/bin:/usr/bin:/bin:/snap/bin\${PATH:+:$PATH}"
`;
}
var SSH_CLEAN_PATH_SH = buildRemoteLinuxPathSh([
  "$HOME/.dsh-ssh/node/bin",
  "$HOME/.dsh-ssh/runtime/node_modules/.bin",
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
function splitShellTokens(raw) {
  const text = String(raw ?? "").trim();
  if (text === "") return [];
  const tokens = [];
  let current = "";
  let quote = null;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      escaped = true;
      continue;
    }
    if (quote !== null) {
      if (ch === quote) quote = null;
      else current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current !== "") {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += ch;
  }
  if (current !== "") tokens.push(current);
  return tokens;
}
function stripSshComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote !== null) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === "#") return line.slice(0, i);
  }
  return line;
}
function splitConfigDirective(line) {
  const trimmed = stripSshComment(line).trim();
  if (trimmed === "") return null;
  const match = /^([A-Za-z0-9_-]+)(?:\s*=\s*|\s+)(.*)$/.exec(trimmed);
  if (match === null) return null;
  return { key: match[1].toLowerCase(), value: match[2].trim() };
}
function expandGlobFiles(pattern, baseDir) {
  const expanded = pattern.startsWith("~/") ? join(homedir(), pattern.slice(2)) : isAbsolute(pattern) ? pattern : resolve(baseDir, pattern);
  if (!/[*?]/.test(expanded)) {
    return existsSync(expanded) ? [expanded] : [];
  }
  const dir = dirname(expanded);
  const filePattern = expanded.slice(dir.length + 1);
  if (!existsSync(dir)) return [];
  const re = new RegExp(
    `^${filePattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")}$`,
    process.platform === "win32" ? "i" : ""
  );
  try {
    return readdirSync(dir).filter((name) => re.test(name)).sort().map((name) => join(dir, name)).filter((full) => {
      try {
        return statSync(full).isFile();
      } catch {
        return false;
      }
    });
  } catch {
    return [];
  }
}
function parseSshConfig(text, {
  baseDir = join(homedir(), ".ssh"),
  readFile = (filePath) => readFileSync2(filePath, "utf8"),
  resolveIncludes = true,
  _seen = /* @__PURE__ */ new Set(),
  _depth = 0
} = {}) {
  if (typeof text !== "string" || text.trim() === "" || _depth > 6) return [];
  const entriesByAlias = /* @__PURE__ */ new Map();
  const order = [];
  let activeAliases = [];
  let inMatch = false;
  const ensureEntry = (alias) => {
    let entry = entriesByAlias.get(alias);
    if (entry === void 0) {
      entry = {
        id: alias,
        label: alias,
        host: alias,
        port: 22,
        user: null,
        identityFile: null,
        proxyJump: null,
        extraArgs: "",
        source: "ssh-config"
      };
      entriesByAlias.set(alias, entry);
      order.push(alias);
    }
    return entry;
  };
  for (const rawLine of cleanOutput(text).split("\n")) {
    const directive = splitConfigDirective(rawLine);
    if (directive === null) continue;
    const { key, value } = directive;
    if (key === "include") {
      if (!resolveIncludes) continue;
      for (const token of splitShellTokens(value)) {
        for (const incPath of expandGlobFiles(token, baseDir)) {
          const canon = resolve(incPath);
          if (_seen.has(canon)) continue;
          _seen.add(canon);
          try {
            const incText = readFile(canon);
            const nested = parseSshConfig(incText, {
              baseDir: dirname(canon),
              readFile,
              resolveIncludes,
              _seen,
              _depth: _depth + 1
            });
            for (const item of nested) {
              if (!entriesByAlias.has(item.id)) {
                entriesByAlias.set(item.id, item);
                order.push(item.id);
              }
            }
          } catch {
          }
        }
      }
      continue;
    }
    if (key === "match") {
      inMatch = true;
      activeAliases = [];
      continue;
    }
    if (key === "host") {
      inMatch = false;
      const patterns = splitShellTokens(value);
      activeAliases = [];
      for (const pat of patterns) {
        if (pat === "" || pat.startsWith("!") || /[*?]/.test(pat)) continue;
        ensureEntry(pat);
        activeAliases.push(pat);
      }
      continue;
    }
    if (inMatch || activeAliases.length === 0) continue;
    const firstToken = splitShellTokens(value)[0] ?? value.replace(/^["']|["']$/g, "");
    for (const alias of activeAliases) {
      const entry = entriesByAlias.get(alias);
      if (entry === void 0) continue;
      if (key === "hostname" && entry.host === alias && firstToken !== "") {
        entry.host = firstToken;
      } else if (key === "user" && entry.user === null && firstToken !== "") {
        entry.user = firstToken;
      } else if (key === "port" && entry.port === 22) {
        const parsedPort = Number(firstToken);
        if (Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535) {
          entry.port = parsedPort;
        }
      } else if (key === "identityfile" && entry.identityFile === null && firstToken !== "") {
        entry.identityFile = firstToken;
      } else if (key === "proxyjump" && entry.proxyJump === null && value !== "") {
        entry.proxyJump = value.replace(/^["']|["']$/g, "");
      }
    }
  }
  return order.map((alias) => entriesByAlias.get(alias)).filter(Boolean);
}
function parseSshTargetInput(rawInput) {
  const raw = String(rawInput ?? "").trim();
  if (raw === "") return null;
  const tokens = splitShellTokens(raw);
  if (tokens.length === 0) return null;
  let idx = 0;
  if (tokens[0].toLowerCase() === "ssh" || tokens[0].toLowerCase() === "ssh.exe") {
    idx = 1;
  }
  let host = "";
  let user = null;
  let port = 22;
  let identityFile = null;
  let proxyJump = null;
  const extraTokens = [];
  for (let i = idx; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok === "-p" && i + 1 < tokens.length) {
      const p = Number(tokens[++i]);
      if (Number.isInteger(p) && p >= 1 && p <= 65535) port = p;
      continue;
    }
    if (tok.startsWith("-p") && tok.length > 2) {
      const p = Number(tok.slice(2));
      if (Number.isInteger(p) && p >= 1 && p <= 65535) port = p;
      continue;
    }
    if (tok === "-l" && i + 1 < tokens.length) {
      user = tokens[++i] || null;
      continue;
    }
    if (tok === "-i" && i + 1 < tokens.length) {
      identityFile = tokens[++i] || null;
      continue;
    }
    if (tok === "-J" && i + 1 < tokens.length) {
      proxyJump = tokens[++i] || null;
      continue;
    }
    if (tok === "-o" && i + 1 < tokens.length) {
      extraTokens.push("-o", tokens[++i]);
      continue;
    }
    if (tok.startsWith("-")) {
      extraTokens.push(tok);
      continue;
    }
    if (host === "") {
      host = tok;
    }
  }
  if (host === "") return null;
  if (/^ssh:\/\//i.test(host)) {
    try {
      const parsed = new URL(host);
      if (parsed.username) user = decodeURIComponent(parsed.username);
      if (parsed.port) {
        const p = Number(parsed.port);
        if (Number.isInteger(p) && p >= 1 && p <= 65535) port = p;
      }
      host = parsed.hostname;
    } catch {
    }
  } else {
    const atIdx = host.lastIndexOf("@");
    if (atIdx > 0) {
      if (user === null) user = host.slice(0, atIdx);
      host = host.slice(atIdx + 1);
    }
    const bracketMatch = /^\[([^\]]+)\]:(\d+)$/.exec(host);
    if (bracketMatch !== null) {
      host = bracketMatch[1];
      const p = Number(bracketMatch[2]);
      if (Number.isInteger(p) && p >= 1 && p <= 65535) port = p;
    } else {
      const colonIdx = host.indexOf(":");
      if (colonIdx > 0 && colonIdx === host.lastIndexOf(":")) {
        const maybePort = Number(host.slice(colonIdx + 1));
        if (Number.isInteger(maybePort) && maybePort >= 1 && maybePort <= 65535) {
          port = maybePort;
          host = host.slice(0, colonIdx);
        }
      }
    }
  }
  host = host.trim();
  if (host === "") return null;
  return {
    host,
    user: user && user.trim() !== "" ? user.trim() : null,
    port,
    identityFile: identityFile && identityFile.trim() !== "" ? identityFile.trim() : null,
    proxyJump: proxyJump && proxyJump.trim() !== "" ? proxyJump.trim() : null,
    extraArgs: extraTokens.join(" ")
  };
}
function buildSshArgs(hostSpec, {
  strictHostKeyChecking = "accept-new",
  forwardLocalPort = null,
  forwardRemotePort = null,
  batchMode = true,
  connectTimeout = 15,
  serverAliveInterval = 15,
  serverAliveCountMax = 3
} = {}) {
  const args = ["-T"];
  if (batchMode) args.push("-o", "BatchMode=yes");
  if (strictHostKeyChecking === "yes" || strictHostKeyChecking === "no" || strictHostKeyChecking === "accept-new") {
    args.push("-o", `StrictHostKeyChecking=${strictHostKeyChecking}`);
  }
  if (Number.isInteger(connectTimeout) && connectTimeout > 0) {
    args.push("-o", `ConnectTimeout=${connectTimeout}`);
  }
  if (Number.isInteger(serverAliveInterval) && serverAliveInterval > 0) {
    args.push("-o", `ServerAliveInterval=${serverAliveInterval}`);
    args.push("-o", `ServerAliveCountMax=${serverAliveCountMax}`);
  }
  if (Number.isInteger(forwardLocalPort) && Number.isInteger(forwardRemotePort)) {
    args.push("-o", "ExitOnForwardFailure=yes");
    args.push("-L", `127.0.0.1:${forwardLocalPort}:127.0.0.1:${forwardRemotePort}`);
  }
  const isConfigAlias = hostSpec?.source === "ssh-config";
  if (!isConfigAlias) {
    if (Number.isInteger(hostSpec?.port) && hostSpec.port > 0 && hostSpec.port !== 22) {
      args.push("-p", String(hostSpec.port));
    }
    if (typeof hostSpec?.identityFile === "string" && hostSpec.identityFile.trim() !== "") {
      args.push("-i", hostSpec.identityFile.trim());
    }
    if (typeof hostSpec?.proxyJump === "string" && hostSpec.proxyJump.trim() !== "") {
      args.push("-J", hostSpec.proxyJump.trim());
    }
  }
  if (typeof hostSpec?.extraArgs === "string" && hostSpec.extraArgs.trim() !== "") {
    args.push(...splitShellTokens(hostSpec.extraArgs));
  }
  const target = isConfigAlias ? String(hostSpec.id) : typeof hostSpec?.user === "string" && hostSpec.user.trim() !== "" ? `${hostSpec.user.trim()}@${hostSpec.host}` : String(hostSpec?.host ?? hostSpec?.id ?? "");
  args.push("--", target);
  return args;
}
function writeOctal(buf, offset, length, value) {
  const str = Math.max(0, Math.floor(value)).toString(8);
  const padded = str.padStart(length - 1, "0").slice(-(length - 1));
  buf.write(padded, offset, length - 1, "ascii");
  buf[offset + length - 1] = 0;
}
function splitUstarName(relPath) {
  const bytes = Buffer.from(relPath, "utf8");
  if (bytes.length <= 100) return { name: relPath, prefix: "" };
  const slash = relPath.lastIndexOf("/");
  if (slash > 0) {
    const prefix = relPath.slice(0, slash);
    const name = relPath.slice(slash + 1);
    if (Buffer.byteLength(prefix, "utf8") <= 155 && Buffer.byteLength(name, "utf8") <= 100) {
      return { name, prefix };
    }
  }
  throw new Error(`Tar path too long for ustar header: ${relPath}`);
}
function makeUstarHeader(relPath, { size, mode, mtime, typeflag }) {
  const header = Buffer.alloc(512, 0);
  const { name, prefix } = splitUstarName(relPath);
  header.write(name, 0, 100, "utf8");
  writeOctal(header, 100, 8, mode);
  writeOctal(header, 108, 8, 0);
  writeOctal(header, 116, 8, 0);
  writeOctal(header, 124, 12, size);
  writeOctal(header, 136, 12, mtime);
  header.fill(32, 148, 156);
  header.write(typeflag, 156, 1, "ascii");
  header.write("ustar\0", 257, 6, "ascii");
  header.write("00", 263, 2, "ascii");
  if (prefix !== "") header.write(prefix, 345, 155, "utf8");
  let sum = 0;
  for (let i = 0; i < 512; i += 1) sum += header[i];
  const chk = sum.toString(8).padStart(6, "0");
  header.write(chk, 148, 6, "ascii");
  header[154] = 0;
  header[155] = 32;
  return header;
}
function collectTarFiles(rootDir, relEntries) {
  const collected = [];
  const walk = (absPath, relPosix) => {
    const st = statSync(absPath);
    const mtime = Math.floor(st.mtimeMs / 1e3);
    if (st.isDirectory()) {
      collected.push({ type: "dir", rel: `${relPosix}/`, mode: 493, mtime });
      for (const name of readdirSync(absPath).sort()) {
        if (name === "node_modules" || name === ".git") continue;
        walk(join(absPath, name), posix.join(relPosix, name));
      }
      return;
    }
    if (st.isFile()) {
      collected.push({
        type: "file",
        rel: relPosix,
        mode: 420,
        mtime,
        data: readFileSync2(absPath)
      });
    }
  };
  for (const entry of relEntries) {
    const abs = join(rootDir, entry);
    if (!existsSync(abs)) continue;
    walk(abs, entry.replace(/\\/g, "/"));
  }
  return collected;
}
function createTarGzBuffer(rootDir, entries) {
  const items = collectTarFiles(rootDir, entries);
  const chunks = [];
  for (const item of items) {
    if (item.type === "dir") {
      chunks.push(makeUstarHeader(item.rel, { size: 0, mode: item.mode, mtime: item.mtime, typeflag: "5" }));
      continue;
    }
    chunks.push(makeUstarHeader(item.rel, { size: item.data.length, mode: item.mode, mtime: item.mtime, typeflag: "0" }));
    chunks.push(item.data);
    const rem = item.data.length % 512;
    if (rem !== 0) chunks.push(Buffer.alloc(512 - rem, 0));
  }
  chunks.push(Buffer.alloc(1024, 0));
  return gzipSync(Buffer.concat(chunks));
}

// plugins/remote-ssh/src/host/host-manager.js
import { spawn as spawn2 } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync as existsSync3, readFileSync as readFileSync4 } from "node:fs";
import { join as join4 } from "node:path";

// plugins/remote-ssh/src/host/settings-sync.js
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
function mapProviderRouteForRemote(provider) {
  if (typeof provider !== "string" || provider === "") return provider;
  if (WSL_CLI_ROUTE_RE.test(provider)) return null;
  return provider;
}
function rewriteModelProviderFields(value) {
  if (Array.isArray(value)) {
    return value.map((item) => rewriteModelProviderFields(item));
  }
  if (!isPlainObject(value)) return value;
  const out = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === "provider" && typeof child === "string") {
      const mapped = mapProviderRouteForRemote(child);
      if (mapped === null) return null;
      out[key] = mapped;
    } else if (isPlainObject(child) || Array.isArray(child)) {
      const next = rewriteModelProviderFields(child);
      if (next !== null) out[key] = next;
    } else {
      out[key] = child;
    }
  }
  return out;
}
function normalizeSectionForRemote(ns, userSection) {
  if (!isPlainObject(userSection)) return null;
  if (ns === "agent-default-model" || ns === "tool-subagent" || ns === "tool-subagent-fork") {
    const rewritten = rewriteModelProviderFields(userSection);
    return isPlainObject(rewritten) ? rewritten : null;
  }
  return structuredClone(userSection);
}
function collectLocalSettingsPayload(ctx) {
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
    const normalized = normalizeSectionForRemote(ns, rawUser);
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

// plugins/remote-ssh/src/host/state.js
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { dirname as dirname2, join as join2, resolve as resolve2 } from "node:path";
import { fileURLToPath } from "node:url";
var ROUTE_PATH = "/plugin/dsh-workbench/remote-ssh";
var GUEST_PROXY_PREFIX = `${ROUTE_PATH}/guest`;
var DSH_HOME = process.env.DSH_HOME ?? join2(homedir2(), ".dsh");
var STATE_FILE = join2(DSH_HOME, "dsh-workbench", "remote-ssh.json");
function buildGuestProxyPath(hostId) {
  return `${GUEST_PROXY_PREFIX}/${encodeURIComponent(String(hostId ?? ""))}/`;
}
var PLUGIN_DIR = dirname2(fileURLToPath(import.meta.url));
var PLUGINS_ROOT = resolve2(PLUGIN_DIR, "..");
var CLI_BRIDGE_DIR = join2(PLUGINS_ROOT, "cli-bridge");
var DEFAULT_PORT_BASE = 17920;
var DEFAULT_NODE_VERSION = "24.23.0";
var DEFAULT_DSH_VERSION = "0.2.2-rc.5";
var MAX_LOG_LINES = 240;
var FALLBACK_PALETTE = ["#0EA5E9", "#6366F1", "#14B8A6", "#8B5CF6", "#F59E0B", "#EC4899", "#10B981", "#06B6D4"];
function defaultColorForHost(hostId) {
  const clean = String(hostId ?? "").trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash << 5) - hash + clean.charCodeAt(i) | 0;
  }
  return FALLBACK_PALETTE[Math.abs(hash) % FALLBACK_PALETTE.length];
}
function normalizeHexColor(value, fallback = "#0EA5E9") {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed) || /^#[0-9a-fA-F]{3}$/.test(trimmed)) return trimmed;
  return fallback;
}
function resolveColor(state, hostId) {
  if (state.iconColorMode === "unified") return normalizeHexColor(state.iconColor, "#0EA5E9");
  const custom = state.hostColors?.[hostId];
  if (typeof custom === "string" && custom.trim() !== "") {
    return normalizeHexColor(custom, defaultColorForHost(hostId));
  }
  return defaultColorForHost(hostId);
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
function normalizeSshHostEntry(raw) {
  if (raw === null || typeof raw !== "object") return null;
  const rawHost = typeof raw.host === "string" ? raw.host.trim() : "";
  const rawId = typeof raw.id === "string" ? raw.id.trim() : "";
  const id = rawId !== "" ? rawId : rawHost;
  const host = rawHost !== "" ? rawHost : rawId;
  if (id === "" || host === "") return null;
  const label = typeof raw.label === "string" && raw.label.trim() !== "" ? raw.label.trim() : id;
  const portNum = Number(raw.port);
  const port = Number.isInteger(portNum) && portNum >= 1 && portNum <= 65535 ? portNum : 22;
  const user = typeof raw.user === "string" && raw.user.trim() !== "" ? raw.user.trim() : null;
  const identityFile = typeof raw.identityFile === "string" && raw.identityFile.trim() !== "" ? raw.identityFile.trim() : null;
  const proxyJump = typeof raw.proxyJump === "string" && raw.proxyJump.trim() !== "" ? raw.proxyJump.trim() : null;
  const extraArgs = typeof raw.extraArgs === "string" ? raw.extraArgs.trim() : "";
  const defaultPath = typeof raw.defaultPath === "string" && raw.defaultPath.trim() !== "" ? raw.defaultPath.trim() : null;
  return {
    id,
    label,
    host,
    port,
    user,
    identityFile,
    proxyJump,
    extraArgs,
    defaultPath,
    source: "manual"
  };
}
function normalizeManualHosts(rawHosts) {
  if (!Array.isArray(rawHosts)) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of rawHosts) {
    const normalized = normalizeSshHostEntry(item);
    if (normalized === null) continue;
    const key = normalized.id.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(normalized);
  }
  return out;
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
function normalizeSshWorkspacesMap(rawMap) {
  const result = {};
  if (rawMap === null || typeof rawMap !== "object") return result;
  for (const [hostId, entries] of Object.entries(rawMap)) {
    const cleanHost = typeof hostId === "string" ? hostId.trim() : "";
    if (cleanHost === "" || !Array.isArray(entries)) continue;
    for (const entry of entries) {
      const normalized = normalizeCachedWorkspace(entry);
      if (normalized === null) continue;
      const list = result[cleanHost] ?? (result[cleanHost] = []);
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
    }
  }
  return result;
}
function defaultState(cfg) {
  const strict = cfg?.strictHostKeyChecking;
  return {
    iconColorMode: "per-host",
    // 'unified' | 'per-host'
    iconColor: "#0EA5E9",
    hostColors: {},
    showHostBadge: true,
    defaultPickerTab: "remember",
    // 'remember' | 'ssh' | 'local'
    lastPickerTab: "ssh",
    lastHost: null,
    lastPathByHost: {},
    hosts: normalizeManualHosts(cfg?.hosts),
    useSshConfig: cfg?.useSshConfig !== false,
    hiddenHosts: Array.isArray(cfg?.hiddenHosts) ? cfg.hiddenHosts : [],
    strictHostKeyChecking: strict === "yes" || strict === "no" || strict === "accept-new" ? strict : "accept-new",
    sshBinary: typeof cfg?.sshBinary === "string" && cfg.sshBinary.trim() !== "" ? cfg.sshBinary.trim() : "ssh",
    syncCliBridge: cfg?.syncCliBridge !== false,
    syncCredentials: cfg?.syncCredentials !== false,
    syncDshSettings: cfg?.syncDshSettings !== false,
    idleSleepMinutes: Number.isFinite(Number(cfg?.idleSleepMinutes)) && Number(cfg.idleSleepMinutes) >= 0 ? Math.round(Number(cfg.idleSleepMinutes)) : 0,
    dshVersion: typeof cfg?.dshVersion === "string" && cfg.dshVersion.trim() !== "" ? cfg.dshVersion.trim() : DEFAULT_DSH_VERSION,
    nodeVersion: typeof cfg?.nodeVersion === "string" && cfg.nodeVersion.trim() !== "" ? cfg.nodeVersion.trim() : DEFAULT_NODE_VERSION,
    portByHost: {},
    remotePortByHost: {},
    sshWorkspaces: {}
    // hostId -> [{ workspaceId, path, title, sessions, updatedAt }]
  };
}
function readState(cfg) {
  const base = defaultState(cfg);
  const raw = readJson(STATE_FILE);
  if (raw === null || typeof raw !== "object") return base;
  const idleRaw = Number(raw.idleSleepMinutes);
  const strict = raw.strictHostKeyChecking;
  return {
    ...base,
    iconColorMode: raw.iconColorMode === "unified" ? "unified" : "per-host",
    iconColor: normalizeHexColor(raw.iconColor, base.iconColor),
    hostColors: raw.hostColors !== null && typeof raw.hostColors === "object" ? { ...raw.hostColors } : {},
    showHostBadge: typeof raw.showHostBadge === "boolean" ? raw.showHostBadge : base.showHostBadge,
    defaultPickerTab: ["remember", "ssh", "local"].includes(raw.defaultPickerTab) ? raw.defaultPickerTab : base.defaultPickerTab,
    lastPickerTab: raw.lastPickerTab === "local" ? "local" : "ssh",
    lastHost: typeof raw.lastHost === "string" && raw.lastHost !== "" ? raw.lastHost : null,
    lastPathByHost: raw.lastPathByHost !== null && typeof raw.lastPathByHost === "object" ? { ...raw.lastPathByHost } : {},
    hosts: Array.isArray(raw.hosts) ? normalizeManualHosts(raw.hosts) : base.hosts,
    useSshConfig: typeof raw.useSshConfig === "boolean" ? raw.useSshConfig : base.useSshConfig,
    hiddenHosts: Array.isArray(raw.hiddenHosts) ? raw.hiddenHosts.filter((h) => typeof h === "string" && h.trim() !== "") : base.hiddenHosts,
    strictHostKeyChecking: strict === "yes" || strict === "no" || strict === "accept-new" ? strict : base.strictHostKeyChecking,
    sshBinary: typeof raw.sshBinary === "string" && raw.sshBinary.trim() !== "" ? raw.sshBinary.trim() : base.sshBinary,
    syncCliBridge: typeof raw.syncCliBridge === "boolean" ? raw.syncCliBridge : base.syncCliBridge,
    syncCredentials: typeof raw.syncCredentials === "boolean" ? raw.syncCredentials : base.syncCredentials,
    syncDshSettings: typeof raw.syncDshSettings === "boolean" ? raw.syncDshSettings : base.syncDshSettings,
    idleSleepMinutes: Number.isFinite(idleRaw) && idleRaw >= 0 && idleRaw <= 1440 ? Math.round(idleRaw) : base.idleSleepMinutes,
    dshVersion: typeof raw.dshVersion === "string" && raw.dshVersion.trim() !== "" ? raw.dshVersion.trim() : base.dshVersion,
    nodeVersion: typeof raw.nodeVersion === "string" && raw.nodeVersion.trim() !== "" ? raw.nodeVersion.trim() : base.nodeVersion,
    portByHost: raw.portByHost !== null && typeof raw.portByHost === "object" ? { ...raw.portByHost } : {},
    remotePortByHost: raw.remotePortByHost !== null && typeof raw.remotePortByHost === "object" ? { ...raw.remotePortByHost } : {},
    sshWorkspaces: normalizeSshWorkspacesMap(raw.sshWorkspaces)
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

// plugins/remote-ssh/src/host/ssh-exec.js
import { spawn } from "node:child_process";
import { existsSync as existsSync2, readFileSync as readFileSync3 } from "node:fs";
import http from "node:http";
import net from "node:net";
import { homedir as homedir3 } from "node:os";
import { dirname as dirname3, join as join3 } from "node:path";
function nodeSupportsDsh(text) {
  const match = /^v?(\d+)(?:\.(\d+))?/.exec(String(text ?? ""));
  if (match === null) return false;
  const major = Number(match[1]);
  const minor = Number(match[2] ?? 0);
  return major > 24 || major === 24 && minor >= 9;
}
function loadSshConfigHosts(configPath = join3(homedir3(), ".ssh", "config")) {
  if (!existsSync2(configPath)) return [];
  try {
    const content = readFileSync3(configPath, "utf8");
    return parseSshConfig(content, { baseDir: dirname3(configPath) });
  } catch {
    return [];
  }
}
function formatSshError(stderr, code) {
  const clean = cleanOutput(stderr).trim();
  if (/permission denied/i.test(clean)) {
    return `${clean}
(Tip: configure SSH key auth / ssh-agent for passwordless login)`;
  }
  if (/host key verification failed/i.test(clean)) {
    return `${clean}
(Tip: verify the remote host key in ~/.ssh/known_hosts or adjust StrictHostKeyChecking in Remote SSH settings)`;
  }
  if (clean !== "") return clean;
  return `SSH exited with code ${code}`;
}
function runSsh(hostSpec, remoteCommand, {
  sshBinary = "ssh",
  strictHostKeyChecking = "accept-new",
  connectTimeout = 15,
  timeoutMs = 2e4,
  stdinText,
  stdinBuffer
} = {}) {
  const sshArgs = [
    ...buildSshArgs(hostSpec, {
      strictHostKeyChecking,
      connectTimeout,
      batchMode: true
    }),
    remoteCommand
  ];
  return new Promise((resolveWait) => {
    const stdoutChunks = [];
    const stderrChunks = [];
    const hasStdin = stdinText !== void 0 || stdinBuffer !== void 0;
    let child;
    try {
      child = spawn(sshBinary || "ssh", sshArgs, {
        stdio: [hasStdin ? "pipe" : "ignore", "pipe", "pipe"],
        windowsHide: true
      });
    } catch (error) {
      resolveWait({ ok: false, code: -1, out: "", err: error instanceof Error ? error.message : String(error) });
      return;
    }
    if (hasStdin && child.stdin !== null) {
      child.stdin.on("error", () => {
      });
      if (stdinBuffer !== void 0) {
        child.stdin.end(stdinBuffer);
      } else {
        child.stdin.end(String(stdinText).replace(/\r\n/g, "\n").replace(/\r/g, "\n"), "utf8");
      }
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
        out: cleanOutput(Buffer.concat(stdoutChunks).toString("utf8")),
        err: `SSH command timed out after ${Math.round(timeoutMs / 1e3)}s`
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
      const out = cleanOutput(Buffer.concat(stdoutChunks).toString("utf8"));
      const rawErr = cleanOutput(Buffer.concat(stderrChunks).toString("utf8"));
      resolveWait({
        ok: code === 0,
        code: code ?? -1,
        out,
        err: code === 0 ? rawErr : formatSshError(rawErr, code ?? -1)
      });
    });
  });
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
function rewriteUrlPort(rawUrl, targetPort) {
  if (typeof rawUrl !== "string" || rawUrl === "" || !Number.isInteger(targetPort)) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    parsed.hostname = "127.0.0.1";
    parsed.port = String(targetPort);
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}
function probeHttp(url, timeoutMs = 1500, hostHeader = null) {
  return new Promise((resolveWait) => {
    let settled = false;
    const finish = (ok, status = 0) => {
      if (settled) return;
      settled = true;
      resolveWait({ ok, status });
    };
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      finish(false, 0);
      return;
    }
    const headers = {};
    if (typeof hostHeader === "string" && hostHeader !== "") headers.host = hostHeader;
    const req = http.get({
      hostname: parsed.hostname,
      port: parsed.port,
      path: `${parsed.pathname}${parsed.search}`,
      headers,
      timeout: timeoutMs
    }, (res) => {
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
function exchangeLaunchCookie(authUrl, timeoutMs = 4e3, { remotePort = null } = {}) {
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
    let parsed;
    try {
      parsed = new URL(authUrl);
    } catch {
      finish({ ok: false, status: 0, cookie: null });
      return;
    }
    const headers = {};
    if (Number.isInteger(remotePort)) {
      headers.host = `127.0.0.1:${remotePort}`;
    }
    let req;
    try {
      req = http.get({
        hostname: parsed.hostname,
        port: parsed.port,
        path: `${parsed.pathname}${parsed.search}`,
        headers,
        timeout: timeoutMs
      }, (res) => {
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
function postLoopbackJson(localPort, path, payload, headers = {}, timeoutMs = 1e4, { remotePort = null } = {}) {
  return new Promise((resolveWait) => {
    const body = JSON.stringify(payload ?? {});
    const reqHeaders = {
      "content-type": "application/json",
      "content-length": Buffer.byteLength(body),
      accept: "application/json",
      ...headers
    };
    if (Number.isInteger(remotePort)) {
      reqHeaders.host = `127.0.0.1:${remotePort}`;
    }
    const req = http.request({
      hostname: "127.0.0.1",
      port: localPort,
      path,
      method: "POST",
      timeout: timeoutMs,
      headers: reqHeaders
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

// plugins/remote-ssh/src/host/host-manager.js
var PLUGIN_PACKAGE_ENTRIES = [
  "package.json",
  "index.js",
  "client.js",
  "cordis.patch.yml",
  "icon.svg",
  "README.md",
  "locale",
  "docs"
];
function createHostManager({
  ctx = null,
  cfg,
  state,
  isController,
  isGuest,
  guestHost,
  guestHostLabel
}) {
  let cachedConfigHosts = [];
  const probeById = /* @__PURE__ */ new Map();
  const hostsById = /* @__PURE__ */ new Map();
  const setupInFlight = /* @__PURE__ */ new Map();
  const startInFlight = /* @__PURE__ */ new Map();
  const hostChangeListeners = /* @__PURE__ */ new Set();
  function getSshExecOptions() {
    return {
      sshBinary: state.sshBinary || "ssh",
      strictHostKeyChecking: state.strictHostKeyChecking || "accept-new"
    };
  }
  function onHostChange(listener) {
    if (typeof listener !== "function") return () => {
    };
    hostChangeListeners.add(listener);
    return () => {
      hostChangeListeners.delete(listener);
    };
  }
  function notifyHostChange(hostId, running) {
    for (const listener of hostChangeListeners) {
      try {
        listener(hostId, running);
      } catch {
      }
    }
  }
  function getOrCreateHostEntry(hostId) {
    let entry = hostsById.get(hostId);
    if (entry === void 0) {
      entry = {
        status: "stopped",
        // 'stopped' | 'deploying' | 'starting' | 'running' | 'error'
        port: null,
        // local tunnel loopback port
        remotePort: null,
        // remote Linux DSH loopback port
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
      hostsById.set(hostId, entry);
    }
    return entry;
  }
  function appendLog(hostId, line) {
    const entry = getOrCreateHostEntry(hostId);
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
  function isHostRunning(hostId) {
    const host = hostsById.get(hostId);
    return host !== void 0 && host.status === "running" && Number.isInteger(host.port) && host.token !== null;
  }
  function touchActivity(hostId, hasRunningSessions) {
    const host = hostsById.get(hostId);
    if (host === void 0) return;
    host.lastActivityAt = Date.now();
    if (typeof hasRunningSessions === "boolean") {
      host.hasRunningSessions = hasRunningSessions;
    }
  }
  function listMergedHosts({ reloadConfig = false } = {}) {
    if (!isController) return [];
    if (reloadConfig || cachedConfigHosts.length === 0) {
      cachedConfigHosts = state.useSshConfig !== false ? loadSshConfigHosts() : [];
    }
    const merged = [];
    const byKey = /* @__PURE__ */ new Map();
    for (const item of state.hosts ?? []) {
      const key = item.id.toLowerCase();
      byKey.set(key, { ...item, source: "manual" });
      merged.push(byKey.get(key));
    }
    if (state.useSshConfig !== false) {
      for (const item of cachedConfigHosts) {
        const key = item.id.toLowerCase();
        if (byKey.has(key)) continue;
        byKey.set(key, { ...item, source: "ssh-config" });
        merged.push(byKey.get(key));
      }
    }
    return merged;
  }
  async function listHosts() {
    return listMergedHosts({ reloadConfig: true });
  }
  async function assertValidHost(hostId) {
    if (typeof hostId !== "string" || hostId.trim() === "") {
      throw new Error("SSH host id is required.");
    }
    const clean = hostId.trim();
    let found = listMergedHosts().find((item) => item.id === clean);
    if (found === void 0) {
      found = listMergedHosts({ reloadConfig: true }).find((item) => item.id === clean);
    }
    if (found === void 0) {
      throw new Error(`Unknown SSH host "${clean}".`);
    }
    return found;
  }
  function addHost(rawInput) {
    let spec = null;
    if (typeof rawInput === "string") {
      const parsed = parseSshTargetInput(rawInput);
      if (parsed === null) throw new Error("Invalid SSH target.");
      const id = parsed.user ? `${parsed.user}@${parsed.host}` : parsed.host;
      spec = normalizeSshHostEntry({ ...parsed, id, label: id });
    } else if (rawInput !== null && typeof rawInput === "object") {
      if (typeof rawInput.quickTarget === "string" && rawInput.quickTarget.trim() !== "" && !rawInput.host) {
        const parsed = parseSshTargetInput(rawInput.quickTarget);
        if (parsed === null) throw new Error("Invalid SSH target.");
        spec = normalizeSshHostEntry({
          ...parsed,
          ...rawInput,
          host: rawInput.host || parsed.host,
          user: rawInput.user || parsed.user,
          port: rawInput.port || parsed.port,
          identityFile: rawInput.identityFile || parsed.identityFile,
          proxyJump: rawInput.proxyJump || parsed.proxyJump,
          extraArgs: rawInput.extraArgs || parsed.extraArgs
        });
      } else {
        spec = normalizeSshHostEntry(rawInput);
      }
    }
    if (spec === null) throw new Error("Host address is required.");
    const existsIdx = state.hosts.findIndex((h) => h.id.toLowerCase() === spec.id.toLowerCase());
    if (existsIdx >= 0) {
      state.hosts[existsIdx] = spec;
    } else {
      state.hosts.push(spec);
    }
    state.lastHost = spec.id;
    writeState(state);
    return spec;
  }
  function updateHost(hostId, patch) {
    const cleanId = typeof hostId === "string" ? hostId.trim() : "";
    if (cleanId === "") throw new Error("SSH host id is required.");
    const idx = state.hosts.findIndex((h) => h.id === cleanId);
    if (idx < 0) throw new Error(`Manual SSH host "${cleanId}" not found.`);
    const merged = normalizeSshHostEntry({ ...state.hosts[idx], ...patch, id: cleanId });
    if (merged === null) throw new Error("Invalid SSH host configuration.");
    state.hosts[idx] = merged;
    writeState(state);
    return merged;
  }
  async function removeHost(hostId) {
    const cleanId = typeof hostId === "string" ? hostId.trim() : "";
    if (cleanId === "") return { ok: false, error: "SSH host id is required." };
    await stopHost(cleanId).catch(() => {
    });
    state.hosts = state.hosts.filter((h) => h.id !== cleanId);
    delete state.sshWorkspaces[cleanId];
    delete state.hostColors[cleanId];
    delete state.portByHost[cleanId];
    delete state.remotePortByHost[cleanId];
    delete state.lastPathByHost[cleanId];
    if (state.lastHost === cleanId) state.lastHost = null;
    probeById.delete(cleanId);
    hostsById.delete(cleanId);
    writeState(state);
    return { ok: true };
  }
  async function callGuest(hostId, payload, timeoutMs = 1e4, { allowStarting = false } = {}) {
    const host = hostsById.get(hostId);
    const statusOk = host !== void 0 && (host.status === "running" || allowStarting && host.status === "starting");
    if (!statusOk || !Number.isInteger(host.port) || host.token === null) {
      return { ok: false, skipped: true, status: 0, body: null };
    }
    touchActivity(hostId);
    const headers = { "x-dsh-workbench-ssh-token": host.token };
    if (typeof host.authCookie === "string" && host.authCookie !== "") {
      headers.cookie = host.authCookie;
    }
    return postLoopbackJson(
      host.port,
      ROUTE_PATH,
      payload,
      headers,
      timeoutMs,
      { remotePort: host.remotePort ?? host.port }
    );
  }
  async function syncDshSettingsToGuest(hostId, { allowStarting = false } = {}) {
    if (!isController || state.syncDshSettings === false) {
      return { ok: true, skipped: true, applied: [] };
    }
    const payload = collectLocalSettingsPayload(ctx);
    if (!payload.available) {
      return { ok: true, skipped: true, applied: [] };
    }
    const res = await callGuest(
      hostId,
      { action: "guest-sync-settings", sections: payload.sections },
      1e4,
      { allowStarting }
    );
    if (!res.ok || res.body?.ok !== true) {
      return { ok: false, skipped: res.skipped === true, applied: [], error: res.body?.error ?? null };
    }
    const applied = Array.isArray(res.body.applied) ? res.body.applied : [];
    if (applied.length > 0) {
      appendLog(hostId, `Synced DSH settings from local controller (${applied.join(", ")})`);
    }
    return {
      ok: true,
      applied,
      skipped: Array.isArray(res.body.skipped) ? res.body.skipped : [],
      errors: Array.isArray(res.body.errors) ? res.body.errors : []
    };
  }
  async function syncDshSettingsToAllRunning() {
    if (!isController || state.syncDshSettings === false) return { ok: true, results: {} };
    const results = {};
    const targets = [...hostsById.entries()].filter(([, host]) => host.status === "running").map(([hostId]) => hostId);
    await Promise.all(targets.map(async (hostId) => {
      results[hostId] = await syncDshSettingsToGuest(hostId).catch((error) => ({
        ok: false,
        error: error instanceof Error ? error.message : String(error)
      }));
    }));
    return { ok: true, results };
  }
  async function ensureGuestCookie(hostId, { forceRefresh = false } = {}) {
    const host = hostsById.get(hostId);
    if (host === void 0 || !Number.isInteger(host.port)) return null;
    if (!forceRefresh && typeof host.authCookie === "string" && host.authCookie !== "") {
      return host.authCookie;
    }
    if (forceRefresh || host.authUrl === null || !host.authUrl.includes("token=")) {
      if (host.token !== null) {
        const authRes = await postLoopbackJson(
          host.port,
          ROUTE_PATH,
          { action: "guest-auth-url" },
          { "x-dsh-workbench-ssh-token": host.token },
          4e3,
          { remotePort: host.remotePort ?? host.port }
        );
        if (authRes.ok && typeof authRes.body?.authUrl === "string" && authRes.body.authUrl.includes("token=")) {
          host.authUrl = rewriteUrlPort(authRes.body.authUrl, host.port);
        }
      }
    }
    if (typeof host.authUrl === "string" && host.authUrl.includes("token=")) {
      const exchanged = await exchangeLaunchCookie(host.authUrl, 5e3, {
        remotePort: host.remotePort ?? host.port
      });
      if (exchanged.ok && exchanged.cookie !== null) {
        host.authCookie = exchanged.cookie;
        return host.authCookie;
      }
    }
    return host.authCookie;
  }
  async function getProxyTarget(hostId) {
    const host = hostsById.get(hostId);
    if (host === void 0 || host.status !== "running" || !Number.isInteger(host.port)) {
      return null;
    }
    touchActivity(hostId);
    if (host.authCookie === null && (host.authUrl !== null || host.token !== null)) {
      await ensureGuestCookie(hostId).catch(() => null);
    }
    const remotePort = host.remotePort ?? host.port;
    return {
      hostId,
      port: host.port,
      remotePort,
      origin: `http://127.0.0.1:${remotePort}`,
      authCookie: host.authCookie
    };
  }
  function upsertCachedWorkspace(hostId, rawWorkspace) {
    const normalized = normalizeCachedWorkspace(rawWorkspace);
    if (normalized === null) return null;
    const list = Array.isArray(state.sshWorkspaces[hostId]) ? [...state.sshWorkspaces[hostId]] : [];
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
    state.sshWorkspaces[hostId] = list;
    writeState(state);
    return list[idx >= 0 ? idx : list.length - 1];
  }
  function replaceCachedWorkspaces(hostId, rawWorkspaces, { hasRunningSessions } = {}) {
    if (typeof hostId !== "string" || hostId.trim() === "" || !Array.isArray(rawWorkspaces)) return false;
    const prevList = Array.isArray(state.sshWorkspaces[hostId]) ? state.sshWorkspaces[hostId] : [];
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
    state.sshWorkspaces[hostId] = nextList;
    touchActivity(hostId, hasRunningSessions);
    writeState(state);
    return true;
  }
  function removeCachedWorkspace(hostId, { workspaceId = null, path = null } = {}) {
    const list = Array.isArray(state.sshWorkspaces[hostId]) ? state.sshWorkspaces[hostId] : [];
    if (list.length === 0) return false;
    const normPath = typeof path === "string" && path.trim() !== "" ? normalizeLinuxPath(path) : null;
    const next = list.filter((item) => {
      if (workspaceId !== null && item.workspaceId === workspaceId) return false;
      if (normPath !== null && item.path === normPath) return false;
      return true;
    });
    if (next.length === list.length) return false;
    if (next.length === 0) delete state.sshWorkspaces[hostId];
    else state.sshWorkspaces[hostId] = next;
    writeState(state);
    return true;
  }
  async function inspectHost(hostId) {
    const hostSpec = await assertValidHost(hostId);
    const script = [
      SSH_CLEAN_PATH_SH,
      "os_name=$(uname -s 2>/dev/null || echo unknown)",
      "arch_name=$(uname -m 2>/dev/null || echo x86_64)",
      "node_bin=$(command -v node 2>/dev/null || true)",
      'node_ver=""',
      '[ -n "$node_bin" ] && node_ver=$("$node_bin" -v 2>/dev/null || true)',
      "npm_bin=$(command -v npm 2>/dev/null || true)",
      "pnpm_bin=$(command -v pnpm 2>/dev/null || true)",
      'dsh_bin=""',
      'if [ -x "$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh" ]; then dsh_bin="$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh"; else dsh_bin=$(command -v dsh 2>/dev/null || true); fi',
      'dsh_ver=""',
      `if [ -f "$HOME/.dsh-ssh/runtime/node_modules/@deepseek-ai/dsh/package.json" ]; then dsh_ver=$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\\([^"]*\\)".*/\\1/p' "$HOME/.dsh-ssh/runtime/node_modules/@deepseek-ai/dsh/package.json" | head -n1); fi`,
      'web_pkg="$HOME/.dsh/profiles/web/package.json"',
      "has_cli_bridge=0",
      "has_ssh_bridge=0",
      'if [ -f "$web_pkg" ]; then grep -q "@dsh-workbench/cli-bridge" "$web_pkg" 2>/dev/null && has_cli_bridge=1; grep -q "@dsh-workbench/remote-ssh" "$web_pkg" 2>/dev/null && has_ssh_bridge=1; fi',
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
      'printf "HOME=%s\\nOS=%s\\nARCH=%s\\nNODE=%s\\nNODE_VER=%s\\nNPM=%s\\nPNPM=%s\\nDSH=%s\\nDSH_VER=%s\\nCLI_BRIDGE=%s\\nSSH_BRIDGE=%s\\nCLIS=%s\\n" "$HOME" "$os_name" "$arch_name" "$node_bin" "$node_ver" "$npm_bin" "$pnpm_bin" "$dsh_bin" "$dsh_ver" "$has_cli_bridge" "$has_ssh_bridge" "$clis"'
    ].join("\n");
    const res = await runSsh(hostSpec, "sh -s", {
      ...getSshExecOptions(),
      timeoutMs: 18e3,
      stdinText: script
    });
    if (!res.ok) {
      const info2 = {
        probedAt: Date.now(),
        ok: false,
        error: res.err || "SSH connection failed",
        os: null,
        home: null,
        arch: null,
        nodeBin: null,
        nodeVersion: null,
        nodeReady: false,
        dshBin: null,
        dshVersion: null,
        dshReady: false,
        hasCliBridge: false,
        hasSshBridge: false,
        clis: []
      };
      probeById.set(hostSpec.id, info2);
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
    const osName = kv.OS || "Linux";
    const isLinux = osName.toLowerCase() === "linux";
    const info = {
      probedAt: Date.now(),
      ok: isLinux,
      error: isLinux ? null : `Remote OS "${osName}" is not supported (Linux required).`,
      os: osName,
      home: kv.HOME || null,
      arch: kv.ARCH || "x86_64",
      nodeBin: kv.NODE || null,
      nodeVersion: kv.NODE_VER || null,
      nodeReady: Boolean(kv.NODE) && nodeSupportsDsh(kv.NODE_VER),
      npmBin: kv.NPM || null,
      pnpmBin: kv.PNPM || null,
      dshBin: kv.DSH || null,
      dshVersion: kv.DSH_VER || null,
      dshReady: isLinux && Boolean(kv.DSH) && nodeSupportsDsh(kv.NODE_VER),
      hasCliBridge: kv.CLI_BRIDGE === "1",
      hasSshBridge: kv.SSH_BRIDGE === "1",
      clis
    };
    probeById.set(hostSpec.id, info);
    return info;
  }
  async function syncGuestConfig(hostId) {
    const hostSpec = await assertValidHost(hostId);
    const guestCfg = {
      iconColorMode: state.iconColorMode,
      iconColor: resolveColor(state, hostSpec.id),
      hostColors: state.hostColors,
      showHostBadge: state.showHostBadge
    };
    const cmd = 'mkdir -p "$HOME/.dsh/dsh-workbench" && cat > "$HOME/.dsh/dsh-workbench/remote-ssh.json"';
    await runSsh(hostSpec, cmd, {
      ...getSshExecOptions(),
      timeoutMs: 12e3,
      stdinText: JSON.stringify(guestCfg, null, 2)
    });
  }
  function runSshStep(hostSpec, shScript, { timeoutMs = 10 * 6e4, envVars = {} } = {}) {
    return new Promise((resolveStep) => {
      const envPrefix = Object.entries(envVars).map(([k, v]) => `export ${k}=${JSON.stringify(String(v))}`).join("\n");
      const fullScript = `${envPrefix}
set -e
${SSH_CLEAN_PATH_SH}
${shScript}`.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      const { sshBinary, strictHostKeyChecking } = getSshExecOptions();
      const sshArgs = [
        ...buildSshArgs(hostSpec, { strictHostKeyChecking, batchMode: true, connectTimeout: 20 }),
        "sh -s"
      ];
      let child;
      try {
        child = spawn2(sshBinary || "ssh", sshArgs, {
          stdio: ["pipe", "pipe", "pipe"],
          windowsHide: true
        });
        child.stdin.on("error", () => {
        });
        child.stdin.end(fullScript, "utf8");
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        appendLog(hostSpec.id, `ERROR: ${msg}`);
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
        appendLog(hostSpec.id, "ERROR: step timed out");
        resolveStep({ ok: false, error: "Setup step timed out" });
      }, timeoutMs);
      if (typeof timer.unref === "function") timer.unref();
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk) => appendLog(hostSpec.id, chunk));
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (chunk) => {
        appendLog(hostSpec.id, chunk);
        tailErr = (tailErr + chunk).slice(-4e3);
      });
      child.on("error", (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        appendLog(hostSpec.id, `ERROR: ${error.message}`);
        resolveStep({ ok: false, error: error.message });
      });
      child.on("close", (code) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (code === 0) resolveStep({ ok: true });
        else resolveStep({ ok: false, error: tailErr.trim() || `SSH exited with code ${code}` });
      });
    });
  }
  async function uploadPluginToRemote(hostSpec, localPluginDir, pluginName) {
    const archive = createTarGzBuffer(localPluginDir, PLUGIN_PACKAGE_ENTRIES);
    const cmd = [
      `rm -rf "$HOME/.dsh-ssh/plugins/${pluginName}"`,
      `mkdir -p "$HOME/.dsh-ssh/plugins/${pluginName}"`,
      `tar -xzf - -C "$HOME/.dsh-ssh/plugins/${pluginName}"`,
      `_nm="$HOME/.dsh/profiles/web/node_modules/@dsh-workbench/${pluginName}"`,
      'if [ -d "$_nm" ]; then',
      '  _target=$(readlink -f "$_nm" 2>/dev/null || echo "$_nm")',
      `  _src_real=$(readlink -f "$HOME/.dsh-ssh/plugins/${pluginName}" 2>/dev/null || echo "$HOME/.dsh-ssh/plugins/${pluginName}")`,
      '  if [ "$_target" != "$_src_real" ]; then',
      `    for _item in package.json index.js client.js cordis.patch.yml icon.svg README.md locale docs; do [ -e "$HOME/.dsh-ssh/plugins/${pluginName}/$_item" ] && rm -rf "$_target/$_item" && cp -R "$HOME/.dsh-ssh/plugins/${pluginName}/$_item" "$_target/"; done`,
      "  fi",
      "fi"
    ].join(" && ");
    const res = await runSsh(hostSpec, cmd, {
      ...getSshExecOptions(),
      timeoutMs: 9e4,
      stdinBuffer: archive
    });
    if (!res.ok) {
      throw new Error(`Failed to upload plugin "${pluginName}": ${res.err}`);
    }
  }
  async function setupHost(hostId, { syncPluginsOnly = false } = {}) {
    const hostSpec = await assertValidHost(hostId);
    if (setupInFlight.has(hostSpec.id)) return setupInFlight.get(hostSpec.id);
    const host = getOrCreateHostEntry(hostSpec.id);
    const prevStatus = host.status;
    if (!syncPluginsOnly) {
      host.status = "deploying";
      host.lastError = null;
      host.logs = [];
    }
    const job = (async () => {
      try {
        if (!syncPluginsOnly) {
          appendLog(hostSpec.id, `=== Deploying Linux DSH Host on SSH "${hostSpec.label}" (${hostSpec.host}) ===`);
          const probe = await inspectHost(hostSpec.id);
          if (!probe.ok) {
            throw new Error(probe.error || "Unable to inspect remote SSH host.");
          }
          if (!probe.nodeReady) {
            const nodeVer = nodeSupportsDsh(state.nodeVersion) ? state.nodeVersion : DEFAULT_NODE_VERSION;
            appendLog(hostSpec.id, `Linux Node.js >= 24.9 not found; downloading portable Node.js v${nodeVer}...`);
            const nodeStep = await runSshStep(hostSpec, `
ARCH=$(uname -m)
case "$ARCH" in
  x86_64|amd64) NARCH="x64" ;;
  aarch64|arm64) NARCH="arm64" ;;
  *) echo "Unsupported architecture: $ARCH" >&2; exit 1 ;;
esac
mkdir -p "$HOME/.dsh-ssh/tmp" "$HOME/.dsh-ssh/node"
URL="https://nodejs.org/dist/v${nodeVer}/node-v${nodeVer}-linux-\${NARCH}.tar.gz"
TAR="$HOME/.dsh-ssh/tmp/node.tar.gz"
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
rm -rf "$HOME/.dsh-ssh/node"
mkdir -p "$HOME/.dsh-ssh/node"
tar -xzf "$TAR" --strip-components=1 -C "$HOME/.dsh-ssh/node"
rm -f "$TAR"
"$HOME/.dsh-ssh/node/bin/node" -v
`, { timeoutMs: 5 * 6e4 });
            if (!nodeStep.ok) throw new Error(`Node.js bootstrap failed: ${nodeStep.error}`);
          } else {
            appendLog(hostSpec.id, `Using remote Linux Node.js ${probe.nodeVersion} (${probe.nodeBin})`);
          }
          const dshVer = state.dshVersion || DEFAULT_DSH_VERSION;
          appendLog(hostSpec.id, `Installing @deepseek-ai/dsh@${dshVer} into ~/.dsh-ssh/runtime ...`);
          const dshStep = await runSshStep(hostSpec, `
mkdir -p "$HOME/.dsh-ssh/runtime"
cd "$HOME/.dsh-ssh/runtime"
if [ ! -f package.json ]; then
  printf '{"name":"dsh-ssh-runtime","private":true}\\n' > package.json
fi
npm install --no-audit --no-fund "@deepseek-ai/dsh@${dshVer}"
"$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh" --version || true
`, { timeoutMs: 10 * 6e4 });
          if (!dshStep.ok) throw new Error(`@deepseek-ai/dsh install failed: ${dshStep.error}`);
        }
        appendLog(hostSpec.id, 'Syncing dsh-workbench plugins to remote profile "web"...');
        await uploadPluginToRemote(hostSpec, PLUGIN_DIR, "remote-ssh");
        const pkgsToAdd = ['"$HOME/.dsh-ssh/plugins/remote-ssh"'];
        if (state.syncCliBridge && existsSync3(CLI_BRIDGE_DIR)) {
          await uploadPluginToRemote(hostSpec, CLI_BRIDGE_DIR, "cli-bridge");
          pkgsToAdd.push('"$HOME/.dsh-ssh/plugins/cli-bridge"');
        }
        if (!syncPluginsOnly) {
          const regStep = await runSshStep(hostSpec, [
            'DSH_BIN="$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh"',
            '[ -x "$DSH_BIN" ] || DSH_BIN=$(command -v dsh)',
            'if ! command -v pnpm >/dev/null 2>&1; then npm install --no-audit --no-fund --prefix "$HOME/.dsh-ssh/runtime" pnpm; fi',
            `"$DSH_BIN" plugin --profile web add ${pkgsToAdd.join(" ")}`
          ].join("\n"), { timeoutMs: 5 * 6e4 });
          if (!regStep.ok) throw new Error(`Plugin installation failed: ${regStep.error}`);
        }
        const localCreds = join4(DSH_HOME, ".credentials.yaml");
        if (!syncPluginsOnly && state.syncCredentials && existsSync3(localCreds)) {
          const credsContent = readFileSync4(localCreds, "utf8");
          const credRes = await runSsh(
            hostSpec,
            'mkdir -p "$HOME/.dsh" && if [ ! -f "$HOME/.dsh/.credentials.yaml" ]; then cat > "$HOME/.dsh/.credentials.yaml" && chmod 600 "$HOME/.dsh/.credentials.yaml" && echo "SYNCED"; fi',
            { ...getSshExecOptions(), timeoutMs: 15e3, stdinText: credsContent }
          );
          if (credRes.ok && credRes.out.includes("SYNCED")) {
            appendLog(hostSpec.id, "Synced DeepSeek credentials to remote ~/.dsh/.credentials.yaml");
          }
        }
        await syncGuestConfig(hostSpec.id).catch(() => {
        });
        const refreshed = await inspectHost(hostSpec.id);
        if (!syncPluginsOnly) {
          host.status = prevStatus === "running" ? "running" : prevStatus === "starting" ? "starting" : "stopped";
          appendLog(hostSpec.id, "=== Deployment complete ===");
        }
        return { ok: true, probe: refreshed };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!syncPluginsOnly) {
          host.status = "error";
          host.lastError = message;
        }
        appendLog(hostSpec.id, `ERROR: ${message}`);
        return { ok: false, error: message };
      } finally {
        setupInFlight.delete(hostSpec.id);
      }
    })();
    setupInFlight.set(hostSpec.id, job);
    return job;
  }
  async function allocateRemotePort(hostSpec, desiredPort) {
    const script = [
      SSH_CLEAN_PATH_SH,
      `node -e 'const net=require("net");const tryP=(p)=>new Promise((r)=>{const s=net.createServer();s.on("error",()=>r(null));s.listen(p,"127.0.0.1",()=>{const a=s.address().port;s.close(()=>r(a))})});(async()=>{const d=${Number.isInteger(desiredPort) ? desiredPort : 0};const p=(d>=1024&&d<=65535?await tryP(d):null)||await tryP(0);if(!p)process.exit(1);process.stdout.write(String(p))})()'`
    ].join("\n");
    const res = await runSsh(hostSpec, "sh -s", {
      ...getSshExecOptions(),
      timeoutMs: 12e3,
      stdinText: script
    });
    if (res.ok) {
      const parsed = Number(res.out.trim().split("\n").pop());
      if (Number.isInteger(parsed) && parsed >= 1024 && parsed <= 65535) return parsed;
    }
    return desiredPort;
  }
  async function registerRemoteWorkspace(hostId, linuxPath) {
    return callGuest(hostId, { action: "guest-create-workspace", path: linuxPath }, 1e4);
  }
  async function deleteRemoteWorkspace(hostId, workspaceId) {
    if (typeof workspaceId !== "string" || workspaceId.trim() === "") return { ok: false, skipped: true };
    return callGuest(hostId, { action: "guest-delete-workspace", workspaceId }, 1e4);
  }
  async function syncWorkspacesFromGuest(hostId) {
    const res = await callGuest(hostId, { action: "guest-list-workspaces" }, 1e4);
    if (!res.ok || !Array.isArray(res.body?.workspaces)) return { ok: false };
    const prevList = Array.isArray(state.sshWorkspaces[hostId]) ? state.sshWorkspaces[hostId] : [];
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
    state.sshWorkspaces[hostId] = merged;
    writeState(state);
    return { ok: true, workspaces: merged };
  }
  async function addSshWorkspace(hostId, rawLinuxPath) {
    const hostSpec = await assertValidHost(hostId);
    const linuxPath = normalizeLinuxPath(rawLinuxPath);
    if (!isHostRunning(hostSpec.id)) {
      const started = await startHost(hostSpec.id);
      if (!started.ok) {
        return { ok: false, error: started.error ?? `Failed to start Linux DSH Host on "${hostSpec.label}".` };
      }
    }
    const remote = await registerRemoteWorkspace(hostSpec.id, linuxPath);
    if (!remote.ok || remote.body?.ok !== true) {
      return { ok: false, error: remote.body?.error ?? `Failed to create workspace "${linuxPath}" on "${hostSpec.label}".` };
    }
    const created = remote.body.workspace ?? { workspaceId: null, path: linuxPath, title: workspaceTitleFromPath(linuxPath) };
    const saved = upsertCachedWorkspace(hostSpec.id, {
      workspaceId: created.workspaceId ?? null,
      path: created.path ?? linuxPath,
      title: created.title ?? workspaceTitleFromPath(created.path ?? linuxPath)
    });
    state.lastHost = hostSpec.id;
    state.lastPickerTab = "ssh";
    state.lastPathByHost[hostSpec.id] = saved?.path ?? linuxPath;
    writeState(state);
    return { ok: true, hostId: hostSpec.id, workspace: saved, host: serializeHost(hostSpec.id) };
  }
  async function removeSshWorkspace(hostId, { workspaceId = null, path = null } = {}) {
    const cleanId = typeof hostId === "string" ? hostId.trim() : "";
    if (cleanId === "") throw new Error("SSH host id is required.");
    let targetId = typeof workspaceId === "string" && workspaceId.trim() !== "" ? workspaceId.trim() : null;
    if (targetId === null && typeof path === "string" && path.trim() !== "") {
      const normPath = normalizeLinuxPath(path);
      const cached = (state.sshWorkspaces[cleanId] ?? []).find((item) => item.path === normPath);
      if (typeof cached?.workspaceId === "string" && cached.workspaceId !== "") {
        targetId = cached.workspaceId;
      }
    }
    if (isHostRunning(cleanId) && targetId !== null) {
      await deleteRemoteWorkspace(cleanId, targetId).catch(() => {
      });
    }
    removeCachedWorkspace(cleanId, { workspaceId: targetId, path });
    return { ok: true };
  }
  async function startHost(hostId) {
    const existing = startInFlight.get(hostId);
    if (existing !== void 0) return existing;
    const hostSpec = await assertValidHost(hostId);
    const inFlight = startInFlight.get(hostSpec.id);
    if (inFlight !== void 0) return inFlight;
    const host = getOrCreateHostEntry(hostSpec.id);
    if (host.status === "running" && host.url !== null) {
      const alive = await probeHttp(`${host.url}/`, 1500, `127.0.0.1:${host.remotePort ?? host.port}`);
      if (alive.ok) {
        if (alive.status === 401 && (host.authUrl === null || host.authCookie === null)) {
          await ensureGuestCookie(hostSpec.id, { forceRefresh: host.authCookie === null });
        }
        notifyHostChange(hostSpec.id, true);
        touchActivity(hostSpec.id);
        return { ok: true, host: serializeHost(hostSpec.id) };
      }
    }
    if (host.status === "deploying") {
      return { ok: false, error: `Remote SSH Host for "${hostSpec.label}" is already ${host.status}.` };
    }
    host.status = "starting";
    host.lastError = null;
    appendLog(hostSpec.id, `Preparing Linux DSH Host on SSH "${hostSpec.label}" (${hostSpec.host}) ...`);
    const job = (async () => {
      try {
        let probe = await inspectHost(hostSpec.id);
        if (host.status === "stopped") {
          return { ok: false, error: "Remote Linux DSH Host startup was cancelled." };
        }
        if (!probe.ok) {
          throw new Error(probe.error || `Cannot reach SSH host "${hostSpec.label}".`);
        }
        if (!probe.dshReady) {
          const deployed = await setupHost(hostSpec.id);
          if (!deployed.ok) return { ok: false, error: deployed.error ?? "Failed to deploy remote Linux DSH Host." };
          probe = deployed.probe;
          if (host.status === "stopped") {
            return { ok: false, error: "Remote Linux DSH Host startup was cancelled." };
          }
          host.status = "starting";
        } else {
          await syncGuestConfig(hostSpec.id).catch(() => {
          });
          if (probe.hasSshBridge || probe.hasCliBridge) {
            await setupHost(hostSpec.id, { syncPluginsOnly: true }).catch(() => {
            });
          }
        }
        if (host.status === "stopped") {
          return { ok: false, error: "Remote Linux DSH Host startup was cancelled." };
        }
        const existingLocalPref = state.portByHost[hostSpec.id];
        const usedLocalPorts = new Set([...hostsById.values()].map((item) => item.port).filter(Boolean));
        let desiredLocal = Number.isInteger(existingLocalPref) ? existingLocalPref : cfg.portBase ?? DEFAULT_PORT_BASE;
        while (usedLocalPorts.has(desiredLocal)) desiredLocal += 1;
        const localPort = await findFreePort(desiredLocal);
        const desiredRemote = Number.isInteger(state.remotePortByHost[hostSpec.id]) ? state.remotePortByHost[hostSpec.id] : localPort;
        const remotePort = await allocateRemotePort(hostSpec, desiredRemote);
        state.portByHost[hostSpec.id] = localPort;
        state.remotePortByHost[hostSpec.id] = remotePort;
        writeState(state);
        const token = randomBytes(16).toString("hex");
        const color = resolveColor(state, hostSpec.id);
        host.status = "starting";
        host.port = localPort;
        host.remotePort = remotePort;
        host.url = `http://127.0.0.1:${localPort}`;
        host.authUrl = null;
        host.authCookie = null;
        host.token = token;
        host.lastError = null;
        host.hasRunningSessions = false;
        appendLog(
          hostSpec.id,
          `Starting remote Linux DSH Host (remote 127.0.0.1:${remotePort} -> local tunnel 127.0.0.1:${localPort}) ...`
        );
        const launchScript = [
          SSH_CLEAN_PATH_SH,
          'mkdir -p "$HOME/.dsh-ssh"',
          `echo $$ > "$HOME/.dsh-ssh/host-${remotePort}.pid"`,
          `export DSH_WORKBENCH_SSH_HOST=${JSON.stringify(hostSpec.id)}`,
          `export DSH_WORKBENCH_SSH_HOST_LABEL=${JSON.stringify(hostSpec.label)}`,
          `export DSH_WORKBENCH_SSH_TOKEN=${JSON.stringify(token)}`,
          `export DSH_WORKBENCH_SSH_COLOR=${JSON.stringify(color)}`,
          `export DSH_WORKBENCH_SSH_BADGE=${state.showHostBadge ? "1" : "0"}`,
          'DSH_BIN="$HOME/.dsh-ssh/runtime/node_modules/.bin/dsh"',
          '[ -x "$DSH_BIN" ] || DSH_BIN=$(command -v dsh)',
          `exec "$DSH_BIN" --profile web --no-open --host 127.0.0.1 --port ${remotePort}`
        ].join("\n").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
        const { sshBinary, strictHostKeyChecking } = getSshExecOptions();
        const sshArgs = [
          ...buildSshArgs(hostSpec, {
            strictHostKeyChecking,
            forwardLocalPort: localPort,
            forwardRemotePort: remotePort,
            batchMode: true,
            connectTimeout: 20,
            serverAliveInterval: 15,
            serverAliveCountMax: 3
          }),
          "sh -s"
        ];
        let child;
        try {
          child = spawn2(sshBinary || "ssh", sshArgs, {
            stdio: ["pipe", "pipe", "pipe"],
            windowsHide: true
          });
          child.stdin.on("error", () => {
          });
          child.stdin.end(launchScript, "utf8");
        } catch (error) {
          host.status = "error";
          host.lastError = error instanceof Error ? error.message : String(error);
          appendLog(hostSpec.id, `Failed to spawn SSH tunnel: ${host.lastError}`);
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
            const found = extractAuthenticatedUrl(line, remotePort);
            if (found !== null) {
              host.authUrl = rewriteUrlPort(found, localPort);
              break;
            }
          }
        };
        child.stdout.setEncoding("utf8");
        child.stdout.on("data", (chunk) => {
          scanAuthOutput(chunk, false);
          appendLog(hostSpec.id, chunk);
        });
        child.stderr.setEncoding("utf8");
        child.stderr.on("data", (chunk) => {
          scanAuthOutput(chunk, true);
          appendLog(hostSpec.id, chunk);
        });
        child.on("error", (error) => {
          if (host.child !== child) return;
          host.status = "error";
          host.lastError = error.message;
          host.authCookie = null;
          host.child = null;
          host.pid = null;
          host.hasRunningSessions = false;
          notifyHostChange(hostSpec.id, false);
          appendLog(hostSpec.id, `SSH process error: ${error.message}`);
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
              host.lastError = `Remote SSH DSH Host exited (${signal ?? `code ${code}`})`;
            } else if (wasStarting) {
              host.lastError = "Remote SSH DSH Host exited before becoming ready";
            }
          }
          notifyHostChange(hostSpec.id, false);
          appendLog(hostSpec.id, `Remote SSH DSH Host exited (${signal ?? `code ${code}`})`);
        });
        const deadline = Date.now() + 6e4;
        while (Date.now() < deadline) {
          if (host.child !== child || host.status === "error" || host.status === "stopped") {
            return { ok: false, error: host.lastError ?? "Remote Linux DSH Host exited during startup." };
          }
          const check = await probeHttp(`${host.url}/`, 1500, `127.0.0.1:${remotePort}`);
          if (check.ok) {
            if (host.authUrl === null) {
              const authRes = await postLoopbackJson(
                localPort,
                ROUTE_PATH,
                { action: "guest-auth-url" },
                { "x-dsh-workbench-ssh-token": token },
                2e3,
                { remotePort }
              );
              if (authRes.ok && typeof authRes.body?.authUrl === "string" && authRes.body.authUrl.includes("token=")) {
                host.authUrl = rewriteUrlPort(authRes.body.authUrl, localPort);
              }
            }
            if (check.status !== 401 || host.authUrl !== null) {
              if (host.authUrl !== null) {
                const exchanged = await exchangeLaunchCookie(host.authUrl, 5e3, { remotePort });
                if (exchanged.ok && exchanged.cookie !== null) {
                  host.authCookie = exchanged.cookie;
                }
              }
              await syncDshSettingsToGuest(hostSpec.id, { allowStarting: true }).catch(() => {
              });
              host.status = "running";
              host.lastActivityAt = Date.now();
              notifyHostChange(hostSpec.id, true);
              appendLog(hostSpec.id, `Remote Linux DSH Host is ready via ${host.url}`);
              const cached = Array.isArray(state.sshWorkspaces[hostSpec.id]) ? [...state.sshWorkspaces[hostSpec.id]] : [];
              for (const ws of cached) {
                if (ws.workspaceId === null && typeof ws.path === "string") {
                  await registerRemoteWorkspace(hostSpec.id, ws.path).catch(() => {
                  });
                }
              }
              await syncWorkspacesFromGuest(hostSpec.id).catch(() => {
              });
              return { ok: true, host: serializeHost(hostSpec.id) };
            }
          }
          await new Promise((r) => setTimeout(r, 700));
        }
        host.status = "error";
        host.lastError = "Timed out waiting for remote Linux DSH Host to listen through SSH tunnel.";
        appendLog(hostSpec.id, `ERROR: ${host.lastError}`);
        return { ok: false, error: host.lastError };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (host.status !== "stopped") {
          host.status = "error";
          host.lastError = message;
        }
        appendLog(hostSpec.id, `ERROR: ${message}`);
        return { ok: false, error: message };
      } finally {
        startInFlight.delete(hostSpec.id);
      }
    })();
    startInFlight.set(hostSpec.id, job);
    return job;
  }
  async function stopHost(hostId) {
    const host = hostsById.get(hostId);
    if (host === void 0) return { ok: true, host: serializeHost(hostId) };
    const child = host.child;
    const remotePort = host.remotePort ?? host.port;
    host.status = "stopped";
    host.authUrl = null;
    host.authCookie = null;
    host.child = null;
    host.pid = null;
    host.startedAt = null;
    host.hasRunningSessions = false;
    notifyHostChange(hostId, false);
    if (child !== null) {
      try {
        child.kill();
      } catch {
      }
    }
    if (Number.isInteger(remotePort)) {
      const hostSpec = listMergedHosts().find((h) => h.id === hostId);
      if (hostSpec !== void 0) {
        const stopCmd = [
          `if [ -f "$HOME/.dsh-ssh/host-${remotePort}.pid" ]; then`,
          `  kill "$(cat "$HOME/.dsh-ssh/host-${remotePort}.pid")" 2>/dev/null || true;`,
          `  rm -f "$HOME/.dsh-ssh/host-${remotePort}.pid";`,
          "fi;",
          `fuser -k ${remotePort}/tcp 2>/dev/null || pkill -f "dsh.*--port ${remotePort}" 2>/dev/null || true`
        ].join(" ");
        await runSsh(hostSpec, stopCmd, { ...getSshExecOptions(), timeoutMs: 8e3 }).catch(() => {
        });
      }
    }
    appendLog(hostId, "Remote Linux DSH Host stopped.");
    return { ok: true, host: serializeHost(hostId) };
  }
  async function restartHost(hostId) {
    await stopHost(hostId);
    return startHost(hostId);
  }
  async function checkIdleHosts() {
    if (!isController) return;
    const limitMinutes = Number(state.idleSleepMinutes);
    if (!Number.isFinite(limitMinutes) || limitMinutes <= 0) return;
    const cutoff = Date.now() - limitMinutes * 6e4;
    for (const [hostId, host] of hostsById.entries()) {
      if (host.status !== "running" || host.hasRunningSessions) continue;
      const last = host.lastActivityAt ?? host.startedAt ?? 0;
      if (last > 0 && last < cutoff) {
        appendLog(hostId, `Auto-sleeping idle Remote SSH DSH Host after ${limitMinutes}m of inactivity.`);
        await stopHost(hostId).catch(() => {
        });
      }
    }
  }
  function serializeHost(hostId) {
    const entry = hostsById.get(hostId);
    if (entry === void 0) {
      return {
        status: "stopped",
        port: state.portByHost[hostId] ?? null,
        remotePort: state.remotePortByHost[hostId] ?? null,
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
      remotePort: entry.remotePort,
      url: entry.status === "running" ? entry.url : null,
      authUrl: entry.status === "running" ? entry.authUrl ?? entry.url : null,
      proxyPath: entry.status === "running" ? buildGuestProxyPath(hostId) : null,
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
      const envColor = typeof process.env.DSH_WORKBENCH_SSH_COLOR === "string" && process.env.DSH_WORKBENCH_SSH_COLOR !== "" ? normalizeHexColor(process.env.DSH_WORKBENCH_SSH_COLOR, resolveColor(state, guestHost)) : resolveColor(state, guestHost);
      const envBadge = process.env.DSH_WORKBENCH_SSH_BADGE !== void 0 ? process.env.DSH_WORKBENCH_SSH_BADGE !== "0" : state.showHostBadge;
      return {
        mode: "guest",
        platform: process.platform,
        guestHost,
        guestHostLabel: guestHostLabel || guestHost,
        settings: {
          iconColorMode: state.iconColorMode,
          iconColor: envColor,
          hostColors: state.hostColors,
          showHostBadge: envBadge
        },
        hosts: [],
        sshWorkspaces: {}
      };
    }
    const hiddenSet = new Set((state.hiddenHosts ?? []).map((item) => item.toLowerCase()));
    const merged = listMergedHosts();
    const hosts = merged.map((item) => {
      const probe = probeById.get(item.id) ?? null;
      return {
        ...item,
        hidden: item.source === "ssh-config" && hiddenSet.has(item.id.toLowerCase()),
        color: resolveColor(state, item.id),
        defaultColor: defaultColorForHost(item.id),
        probe,
        hostState: serializeHost(item.id)
      };
    });
    return {
      mode: isController ? "controller" : "unsupported",
      platform: process.platform,
      guestHost: null,
      guestHostLabel: null,
      cliBridgeAvailable: existsSync3(CLI_BRIDGE_DIR),
      settings: {
        iconColorMode: state.iconColorMode,
        iconColor: state.iconColor,
        hostColors: state.hostColors,
        showHostBadge: state.showHostBadge,
        defaultPickerTab: state.defaultPickerTab,
        lastPickerTab: state.lastPickerTab,
        lastHost: state.lastHost,
        lastPathByHost: state.lastPathByHost,
        useSshConfig: state.useSshConfig,
        hiddenHosts: state.hiddenHosts,
        strictHostKeyChecking: state.strictHostKeyChecking,
        sshBinary: state.sshBinary,
        syncCliBridge: state.syncCliBridge,
        syncCredentials: state.syncCredentials,
        syncDshSettings: state.syncDshSettings,
        idleSleepMinutes: state.idleSleepMinutes,
        dshVersion: state.dshVersion,
        nodeVersion: state.nodeVersion
      },
      hosts,
      sshWorkspaces: state.sshWorkspaces
    };
  }
  function updateSettings(patch) {
    if (patch === null || typeof patch !== "object") return;
    if (patch.iconColorMode === "unified" || patch.iconColorMode === "per-host") {
      state.iconColorMode = patch.iconColorMode;
    }
    if (typeof patch.iconColor === "string") {
      state.iconColor = normalizeHexColor(patch.iconColor, state.iconColor);
    }
    if (patch.hostColors !== null && typeof patch.hostColors === "object") {
      const next = { ...state.hostColors };
      for (const [k, v] of Object.entries(patch.hostColors)) {
        if (v === null || v === "") delete next[k];
        else if (typeof v === "string") next[k] = normalizeHexColor(v, defaultColorForHost(k));
      }
      state.hostColors = next;
    }
    if (typeof patch.showHostBadge === "boolean") state.showHostBadge = patch.showHostBadge;
    if (["remember", "ssh", "local"].includes(patch.defaultPickerTab)) state.defaultPickerTab = patch.defaultPickerTab;
    if (patch.lastPickerTab === "ssh" || patch.lastPickerTab === "local") state.lastPickerTab = patch.lastPickerTab;
    if (typeof patch.lastHost === "string" && patch.lastHost !== "") state.lastHost = patch.lastHost;
    if (typeof patch.useSshConfig === "boolean") {
      state.useSshConfig = patch.useSshConfig;
      cachedConfigHosts = state.useSshConfig ? loadSshConfigHosts() : [];
    }
    if (["accept-new", "yes", "no"].includes(patch.strictHostKeyChecking)) {
      state.strictHostKeyChecking = patch.strictHostKeyChecking;
    }
    if (typeof patch.sshBinary === "string" && patch.sshBinary.trim() !== "") {
      state.sshBinary = patch.sshBinary.trim();
    }
    const prevSyncDsh = state.syncDshSettings;
    if (typeof patch.syncCliBridge === "boolean") state.syncCliBridge = patch.syncCliBridge;
    if (typeof patch.syncCredentials === "boolean") state.syncCredentials = patch.syncCredentials;
    if (typeof patch.syncDshSettings === "boolean") state.syncDshSettings = patch.syncDshSettings;
    if (patch.idleSleepMinutes !== void 0) {
      const n = Number(patch.idleSleepMinutes);
      if (Number.isFinite(n) && n >= 0 && n <= 1440) state.idleSleepMinutes = Math.round(n);
    }
    if (typeof patch.dshVersion === "string" && patch.dshVersion.trim() !== "") state.dshVersion = patch.dshVersion.trim();
    if (typeof patch.nodeVersion === "string" && patch.nodeVersion.trim() !== "") state.nodeVersion = patch.nodeVersion.trim();
    if (Array.isArray(patch.hiddenHosts)) {
      state.hiddenHosts = patch.hiddenHosts.map((h) => String(h).trim()).filter(Boolean);
    }
    writeState(state);
    if (isController) {
      for (const [hostId, host] of hostsById.entries()) {
        if (host.status === "running") void syncGuestConfig(hostId).catch(() => {
        });
      }
      if (state.syncDshSettings && !prevSyncDsh) {
        void syncDshSettingsToAllRunning().catch(() => {
        });
      }
    }
  }
  return {
    hostsById,
    getSshExecOptions,
    onHostChange,
    ensureGuestCookie,
    getProxyTarget,
    isHostRunning,
    callGuest,
    touchActivity,
    listHosts,
    listMergedHosts,
    assertValidHost,
    addHost,
    updateHost,
    removeHost,
    inspectHost,
    syncGuestConfig,
    syncDshSettingsToGuest,
    syncDshSettingsToAllRunning,
    setupHost,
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
    addSshWorkspace,
    removeSshWorkspace,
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

// plugins/remote-ssh/src/host/guest-proxy.js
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
  const encodedHost = slashIdx < 0 ? remainder : remainder.slice(0, slashIdx);
  if (encodedHost === "") return null;
  let hostId;
  try {
    hostId = decodeURIComponent(encodedHost);
  } catch {
    return null;
  }
  if (hostId.trim() === "") return null;
  const hasTrailingSlash = slashIdx >= 0;
  const upstreamPath = slashIdx < 0 ? "/" : remainder.slice(slashIdx) || "/";
  return { hostId, encodedHost, hasTrailingSlash, upstreamPath };
}
function patchGuestIndexHtml(html, { localOrigin, proxyPrefix }) {
  const streamTarget = JSON.stringify(`${localOrigin}${proxyPrefix}`).replaceAll("<", "\\u003c");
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
function resolveUpstreamPort(target) {
  return Number.isInteger(target.remotePort) ? target.remotePort : target.port;
}
function buildUpstreamRequestHeaders(reqHeaders, target, { stripConditional = false } = {}) {
  const out = {};
  for (const [rawKey, rawValue] of Object.entries(reqHeaders ?? {})) {
    const key = rawKey.toLowerCase();
    if (HOP_BY_HOP_REQ_HEADERS.has(key) || rawValue === void 0) continue;
    if (stripConditional && (key === "if-none-match" || key === "if-modified-since")) continue;
    out[key] = rawValue;
  }
  const upstreamPort = resolveUpstreamPort(target);
  out.host = `127.0.0.1:${upstreamPort}`;
  out.origin = `http://127.0.0.1:${upstreamPort}`;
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
function resolveLocalOrigin(webServer, req) {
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
  async function refreshProxyTarget(hostId, rejected) {
    if (typeof hostManager.ensureGuestCookie !== "function") return null;
    const current = await hostManager.getProxyTarget(hostId);
    if (current === null || current.port !== rejected.port) return null;
    if (current.authCookie && current.authCookie !== rejected.authCookie) return current;
    let refresh = cookieRefreshes.get(hostId);
    if (refresh?.port !== current.port) {
      const pending = hostManager.ensureGuestCookie(hostId, { forceRefresh: true });
      refresh = { port: current.port, pending };
      cookieRefreshes.set(hostId, refresh);
    }
    try {
      const freshCookie = await refresh.pending;
      if (!freshCookie || freshCookie === rejected.authCookie) return null;
      const latest = await hostManager.getProxyTarget(hostId);
      return latest?.port === current.port ? { ...latest, authCookie: freshCookie } : null;
    } finally {
      if (cookieRefreshes.get(hostId) === refresh) cookieRefreshes.delete(hostId);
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
        location: `${GUEST_PROXY_PREFIX}/${parsed.encodedHost}/${parsedUrl.search}`,
        "cache-control": "no-store"
      });
      res.end();
      return;
    }
    const target = await hostManager.getProxyTarget(parsed.hostId);
    if (target === null) {
      res.writeHead(503, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end(`Remote SSH Linux DSH Host for "${parsed.hostId}" is not running.`);
      return;
    }
    const method = req.method ?? "GET";
    const canRetryOn401 = method === "GET" || method === "HEAD";
    const isIndexPath = method === "GET" && (parsed.upstreamPath === "/" || parsed.upstreamPath === "/index.html");
    const isPatchableScriptPath = method === "GET" && PATCHABLE_SCRIPT_PATH_RE.test(parsed.upstreamPath);
    const upstreamPathWithSearch = `${parsed.upstreamPath}${parsedUrl.search}`;
    const proxyPrefix = buildGuestProxyPath(parsed.hostId);
    const localOrigin = resolveLocalOrigin(webServer, req);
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
          void refreshProxyTarget(parsed.hostId, currentTarget).then((freshTarget) => {
            if (freshTarget !== null) {
              return forwardOnce(freshTarget, false);
            }
            if (!res.headersSent) {
              res.writeHead(401, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
              res.end("Remote SSH Linux DSH Host authentication failed; restart the Remote SSH Host in Settings.");
            }
            return void 0;
          }).catch(() => {
            if (!res.headersSent) {
              res.writeHead(502, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
              res.end("Failed to refresh Remote SSH Linux DSH Host session.");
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
              res.end("Remote SSH Linux DSH Host response error.");
            } else {
              res.destroy();
            }
            done();
          });
          upstreamRes.on("end", () => {
            const rawText = Buffer.concat(chunks).toString("utf8");
            const patched = isIndexHtml ? patchGuestIndexHtml(rawText, { localOrigin, proxyPrefix }) : patchGuestEntryScript(rawText);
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
          res.end(`Failed to reach Remote SSH Linux DSH Host for "${parsed.hostId}".`);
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
  async function proxyUpgradeRequest(hostId, req, clientSocket, head, peer) {
    const admitted = admitProxyRequest(ctx, req, peer);
    if (!admitted.ok) {
      writeSocketRejection(clientSocket, admitted.status);
      return;
    }
    const target = await hostManager.getProxyTarget(hostId);
    if (target === null) {
      writeSocketRejection(clientSocket, 503);
      return;
    }
    const search = new URL(req.url ?? "/", "http://dsh.invalid").search;
    const connect = (currentTarget, retryAuth) => {
      if (clientSocket.destroyed) return;
      const upstreamPort = resolveUpstreamPort(currentTarget);
      const headers = {
        host: `127.0.0.1:${upstreamPort}`,
        origin: `http://127.0.0.1:${upstreamPort}`,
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
          void refreshProxyTarget(hostId, currentTarget).then((freshTarget) => {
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
    const syncUpgradeRoute = (hostId, running) => {
      const existing = upgradeDisposers.get(hostId);
      if (!running || activeWebServer === null || typeof activeWebServer.registerUpgrade !== "function") {
        if (existing !== void 0) {
          upgradeDisposers.delete(hostId);
          try {
            existing();
          } catch {
          }
        }
        return;
      }
      if (existing !== void 0) return;
      const upgradePath = `${GUEST_PROXY_PREFIX}/${encodeURIComponent(hostId)}${REMOTE_STREAM_MUX_PATH}`;
      try {
        const dispose = activeWebServer.registerUpgrade({
          path: upgradePath,
          handler: (req, socket, head, peer) => proxyUpgradeRequest(hostId, req, socket, head, peer)
        });
        upgradeDisposers.set(hostId, dispose);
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
      if (hostManager.hostsById instanceof Map) {
        for (const [hostId, entry] of hostManager.hostsById.entries()) {
          if (entry?.status === "running") syncUpgradeRoute(hostId, true);
        }
      }
    };
    const offHostChange = typeof hostManager.onHostChange === "function" ? hostManager.onHostChange((hostId, running) => syncUpgradeRoute(hostId, running)) : () => {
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
  }, "dsh-workbench-remote-ssh: guest reverse proxy");
}

// plugins/remote-ssh/src/host/linux-fs.js
import { mkdirSync as mkdirSync2, readdirSync as readdirSync2, realpathSync, statSync as statSync2 } from "node:fs";
import { homedir as homedir4 } from "node:os";
import { dirname as dirname4, join as join5, resolve as resolve3 } from "node:path";
function listLocalLinuxDir(rawPath, showHidden = false) {
  const home = homedir4();
  const raw = typeof rawPath === "string" ? rawPath.trim() : "";
  let target;
  if (raw === "" || raw === "~") target = home;
  else if (raw.startsWith("~/")) target = join5(home, raw.slice(2));
  else target = raw;
  target = resolve3(target);
  let st;
  try {
    st = statSync2(target);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : `Not accessible: ${target}`, home };
  }
  if (!st.isDirectory()) {
    return { ok: false, error: `Not a directory: ${target}`, home };
  }
  let dirEntries;
  try {
    dirEntries = readdirSync2(target, { withFileTypes: true });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error), home };
  }
  const entries = [];
  let truncated = false;
  for (const dirent of dirEntries) {
    const name = dirent.name;
    if (!showHidden && name.startsWith(".")) continue;
    const full = join5(target, name);
    let isDir = dirent.isDirectory();
    const isSymlink = dirent.isSymbolicLink();
    if (!isDir && isSymlink) {
      try {
        isDir = statSync2(full).isDirectory();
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
  const parent = target === "/" ? null : dirname4(target);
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
  const home = homedir4();
  const rawBase = typeof parentPath === "string" ? parentPath.trim() : "";
  const base = rawBase === "" || rawBase === "~" ? home : rawBase.startsWith("~/") ? join5(home, rawBase.slice(2)) : rawBase;
  const target = resolve3(base, cleanName);
  mkdirSync2(target, { recursive: true });
  let canonical = target;
  try {
    canonical = realpathSync(target);
  } catch {
  }
  return { path: canonical };
}
function shellQuote(value) {
  return `'${String(value ?? "").replace(/'/g, `'\\''`)}'`;
}
function createRemoteFs({ assertValidHost, callGuest, isHostRunning, getSshExecOptions }) {
  async function listRemoteDir(hostId, rawPath, showHidden = false) {
    const hostSpec = await assertValidHost(hostId);
    const targetArg = typeof rawPath === "string" && rawPath.trim() !== "" ? rawPath.trim() : "~";
    if (typeof isHostRunning === "function" && isHostRunning(hostSpec.id) && typeof callGuest === "function") {
      const remote = await callGuest(hostSpec.id, {
        action: "guest-list-dir",
        path: targetArg,
        showHidden: showHidden === true
      }, 1e4);
      if (remote.ok && remote.body !== null && typeof remote.body === "object") {
        if (remote.body.ok === true) {
          return {
            ok: true,
            hostId: hostSpec.id,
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
    const sshOpts = typeof getSshExecOptions === "function" ? getSshExecOptions() : {};
    const shScript = `
raw=${shellQuote(targetArg)}
show_hidden=${showHidden ? "1" : "0"}
if command -v python3 >/dev/null 2>&1; then
  python3 - "$raw" "$show_hidden" <<'PYEOF'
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
PYEOF
  exit 0
fi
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
    const res = await runSsh(hostSpec, "sh -s", { ...sshOpts, timeoutMs: 15e3, stdinText: shScript });
    if (!res.ok) return { ok: false, error: res.err || "Failed to list remote directory." };
    const trimmed = res.out.trim();
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.ok) {
          return {
            ok: true,
            hostId: hostSpec.id,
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
      hostId: hostSpec.id,
      path: curPath,
      parent,
      home,
      truncated: false,
      entries,
      viaGuestHost: false
    };
  }
  async function createRemoteDir(hostId, parentPath, folderName) {
    const hostSpec = await assertValidHost(hostId);
    const cleanName = String(folderName ?? "").trim();
    if (cleanName === "" || cleanName === "." || cleanName === ".." || /[/\\\0]/.test(cleanName)) {
      throw new Error("Invalid folder name.");
    }
    const base = typeof parentPath === "string" && parentPath.trim() !== "" ? parentPath.trim() : "~";
    if (typeof isHostRunning === "function" && isHostRunning(hostSpec.id) && typeof callGuest === "function") {
      const remote = await callGuest(hostSpec.id, {
        action: "guest-mkdir",
        parentPath: base,
        name: cleanName
      }, 1e4);
      if (remote.ok && remote.body?.ok === true && typeof remote.body.path === "string") {
        return { path: remote.body.path, viaGuestHost: true };
      }
    }
    const sshOpts = typeof getSshExecOptions === "function" ? getSshExecOptions() : {};
    const sh = `base=${shellQuote(base)}; name=${shellQuote(cleanName)}; [ "$base" = "~" ] && base="$HOME"; target="\${base%/}/$name"; mkdir -p -- "$target" && cd "$target" && pwd -P`;
    const res = await runSsh(hostSpec, "sh -s", { ...sshOpts, timeoutMs: 12e3, stdinText: sh });
    if (!res.ok) throw new Error(res.err || "Failed to create remote directory.");
    const createdPath = res.out.trim().split("\n").pop() ?? `${base.replace(/\/+$/, "")}/${cleanName}`;
    return { path: createdPath, viaGuestHost: false };
  }
  return { listRemoteDir, createRemoteDir };
}

// plugins/remote-ssh/src/host/http.js
function registerHttpRoute(ctx, {
  nonce,
  guestToken,
  isGuest,
  isController,
  guestHost,
  guestHostLabel,
  hostManager,
  remoteFs
}) {
  const requestAllowed = createRequestAllowed({
    ctx,
    headerName: "x-dsh-workbench-remote-ssh",
    nonce,
    extraCheck: (req) => {
      if (!isGuest || guestToken === null) return false;
      const provided = req.headers["x-dsh-workbench-ssh-token"];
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
          const provided = req?.headers instanceof Headers ? req.headers.get("x-dsh-workbench-ssh-token") : req?.headers?.["x-dsh-workbench-ssh-token"];
          return guestToken !== null && typeof provided === "string" && provided === guestToken ? "anonymous" : "required";
        } : "required",
        handler: async (req, res) => {
          if (!requestAllowed(req)) {
            jsonResponse(res, 403, { ok: false, error: "forbidden" });
            return;
          }
          try {
            if (req.method === "GET") {
              if (isController) {
                await hostManager.listHosts();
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
              jsonResponse(res, 200, { ok: true, hostId: guestHost, workspaces });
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
            if (!isController) {
              jsonResponse(res, 400, { ok: false, error: "Remote SSH Host management is not available in guest mode." });
              return;
            }
            if (action === "refresh") {
              const hosts = await hostManager.listHosts();
              if (payload?.deep === true) {
                const hiddenSet = new Set((hostManager.snapshot().settings?.hiddenHosts ?? []).map((h) => h.toLowerCase()));
                const visible = hosts.filter((h) => !(h.source === "ssh-config" && hiddenSet.has(h.id.toLowerCase())));
                await Promise.all(visible.map((h) => hostManager.inspectHost(h.id).catch(() => null)));
              }
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "add-host") {
              const host = hostManager.addHost(payload?.host ?? payload);
              jsonResponse(res, 200, { ok: true, nonce, host, state: hostManager.snapshot() });
              return;
            }
            if (action === "update-host") {
              const host = hostManager.updateHost(payload?.hostId, payload?.patch ?? payload);
              jsonResponse(res, 200, { ok: true, nonce, host, state: hostManager.snapshot() });
              return;
            }
            if (action === "remove-host") {
              const result = await hostManager.removeHost(payload?.hostId);
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "inspect") {
              const probe = await hostManager.inspectHost(payload?.hostId);
              jsonResponse(res, 200, { ok: true, nonce, probe, state: hostManager.snapshot() });
              return;
            }
            if (action === "list-dir") {
              const result = await remoteFs.listRemoteDir(payload?.hostId, payload?.path, payload?.showHidden === true);
              jsonResponse(res, 200, { ...result, nonce });
              return;
            }
            if (action === "mkdir") {
              const created = await remoteFs.createRemoteDir(payload?.hostId, payload?.parentPath, payload?.name);
              jsonResponse(res, 200, { ok: true, nonce, ...created });
              return;
            }
            if (action === "add-ssh-workspace") {
              const result = await hostManager.addSshWorkspace(payload?.hostId, payload?.linuxPath);
              jsonResponse(res, result.ok ? 200 : 500, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "remove-ssh-workspace") {
              const result = await hostManager.removeSshWorkspace(payload?.hostId, {
                workspaceId: typeof payload?.workspaceId === "string" ? payload.workspaceId : null,
                path: typeof payload?.path === "string" ? payload.path : null
              });
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "sync-ssh-snapshot") {
              hostManager.replaceCachedWorkspaces(payload?.hostId, payload?.workspaces, {
                hasRunningSessions: typeof payload?.hasRunningSessions === "boolean" ? payload.hasRunningSessions : void 0
              });
              jsonResponse(res, 200, { ok: true, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "sync-workspaces-from-host") {
              const result = await hostManager.syncWorkspacesFromGuest(payload?.hostId);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "setup-host") {
              const result = await hostManager.setupHost(payload?.hostId);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "start-host") {
              const result = await hostManager.startHost(payload?.hostId);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "stop-host") {
              const result = await hostManager.stopHost(payload?.hostId);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "restart-host") {
              const result = await hostManager.restartHost(payload?.hostId);
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "sync-dsh-settings") {
              const result = typeof payload?.hostId === "string" && payload.hostId.trim() !== "" ? await hostManager.syncDshSettingsToGuest(payload.hostId.trim()) : await hostManager.syncDshSettingsToAllRunning();
              jsonResponse(res, 200, { ...result, nonce, state: hostManager.snapshot() });
              return;
            }
            if (action === "sync-workspace") {
              const result = await hostManager.registerRemoteWorkspace(payload?.hostId, payload?.linuxPath);
              if (result.ok && result.body?.workspace) {
                hostManager.upsertCachedWorkspace(payload?.hostId, result.body.workspace);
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
          name: "__DSH_WORKBENCH_REMOTE_SSH__",
          value: {
            endpoint: ROUTE_PATH,
            nonce,
            mode: isGuest ? "guest" : isController ? "controller" : "unsupported",
            guestHost,
            guestHostLabel: guestHostLabel || guestHost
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
  }, "dsh-workbench-remote-ssh: http route");
  if (isController) {
    registerGuestProxy(ctx, { hostManager });
  }
}

// plugins/remote-ssh/src/host/index.js
var inject = [];
function apply(ctx, config) {
  const cfg = config !== null && typeof config === "object" ? config : {};
  const guestHost = detectCurrentSshHost();
  const guestHostLabel = detectCurrentSshHostLabel();
  const isGuest = guestHost !== null;
  const isWslGuest = typeof process.env.DSH_WORKBENCH_WSL_DISTRO === "string" && process.env.DSH_WORKBENCH_WSL_DISTRO.trim() !== "";
  const isController = !isGuest && !isWslGuest;
  const state = readState(cfg);
  const nonce = randomBytes2(16).toString("hex");
  const guestToken = typeof process.env.DSH_WORKBENCH_SSH_TOKEN === "string" && process.env.DSH_WORKBENCH_SSH_TOKEN !== "" ? process.env.DSH_WORKBENCH_SSH_TOKEN : null;
  const hostManager = createHostManager({
    ctx,
    cfg,
    state,
    isController,
    isGuest,
    guestHost,
    guestHostLabel
  });
  const remoteFs = createRemoteFs({
    assertValidHost: hostManager.assertValidHost,
    callGuest: hostManager.callGuest,
    isHostRunning: hostManager.isHostRunning,
    getSshExecOptions: hostManager.getSshExecOptions
  });
  registerHttpRoute(ctx, {
    nonce,
    guestToken,
    isGuest,
    isController,
    guestHost,
    guestHostLabel,
    hostManager,
    remoteFs
  });
  ctx.effect(() => {
    let disposed = false;
    let idleTimer = null;
    let settingsSyncTimer = null;
    let offSettings = null;
    if (isController) {
      void (async () => {
        const hosts = await hostManager.listHosts();
        if (disposed) return;
        const hiddenSet = new Set(state.hiddenHosts.map((item) => item.toLowerCase()));
        const autoConnect = cfg.autoConnectOnBoot !== false;
        for (const item of hosts) {
          if (item.source === "ssh-config" && hiddenSet.has(item.id.toLowerCase())) continue;
          const savedWorkspaces = state.sshWorkspaces?.[item.id];
          const hasWorkspaces = Array.isArray(savedWorkspaces) && savedWorkspaces.length > 0;
          if (autoConnect && hasWorkspaces) {
            void hostManager.startHost(item.id).catch(() => {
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
      for (const hostId of [...hostManager.hostsById.keys()]) {
        void hostManager.stopHost(hostId).catch(() => {
        });
      }
    };
  }, "dsh-workbench-remote-ssh: lifecycle");
}
export {
  apply,
  buildSshArgs,
  inject,
  parseSshConfig,
  parseSshTargetInput
};
