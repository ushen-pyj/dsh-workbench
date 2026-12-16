// Auto-generated from plugins/cli-bridge/src/host/ — run `pnpm build` after editing src/.

// plugins/cli-bridge/src/host/acp.js
import { spawn as spawn2 } from "node:child_process";
import { readFileSync as readFileSync3 } from "node:fs";
import { homedir as homedir3 } from "node:os";
import { join as join4 } from "node:path";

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

// plugins/cli-bridge/src/host/constants.js
var CURRENT_WSL_DISTRO = detectCurrentWslDistro();
var ROUTE_PREFIX = "dsh-workbench-";
var STATE_FILE = join(process.env.DSH_HOME ?? join(homedir(), ".dsh"), "dsh-workbench", "cli-bridge.json");
var MODELS_CACHE_FILE = join(process.env.DSH_HOME ?? join(homedir(), ".dsh"), "dsh-workbench", "cli-bridge-models-cache.json");
var ROUTE_PATH = "/plugin/dsh-workbench/cli-bridge";
var DEFAULT_TIMEOUT_MS = 0;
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
  return SANDBOX_MODES.has(mode) ? mode : "read-only";
}

// plugins/cli-bridge/src/host/tool-summary.js
function shortValue(value, maxLen = 160) {
  if (value === void 0 || value === null) return "";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (typeof text !== "string") return "";
  const collapsed = text.replace(/\s+/g, " ").trim();
  return collapsed.length > maxLen ? `${collapsed.slice(0, maxLen)}\u2026` : collapsed;
}
function describeToolOutput(output) {
  if (typeof output !== "string" || output.trim() === "") return "";
  const text = output.replace(/\r/g, "").replace(/\s+/g, " ").trim();
  if (text === "") return "";
  return text.length > 240 ? `${text.slice(0, 240)}\u2026` : text;
}
function inlineCode(text) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean === "") return "";
  const ticks = clean.includes("`") ? "``" : "`";
  const padded = clean.startsWith("`") || clean.endsWith("`") ? ` ${clean} ` : clean;
  return `${ticks}${padded}${ticks}`;
}
function unquote(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (trimmed.length >= 2) {
    if (trimmed.startsWith('"') && trimmed.endsWith('"') || trimmed.startsWith("'") && trimmed.endsWith("'")) {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
}
function shortPath(rawPath) {
  if (typeof rawPath !== "string") return "";
  const cleaned = unquote(rawPath).replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\.\//, "").replace(/\/$/, "");
  if (cleaned === "" || cleaned === ".") return ".";
  if (/^[a-zA-Z]:$/.test(cleaned)) return `${cleaned}/`;
  const parts = cleaned.split("/").filter((part) => part !== "" && part !== ".");
  if (parts.length === 0) return cleaned;
  if (parts.length <= 2) return parts.join("/");
  return parts.slice(-2).join("/");
}
function uniqueList(items, limit = 3) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of items) {
    const item = typeof raw === "string" ? raw.trim() : "";
    if (item === "" || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}
function formatList(items, totalCount = items.length) {
  if (items.length === 0) return "";
  const extra = totalCount > items.length ? ` \u7B49 ${totalCount} \u9879` : "";
  return `${items.join("\u3001")}${extra}`;
}
function truncateText(text, maxLen = 88) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen)}\u2026`;
}
function formatToolBlock(summary, detail = "", prefix = "") {
  const head = `\u25B8 ${prefix}${summary.replace(/^▸\s*/, "").trim()}`;
  const cleanDetail = shortValue(detail, 420);
  if (cleanDetail === "" || cleanDetail === summary.trim()) {
    return `${head}
`;
  }
  return `${head}  
${inlineCode(cleanDetail)}
`;
}
function unwrapShellWrapper(command) {
  if (typeof command !== "string") return "";
  let current = command.replace(/\r\n/g, "\n").trim();
  for (let depth = 0; depth < 3; depth += 1) {
    const posix2 = /^(?:\/\S*\/)?(?:ba|z|da|a)?sh(?:\.exe)?\s+(?:-[a-zA-Z]+\s+)*-[a-zA-Z]*c\s+([\s\S]+)$/.exec(current);
    if (posix2 !== null) {
      const inner = posix2[1].trim();
      const unwrapped = unquoteShellArg(inner);
      if (unwrapped !== "" && unwrapped !== current) {
        current = unwrapped;
        continue;
      }
    }
    const pwsh = /^(?:powershell(?:\.exe)?|pwsh(?:\.exe)?)\s+(?:-[A-Za-z]+(?:\s+(?!-Command\b|-c\b)\S+)?\s+)*(?:-Command|-c)\s+([\s\S]+)$/i.exec(current);
    if (pwsh !== null) {
      const inner = pwsh[1].trim();
      const unwrapped = unquoteShellArg(inner);
      if (unwrapped !== "" && unwrapped !== current) {
        current = unwrapped;
        continue;
      }
    }
    const cmd = /^cmd(?:\.exe)?\s+\/[a-zA-Z]*c\s+([\s\S]+)$/i.exec(current);
    if (cmd !== null) {
      const inner = cmd[1].trim();
      const unwrapped = unquoteShellArg(inner);
      if (unwrapped !== "" && unwrapped !== current) {
        current = unwrapped;
        continue;
      }
    }
    break;
  }
  return current.trim();
}
function unquoteShellArg(raw) {
  if (raw.length < 2) return raw;
  const first = raw[0];
  const last = raw[raw.length - 1];
  if (first === "'" && last === "'") {
    return raw.slice(1, -1).replace(/'\\''/g, "'");
  }
  if (first === '"' && last === '"') {
    return raw.slice(1, -1).replace(/\\(["\\$`])/g, "$1");
  }
  return raw;
}
function tokenizeShell(text) {
  const tokens = [];
  let current = "";
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote !== null) {
      if (ch === "\\" && quote === '"' && i + 1 < text.length) {
        current += text[i + 1];
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
        continue;
      }
      current += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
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
    if (ch === "\\" && i + 1 < text.length) {
      current += text[i + 1];
      i += 1;
      continue;
    }
    current += ch;
  }
  if (current !== "") tokens.push(current);
  return tokens;
}
function splitShellSegments(command) {
  const heredocIdx = command.search(/<<-?\s*['"]?[A-Za-z_]\w*['"]?/);
  if (heredocIdx < 0) return splitSimpleSegments(command);
  let splitAt = -1;
  let quote = null;
  for (let i = 0; i < heredocIdx; i += 1) {
    const ch = command[i];
    if (quote !== null) {
      if (ch === "\\" && quote === '"' && i + 1 < heredocIdx) {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === ";" || ch === "\n") splitAt = i + 1;
    else if (ch === "&" && command[i + 1] === "&" || ch === "|" && command[i + 1] === "|") {
      splitAt = i + 2;
      i += 1;
    }
  }
  if (splitAt > 0) {
    const prefix = splitSimpleSegments(command.slice(0, splitAt));
    const tail = command.slice(splitAt).trim();
    return tail !== "" ? [...prefix, tail] : prefix;
  }
  return [command.trim()];
}
function splitSimpleSegments(command) {
  const segments = [];
  let cur = "";
  let quote = null;
  for (let i = 0; i < command.length; i += 1) {
    const ch = command[i];
    if (quote !== null) {
      if (ch === "\\" && quote === '"' && i + 1 < command.length) {
        cur += ch + command[i + 1];
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      cur += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === ";" || ch === "\n") {
      if (cur.trim() !== "") segments.push(cur.trim());
      cur = "";
      continue;
    }
    if (ch === "&" && command[i + 1] === "&" || ch === "|" && command[i + 1] === "|") {
      if (cur.trim() !== "") segments.push(cur.trim());
      cur = "";
      i += 1;
      continue;
    }
    cur += ch;
  }
  if (cur.trim() !== "") segments.push(cur.trim());
  return segments;
}
function isBoilerplateSegment(segment) {
  return /^(?:pwd|true|echo\s+['"]?[-=]+['"]?|cd\s+\S+|set\s+-[a-zA-Z]+|export\s+\w+=.*|command\s+-v\s+\S+|which\s+\S+|\$[A-Za-z_]\w*\s*=.*)$/i.test(segment.trim());
}
function extractScriptPaths(script) {
  const paths = [];
  const patterns = [
    /(?:Path|open)\(\s*[rRuUbBfF]?['"]([^'"\n]{1,180})['"]/g,
    /['"]((?:[A-Za-z]:[/\\])?(?:[\w.\u4e00-\u9fff -]+\/)+[\w.\u4e00-\u9fff -]+(?:\.[A-Za-z0-9]+)?)['"]/g,
    /['"]([\w.\u4e00-\u9fff -]+\.(?:lua|ts|tsx|js|jsx|mjs|cjs|json|md|yml|yaml|toml|py|cs|cpp|h|proto|xml|txt|csv|sh|ps1|css|html))['"]/gi
  ];
  for (const re of patterns) {
    let match;
    while ((match = re.exec(script)) !== null) {
      const candidate = match[1].trim();
      if (candidate === "" || candidate.startsWith("http://") || candidate.startsWith("https://")) continue;
      if (/^[\w]+$/.test(candidate) || /[=;{}()]/.test(candidate)) continue;
      paths.push(shortPath(candidate));
    }
  }
  return uniqueList(paths, 4);
}
function extractScriptKeywords(script) {
  const out = [];
  const listMatch = /\b(?:keys|patterns|terms|words|targets|needles|keywords)\s*=\s*\[([^\]]{1,240})\]/i.exec(script);
  if (listMatch !== null) {
    const strRe = /['"]([^'"\n]{1,80})['"]/g;
    let m2;
    while ((m2 = strRe.exec(listMatch[1])) !== null) out.push(m2[1]);
  }
  const reMatch = /re\.(?:search|findall|compile|finditer)\(\s*[rR]?['"]([^'"\n]{1,80})['"]/g;
  let m;
  while ((m = reMatch.exec(script)) !== null) out.push(m[1]);
  return uniqueList(out, 3);
}
function classifyInlineScript(segment) {
  const isPython = /^(?:python3?|py)(?:\.exe)?\b/i.test(segment);
  const isNode = /^node(?:\.exe)?\b/i.test(segment);
  if (!isPython && !isNode) return null;
  const isInline = /\s-(?:c|e)\s|<<-?\s*['"]?\w+['"]?|\s-\s*<</.test(segment);
  if (!isInline) return null;
  const paths = extractScriptPaths(segment);
  const keywords = extractScriptKeywords(segment);
  const writesFile = /\b(?:write_text|write_bytes|writeFileSync|writeFile|unlink|rmtree|rename)\b|open\([^)]*['"][wax+]/i.test(segment);
  const walksDir = /\b(?:os\.walk|rglob|glob|listdir|scandir|readdirSync)\b/i.test(segment);
  const readsFile = /\b(?:read_text|read_bytes|readlines|readline|readFileSync|readFile|open\()\b/i.test(segment);
  const searches = keywords.length > 0 || /\b(?:re\.search|re\.findall|re\.finditer|re\.compile)\b/i.test(segment);
  if (writesFile) {
    return {
      kind: "edit",
      summary: paths.length > 0 ? `\u4FEE\u6539 ${formatList(paths.slice(0, 3), paths.length)}` : "\u8FD0\u884C\u811A\u672C\u4FEE\u6539\u6587\u4EF6"
    };
  }
  if (searches && keywords.length > 0) {
    const target = paths.length > 0 ? `\uFF08${formatList(paths.slice(0, 2), paths.length)}\uFF09` : "";
    return {
      kind: "search",
      summary: `\u641C\u7D22 ${keywords.map((k) => `"${truncateText(k, 32)}"`).join(" / ")}${target}`
    };
  }
  if (walksDir && !readsFile) {
    return {
      kind: "list",
      summary: paths.length > 0 ? `\u6D4F\u89C8\u76EE\u5F55 ${formatList(paths.slice(0, 3), paths.length)}` : "\u6D4F\u89C8\u5DE5\u4F5C\u533A\u76EE\u5F55"
    };
  }
  if (readsFile || paths.length > 0) {
    if (walksDir) {
      return {
        kind: "search",
        summary: paths.length > 0 ? `\u68C0\u7D22 ${formatList(paths.slice(0, 3), paths.length)}` : "\u68C0\u7D22\u5DE5\u4F5C\u533A\u6587\u4EF6"
      };
    }
    return {
      kind: "read",
      summary: paths.length > 0 ? `\u8BFB\u53D6 ${formatList(paths.slice(0, 3), paths.length)}` : "\u8BFB\u53D6\u6587\u4EF6\u5185\u5BB9"
    };
  }
  return null;
}
function classifyPowerShell(segment) {
  if (/^\s*Get-ChildItem\b/i.test(segment) || /^\s*(?:gci|dir)\s+-/i.test(segment)) {
    const pathMatch = /-(?:LiteralPath|Path)\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment);
    const rawTarget = pathMatch?.[1] ?? pathMatch?.[2] ?? pathMatch?.[3];
    const filterMatch = /-Filter\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment);
    const filter = filterMatch?.[1] ?? filterMatch?.[2] ?? filterMatch?.[3];
    const target = rawTarget ? shortPath(rawTarget) : "";
    if (filter) return { kind: "find", summary: target ? `\u5728 ${target} \u67E5\u627E ${filter}` : `\u67E5\u627E\u6587\u4EF6 ${filter}` };
    return { kind: "list", summary: target ? `\u5217\u51FA ${target}` : "\u5217\u51FA\u76EE\u5F55" };
  }
  if (/^\s*(?:Get-Content|gc|type)\b/i.test(segment)) {
    const pathMatch = /-(?:LiteralPath|Path)\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment);
    const tokens = tokenizeShell(segment);
    const fallback = tokens.slice(1).find((t) => !t.startsWith("-"));
    const target = shortPath(pathMatch?.[1] ?? pathMatch?.[2] ?? pathMatch?.[3] ?? fallback ?? "");
    return { kind: "read", summary: target ? `\u8BFB\u53D6 ${target}` : "\u8BFB\u53D6\u6587\u4EF6" };
  }
  if (/^\s*(?:Select-String|sls)\b/i.test(segment)) {
    const patMatch = /-Pattern\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment);
    const pathMatch = /-(?:LiteralPath|Path)\s+(?:"([^"]+)"|'([^']+)'|(\S+))/i.exec(segment);
    const pat = truncateText(patMatch?.[1] ?? patMatch?.[2] ?? patMatch?.[3] ?? "", 48);
    const target = pathMatch ? shortPath(pathMatch[1] ?? pathMatch[2] ?? pathMatch[3]) : "";
    if (pat && target) return { kind: "search", summary: `\u5728 ${target} \u4E2D\u641C\u7D22 "${pat}"` };
    if (pat) return { kind: "search", summary: `\u641C\u7D22 "${pat}"` };
    return { kind: "search", summary: "\u641C\u7D22\u6587\u672C" };
  }
  return null;
}
function stripAfterPipeOrRedirect(segment) {
  let quote = null;
  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i];
    if (quote !== null) {
      if (ch === "\\" && quote === '"' && i + 1 < segment.length) {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === "\\" && i + 1 < segment.length) {
      i += 1;
      continue;
    }
    if (ch === "|" && segment[i + 1] !== "|") {
      return segment.slice(0, i).trim();
    }
    if (ch === ">") {
      const cut = i > 0 && /[0-9]/.test(segment[i - 1]) && (i === 1 || /\s/.test(segment[i - 2])) ? i - 1 : i;
      return segment.slice(0, cut).trim();
    }
  }
  return segment.trim();
}
function classifySingleSegment(rawSegment) {
  const segment = rawSegment.trim();
  if (segment === "") return null;
  const inlineScript = classifyInlineScript(segment);
  if (inlineScript !== null) return inlineScript;
  const pwsh = classifyPowerShell(segment);
  if (pwsh !== null) return pwsh;
  const beforePipe = stripAfterPipeOrRedirect(segment);
  const tokens = tokenizeShell(beforePipe);
  if (tokens.length === 0) return null;
  let idx = 0;
  while (idx < tokens.length && (/^[A-Za-z_]\w*=/.test(tokens[idx]) || tokens[idx] === "env")) {
    idx += 1;
  }
  const cmd = (tokens[idx] ?? "").replace(/^.*\//, "").replace(/\.exe$/i, "").toLowerCase();
  const args = tokens.slice(idx + 1);
  if (cmd === "") return null;
  if (cmd === "rg") {
    let filesOnly = false;
    const globs = [];
    const positional = [];
    const valueFlags = /* @__PURE__ */ new Set(["-g", "--glob", "--iglob", "-t", "--type", "-T", "--type-not", "-m", "--max-count", "-A", "-B", "-C", "--context", "-f", "--file", "-e", "--regexp", "--max-depth"]);
    const patterns = [];
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i];
      if (arg === "--files") {
        filesOnly = true;
        continue;
      }
      if (arg === "--") {
        positional.push(...args.slice(i + 1));
        break;
      }
      if (arg === "-g" || arg === "--glob" || arg === "--iglob") {
        const val = args[++i];
        const cleaned = val ? unquote(val).replace(/^["']+|["']+$/g, "") : "";
        if (cleaned && !cleaned.startsWith("!")) globs.push(cleaned);
        continue;
      }
      if (arg === "-e" || arg === "--regexp") {
        const val = args[++i];
        if (val) patterns.push(val);
        continue;
      }
      if (valueFlags.has(arg)) {
        i += 1;
        continue;
      }
      if (arg.startsWith("-")) continue;
      positional.push(arg);
    }
    if (filesOnly) {
      const target2 = positional.length > 0 ? shortPath(positional[0]) : "";
      const globText = formatList(uniqueList(globs, 3), globs.length);
      if (globText && target2) return { kind: "find", summary: `\u5728 ${target2} \u67E5\u627E\u6587\u4EF6 ${globText}` };
      if (globText) return { kind: "find", summary: `\u67E5\u627E\u6587\u4EF6 ${globText}` };
      if (target2) return { kind: "list", summary: `\u5217\u51FA ${target2} \u7684\u6587\u4EF6` };
      return { kind: "list", summary: "\u5217\u51FA\u5DE5\u4F5C\u533A\u6587\u4EF6" };
    }
    const query = truncateText(patterns[0] ?? positional[0] ?? "", 48);
    const searchPaths = patterns.length > 0 ? positional : positional.slice(1);
    const target = searchPaths.length > 0 ? formatList(uniqueList(searchPaths.map(shortPath), 2), searchPaths.length) : "";
    if (query && target) return { kind: "search", summary: `\u5728 ${target} \u4E2D\u641C\u7D22 "${query}"` };
    if (query) return { kind: "search", summary: `\u641C\u7D22 "${query}"` };
    return { kind: "search", summary: "\u641C\u7D22\u6587\u4EF6\u5185\u5BB9" };
  }
  if (cmd === "grep" || cmd === "egrep" || cmd === "fgrep") {
    const patterns = [];
    const positional = [];
    const valueFlags = /* @__PURE__ */ new Set(["-e", "-f", "-m", "-A", "-B", "-C", "--include", "--exclude", "--exclude-dir"]);
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i];
      if (arg === "-e") {
        const val = args[++i];
        if (val) patterns.push(val);
        continue;
      }
      if (valueFlags.has(arg)) {
        i += 1;
        continue;
      }
      if (arg.startsWith("-")) continue;
      positional.push(arg);
    }
    const query = truncateText(patterns[0] ?? positional[0] ?? "", 48);
    const searchPaths = patterns.length > 0 ? positional : positional.slice(1);
    const target = searchPaths.length > 0 ? formatList(uniqueList(searchPaths.map(shortPath), 2), searchPaths.length) : "";
    if (query && target) return { kind: "search", summary: `\u5728 ${target} \u4E2D\u641C\u7D22 "${query}"` };
    if (query) return { kind: "search", summary: `\u641C\u7D22 "${query}"` };
    return { kind: "search", summary: "\u641C\u7D22\u6587\u4EF6\u5185\u5BB9" };
  }
  if (cmd === "cat" || cmd === "head" || cmd === "tail" || cmd === "nl" || cmd === "bat") {
    const valueFlags = /* @__PURE__ */ new Set(["-n", "-c", "-b", "-w", "-s", "--lines", "--bytes"]);
    const files = [];
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i];
      if (valueFlags.has(arg)) {
        i += 1;
        continue;
      }
      if (arg.startsWith("-")) continue;
      files.push(shortPath(arg));
    }
    const unique = uniqueList(files, 3);
    if (unique.length > 0) return { kind: "read", summary: `\u8BFB\u53D6 ${formatList(unique, files.length)}` };
    return { kind: "read", summary: "\u8BFB\u53D6\u6587\u4EF6" };
  }
  if (cmd === "sed") {
    const hasInPlace = args.some((a) => a === "-i" || a.startsWith("-i"));
    if (!hasInPlace) {
      let range = "";
      const files = [];
      for (let i = 0; i < args.length; i += 1) {
        const arg = args[i];
        if (arg === "-e" || arg === "-f") {
          const expr = args[++i] ?? "";
          const m2 = /^(\d+),(\d+)p$/.exec(expr.trim());
          if (m2) range = `:${m2[1]}-${m2[2]}`;
          continue;
        }
        if (arg.startsWith("-")) continue;
        const m = /^(\d+),(\d+)p$/.exec(arg.trim());
        if (m && range === "" && files.length === 0) {
          range = `:${m[1]}-${m[2]}`;
          continue;
        }
        if (range === "" && files.length === 0 && /[psdg/!]$/.test(arg) && !arg.includes(".")) {
          continue;
        }
        files.push(shortPath(arg));
      }
      const unique = uniqueList(files, 2);
      if (unique.length > 0) return { kind: "read", summary: `\u8BFB\u53D6 ${unique[0]}${range}${unique.length > 1 ? ` \u7B49 ${files.length} \u4E2A\u6587\u4EF6` : ""}` };
    }
  }
  if (cmd === "ls" || cmd === "dir" || cmd === "tree") {
    const targets = args.filter((a) => !a.startsWith("-")).map(shortPath);
    const unique = uniqueList(targets, 3);
    if (unique.length > 0) return { kind: "list", summary: `\u5217\u51FA ${formatList(unique, targets.length)}` };
    return { kind: "list", summary: "\u5217\u51FA\u5F53\u524D\u76EE\u5F55" };
  }
  if (cmd === "find" || cmd === "fd") {
    const dirs = [];
    const names = [];
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i];
      if (arg === "-name" || arg === "-iname" || arg === "-path") {
        const val = args[++i];
        if (val) names.push(val);
        continue;
      }
      if (arg.startsWith("-") || arg === "(" || arg === ")" || arg === "!") continue;
      if (dirs.length < 2 && names.length === 0) dirs.push(shortPath(arg));
    }
    const dirText = formatList(uniqueList(dirs, 2), dirs.length);
    const nameText = formatList(uniqueList(names, 2), names.length);
    if (nameText && dirText && dirText !== ".") return { kind: "find", summary: `\u5728 ${dirText} \u67E5\u627E ${nameText}` };
    if (nameText) return { kind: "find", summary: `\u67E5\u627E\u6587\u4EF6 ${nameText}` };
    if (dirText) return { kind: "find", summary: `\u67E5\u627E ${dirText} \u4E2D\u7684\u6587\u4EF6` };
    return { kind: "find", summary: "\u67E5\u627E\u6587\u4EF6" };
  }
  if (cmd === "git" || cmd === "svn") {
    const vcsValueFlags = /* @__PURE__ */ new Set(["-C", "-r", "-c", "-m", "-n", "--show-item", "--format", "--pretty", "--limit", "-l"]);
    const positional = [];
    for (let i = 0; i < args.length; i += 1) {
      const arg = args[i];
      if (vcsValueFlags.has(arg)) {
        i += 1;
        continue;
      }
      if (arg.startsWith("-")) continue;
      positional.push(arg);
    }
    const sub = positional[0] ?? "";
    const rest = positional.slice(1, 3).map(shortPath);
    const suffix = rest.length > 0 ? ` ${rest.join(" ")}` : "";
    return { kind: "run", summary: `\u8FD0\u884C ${cmd}${sub ? ` ${sub}` : ""}${suffix}` };
  }
  if (cmd === "pnpm" || cmd === "npm" || cmd === "yarn" || cmd === "pytest" || cmd === "cargo" || cmd === "go" || cmd === "mvn" || cmd === "gradle") {
    const compact = [cmd, ...args.slice(0, 3)].join(" ");
    return { kind: "run", summary: `\u8FD0\u884C ${truncateText(compact, 72)}` };
  }
  return { kind: "run", summary: `\u8FD0\u884C ${truncateText(beforePipe, 84)}` };
}
function describeShellCommand(rawCommand, hint = "") {
  const cleanRaw = typeof rawCommand === "string" ? rawCommand.replace(/\s+/g, " ").trim() : "";
  const cleanHint = typeof hint === "string" ? hint.replace(/\s+/g, " ").trim() : "";
  if (cleanRaw === "") {
    return { summary: cleanHint !== "" ? cleanHint : "\u8FD0\u884C\u547D\u4EE4", detail: "" };
  }
  const unwrapped = unwrapShellWrapper(rawCommand);
  const allSegments = splitShellSegments(unwrapped);
  const meaningful = allSegments.filter((seg) => !isBoilerplateSegment(seg));
  const activeSegments = meaningful.length > 0 ? meaningful : allSegments;
  const classified = activeSegments.map((seg) => classifySingleSegment(seg)).filter((entry) => entry !== null);
  let summary = "";
  if (classified.length === 1) {
    summary = classified[0].summary;
  } else if (classified.length > 1) {
    const uniqueSummaries = uniqueList(classified.map((c) => c.summary), 3);
    if (classified.every((c) => c.kind === "list")) {
      const merged = uniqueList(
        classified.map((c) => c.summary.replace(/^列出\s*/, "")).filter((s) => s !== "\u5F53\u524D\u76EE\u5F55"),
        3
      );
      summary = merged.length > 0 ? `\u5217\u51FA ${formatList(merged, merged.length)}` : "\u5217\u51FA\u76EE\u5F55";
    } else if (classified.every((c) => c.kind === "read")) {
      const merged = uniqueList(classified.map((c) => c.summary.replace(/^读取\s*/, "")), 3);
      summary = `\u8BFB\u53D6 ${formatList(merged, merged.length)}`;
    } else if (uniqueSummaries.length <= 2) {
      summary = uniqueSummaries.join("\uFF1B");
    } else {
      summary = `${uniqueSummaries.slice(0, 2).join("\uFF1B")} \u7B49 ${classified.length} \u6B65`;
    }
  } else if (cleanHint !== "") {
    summary = truncateText(cleanHint, 88);
  } else {
    summary = `\u8FD0\u884C ${truncateText(unwrapped || cleanRaw, 84)}`;
  }
  if (cleanHint !== "" && classified.length > 0 && classified.every((c) => c.kind === "run")) {
    summary = `\u8FD0\u884C \xB7 ${truncateText(cleanHint, 80)}`;
  }
  const unwrappedCompact = unwrapped.replace(/\s+/g, " ").trim();
  const redundant = summary === `\u8FD0\u884C ${unwrappedCompact}` || summary === unwrappedCompact;
  return {
    summary,
    detail: redundant ? "" : unwrappedCompact || cleanRaw
  };
}
function pickParam(params, keys) {
  if (params === null || typeof params !== "object") return "";
  for (const key of keys) {
    const val = params[key];
    if (typeof val === "string" && val.trim() !== "") return val.trim();
  }
  return "";
}
function pickNumber(params, keys) {
  if (params === null || typeof params !== "object") return null;
  for (const key of keys) {
    const num = Number(params[key]);
    if (Number.isFinite(num) && num > 0) return Math.floor(num);
  }
  return null;
}
function formatLineRange(params) {
  const start = pickNumber(params, ["StartLine", "start_line", "startLine", "offset", "line"]);
  const end = pickNumber(params, ["EndLine", "end_line", "endLine"]);
  const limit = pickNumber(params, ["limit"]);
  if (start !== null && end !== null && end >= start) return `:${start}-${end}`;
  if (start !== null && limit !== null) return `:${start}-${start + limit - 1}`;
  if (start !== null) return `:${start}`;
  return "";
}
function normalizeParams(raw) {
  if (raw === null || raw === void 0) return null;
  if (typeof raw === "object") return raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed !== null && typeof parsed === "object") return parsed;
      } catch {
      }
    }
  }
  return null;
}
function describeToolStep(name, parameters, prefix = "") {
  const rawName = String(name ?? "tool").trim();
  const lower = rawName.toLowerCase();
  const params = normalizeParams(parameters);
  if (/^(?:run_command|bash|shell|execute_command|exec_command|terminal|powershell|pwsh|command_execution)$/.test(lower)) {
    const cmd = pickParam(params, ["CommandLine", "command", "cmd", "script", "input"]);
    const hint = pickParam(params, ["toolSummary", "description", "summary", "title"]);
    const { summary, detail: detail2 } = describeShellCommand(cmd, hint);
    return formatToolBlock(summary, detail2, prefix);
  }
  if (/^(?:read_file|read|view_file|view_file_outline|view_code_item|file_read|get_file_contents)$/.test(lower)) {
    const target = shortPath(pickParam(params, ["Path", "path", "file_path", "AbsolutePath", "File", "target_file", "filename"]));
    const range = formatLineRange(params);
    const summary = target ? `\u8BFB\u53D6 ${target}${range}` : `\u8BFB\u53D6\u6587\u4EF6`;
    const fullPath = pickParam(params, ["Path", "path", "file_path", "AbsolutePath", "File", "target_file", "filename"]);
    const detail2 = fullPath && fullPath !== target ? fullPath : "";
    return formatToolBlock(summary, detail2, prefix);
  }
  if (/^(?:edit_file|edit|multiedit|multi_edit|replace_file_content|multi_replace_file_content|str_replace_editor|apply_patch|patch_file|notebookedit)$/.test(lower)) {
    const target = shortPath(pickParam(params, ["Path", "path", "file_path", "TargetFile", "target_file", "notebook_path"]));
    const summary = target ? `\u7F16\u8F91 ${target}` : "\u7F16\u8F91\u6587\u4EF6";
    const fullPath = pickParam(params, ["Path", "path", "file_path", "TargetFile", "target_file", "notebook_path"]);
    return formatToolBlock(summary, fullPath && fullPath !== target ? fullPath : "", prefix);
  }
  if (/^(?:write_file|write|write_to_file|create_file)$/.test(lower)) {
    const target = shortPath(pickParam(params, ["Path", "path", "file_path", "TargetFile", "target_file"]));
    const summary = target ? `\u5199\u5165 ${target}` : "\u5199\u5165\u6587\u4EF6";
    const fullPath = pickParam(params, ["Path", "path", "file_path", "TargetFile", "target_file"]);
    return formatToolBlock(summary, fullPath && fullPath !== target ? fullPath : "", prefix);
  }
  if (/^(?:delete_file|remove_file|rm_file)$/.test(lower)) {
    const target = shortPath(pickParam(params, ["Path", "path", "file_path", "target_file"]));
    return formatToolBlock(target ? `\u5220\u9664 ${target}` : "\u5220\u9664\u6587\u4EF6", "", prefix);
  }
  if (/^(?:grep_search|grep|search_files|ripgrep|codebase_search|search_content)$/.test(lower)) {
    const query = truncateText(pickParam(params, ["Query", "query", "pattern", "Pattern", "regex", "text"]), 48);
    const dir = shortPath(pickParam(params, ["SearchPath", "path", "directory", "dir", "root"]));
    let summary = "\u641C\u7D22\u6587\u4EF6";
    if (query && dir && dir !== ".") summary = `\u5728 ${dir} \u4E2D\u641C\u7D22 "${query}"`;
    else if (query) summary = `\u641C\u7D22 "${query}"`;
    else if (dir) summary = `\u641C\u7D22 ${dir}`;
    return formatToolBlock(summary, "", prefix);
  }
  if (/^(?:find_by_name|glob|find_files|file_search)$/.test(lower)) {
    const pattern = truncateText(pickParam(params, ["Pattern", "pattern", "glob", "name", "query"]), 48);
    const dir = shortPath(pickParam(params, ["SearchDirectory", "path", "directory", "dir", "root"]));
    let summary = "\u67E5\u627E\u6587\u4EF6";
    if (pattern && dir && dir !== ".") summary = `\u5728 ${dir} \u67E5\u627E ${pattern}`;
    else if (pattern) summary = `\u67E5\u627E\u6587\u4EF6 ${pattern}`;
    else if (dir) summary = `\u67E5\u627E ${dir} \u4E2D\u7684\u6587\u4EF6`;
    return formatToolBlock(summary, "", prefix);
  }
  if (/^(?:list_dir|ls|list_files|read_dir|list_directory)$/.test(lower)) {
    const dir = shortPath(pickParam(params, ["DirectoryPath", "Path", "path", "directory", "dir"]));
    return formatToolBlock(dir ? `\u5217\u51FA\u76EE\u5F55 ${dir}` : "\u5217\u51FA\u76EE\u5F55", "", prefix);
  }
  if (/^(?:search_web|web_search|websearch)$/.test(lower)) {
    const query = truncateText(pickParam(params, ["query", "Query", "q"]), 60);
    return formatToolBlock(query ? `\u8054\u7F51\u641C\u7D22 "${query}"` : "\u8054\u7F51\u641C\u7D22", "", prefix);
  }
  if (/^(?:web_fetch|webfetch|read_url_content|fetch_url)$/.test(lower)) {
    const url = truncateText(pickParam(params, ["url", "Url", "uri"]), 72);
    return formatToolBlock(url ? `\u8BFB\u53D6\u7F51\u9875 ${url}` : "\u8BFB\u53D6\u7F51\u9875", "", prefix);
  }
  if (/^(?:invoke_subagent|agent|task|subagent|subagent_fork)$/.test(lower)) {
    const label = truncateText(pickParam(params, ["Role", "role", "description", "title", "Prompt", "prompt"]), 64);
    return formatToolBlock(label ? `\u5B50\u4EFB\u52A1 \xB7 ${label}` : "\u59D4\u6D3E\u5B50\u4EFB\u52A1", "", prefix);
  }
  if (/^(?:update_steps|todowrite|todo_write|todo)$/.test(lower)) {
    return formatToolBlock("\u66F4\u65B0\u4EFB\u52A1\u6E05\u5355", "", prefix);
  }
  if (/^(?:skill|load_skill)$/.test(lower)) {
    const skillName2 = pickParam(params, ["name", "skill", "skill_name"]);
    return formatToolBlock(skillName2 ? `\u52A0\u8F7D\u6280\u80FD ${skillName2}` : "\u52A0\u8F7D\u6280\u80FD", "", prefix);
  }
  const args = params !== null ? Object.values(params).map((value) => shortValue(value, 80)).filter((value) => value !== "") : [];
  const detail = args.length === 0 ? "" : ` ${args.slice(0, 2).join(" \xB7 ")}`;
  return formatToolBlock(`${rawName}${detail}`, "", prefix);
}
function describeFileChanges(changes) {
  if (!Array.isArray(changes) || changes.length === 0) return "";
  const kindLabel = (kind) => {
    const k = String(kind ?? "").toLowerCase();
    if (k === "add" || k === "create" || k === "new") return "\u65B0\u589E";
    if (k === "delete" || k === "remove") return "\u5220\u9664";
    return "\u7F16\u8F91";
  };
  const formatted = changes.map((c) => {
    const p = shortPath(c?.path ?? "");
    return p ? `${kindLabel(c?.kind)} ${p}` : "";
  }).filter(Boolean);
  return formatList(uniqueList(formatted, 4), formatted.length);
}
function describeAcpToolCall(update) {
  if (update === null || typeof update !== "object") return formatToolBlock("\u6267\u884C\u5DE5\u5177");
  const name = typeof update.name === "string" && update.name.trim() !== "" ? update.name.trim() : "";
  const params = normalizeParams(update.rawInput) ?? normalizeParams(update.args);
  const title = typeof update.title === "string" ? update.title.trim() : "";
  const kind = typeof update.kind === "string" ? update.kind.trim().toLowerCase() : "";
  const firstLoc = Array.isArray(update.locations) && update.locations.length > 0 ? update.locations[0] : null;
  const locPath = typeof firstLoc?.path === "string" && firstLoc.path.trim() !== "" ? shortPath(firstLoc.path) : "";
  const locLine = Number.isFinite(firstLoc?.line) && firstLoc.line > 0 ? `:${Math.floor(firstLoc.line)}` : "";
  if (name !== "" && params !== null) {
    return describeToolStep(name, params);
  }
  const rawCmd = pickParam(params, ["CommandLine", "command", "cmd"]);
  if (kind === "execute" || /^(?:\/\S*\/)?(?:ba|z|da|a)?sh(?:\.exe)?\s+-[a-zA-Z]*c\b|^(?:powershell|pwsh|cmd)(?:\.exe)?\s+/i.test(title)) {
    const cmdSource = rawCmd || title;
    const hint = rawCmd && title && title !== rawCmd ? title : "";
    const { summary, detail } = describeShellCommand(cmdSource, hint);
    return formatToolBlock(summary, detail);
  }
  if (kind === "read" && locPath) {
    return formatToolBlock(`\u8BFB\u53D6 ${locPath}${locLine}`, firstLoc.path !== locPath ? firstLoc.path : "");
  }
  if (kind === "edit" && locPath) {
    return formatToolBlock(`\u7F16\u8F91 ${locPath}${locLine}`, firstLoc.path !== locPath ? firstLoc.path : "");
  }
  if (kind === "delete" && locPath) {
    return formatToolBlock(`\u5220\u9664 ${locPath}`, firstLoc.path !== locPath ? firstLoc.path : "");
  }
  if (kind === "search") {
    const query = truncateText(pickParam(params, ["Query", "query", "pattern"]), 48);
    if (query) return formatToolBlock(locPath ? `\u5728 ${locPath} \u4E2D\u641C\u7D22 "${query}"` : `\u641C\u7D22 "${query}"`);
  }
  if (kind === "fetch") {
    const url = truncateText(pickParam(params, ["url", "Url", "uri"]), 72);
    if (url) return formatToolBlock(`\u8BFB\u53D6\u7F51\u9875 ${url}`);
  }
  if (title !== "") {
    return formatToolBlock(truncateText(title, 120), rawCmd && rawCmd !== title ? rawCmd : "");
  }
  if (name !== "") {
    return describeToolStep(name, params);
  }
  return formatToolBlock("\u6267\u884C\u5DE5\u5177");
}

// plugins/cli-bridge/src/host/process.js
import { createInterface } from "node:readline";
import { spawn } from "node:child_process";
import { accessSync, constants, readdirSync, statSync } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { delimiter, dirname, join as join2 } from "node:path";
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
      const currentDir = join2(codexRoot, "current");
      if (isDir(currentDir)) dirs.push(currentDir);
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
var discoveredPathDirs = [];
function pathDirs() {
  const raw = process.env.PATH ?? process.env.Path ?? "";
  const fromPath = raw.split(delimiter).filter((entry) => entry.trim() !== "").filter((entry) => CURRENT_WSL_DISTRO === null || !isWindowsInteropDir(entry));
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const dir of [...fromPath, ...discoveredPathDirs, ...extraBinDirs()]) {
    if (CURRENT_WSL_DISTRO !== null && isWindowsInteropDir(dir)) continue;
    const key = process.platform === "win32" ? dir.toLowerCase() : dir;
    if (seen.has(key)) continue;
    seen.add(key);
    if (isDir(dir)) out.push(dir);
  }
  return out;
}
function setDiscoveredPathDirs(next) {
  discoveredPathDirs = Array.isArray(next) ? next : [];
}
function envWithDiscoveredPath(env) {
  if (discoveredPathDirs.length === 0) return env;
  const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "PATH";
  const current = String(env[pathKey] ?? "").split(delimiter).filter((entry) => entry.trim() !== "");
  const seen = new Set(current.map((entry) => process.platform === "win32" ? entry.toLowerCase() : entry));
  const merged = [...current];
  for (const dir of discoveredPathDirs) {
    const key = process.platform === "win32" ? dir.toLowerCase() : dir;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(dir);
    }
  }
  env[pathKey] = merged.join(delimiter);
  return env;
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
function displayLoginCommand(provider, distro = null, binPath = null) {
  const loginArgs = Array.isArray(provider.loginArgs) ? provider.loginArgs : [];
  const trimmedBin = typeof binPath === "string" ? binPath.trim() : "";
  const useExplicitBin = distro !== null && trimmedBin !== "" && !/^\/usr\/(?:local\/)?bin\/[^/]+$/.test(trimmedBin);
  const exe = useExplicitBin ? /\s/.test(trimmedBin) ? shSingleQuote(trimmedBin) : trimmedBin : provider.bin[0];
  const localCmd = loginArgs.length > 0 ? `${exe} ${loginArgs.join(" ")}` : useExplicitBin ? exe : provider.loginHint || provider.bin[0];
  return distro !== null ? `wsl -d ${distro} -- ${localCmd}` : localCmd;
}
function spawnDescriptor(binPath, argv) {
  if (process.platform === "win32" && /\.(cmd|bat)$/i.test(binPath)) {
    const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;
    return { command: [binPath, ...argv].map(quote).join(" "), shell: true };
  }
  return { file: binPath, args: argv, shell: false };
}
async function* runCli({ binPath, argv, cwd, env, timeoutMs, signal, stdinText, approve, ask, protocol, idleMs = 15e3, controller = null }) {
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
      if (approve || protocol) child.stdin.write(stdinText, "utf8");
      else child.stdin.end(stdinText, "utf8");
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
  const enqueue = (chunk) => {
    pendingIdle = false;
    armIdle();
    queue.push(chunk);
    wake();
  };
  const requests = /* @__PURE__ */ new Map();
  if (protocol) {
    const scope = new AbortController();
    requests.set("protocol", scope);
    const send = (packet) => {
      if (!settled && !child.stdin.writableEnded) child.stdin.write(JSON.stringify(packet) + "\n");
    };
    const emit = (event) => enqueue(JSON.stringify(event) + "\n");
    createInterface({ input: child.stdout, crlfDelay: Infinity }).on("line", (line) => {
      let packet;
      try {
        packet = JSON.parse(line);
      } catch {
        return;
      }
      protocol.handle(packet, send, emit, scope.signal);
      if (protocol.done && !child.stdin.writableEnded) child.stdin.end();
    });
  } else if (!approve) child.stdout.on("data", enqueue);
  else {
    createInterface({ input: child.stdout, crlfDelay: Infinity }).on("line", (line) => {
      let packet;
      try {
        packet = JSON.parse(line);
      } catch {
        return enqueue(line + "\n");
      }
      const id = packet?.request_id;
      if (packet?.type === "control_cancel_request") {
        requests.get(id)?.abort();
        requests.delete(id);
        return;
      }
      if (packet?.type === "control_request" && id) {
        const req = packet.request;
        const scope = new AbortController();
        requests.set(id, scope);
        const respond = (allowed, updatedInput = req?.input) => {
          if (scope.signal.aborted || settled || child.stdin.writableEnded) return;
          requests.delete(id);
          const response = allowed === true ? { behavior: "allow", updatedInput } : { behavior: "deny", message: "Permission not granted by DSH." };
          child.stdin.write(JSON.stringify({ type: "control_response", response: { subtype: "success", request_id: id, response } }) + "\n");
        };
        if (req?.subtype !== "can_use_tool") respond(false);
        else if (req.tool_name === "AskUserQuestion") {
          const questions = req.input?.questions;
          Promise.resolve().then(() => ask?.(questions, scope.signal)).then((values) => {
            if (!values) return respond(false);
            const answers = Object.fromEntries(questions.map((q, i) => [q.question, values[i].join(", ")]));
            respond(true, { questions, answers });
          }).catch(() => respond(false));
        } else Promise.resolve().then(() => approve(req.tool_name, req.input, scope.signal)).then(respond, () => respond(false));
        return;
      }
      if (packet?.type === "result") child.stdin.end();
      enqueue(line + "\n");
    });
  }
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    stderr = (stderr + chunk).slice(-16e3);
  });
  let timer;
  const settle = (next) => {
    if (settled) return;
    settled = true;
    for (const req of requests.values()) req.abort();
    requests.clear();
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
    for (const req of requests.values()) req.abort();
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
  return process.platform === "win32" ? provider.update ?? provider.install ?? null : provider.updateUnix ?? provider.installUnix ?? null;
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
function isNpmManaged(binPath, npmPackage) {
  return /\.cmd$/i.test(binPath) && isAnyFile(join2(dirname(binPath), "node_modules", npmPackage, "package.json"));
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

// plugins/cli-bridge/src/host/native-input.js
import { pipeline } from "node:stream/promises";
import { createWriteStream, readFileSync as readFileSync2, writeFileSync } from "node:fs";
import { extname, join as join3, posix, win32 } from "node:path";
import { pathToFileURL } from "node:url";
var skillName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
var skillToken = (provider, name) => (provider === "codex" ? "$" : "/") + name;
function nativeSkillCatalog(messages) {
  const source = messages?.findLast((m) => m?.source?.kind === "skill-catalog")?.source;
  if (!Array.isArray(source?.entries)) return "";
  const lines = source.entries.filter((e) => typeof e?.name === "string" && skillName.test(e.name)).map((e) => "- " + e.name + " \u2014 " + String(e.description ?? "").replace(/\s+/g, " ").trim());
  return lines.length ? ["Workspace skills (use locally available skills or the supplied instructions):", ...lines].join("\n") : "";
}
function displayPath(path, translatePath) {
  return translatePath && /^(?:[A-Za-z]:[\\/]|\\\\wsl[.$])/i.test(path) ? translatePath(path) : path;
}
function skillText(message, label, translatePath) {
  const name = message.source.name;
  const raw = !Array.isArray(message.content) ? String(message.content ?? "") : message.content.map((b) => b?.type === "text" ? b.text : "").join("\n");
  const match = /^<skill_content name="([^"]+)">\s*<skill_resources>([\s\S]*?)<\/skill_resources>\s*<skill_instructions>\r?\n?([\s\S]*)<\/skill_instructions>\s*<\/skill_content>\s*$/.exec(raw);
  if (!match || match[1] !== name) return raw;
  const resources = match[2].trim().replace(/^Base directory for this skill: (.+)$/m, (_, path) => "Base directory: " + displayPath(path.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&"), translatePath));
  return ["Skill " + label + " (instructions supplied for this request)", resources, match[3].trim()].join("\n");
}
var fileHandle = /^\[File ("(?:[^"\\]|\\.)*") \((\d+) bytes, sha256:([a-f0-9]{8})\): verbatim read-only copy saved at ("(?:[^"\\]|\\.)*")\. Read that path [^\r\n]*\]$/i;
function fileText(name, path, native, translatePath, info = "") {
  if (!path) return "[file attachment unavailable: " + name + "]";
  const file = displayPath(path, translatePath);
  const mention = /\s/.test(file) ? '@"' + file + '"' : "@" + file;
  const marker = "[Read-only file " + JSON.stringify(name) + info + "] " + mention;
  native.files.push({ name, path: file, marker });
  return marker;
}
function userText(text, skills, native, translatePath) {
  const handle = fileHandle.exec(text);
  if (handle) {
    try {
      return fileText(
        JSON.parse(handle[1]),
        JSON.parse(handle[4]),
        native,
        translatePath,
        " (" + handle[2] + " bytes, sha256:" + handle[3] + ")"
      );
    } catch {
      return text;
    }
  }
  if (skills.size) {
    text = text.replace(/(^|\s)\/([a-z0-9-]+)(?=\s|$)/g, (all, space, name) => {
      if (!skills.has(name)) return all;
      skills.set(name, true);
      return space + skillToken(native.provider, name);
    });
  }
  return text.replace(/(^|\s)@(?:"([^"\r\n]+)"|([^\s"]+))/g, (all, space, quoted, plain) => {
    const raw = quoted ?? plain;
    const path = translatePath && !win32.isAbsolute(raw) ? raw.replaceAll("\\", "/") : displayPath(raw, translatePath);
    const marker = quoted ? '@"' + path + '"' : "@" + path;
    if (quoted || /[./\\]/.test(path) || /^[A-Z][A-Z0-9_-]+$/.test(path)) {
      native.files.push({ name: win32.basename(path), path, marker });
    }
    return space + marker;
  });
}
async function filePath(ref, attachments, tempDir, index) {
  try {
    const path2 = attachments?.fileHostPath?.(ref);
    if (path2) return path2;
  } catch {
  }
  if (ref?.path) return ref.path;
  if (!tempDir || !attachments?.readFileStream || !ref?.attachmentId) return;
  const extension = extname(String(ref.name ?? ""));
  const path = join3(tempDir, "file-" + index + (/^\.[\w-]{1,16}$/.test(extension) ? extension : ""));
  try {
    await pipeline(attachments.readFileStream(ref), createWriteStream(path, { flags: "wx", mode: 384 }));
    return path;
  } catch {
  }
}
async function nativeMessages(messages, { native, attachments, translatePath, tempDir }) {
  let fileIndex = 0;
  const result = messages.slice();
  for (let start = 0; start < messages.length; ) {
    if (messages[start]?.role !== "user") {
      start++;
      continue;
    }
    const skills = /* @__PURE__ */ new Map();
    const injections = [];
    let end = start;
    while (messages[end]?.role === "user") {
      const source = messages[end].source;
      if (source?.kind === "skill-invocation" && typeof source.name === "string" && skillName.test(source.name)) {
        skills.set(source.name, false);
        injections.push(end);
      }
      end++;
    }
    const convert = (text) => userText(text, skills, native, translatePath);
    for (let i = start; i < end; i++) {
      const message = messages[i];
      const source = message.source?.kind;
      if (source && source !== "user") continue;
      if (typeof message.content === "string") {
        result[i] = { ...message, content: convert(message.content) };
        continue;
      }
      if (!Array.isArray(message.content)) continue;
      const content = [];
      for (const block of message.content) {
        if (block?.type === "text") {
          content.push({ ...block, text: convert(String(block.text ?? "")) });
        } else if (block?.type === "file") {
          const ref = block.attachment;
          const path = await filePath(ref, attachments, tempDir, ++fileIndex);
          content.push({ type: "text", text: fileText(ref?.name ?? "unnamed", path, native, translatePath) });
        } else {
          content.push(block);
        }
      }
      result[i] = { ...message, content };
    }
    for (const i of injections) {
      const message = messages[i];
      const { name } = message.source;
      const label = skills.get(name) ? name : skillToken(native.provider, name);
      result[i] = { ...message, content: skillText(message, label, translatePath) };
    }
    start = end;
  }
  return result;
}
function resourceLink(file, cwd) {
  const windows = win32.isAbsolute(cwd) && !posix.isAbsolute(cwd);
  const path = windows ? win32 : posix;
  if (!path.isAbsolute(file.path) && !path.isAbsolute(cwd)) return null;
  const absolute = path.resolve(cwd, file.path);
  return { type: "resource_link", name: file.name, uri: pathToFileURL(absolute, { windows }).href };
}
function imageBlocks(prompt, images, claude) {
  const blocks = [];
  let offset = 0;
  for (const image of images) {
    const index = prompt.indexOf(image.marker, offset);
    if (index < 0) continue;
    let data;
    try {
      data = readFileSync2(image.hostPath).toString("base64");
    } catch {
      continue;
    }
    if (index > offset) blocks.push({ type: "text", text: prompt.slice(offset, index) });
    blocks.push(claude ? { type: "image", source: { type: "base64", media_type: image.mimeType, data } } : { type: "image", mimeType: image.mimeType, data });
    offset = index + image.marker.length;
  }
  if (offset < prompt.length) blocks.push({ type: "text", text: prompt.slice(offset) });
  return blocks;
}
function acpContent(prompt, native, cwd, capabilities) {
  const vision = capabilities?.image === true;
  const blocks = imageBlocks(prompt, vision ? native.images : [], false);
  const seen = /* @__PURE__ */ new Set();
  const files = vision ? native.files : [...native.files, ...native.images];
  for (const file of files) {
    if (!prompt.includes(file.marker)) continue;
    let link;
    try {
      link = resourceLink(file, cwd);
    } catch {
      continue;
    }
    if (link && !seen.has(link.uri)) {
      if (file.mimeType) link.mimeType = file.mimeType;
      blocks.push(link);
      seen.add(link.uri);
    }
  }
  return blocks;
}
function headlessInput(provider, prompt, native, tempDir, translatePath) {
  if (provider.id === "claude" && provider.promptOnStdin) {
    const content = imageBlocks(prompt, native.images, true);
    const message = { type: "user", message: { role: "user", content }, parent_tool_use_id: null, session_id: "" };
    return { streamInput: true, stdinText: JSON.stringify(message) + "\n" };
  }
  if (provider.id === "grok" && Buffer.byteLength(prompt) > 16e3) {
    const file = join3(tempDir, "prompt.txt");
    writeFileSync(file, prompt, { mode: 384 });
    return { promptFile: displayPath(file, translatePath) };
  }
  return { stdinText: provider.promptOnStdin ? prompt : void 0 };
}

// plugins/cli-bridge/src/host/acp.js
var DEFAULT_THOUGHT_ROOT = join4(
  process.env.ANTIGRAVITY_GEMINI_DIR ?? join4(homedir3(), ".gemini"),
  "antigravity-cli",
  "brain"
);
function createThoughtTailer(conversationId, root) {
  if (typeof conversationId !== "string" || conversationId === "" || typeof root !== "string") return null;
  const file = join4(root, conversationId, ".system_generated", "logs", "transcript.jsonl");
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
  return describeAcpToolCall(update);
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
  let promptCapabilities = {};
  let conversationId = null;
  let commands = [];
  let inspector;
  const children = /* @__PURE__ */ new Map();
  function childUpdate(parent, update) {
    const id = update.sessionId;
    if (!id || typeof id !== "string" || id === conversationId || id === parent) return;
    const prior = children.get(id);
    if (prior ? prior.parent !== parent : children.size >= 128) return;
    const info = { ...prior, ...update, parent };
    children.set(id, info);
    inspector?.record("agent:" + id, info.title || id, info, info.state?.state ?? "unknown");
  }
  function publishCommands(update) {
    commands = (Array.isArray(update.availableCommands) ? update.availableCommands : []).filter((c) => typeof c?.name === "string" && /^[\w.:-]{1,100}$/.test(c.name)).slice(0, 512).map((c) => ({
      name: c.name,
      description: String(c.description ?? "").slice(0, 500),
      hint: String(c.input?.hint ?? "").slice(0, 200)
    }));
    inspector?.update({ commands });
  }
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
    inspector?.update({ commands: [] });
    inspector = void 0;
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
          const msg = JSON.parse(line);
          if (msg?.method === "session/update" && msg.params?.update?.sessionUpdate === "available_commands_update" && conversationId && msg.params.sessionId === conversationId) {
            publishCommands(msg.params.update);
          } else inbox.push(msg);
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
    get commands() {
      return commands;
    },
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
      native,
      approve,
      activity,
      ask,
      nativeCommand: nativeCommand2,
      onSubmitted,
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
      const permissionScope = new AbortController();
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
        if (nativeCommand2 && !commands.some((c) => "/" + c.name === nativeCommand2.split(" ")[0])) {
          failure = { message: "CLI command no longer available", code: "CLI_COMMAND" };
          done = true;
          return;
        }
        const content = native ? acpContent(prompt, native, cwd, promptCapabilities) : [{ type: "text", text: prompt }];
        onSubmitted?.();
        promptId = request("session/prompt", { sessionId: conversationId, prompt: content });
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
      inspector = activity;
      activity?.update({ commands });
      for (const info of children.values()) childUpdate(info.parent, info);
      activity?.bindCancel((id) => {
        const child2 = children.get(id);
        if (done || destroyed || !child2?.capabilities?.cancel || !["running", "requires_action"].includes(child2.state?.state)) {
          throw Error("Cannot cancel this agent");
        }
        write({ jsonrpc: "2.0", method: "session/cancel", params: { sessionId: id } });
      });
      if (!aborted) {
        if (startedAlreadyReady) {
          queueModelAndMode();
          advanceSetupOrPrompt();
        } else {
          initId = request("initialize", {
            protocolVersion: 1,
            clientCapabilities: {
              fs: { readTextFile: false, writeTextFile: false },
              terminal: false,
              ...activity ? { subagents: {} } : {}
            }
          });
        }
      }
      try {
        while (!done && !aborted && !timedOut) {
          if ((closed !== null || destroyed) && inbox.length === 0) break;
          const out = [];
          while (inbox.length > 0) {
            const message = inbox.shift();
            if (message.method === "session/request_permission") {
              const child2 = children.get(message.params?.sessionId);
              const related = promptId !== null && (!message.params?.sessionId || message.params.sessionId === conversationId || !!child2);
              const choices = (Array.isArray(message.params?.options) ? message.params.options : []).filter((c) => typeof c?.optionId === "string" && ["allow_once", "reject_once", "allow_always", "reject_always"].includes(c.kind));
              const allow = choices.find((choice) => choice.kind === "allow_once");
              const reject = choices.find((choice) => choice.kind === "reject_once");
              const tool = message.params?.toolCall ?? {};
              if (related) activity?.record(
                "approval:" + message.id,
                tool.title ?? "ACP",
                { options: choices.map((c) => ({ name: c.name, kind: c.kind })), input: tool.rawInput ?? tool.locations },
                "DSH"
              );
              const select = (chosen) => {
                if (permissionScope.signal.aborted || destroyed || done) return;
                const outcome = chosen?.optionId ? { outcome: "selected", optionId: chosen.optionId } : { outcome: "cancelled" };
                write({ jsonrpc: "2.0", id: message.id, result: { outcome } });
              };
              const respond = (granted) => select(granted === true ? allow : reject);
              if (!related || permissionMode === "read-only" || !approve) respond(false);
              else if (permissionMode === "danger-full-access" && ask && choices.some((c) => c.kind.endsWith("_always"))) {
                const options = choices.map((c, i) => ({ label: i + 1 + " \xB7 " + c.kind, description: String(c.name ?? "") }));
                const question = [tool.title ?? tool.kind, JSON.stringify(tool.rawInput ?? tool.locations)].join("\n");
                Promise.resolve().then(() => ask([{
                  header: "ACP \xB7 " + (child2?.title ?? conversationId),
                  question,
                  isOther: false,
                  options
                }], permissionScope.signal)).then((values) => {
                  select(choices[options.findIndex((o) => o.label === values?.[0]?.[0])] ?? reject);
                }).catch(() => respond(false));
              } else if (!allow) respond(false);
              else {
                const input = tool.rawInput ?? tool.locations;
                const details = child2 ? { agent: child2.sessionId, cwd: child2.cwd, input } : input;
                Promise.resolve().then(() => approve(tool.title || tool.kind || "tool", details, permissionScope.signal)).then(respond, () => respond(false));
              }
              continue;
            }
            if (message.method === "session/update") {
              const owner = message.params?.sessionId ?? conversationId;
              if (owner !== conversationId && !children.has(owner)) continue;
              const update = message.params?.update ?? {};
              if (update.sessionUpdate === "subagent_update") {
                childUpdate(owner, update);
                continue;
              }
              if (owner !== conversationId || ["session_message", "session_message_chunk"].includes(update.sessionUpdate)) {
                const label = children.get(owner)?.title || owner;
                const body = update.content?.text ?? JSON.stringify(update) + "\n";
                activity?.record("child-output:" + owner, label, body, update.sessionUpdate, true);
                lastActivity = Date.now();
                continue;
              }
              if (update.sessionUpdate === "available_commands_update") publishCommands(update);
              if (update.sessionUpdate === "plan") activity?.update({ plan: update.entries });
              if (update.sessionUpdate === "tool_call" || update.sessionUpdate === "tool_call_update") {
                const detail = { input: update.rawInput, output: update.rawOutput, content: update.content, locations: update.locations };
                const value = Object.values(detail).some((v) => v != null) ? JSON.stringify(detail) + "\n" : void 0;
                activity?.record(update.toolCallId, update.title ?? update.kind, value, update.status, true);
              }
              if (update.sessionUpdate === "agent_message_chunk" && update.content?.type !== "text" && update.content?.type) {
                activity?.record("media:" + update.content.type, update.content.type, JSON.stringify(update.content) + "\n", null, true);
              }
              if (["config_option_update", "current_mode_update", "session_info_update"].includes(update.sessionUpdate)) {
                activity?.record(update.sessionUpdate, update.sessionUpdate, update);
              }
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
                  const detail = acpToolOutput(update.rawOutput);
                  out.push({ kind: "acp-tool-end", id: update.toolCallId, text: detail === "" ? "\n\u2717" : `
\u2717 \xB7 ${detail}` });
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
                  if (finishedStep?.kind === "set_mode" || finishedStep?.kind === "set_model") {
                    failure = {
                      message: `${binPath} ACP rejected ${finishedStep.method}: ${message.error.message ?? JSON.stringify(message.error)}`,
                      code: startedAlreadyReady ? "ACP_MODEL_SWITCH_FAILED" : "ACP_FAILED"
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
                promptCapabilities = message.result?.agentCapabilities?.promptCapabilities ?? {};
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
        activity?.bindCancel(void 0);
        permissionScope.abort();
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
      if (closed !== null && !done) {
        const stderrText = stderr.trim();
        const exitDetail = closed.signalName ? `signal ${closed.signalName}` : typeof closed.code === "number" ? `code ${closed.code}` : "unexpected EOF";
        yield {
          kind: "exit",
          code: closed.code ?? 1,
          signalName: closed.signalName,
          stderr,
          failure: {
            message: `${binPath} ACP session closed before completing the turn (${exitDetail}).${stderrText === "" ? "" : `
${stderrText.slice(-1500)}`}`,
            code: "ACP_SESSION_DEAD"
          }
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

// plugins/cli-bridge/src/host/activity.js
import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join as join5 } from "node:path";
var LIMIT = 4 * 1024 * 1024;
var keyOf = (sessionId, route) => JSON.stringify([sessionId, route]);
var encode = (value) => typeof value === "string" ? value : JSON.stringify(value ?? "");
async function grokCatalog(roots) {
  async function names(dir, ext) {
    const found = /* @__PURE__ */ new Set();
    for (const root of roots) {
      const entries = await readdir(join5(root, ".grok", dir), { withFileTypes: true }).catch(() => []);
      for (const file of entries) {
        if (!file.isFile() || !file.name.endsWith(ext)) continue;
        const name = file.name.slice(0, -ext.length);
        if (/^[a-zA-Z0-9_][\w.-]{0,99}$/.test(name)) found.add(name);
        if (found.size >= 256) break;
      }
    }
    return [...found].sort();
  }
  return { workflows: await names("workflows", ".js"), agents: await names("agents", ".md") };
}
function createActivityStore() {
  const sessions = /* @__PURE__ */ new Map();
  function begin(sessionId, route) {
    if (!sessionId) return;
    const key = keyOf(sessionId, route);
    sessions.get(key)?.close();
    sessions.delete(key);
    const rows = /* @__PURE__ */ new Map();
    const pending = /* @__PURE__ */ new Map();
    const data = { id: randomUUID(), version: 0, running: true, truncated: false };
    let size = 0;
    let steering;
    let cancelChild;
    const update = (patch) => {
      if (data.running || patch?.commands) Object.assign(data, patch, { version: data.version + 1 });
    };
    function record(id, title, value, status, append = false) {
      if (!data.running) return;
      id = String(id);
      const old = rows.get(id);
      let text = value == null ? old?.text ?? "" : (append ? old?.text ?? "" : "") + encode(value);
      if (text.length > LIMIT) {
        text = text.slice(-LIMIT);
        data.truncated = true;
      }
      size += text.length - (old?.text.length ?? 0);
      rows.set(id, { id, title: String(title || old?.title || id).slice(0, 200), text, status: status ?? old?.status });
      while (rows.size > 256 || size > LIMIT) {
        const first = rows.keys().next().value;
        size -= rows.get(first).text.length;
        rows.delete(first);
        data.truncated = true;
      }
      update();
    }
    function ask(questions, signal) {
      if (signal.aborted || !data.running || !Array.isArray(questions) || !questions.length || questions.length > 32 || pending.size >= 8 || JSON.stringify(questions).length > 64e3 || questions.some((q) => typeof q?.question !== "string" || q.options != null && (!Array.isArray(q.options) || q.options.some((o) => typeof o?.label !== "string")))) return;
      const id = randomUUID();
      return new Promise((resolve) => {
        const cancel = () => finish(null);
        const finish = (answers) => {
          signal.removeEventListener("abort", cancel);
          pending.delete(id);
          update();
          resolve(answers);
        };
        pending.set(id, { id, questions, finish });
        signal.addEventListener("abort", cancel, { once: true });
        update();
      });
    }
    const entry = {
      record,
      ask,
      update,
      bindCancel(fn) {
        cancelChild = fn;
        update({ canCancel: !!fn });
      },
      bindSteer(fn) {
        steering = fn;
        update({ canSteer: !!fn });
      },
      snapshot(body) {
        if (body.id === data.id && body.version === data.version) return { unchanged: true };
        return {
          ...data,
          rows: body.details ? [...rows.values()] : void 0,
          count: rows.size,
          questions: [...pending.values()].map(({ id, questions }) => ({ id, questions }))
        };
      },
      async submit(body) {
        if (!data.running || body.id !== data.id) throw Error("CLI turn has ended");
        if (body.action === "cli-cancel-child") {
          if (!cancelChild) throw Error("No active agent");
          return cancelChild(body.childId);
        }
        if (body.action === "cli-steer") {
          if (!steering || typeof body.text !== "string" || !body.text.trim()) throw Error("Cannot steer this turn");
          await steering(body.text);
          return;
        }
        const req = pending.get(body.requestId);
        const answers = body.answers;
        if (!req || answers !== null && (!Array.isArray(answers) || answers.length !== req.questions.length || answers.some((a, i) => !Array.isArray(a) || !a.length || !req.questions[i].multiSelect && a.length !== 1 || a.some((x) => typeof x !== "string" || !x.trim())))) throw Error("Invalid or expired CLI answer");
        req.finish(answers);
      },
      close() {
        for (const q of pending.values()) q.finish(null);
        steering = void 0;
        cancelChild = void 0;
        update({ running: false, canSteer: false, canCancel: false });
      }
    };
    sessions.set(key, entry);
    for (const [k, item] of sessions) {
      if (sessions.size <= 16) break;
      if (!item.snapshot({}).running) sessions.delete(k);
    }
    return entry;
  }
  return {
    begin,
    async handle(body) {
      if (typeof body.sessionId !== "string" || typeof body.route !== "string") throw Error("Invalid CLI session");
      const entry = sessions.get(keyOf(body.sessionId, body.route));
      if (body.action === "cli-activity") return entry?.snapshot(body) ?? null;
      if (!entry) throw Error("CLI turn unavailable");
      await entry.submit(body);
      return null;
    },
    clear() {
      for (const entry of sessions.values()) entry.close();
      sessions.clear();
    }
  };
}
function observeOutput(activity, p) {
  if (!activity || !p) return;
  const { record } = activity;
  if (p.type === "system" && p.subtype === "init" && Array.isArray(p.slash_commands)) {
    activity.update({ commands: p.slash_commands.filter((name) => typeof name === "string" && /^[\w.:-]{1,100}$/.test(name)).slice(0, 512).map((name) => ({ name })) });
  } else if (p.type === "system" && p.task_id) {
    record(p.task_id, p.description, p.summary ?? p.last_tool_name ?? p.description, p.status ?? p.subtype);
  } else if (p.type === "assistant" || p.type === "user") {
    for (const b of Array.isArray(p.message?.content) ? p.message.content : []) {
      if (b?.type === "tool_use") {
        if (b.name === "TodoWrite") activity.update({ plan: b.input?.todos });
        record(b.id, b.name, b.input, "running");
      }
      if (b?.type === "tool_result") record(b.tool_use_id, null, "\n" + encode(b.content), b.is_error ? "failed" : "completed", true);
    }
  } else if (p.event === "step_update" && p.step_update?.step_type === "tool") {
    const s = p.step_update;
    record(s.step_index, s.tool_name ?? s.tool_info?.name, s.tool_info?.output ?? s.tool_info?.parameters, s.state);
  } else if (p.type?.startsWith?.("item.") && p.item) {
    const i = p.item;
    if (i.type === "todo_list") activity.update({ plan: i.items });
    else if (!["reasoning", "agent_message"].includes(i.type)) {
      record(i.id, i.command ?? i.tool ?? i.type, i.aggregated_output || i.result || i.changes || (i.type === "command_execution" ? void 0 : i), i.exit_code ? "failed" : i.status ?? p.type);
    }
  } else if (["tool_call", "tool_use", "tool_call_update", "tool_result"].includes(p.type)) {
    record(p.id ?? p.toolCallId ?? p.tool_call_id, p.title ?? p.name, p.output ?? p.result ?? p, p.status ?? p.type);
  }
}
function nativeCommand(messages, provider, turn, plan) {
  const last = messages.at(-1);
  if (last?.role !== "user" || last.source?.kind !== "user") return;
  const text = typeof last.content === "string" ? last.content : last.content?.length === 1 && last.content[0]?.type === "text" ? last.content[0].text : "";
  const match = /^\/cli-([\w.:-]+)(?:[ \t]+([^\r\n]*))?$/.exec(text?.trim() ?? "");
  if (!match) return;
  const [, name, args = ""] = match;
  if (turn.plan || plan.handoff || plan.deltaMessages?.length > 1) throw Error("\u8BF7\u5728\u666E\u901A\u4F1A\u8BDD\u4E2D\u5355\u72EC\u53D1\u9001 CLI \u547D\u4EE4\u3002");
  if (provider.id === "antigravity" && name === "model") {
    const parsed = /^(\S+)\s+(.+)$/.exec(args);
    if (!parsed) throw Error("/cli-model MODEL PROMPT");
    return { model: parsed[1], text: parsed[2] };
  }
  if (provider.id === "codex" && turn.codexServer) {
    if (name === "fork" && !args && plan.resumeEntry?.nativeSessionId) return { fork: true };
    if (name === "review") {
      if (!args) return { review: { type: "uncommittedChanges" } };
      if (/^base [^\s-]\S*$/.test(args)) return { review: { type: "baseBranch", branch: args.slice(5) } };
      if (/^commit [a-f0-9]{7,64}$/i.test(args)) return { review: { type: "commit", sha: args.slice(7) } };
      throw Error("/cli-review [base main | commit SHA]");
    }
  }
  if (/^(?:permissions?|sandbox|mode|yolo|approve|settings|config|autopilot|bypass|trust)$/i.test(name)) {
    throw Error("\u8BF7\u5728 DSH \u7684\u4F1A\u8BDD\u8BBE\u7F6E\u4E2D\u8C03\u6574\u6743\u9650\u3002");
  }
  if (provider.acp && plan.resumeEntry?.acpSession?.commands?.some((c) => c.name === name)) {
    return { acp: "/" + name + (args ? " " + args : "") };
  }
  if (provider.id === "claude" && provider.promptOnStdin && plan.resumeEntry?.commands?.some((c) => c.name === name)) {
    return { claude: "/" + name + (args ? " " + args : "") };
  }
  throw Error("\u5F53\u524D CLI \u4F1A\u8BDD\u672A\u63D0\u4F9B\u6B64\u547D\u4EE4\u3002\u8BF7\u5148\u53D1\u9001\u666E\u901A\u6D88\u606F\u5EFA\u7ACB\u4F1A\u8BDD\uFF0C\u6216\u4F7F\u7528\u539F\u751F\u7EC8\u7AEF\u3002");
}

// plugins/cli-bridge/src/host/providers.js
import { existsSync } from "node:fs";
import { homedir as homedir4 } from "node:os";
import { join as join6 } from "node:path";
function claudeFastModel(id) {
  return /^(?:opus|claude-opus-5(?:-5)?|claude-fable-5-2)(?:\[1m\])?$/i.test(id);
}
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
    supportsFastMode: true,
    reasoningEfforts: ["low", "medium", "high", "xhigh", "max"],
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
      if (options?.streamInput) argv.push("--input-format", "stream-json");
      if (options?.approvalStdio) argv.push("--permission-prompt-tool", "stdio");
      if (options?.effort && !/haiku/i.test(model)) argv.push("--effort", options.effort);
      if (options?.serviceTier && claudeFastModel(model)) {
        argv.push("--settings", JSON.stringify({ fastMode: options.serviceTier === "fast" }));
      }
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
     * `agy` bakes the reasoning effort into its concrete model ids
     * (`gemini-4-neon-high`, `gemini-4-neon-xhigh`, …) and rejects passing both
     * `--model` and `--effort`. Collapsing those variants lets DSH present a
     * two-level Model + Effort picker while resolving back to the concrete
     * variant id for ACP `session/set_model` and `--model`.
     */
    collapseEffortVariants: true,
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
    probeArgs: ["whoami", "--format", "json"],
    discoverArgs: ["models"],
    /** `grok usage --json` prints the account's plan usage limit as JSON. */
    quotaArgs: ["usage", "--json"],
    /** Primary transport: `grok agent stdio` ACP JSON-RPC over stdio (no argv length limit). */
    acp: true,
    acpAuth: true,
    /** Supports pooled ACP sessions with `session/set_model` for same-vendor continuation. */
    nativeSession: true,
    acpArgs: (options) => {
      const argv = ["--no-auto-update"];
      const mode = effectiveSandboxMode(options?.permissionMode);
      if (mode === "read-only") argv.push("--sandbox", "read-only");
      else if (mode === "workspace-write") argv.push("--sandbox", "workspace");
      else argv.push("--sandbox", "off", "--always-approve");
      if (options?.effort) argv.push("--reasoning-effort", options.effort);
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
      else if (mode === "workspace-write") argv.push("--sandbox", "workspace");
      else argv.push("--sandbox", "off", "--always-approve");
      if (!isDefaultModel(model)) argv.push("--model", model);
      if (typeof options?.effort === "string" && options.effort !== "") argv.push("--effort", options.effort);
      if (options?.promptFile) argv.push("--prompt-file", options.promptFile);
      else argv.push("-p", prompt);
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
      customUpdate: typeof extra.update === "string" && extra.update.trim() !== "",
      customUpdateUnix: typeof extra.updateUnix === "string" && extra.updateUnix.trim() !== "",
      updateArgs: Array.isArray(extra.updateArgs) ? extra.updateArgs.filter((arg) => typeof arg === "string" && arg !== "") : base.updateArgs,
      loginArgs: Array.isArray(extra.loginArgs) ? extra.loginArgs.filter((arg) => typeof arg === "string") : base.loginArgs ?? [],
      probeArgs: Array.isArray(extra.probeArgs) ? extra.probeArgs.filter((arg) => typeof arg === "string" && arg !== "") : base.probeArgs,
      npmPackage: typeof extra.npmPackage === "string" && extra.npmPackage.trim() !== "" ? extra.npmPackage.trim() : base.npmPackage,
      command: typeof extra.command === "string" && extra.command !== "" ? extra.command : void 0,
      extraArgs: Array.isArray(extra.extraArgs) ? extra.extraArgs.filter((arg) => typeof arg === "string") : [],
      credentialPaths: Array.isArray(extra.credentialPaths) ? extra.credentialPaths : base.credentialPaths,
      env: extra.env !== null && typeof extra.env === "object" ? extra.env : {},
      supportsImages: typeof extra.images === "boolean" ? extra.images : base.supportsImages === true,
      supportsFastMode: base.supportsFastMode === true,
      defaultFastMode: typeof extra.fastMode === "boolean" ? extra.fastMode : void 0,
      streamJson: typeof extra.streamJson === "boolean" ? extra.streamJson : base.streamJson === true,
      acp: typeof extra.acp === "boolean" ? extra.acp : base.acp === true,
      nativeSession: typeof extra.nativeSession === "boolean" ? extra.nativeSession : base.nativeSession === true,
      promptOnStdin: typeof extra.promptOnStdin === "boolean" ? extra.promptOnStdin : base.promptOnStdin === true,
      printTimeout: typeof extra.printTimeout === "boolean" ? extra.printTimeout : base.printTimeout === true,
      quotaArgs: Array.isArray(extra.quotaArgs) ? extra.quotaArgs.filter((arg) => typeof arg === "string") : base.quotaArgs,
      collapseEffortVariants: typeof extra.collapseEffortVariants === "boolean" ? extra.collapseEffortVariants : base.collapseEffortVariants === true,
      reasoningEfforts: Array.isArray(extra.reasoningEfforts) ? extra.reasoningEfforts.filter((id) => typeof id === "string" && id !== "") : base.reasoningEfforts ?? [],
      route: ROUTE_PREFIX + base.id
    };
  });
}
function hasEnvCredential(provider) {
  return Array.isArray(provider?.envCredentials) && provider.envCredentials.some((name) => {
    const val = provider.env?.[name] ?? process.env[name];
    return typeof val === "string" && val.trim() !== "";
  });
}
function quickDetect(provider) {
  const binPath = provider.command !== void 0 ? provider.command : whichSync(provider.bin, pathDirs());
  const home = homedir4();
  let credentialPath = (provider.credentialPaths ?? []).map((entry) => isAnyFile(entry) || isDir(entry) ? entry : join6(home, entry)).find((candidate) => existsSync(candidate));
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
var UNAUTH_STRICT_RE = /not (?:signed|logged) in|not authenticated|\bunauthenticated\b|please (?:sign|log) ?in|log ?in (?:required|first|to continue)|sign in required|authentication required|unauthorized|no account/i;
var UNAUTH_FAILURE_RE = /not (?:signed|logged) in|not authenticated|\bunauthenticated\b|sign in|log ?in|unauthorized|api[_ ]key|authenticate|no account/i;
function parseSignInProbe(probe) {
  const rawOut = cleanOutput(probe.out ?? "").trim();
  if (rawOut.startsWith("{")) {
    try {
      const parsed = JSON.parse(rawOut);
      if (typeof parsed?.loggedIn === "boolean") return parsed.loggedIn;
      if (typeof parsed?.authenticated === "boolean") return parsed.authenticated;
      if (typeof parsed?.isAuthenticated === "boolean") return parsed.isAuthenticated;
      if (typeof parsed?.status === "string") {
        const status = parsed.status.trim().toLowerCase();
        if (status === "unauthenticated" || status === "logged_out" || status === "signed_out") return false;
        if (status === "authenticated" || status === "logged_in" || status === "signed_in") return true;
      }
    } catch {
    }
  }
  const text = cleanOutput(`${probe.out ?? ""}
${probe.err ?? ""}`);
  return probe.ok && !/not (?:signed|logged) in|not authenticated|\bunauthenticated\b|sign in|please log ?in|log ?in (?:required|first|to continue)|unauthorized|no account|authentication required|"(?:loggedIn|authenticated|isAuthenticated)"\s*:\s*false/i.test(text);
}
function inferSignInFromDiscover(discoverRun, discovered) {
  if (discoverRun === null || discoverRun === void 0) return null;
  const discoverText = cleanOutput(`${discoverRun.out ?? ""}
${discoverRun.err ?? ""}`);
  if (UNAUTH_STRICT_RE.test(discoverText)) return false;
  if (!discoverRun.ok && UNAUTH_FAILURE_RE.test(discoverText)) return false;
  const concrete = Array.isArray(discovered) ? discovered.filter((model) => !isDefaultModel(model?.id)) : [];
  if (discoverRun.ok && concrete.length > 0) return true;
  return null;
}

// plugins/cli-bridge/src/host/state.js
import { mkdirSync, renameSync, unlinkSync, writeFileSync as writeFileSync2 } from "node:fs";
import { dirname as dirname2, join as join7 } from "node:path";
function sanitizeHiddenModelsList(list) {
  if (!Array.isArray(list)) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const item of list) {
    if (typeof item !== "string") continue;
    const id = item.trim();
    if (id === "" || isDefaultModel(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}
function readState(filePath2 = STATE_FILE) {
  const knownIds = new Set(BUILTIN.map((provider) => provider.id));
  const knownRoutes = new Set(BUILTIN.map((provider) => `${ROUTE_PREFIX}${provider.id}`));
  const fastCapableIds = new Set(BUILTIN.filter((provider) => provider.supportsFastMode === true).map((provider) => provider.id));
  const isKnownOrWslRoute = (route) => {
    if (typeof route !== "string" || !route.startsWith(ROUTE_PREFIX)) return false;
    if (knownRoutes.has(route)) return true;
    if (!route.startsWith(`${ROUTE_PREFIX}wsl-`)) return false;
    for (const id of knownIds) {
      if (route.endsWith(`-${id}`)) return true;
    }
    return false;
  };
  const isFastRoute = (route) => {
    if (typeof route !== "string" || !route.startsWith(ROUTE_PREFIX)) return false;
    for (const id of fastCapableIds) {
      if (route === `${ROUTE_PREFIX}${id}`) return true;
      if (route.startsWith(`${ROUTE_PREFIX}wsl-`) && route.endsWith(`-${id}`)) return true;
    }
    return false;
  };
  const raw = readJson(filePath2);
  const state = { connected: {}, wslConnected: {}, fastMode: {}, hiddenModels: {} };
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
  const hiddenModels = raw?.hiddenModels;
  if (hiddenModels !== null && typeof hiddenModels === "object") {
    for (const [route, list] of Object.entries(hiddenModels)) {
      if (!isKnownOrWslRoute(route)) continue;
      const clean = sanitizeHiddenModelsList(list);
      if (clean.length > 0) state.hiddenModels[route] = clean;
    }
  }
  return state;
}
function writeState(state, filePath2 = STATE_FILE) {
  try {
    mkdirSync(join7(filePath2, ".."), { recursive: true });
    writeFileSync2(filePath2, JSON.stringify(state, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}
function sanitizeCachedModels(models) {
  if (!Array.isArray(models)) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const model of models) {
    if (model === null || typeof model !== "object") continue;
    const id = typeof model.id === "string" ? model.id.trim() : "";
    if (id === "" || isDefaultModel(id) || seen.has(id)) continue;
    seen.add(id);
    const entry = {
      id,
      name: typeof model.name === "string" && model.name.trim() !== "" ? model.name.trim() : id
    };
    if (Array.isArray(model.reasoningEfforts)) {
      const efforts = model.reasoningEfforts.filter((e) => typeof e === "string" && e.trim() !== "");
      if (efforts.length > 0) entry.reasoningEfforts = efforts;
    }
    if (typeof model.defaultReasoningEffort === "string" && model.defaultReasoningEffort.trim() !== "") {
      entry.defaultReasoningEffort = model.defaultReasoningEffort.trim();
    }
    if (model.effortModelIds !== null && typeof model.effortModelIds === "object") {
      const cleanVariants = {};
      for (const [effort, variantId] of Object.entries(model.effortModelIds)) {
        if (typeof effort === "string" && effort !== "" && typeof variantId === "string" && variantId.trim() !== "") {
          cleanVariants[effort] = variantId.trim();
        }
      }
      if (Object.keys(cleanVariants).length > 0) entry.effortModelIds = cleanVariants;
    }
    if (Number.isFinite(model.contextWindow) && model.contextWindow > 0) {
      entry.contextWindow = Math.round(model.contextWindow);
    }
    if (model.fastTier === null) {
      entry.fastTier = null;
    } else if (model.fastTier !== void 0 && typeof model.fastTier === "object" && typeof model.fastTier.id === "string" && model.fastTier.id.trim() !== "") {
      entry.fastTier = {
        id: model.fastTier.id.trim(),
        name: typeof model.fastTier.name === "string" && model.fastTier.name.trim() !== "" ? model.fastTier.name.trim() : "Fast",
        description: typeof model.fastTier.description === "string" && model.fastTier.description.trim() !== "" ? model.fastTier.description.trim() : null
      };
    }
    out.push(entry);
  }
  return out;
}
function sameCachedModels(a, b) {
  return JSON.stringify(sanitizeCachedModels(a)) === JSON.stringify(sanitizeCachedModels(b));
}
function readModelCache(filePath2 = MODELS_CACHE_FILE) {
  const knownIds = new Set(BUILTIN.map((provider) => provider.id));
  const empty = { version: 1, local: {}, wsl: {} };
  const raw = readJson(filePath2);
  if (raw === void 0 || raw === null || typeof raw !== "object") return empty;
  if (raw.local !== null && typeof raw.local === "object") {
    for (const [providerId, entry] of Object.entries(raw.local)) {
      if (!knownIds.has(providerId) || entry === null || typeof entry !== "object") continue;
      const models = sanitizeCachedModels(entry.models);
      if (models.length === 0) continue;
      empty.local[providerId] = {
        updatedAt: Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0,
        models
      };
    }
  }
  if (raw.wsl !== null && typeof raw.wsl === "object") {
    for (const [distro, providersMap] of Object.entries(raw.wsl)) {
      if (typeof distro !== "string" || distro.trim() === "" || providersMap === null || typeof providersMap !== "object") continue;
      const cleanDistro = {};
      for (const [providerId, entry] of Object.entries(providersMap)) {
        if (!knownIds.has(providerId) || entry === null || typeof entry !== "object") continue;
        const models = sanitizeCachedModels(entry.models);
        if (models.length === 0) continue;
        cleanDistro[providerId] = {
          updatedAt: Number.isFinite(entry.updatedAt) ? entry.updatedAt : 0,
          models
        };
      }
      if (Object.keys(cleanDistro).length > 0) empty.wsl[distro] = cleanDistro;
    }
  }
  return empty;
}
function writeModelCache(cache, filePath2 = MODELS_CACHE_FILE) {
  try {
    mkdirSync(dirname2(filePath2), { recursive: true });
    const payload = JSON.stringify({
      version: 1,
      local: cache?.local ?? {},
      wsl: cache?.wsl ?? {}
    }, null, 2);
    const tmpPath = `${filePath2}.${process.pid}.${Date.now()}.tmp`;
    try {
      writeFileSync2(tmpPath, payload, "utf8");
      renameSync(tmpPath, filePath2);
    } catch {
      try {
        unlinkSync(tmpPath);
      } catch {
      }
      writeFileSync2(filePath2, payload, "utf8");
    }
    return true;
  } catch {
    return false;
  }
}

// plugins/cli-bridge/src/host/controller.js
function createStateController(rt) {
  const {
    ctx,
    providers,
    byRoute,
    state,
    saveState,
    hiddenModelsOf,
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
        loginHint: displayLoginCommand(provider, distro, binPath),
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
        hiddenModels: hiddenModelsOf(route),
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
        probed: info !== null && info.partial !== true,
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
        hiddenModels: hiddenModelsOf(provider.route),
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
        probed: cached !== void 0 && cached.partial !== true,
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
        wslDistro: CURRENT_WSL_DISTRO
      },
      providers: snapshot(),
      wslDistros: rt.getCachedWslDistros().map((d) => ({
        ...d,
        probed: wslProbeCache.has(d.name) && wslProbeCache.get(d.name)?.partial !== true
      })),
      wslProviders
    };
  }
  function announceModels() {
    for (const provider of providers) {
      try {
        ctx.emit("llm/models-updated", provider.route);
      } catch {
      }
    }
    for (const route of wslRouteMap.keys()) {
      try {
        ctx.emit("llm/models-updated", route);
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
    const saved = saveState();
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
    const saved = saveState();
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
    const saved = saveState();
    if (distro !== null) {
      await services.wslEnv.syncWslRemoteState(distro).catch(() => {
      });
    }
    return { ok: true, saved, route: resolvedRoute, fastMode: enabled, state: fullStateSnapshot() };
  }
  function resolveVisibilityTarget(route, explicitDistro = null) {
    const cleanDistro = typeof explicitDistro === "string" && explicitDistro.trim() !== "" ? explicitDistro.trim() : null;
    const target = resolveRoute(route);
    const distro = target?.distro ?? cleanDistro;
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
    return { ok: true, resolvedRoute, provider, distro };
  }
  async function setModelVisibility(route, modelId, visible, explicitDistro = null) {
    if (typeof visible !== "boolean") {
      return { ok: false, error: "visible must be a boolean" };
    }
    const cleanModelId = typeof modelId === "string" ? modelId.trim() : "";
    if (cleanModelId === "" || isDefaultModel(cleanModelId)) {
      return { ok: false, error: "modelId must be a non-empty model identifier" };
    }
    const resolved = resolveVisibilityTarget(route, explicitDistro);
    if (!resolved.ok) return resolved;
    const { resolvedRoute, distro } = resolved;
    state.hiddenModels = state.hiddenModels ?? {};
    const current = new Set(sanitizeHiddenModelsList(state.hiddenModels[resolvedRoute]));
    if (visible) current.delete(cleanModelId);
    else current.add(cleanModelId);
    if (current.size === 0) delete state.hiddenModels[resolvedRoute];
    else state.hiddenModels[resolvedRoute] = [...current];
    const saved = saveState();
    try {
      ctx.emit("llm/models-updated", resolvedRoute);
    } catch {
    }
    if (distro !== null) {
      await services.wslEnv.syncWslRemoteState(distro).catch(() => {
      });
    }
    return {
      ok: true,
      saved,
      route: resolvedRoute,
      modelId: cleanModelId,
      visible,
      hiddenModels: hiddenModelsOf(resolvedRoute),
      state: fullStateSnapshot()
    };
  }
  async function setModelsVisibility({ route = null, distro: explicitDistro = null, modelIds = null, visible, targets = null } = {}) {
    if (typeof visible !== "boolean") {
      return { ok: false, error: "visible must be a boolean" };
    }
    const entries = [];
    if (Array.isArray(targets)) {
      for (const item of targets) {
        if (item === null || typeof item !== "object") {
          return { ok: false, error: "Each visibility target must be an object" };
        }
        const resolved = resolveVisibilityTarget(item.route, item.distro ?? null);
        if (!resolved.ok) return resolved;
        entries.push({
          ...resolved,
          modelIds: Array.isArray(item.modelIds) ? item.modelIds : null
        });
      }
    } else if (route !== null && route !== void 0 && route !== "") {
      const resolved = resolveVisibilityTarget(route, explicitDistro);
      if (!resolved.ok) return resolved;
      entries.push({
        ...resolved,
        modelIds: Array.isArray(modelIds) ? modelIds : null
      });
    } else {
      for (const provider of providers) {
        if (isConnected(provider.route)) {
          entries.push({ resolvedRoute: provider.route, provider, distro: null, modelIds: null });
        }
      }
      for (const item of rt.getCachedWslDistros()) {
        for (const provider of providers) {
          if (isWslConnected(item.name, provider.id)) {
            entries.push({
              resolvedRoute: wslRouteFor(item.name, provider.id),
              provider,
              distro: item.name,
              modelIds: null
            });
          }
        }
      }
    }
    state.hiddenModels = state.hiddenModels ?? {};
    const touchedRoutes = [];
    const touchedDistros = /* @__PURE__ */ new Set();
    for (const entry of entries) {
      const { resolvedRoute, provider, distro: entryDistro, modelIds: entryModelIds } = entry;
      const current = new Set(sanitizeHiddenModelsList(state.hiddenModels[resolvedRoute]));
      if (visible) {
        if (Array.isArray(entryModelIds)) {
          for (const id of sanitizeHiddenModelsList(entryModelIds)) current.delete(id);
        } else {
          current.clear();
        }
      } else {
        const ids = Array.isArray(entryModelIds) ? sanitizeHiddenModelsList(entryModelIds) : sanitizeHiddenModelsList(
          (entryDistro !== null ? wslAvailableModelsOf(entryDistro, provider) : availableModelsOf(provider)).map((model) => model.id)
        );
        for (const id of ids) current.add(id);
      }
      if (current.size === 0) delete state.hiddenModels[resolvedRoute];
      else state.hiddenModels[resolvedRoute] = [...current];
      if (!touchedRoutes.includes(resolvedRoute)) touchedRoutes.push(resolvedRoute);
      if (entryDistro !== null) touchedDistros.add(entryDistro);
    }
    const saved = saveState();
    for (const touchedRoute of touchedRoutes) {
      try {
        ctx.emit("llm/models-updated", touchedRoute);
      } catch {
      }
    }
    if (touchedDistros.size > 0) {
      await Promise.all([...touchedDistros].map((d) => services.wslEnv.syncWslRemoteState(d).catch(() => {
      })));
    }
    return {
      ok: true,
      saved,
      routes: touchedRoutes,
      visible,
      state: fullStateSnapshot()
    };
  }
  return {
    snapshotWslDistro,
    snapshot,
    fullStateSnapshot,
    announceModels,
    setConnected,
    setWslConnected,
    setFastMode,
    setModelVisibility,
    setModelsVisibility
  };
}

// plugins/cli-bridge/src/host/detection.js
import { spawn as spawn3 } from "node:child_process";
import { homedir as homedir5 } from "node:os";
import { dirname as dirname3, join as join9 } from "node:path";

// plugins/cli-bridge/src/host/parsers.js
import { readFileSync as readFileSync4 } from "node:fs";
function parseCodexServiceTierValue(value) {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "priority" || normalized === "fast") return true;
  if (normalized === "default" || normalized === "standard" || normalized === "flex") return false;
  return null;
}
function readCodexConfigFastMode(configPath) {
  try {
    const raw = readFileSync4(configPath, "utf8");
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
          if (!isDefaultModel(id) && !seen2.has(id)) {
            seen2.add(id);
            out.push({ id, name: id });
          }
        } else if (item !== null && typeof item === "object") {
          const id = String(item.id ?? item.model ?? item.slug ?? "").trim();
          if (id === "" || isDefaultModel(id) || seen2.has(id)) continue;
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
    if (/^(?:you are\b|not authenticated\b|unauthenticated\b|please (?:sign|log) ?in\b|authentication required\b|log ?in required\b|sign in required\b)/i.test(trimmed)) continue;
    const match = /^(\S+)(?:\s{2,}(.*))?$/.exec(trimmed) ?? /^(\S+)\s+(.*)$/.exec(trimmed);
    if (match === null) continue;
    const id = match[1].replace(/,$/, "");
    if (!/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(id)) continue;
    if (isDefaultModel(id) || seen.has(id)) continue;
    seen.add(id);
    const label = (match[2] ?? "").replace(/^\(default\)\s*/i, "").trim();
    models.push({ id, name: label || id });
  }
  return models;
}
var REASONING_EFFORT_ORDER = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
var REASONING_EFFORT_LABELS = {
  off: "Off",
  none: "None",
  minimal: "Minimal",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "XHigh",
  max: "Max"
};
var EFFORT_ID_RE = /^(.+)-(none|minimal|low|medium|high|xhigh|max)$/i;
var EFFORT_NAME_ALIASES = {
  none: ["none", "off"],
  minimal: ["minimal", "min"],
  low: ["low"],
  medium: ["medium", "med"],
  high: ["high"],
  xhigh: ["xhigh", "extra", "extra high", "extra-high", "very high"],
  max: ["max", "maximum"]
};
function formatReasoningEffortName(effortId) {
  if (typeof effortId !== "string") return "";
  const key = effortId.trim().toLowerCase();
  if (key === "") return "";
  if (key in REASONING_EFFORT_LABELS) return REASONING_EFFORT_LABELS[key];
  return key.charAt(0).toUpperCase() + key.slice(1);
}
function parseEffortVariantId(modelId) {
  if (typeof modelId !== "string") return null;
  const match = EFFORT_ID_RE.exec(modelId.trim());
  if (match === null) return null;
  const baseId = match[1].trim();
  const effort = match[2].toLowerCase();
  if (baseId === "") return null;
  return { baseId, effort };
}
function stripEffortDisplaySuffix(name, effort) {
  if (typeof name !== "string") return null;
  const match = /^(.+?)\s*\(([^()]+)\)\s*$/.exec(name.trim());
  if (match === null) return null;
  const paren = match[2].trim().toLowerCase();
  const aliases = EFFORT_NAME_ALIASES[effort] ?? [effort];
  if (!aliases.includes(paren)) return null;
  const base = match[1].trim();
  return base !== "" ? base : null;
}
function pickClosestEffortVariant(variants, requestedEffort, defaultEffort = null) {
  if (variants === null || typeof variants !== "object") return null;
  const req = typeof requestedEffort === "string" ? requestedEffort.trim().toLowerCase() : "";
  if (req !== "" && typeof variants[req] === "string" && variants[req] !== "") return variants[req];
  const reqIdx = REASONING_EFFORT_ORDER.indexOf(req);
  if (reqIdx >= 0) {
    for (let dist = 1; dist < REASONING_EFFORT_ORDER.length; dist += 1) {
      const lower = REASONING_EFFORT_ORDER[reqIdx - dist];
      if (lower !== void 0 && typeof variants[lower] === "string" && variants[lower] !== "") return variants[lower];
      const higher = REASONING_EFFORT_ORDER[reqIdx + dist];
      if (higher !== void 0 && typeof variants[higher] === "string" && variants[higher] !== "") return variants[higher];
    }
  }
  if (typeof defaultEffort === "string" && typeof variants[defaultEffort] === "string" && variants[defaultEffort] !== "") {
    return variants[defaultEffort];
  }
  return Object.values(variants).find((v) => typeof v === "string" && v !== "") ?? null;
}
function collapseEffortVariantModels(models) {
  if (!Array.isArray(models) || models.length === 0) return [];
  const groups = /* @__PURE__ */ new Map();
  const standaloneById = /* @__PURE__ */ new Map();
  const order = [];
  for (const model of models) {
    if (model === null || typeof model !== "object" || typeof model.id !== "string" || model.id.trim() === "") continue;
    const id = model.id.trim();
    const hasExplicitEfforts = Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0;
    const parsed = hasExplicitEfforts ? null : parseEffortVariantId(id);
    if (parsed === null) {
      if (!standaloneById.has(id)) {
        const entry = { ...model, id };
        standaloneById.set(id, entry);
        order.push({ kind: "standalone", id, model: entry });
      }
      continue;
    }
    let group = groups.get(parsed.baseId);
    if (group === void 0) {
      group = { baseId: parsed.baseId, variants: [], effortOrder: [], effortModelIds: {} };
      groups.set(parsed.baseId, group);
      order.push({ kind: "group", baseId: parsed.baseId });
    }
    if (!(parsed.effort in group.effortModelIds)) {
      group.effortOrder.push(parsed.effort);
      group.effortModelIds[parsed.effort] = id;
      group.variants.push({
        model: { ...model, id },
        effort: parsed.effort,
        strippedName: stripEffortDisplaySuffix(model.name, parsed.effort)
      });
    }
  }
  const out = [];
  const emitted = /* @__PURE__ */ new Set();
  const buildCollapsed = (group, baseOverride = null) => {
    const sortedEfforts = [...group.effortOrder].sort(
      (a, b) => REASONING_EFFORT_ORDER.indexOf(a) - REASONING_EFFORT_ORDER.indexOf(b)
    );
    const firstEffort = group.effortOrder[0];
    const defaultReasoningEffort = firstEffort !== "none" && firstEffort !== "minimal" && firstEffort !== "low" ? firstEffort : sortedEfforts.includes("high") ? "high" : sortedEfforts.includes("medium") ? "medium" : firstEffort;
    const baseName = typeof baseOverride?.name === "string" && baseOverride.name.trim() !== "" && baseOverride.name !== group.baseId ? baseOverride.name.trim() : group.variants.find((v) => v.strippedName !== null)?.strippedName ?? group.baseId;
    const effortModelIds = {};
    for (const effort of sortedEfforts) {
      effortModelIds[effort] = group.effortModelIds[effort];
    }
    const item = {
      id: group.baseId,
      name: baseName,
      reasoningEfforts: sortedEfforts,
      defaultReasoningEffort,
      effortModelIds
    };
    const cw = baseOverride?.contextWindow ?? group.variants.find((v) => Number.isFinite(v.model.contextWindow) && v.model.contextWindow > 0)?.model.contextWindow;
    if (Number.isFinite(cw) && cw > 0) item.contextWindow = cw;
    const fastTier = baseOverride?.fastTier !== void 0 ? baseOverride.fastTier : group.variants.find((v) => v.model.fastTier !== void 0)?.model.fastTier;
    if (fastTier !== void 0) item.fastTier = fastTier;
    return item;
  };
  for (const token of order) {
    if (token.kind === "standalone") {
      if (emitted.has(token.id)) continue;
      const matchingGroup = groups.get(token.id);
      if (matchingGroup !== void 0 && matchingGroup.variants.length >= 2) {
        emitted.add(token.id);
        out.push(buildCollapsed(matchingGroup, token.model));
      } else {
        emitted.add(token.id);
        out.push(token.model);
      }
      continue;
    }
    const group = groups.get(token.baseId);
    if (group === void 0 || emitted.has(token.baseId)) continue;
    if (group.variants.length < 2) {
      for (const variant of group.variants) {
        if (emitted.has(variant.model.id)) continue;
        emitted.add(variant.model.id);
        out.push(variant.model);
      }
      continue;
    }
    emitted.add(token.baseId);
    out.push(buildCollapsed(group, standaloneById.get(token.baseId) ?? null));
  }
  return out;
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
function normalizeQuotaResetAt(raw) {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed !== "" && Number.isFinite(Date.parse(trimmed))) return trimmed;
    return null;
  }
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    const ms = raw > 1e12 ? raw : raw * 1e3;
    try {
      const iso = new Date(ms).toISOString();
      return typeof iso === "string" && iso !== "" ? iso : null;
    } catch {
      return null;
    }
  }
  return null;
}
function formatQuotaPeriodLabel(period, fallback = "Plan limit") {
  if (typeof period !== "string" || period.trim() === "") return fallback;
  const raw = period.trim();
  const lower = raw.toLowerCase();
  if (/^(?:5[\s_-]*h(?:our)?s?|five[\s_-]*hours?)$/.test(lower)) return "5-hour limit";
  if (/^(?:daily|day|1[\s_-]*d(?:ay)?|24[\s_-]*h(?:our)?s?)$/.test(lower)) return "Daily limit";
  if (/^(?:weekly|week|7[\s_-]*d(?:ay)?s?)$/.test(lower)) return "Weekly limit";
  if (/^(?:monthly|month|(?:28|29|30|31)[\s_-]*d(?:ay)?s?)$/.test(lower)) return "Monthly limit";
  const hourMatch = /^(\d+)[\s_-]*h(?:our)?s?$/.exec(lower);
  if (hourMatch !== null) return `${hourMatch[1]}-hour limit`;
  const dayMatch = /^(\d+)[\s_-]*d(?:ay)?s?$/.exec(lower);
  if (dayMatch !== null) return `${dayMatch[1]}-day limit`;
  return raw;
}
function parseFinitePercent(raw) {
  if (raw === void 0 || raw === null || raw === "") return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}
function extractJsonQuotaRow(item, defaultScope) {
  if (item === null || typeof item !== "object") return null;
  const remaining = parseFinitePercent(
    item.remainingPercent ?? item.remaining_percent ?? item.percentRemaining ?? item.percent_remaining
  );
  const used = parseFinitePercent(
    item.usedPercent ?? item.used_percent ?? item.percentUsed ?? item.percent_used
  );
  let percent;
  if (remaining !== null) percent = Math.max(0, Math.min(100, remaining));
  else if (used !== null) percent = Math.max(0, Math.min(100, 100 - used));
  else return null;
  const scope = typeof item.scope === "string" && item.scope.trim() !== "" ? item.scope.trim() : defaultScope;
  const rawLabel = typeof item.label === "string" && item.label.trim() !== "" ? item.label : item.period ?? item.window ?? "";
  const label = formatQuotaPeriodLabel(rawLabel, "Plan limit");
  const resetAt = normalizeQuotaResetAt(item.resetsAt ?? item.resetAt ?? item.resets_at ?? item.reset_at);
  return { scope, label, percent, resetAt };
}
function parseQuotaJson(parsed) {
  if (parsed === null || typeof parsed !== "object") return [];
  if (!Array.isArray(parsed) && typeof parsed.status === "string") {
    const status = parsed.status.trim().toLowerCase();
    if (status !== "" && status !== "ok" && status !== "ready" && status !== "active") return [];
  }
  const defaultScope = !Array.isArray(parsed) && typeof parsed.plan === "string" && parsed.plan.trim() !== "" ? parsed.plan.trim() : "Plan";
  const quota = [];
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      const row = extractJsonQuotaRow(item, "Plan");
      if (row !== null) quota.push(row);
    }
    return quota;
  }
  const list = Array.isArray(parsed.limits) ? parsed.limits : Array.isArray(parsed.windows) ? parsed.windows : Array.isArray(parsed.quotas) ? parsed.quotas : null;
  if (list !== null) {
    for (const item of list) {
      const row = extractJsonQuotaRow(item, defaultScope);
      if (row !== null) quota.push(row);
    }
  }
  const direct = extractJsonQuotaRow(parsed, defaultScope);
  if (direct !== null) quota.push(direct);
  return quota;
}
function parseQuota(text) {
  const cleaned = cleanOutput(text).trim();
  if (cleaned === "") return [];
  if (cleaned.startsWith("{") || cleaned.startsWith("[")) {
    try {
      return parseQuotaJson(JSON.parse(cleaned));
    } catch {
    }
  }
  const quota = [];
  for (const line of cleaned.split("\n")) {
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

// plugins/cli-bridge/src/host/updates.js
import { createHash, randomUUID as randomUUID2 } from "node:crypto";
import { createWriteStream as createWriteStream2, mkdirSync as mkdirSync2, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as join8 } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline as pipeline2 } from "node:stream/promises";
var CODEX_STORE_PACKAGE_ID = "9PLM9XGG6VKS";
var CODEX_RELEASES_BASE_URL = "https://releases.openai.com/codex/releases";
var CODEX_NPM_LATEST_URL = "https://registry.npmjs.org/@openai/codex/latest";
var CODEX_RUNTIME_MAX_BYTES = 512 * 1024 * 1024;
var CODEX_RELEASE_TIMEOUT_MS = 3e4;
var CODEX_DOWNLOAD_TIMEOUT_MS = 5 * 6e4;
var CODEX_VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
var CLAUDE_APT_UPDATE_COMMAND = "sudo apt-get update && sudo apt-get install --only-upgrade claude-code";
var APT_AUTH_REQUIRED = "APT requires administrator authentication.";
var UPDATE_IN_PROGRESS_RE = /\bupdate\s+already\s+in\s+progress\b|\banother\s+update\s+(?:process\s+)?is\s+already\s+(?:running|active|in\s+progress)\b/i;
var UPDATE_IN_PROGRESS_RETRY_MS = 2500;
var UPDATE_IN_PROGRESS_MAX_WAIT_MS = 3 * 6e4;
var defaultSleep = (ms) => new Promise((resolve) => {
  const timer = setTimeout(resolve, ms);
  if (typeof timer.unref === "function") timer.unref();
});
function isUpdateAlreadyInProgress(run) {
  if (run === null || run === void 0 || run.ok) return false;
  return UPDATE_IN_PROGRESS_RE.test(`${run.out ?? ""}
${run.err ?? ""}`);
}
async function runUpdateWithBusyRetry(runOnce, {
  waitMs = UPDATE_IN_PROGRESS_RETRY_MS,
  maxWaitMs = UPDATE_IN_PROGRESS_MAX_WAIT_MS,
  sleep = defaultSleep,
  now = Date.now
} = {}) {
  const startedAt = now();
  let waitedMs = 0;
  let run = await runOnce();
  while (isUpdateAlreadyInProgress(run)) {
    const elapsed = Math.max(now() - startedAt, waitedMs);
    const remaining = maxWaitMs - elapsed;
    if (remaining <= 0) {
      return { run, waited: waitedMs > 0, timedOutBusy: true };
    }
    const delay = Math.min(waitMs, remaining);
    await sleep(delay);
    waitedMs += delay;
    run = await runOnce();
  }
  return { run, waited: waitedMs > 0, timedOutBusy: false };
}
function needsClaudeAptAuthentication(run) {
  return run.code === 77 && run.err.includes(APT_AUTH_REQUIRED);
}
function isWinGetUpToDate(code) {
  return code != null && code >>> 0 === 2316632107;
}
function isCodexStoreExecutable(provider, binPath) {
  return provider.id === "codex" && /[\\/]WindowsApps[\\/]OpenAI\.Codex_[^\\/]+[\\/]app[\\/]resources[\\/]codex\.exe$/i.test(binPath);
}
function winGetPackageId(provider, binPath) {
  const id = { codex: "OpenAI.Codex", claude: "Anthropic.ClaudeCode" }[provider.id];
  if (id === void 0) return null;
  let resolved = binPath;
  try {
    resolved = realpathSync(binPath);
  } catch {
  }
  const normalized = resolved.replace(/\\/g, "/").toLowerCase();
  return normalized.includes(`/winget/packages/${id.toLowerCase()}_`) ? id : null;
}
function isCodexDesktopWslExecutable(provider, binPath) {
  return provider.id === "codex" && /\/\.local\/share\/codex\/(?:desktop-cli\/public\/)?(?:current|runtime-[^/]+)\/codex$/.test(binPath);
}
function codexLinuxTargetForArch(machine) {
  const normalized = String(machine ?? "").trim().toLowerCase();
  if (normalized === "x86_64" || normalized === "amd64") return "x86_64-unknown-linux-musl";
  if (normalized === "aarch64" || normalized === "arm64") return "aarch64-unknown-linux-musl";
  return null;
}
function resolveCodexReleaseAsset(releaseJson, version, target) {
  if (!CODEX_VERSION_RE.test(String(version ?? ""))) {
    throw new Error(`Invalid Codex version "${String(version ?? "")}".`);
  }
  const expectedTag = `rust-v${version}`;
  const assetName = `codex-package-${target}.tar.gz`;
  const expectedUrl = `${CODEX_RELEASES_BASE_URL}/${encodeURIComponent(version)}/${assetName}`;
  if (releaseJson?.tag_name !== expectedTag) {
    throw new Error(`Unexpected Codex release tag "${String(releaseJson?.tag_name ?? "")}" (expected "${expectedTag}").`);
  }
  const asset = Array.isArray(releaseJson?.assets) ? releaseJson.assets.find((entry) => entry?.name === assetName) : null;
  const digestMatch = typeof asset?.digest === "string" ? /^sha256:([a-f0-9]{64})$/i.exec(asset.digest) : null;
  if (asset?.browser_download_url !== expectedUrl || digestMatch === null) {
    throw new Error(`Release ${version} has no verified Linux package (${assetName}).`);
  }
  return { name: assetName, url: expectedUrl, sha256: digestMatch[1].toLowerCase() };
}
function codexDesktopWslInstallScript({
  archivePath,
  expectedVersion,
  runtimeId = randomUUID2(),
  fromWindowsPath = false
}) {
  const safeId = String(runtimeId).replace(/[^a-zA-Z0-9._-]/g, "") || randomUUID2();
  const archiveExpr = fromWindowsPath ? `archive_file=$(wslpath -u ${shSingleQuote(archivePath)})` : `archive_file=${shSingleQuote(archivePath)}`;
  return [
    "set -eu",
    archiveExpr,
    'install_root="$HOME/.local/share/codex/desktop-cli/public"',
    `install_dir="$install_root/runtime-${safeId}"`,
    `expected_ver=${shSingleQuote(expectedVersion)}`,
    "stage_dir=$(mktemp -d)",
    `trap 'rm -rf -- "$stage_dir" "$install_dir"' EXIT`,
    'tar -xzf "$archive_file" --no-same-owner -C "$stage_dir"',
    'if [ ! -f "$stage_dir/bin/codex" ] || [ -L "$stage_dir/bin/codex" ]; then',
    '  echo "Downloaded Codex archive is missing regular file bin/codex." >&2',
    "  exit 1",
    "fi",
    'mkdir -p -- "$install_root"',
    'mkdir -m 700 -- "$install_dir"',
    'mkdir -p -- "$install_dir/codex-resources"',
    "install_bin() {",
    '  if [ -f "$stage_dir/$1" ] && [ ! -L "$stage_dir/$1" ]; then',
    '    cp -- "$stage_dir/$1" "$install_dir/$2"',
    '    chmod 755 -- "$install_dir/$2"',
    "  fi",
    "}",
    'install_bin "bin/codex" "codex"',
    'install_bin "bin/codex-code-mode-host" "codex-code-mode-host"',
    'install_bin "bin/codex-exec-server" "codex-exec-server"',
    'install_bin "codex-resources/bwrap" "codex-resources/bwrap"',
    'install_bin "codex-path/rg" "rg"',
    'ver=$("$install_dir/codex" --version 2>&1)',
    'case "$ver" in',
    '  *"$expected_ver"*) ;;',
    '  *) echo "Installed Linux Codex version mismatch: $ver (expected $expected_ver)" >&2; exit 1 ;;',
    "esac",
    'ln -s -- "$install_dir" "$install_dir/current"',
    'mv -Tf -- "$install_dir/current" "$install_root/current"',
    `trap 'rm -rf -- "$stage_dir"' EXIT`,
    `printf '%s\\n' "$ver"`
  ].join("\n");
}
async function downloadCodexLinuxRuntime(version, target, {
  fetchImpl = globalThis.fetch,
  tempDir = join8(tmpdir(), "dsh-cli-bridge", "codex-runtime"),
  maxBytes = CODEX_RUNTIME_MAX_BYTES
} = {}) {
  if (!CODEX_VERSION_RE.test(String(version ?? ""))) {
    throw new Error(`Invalid Codex version "${String(version ?? "")}".`);
  }
  const releaseUrl = `${CODEX_RELEASES_BASE_URL}/${encodeURIComponent(version)}/release.json`;
  const metaRes = await fetchImpl(releaseUrl, {
    signal: AbortSignal.timeout(CODEX_RELEASE_TIMEOUT_MS),
    credentials: "omit",
    redirect: "error"
  });
  if (!metaRes.ok) {
    throw new Error(`Could not read Codex Linux release metadata (HTTP ${metaRes.status}).`);
  }
  const asset = resolveCodexReleaseAsset(await metaRes.json(), version, target);
  mkdirSync2(tempDir, { recursive: true });
  const archivePath = join8(tempDir, `codex-${version}-${randomUUID2()}.tar.gz`);
  const cleanup = () => {
    try {
      rmSync(archivePath, { force: true });
    } catch {
    }
  };
  try {
    const dlSignal = AbortSignal.timeout(CODEX_DOWNLOAD_TIMEOUT_MS);
    const dlRes = await fetchImpl(asset.url, {
      signal: dlSignal,
      credentials: "omit",
      redirect: "error"
    });
    if (!dlRes.ok || dlRes.body === null || dlRes.body === void 0) {
      throw new Error(`Could not download Codex Linux runtime (HTTP ${dlRes.status}).`);
    }
    const hash = createHash("sha256");
    let totalBytes = 0;
    const verifier = new Transform({
      transform(chunk, _enc, cb) {
        totalBytes += chunk.length;
        if (totalBytes > maxBytes) {
          cb(new Error("Downloaded Codex Linux runtime exceeded maximum allowed size."));
          return;
        }
        hash.update(chunk);
        cb(null, chunk);
      }
    });
    const source = typeof dlRes.body.getReader === "function" ? Readable.fromWeb(dlRes.body) : Readable.from(dlRes.body);
    await pipeline2(source, verifier, createWriteStream2(archivePath, { flags: "wx", mode: 384 }), { signal: dlSignal });
    const actualSha = hash.digest("hex");
    if (actualSha !== asset.sha256) {
      throw new Error("Downloaded Codex Linux runtime failed SHA-256 verification.");
    }
    return { archivePath, sha256: actualSha, cleanup };
  } catch (error) {
    cleanup();
    throw error;
  }
}
async function fetchLatestCodexVersion({ fetchImpl = globalThis.fetch } = {}) {
  const res = await fetchImpl(CODEX_NPM_LATEST_URL, {
    signal: AbortSignal.timeout(CODEX_RELEASE_TIMEOUT_MS),
    credentials: "omit"
  });
  if (!res.ok) {
    throw new Error(`Could not check latest Codex version (HTTP ${res.status}).`);
  }
  const data = await res.json();
  const version = typeof data?.version === "string" ? data.version.trim() : "";
  if (!CODEX_VERSION_RE.test(version)) {
    throw new Error(`Unexpected latest Codex version "${version}".`);
  }
  return version;
}
async function syncCodexDesktopRuntime({
  version,
  runLinux,
  fromWindowsPath = false,
  fetchImpl = globalThis.fetch,
  tempDir,
  runtimeId
}) {
  const archRun = await runLinux("uname -m", 1e4);
  if (!archRun.ok) {
    return { ok: false, code: archRun.code ?? 1, out: archRun.out ?? "", err: archRun.err || "Could not detect Linux architecture." };
  }
  const machine = String(archRun.out ?? "").trim().split(/\s+/)[0] ?? "";
  const target = codexLinuxTargetForArch(machine);
  if (target === null) {
    return { ok: false, code: 1, out: "", err: `Unsupported Linux architecture for Codex Desktop runtime: ${machine || "unknown"}` };
  }
  let download;
  try {
    download = await downloadCodexLinuxRuntime(version, target, { fetchImpl, tempDir });
  } catch (error) {
    return { ok: false, code: 1, out: "", err: error instanceof Error ? error.message : String(error) };
  }
  try {
    const script = codexDesktopWslInstallScript({
      archivePath: download.archivePath,
      expectedVersion: version,
      runtimeId,
      fromWindowsPath
    });
    return await runLinux(script, 12e4);
  } finally {
    download.cleanup();
  }
}
function linuxUpdateScript(provider, binPath, { wsl = false } = {}) {
  const updateArgs = provider.updateArgs ?? [];
  const fallback = provider.updateUnix ?? provider.installUnix ?? null;
  const script = [
    wsl ? WSL_CLEAN_PATH_SH : "",
    `bin_path=${shSingleQuote(binPath)}`,
    'PATH="${bin_path%/*}:$PATH"',
    "export PATH"
  ];
  if (provider.customUpdateUnix || updateArgs.length === 0) {
    return [...script, fallback ?? "exit 1"].join("\n");
  }
  if (provider.id === "claude") {
    script.push(
      "if command -v dpkg-query >/dev/null && command -v apt-get >/dev/null &&",
      '  dpkg-query -S -- "$bin_path" 2>/dev/null | grep -Fxq "claude-code: $bin_path"; then',
      '  if [ "$(id -u)" -eq 0 ]; then',
      "    apt-get update && exec apt-get install -y --only-upgrade claude-code",
      "  fi",
      "  if ! sudo -n true; then",
      `    echo "${APT_AUTH_REQUIRED} In this distro, run: ${CLAUDE_APT_UPDATE_COMMAND}" >&2`,
      "    exit 77",
      "  fi",
      "  sudo -n apt-get update && exec sudo -n apt-get install -y --only-upgrade claude-code",
      "  exit $?",
      "fi"
    );
  }
  if (provider.npmPackage !== void 0) {
    script.push(
      `package=${shSingleQuote(provider.npmPackage)}`,
      "if command -v npm >/dev/null && npm_root=$(npm root -g 2>/dev/null); then",
      '  target=$(readlink -f -- "$bin_path")',
      '  package_dir=$(readlink -f -- "$npm_root/$package")',
      '  if [ -n "$package_dir" ]; then',
      '    case "$target" in',
      '      "$package_dir"/*) exec npm install -g "${package}@latest" ;;',
      "    esac",
      "  fi",
      "fi"
    );
  }
  script.push(`exec "$bin_path" ${updateArgs.map(shSingleQuote).join(" ")}`);
  return script.join("\n");
}

// plugins/cli-bridge/src/host/detection.js
function createDetectionService(rt, deps = {}) {
  const {
    ctx,
    providers,
    byRoute,
    state,
    timeoutMs,
    probeCache,
    inFlightActions,
    wslProbeCache,
    services,
    forgetModels,
    setCachedModels,
    clearCachedModels,
    isConnected,
    spawnEnv,
    wslRouteFor,
    resolveRoute
  } = rt;
  function runCapture(binPath, argv, timeout, provider) {
    if (typeof deps.runCapture === "function") {
      return deps.runCapture(binPath, argv, timeout, provider);
    }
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
        resolveWait({ ok: code === 0, code, out, err });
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
  let systemPathRefreshInFlight = null;
  function refreshSystemPath() {
    if (process.platform !== "win32") return Promise.resolve();
    if (systemPathRefreshInFlight !== null) return systemPathRefreshInFlight;
    const operation = (async () => {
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
    })();
    systemPathRefreshInFlight = operation;
    const clear = () => {
      if (systemPathRefreshInFlight === operation) systemPathRefreshInFlight = null;
    };
    operation.then(clear, clear);
    return operation;
  }
  async function resolveLocalBinary(provider) {
    let detected = quickDetect(provider);
    if (detected.binPath !== null || process.platform !== "win32") return detected.binPath;
    await refreshSystemPath();
    detected = quickDetect(provider);
    if (detected.binPath !== null) {
      const cached = probeCache.get(provider.id);
      if (cached?.missing === true) {
        probeCache.set(provider.id, { ...cached, missing: false });
        emitModelsUpdated(provider.route);
      }
    }
    return detected.binPath;
  }
  async function probeVersion(binPath, provider) {
    if (binPath === null || binPath === void 0) return { version: null, broken: false };
    const run = await runCapture(binPath, ["--version"], 5e3, provider);
    const combined = cleanOutput(`${run.out}
${run.err}`);
    if (!run.ok && BROKEN_STUB_RE.test(combined)) {
      return { version: null, broken: true };
    }
    const stdout = cleanOutput(run.out);
    const stderr = cleanOutput(run.err);
    const version = parseVersionLine(stdout !== "" ? stdout : extractSemver(stderr) !== null ? stderr : "");
    return { version, broken: false };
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
  function emitModelsUpdated(route) {
    try {
      ctx.emit("llm/models-updated", route);
    } catch {
    }
  }
  async function refreshProvider(provider) {
    const detected = quickDetect(provider);
    const prev = probeCache.get(provider.id);
    let version = null;
    let broken = false;
    let discovered = [];
    let signedIn = null;
    let quota = [];
    let publishedEarly = false;
    const configFastMode = provider.id === "codex" ? readCodexConfigFastMode(join9(homedir5(), ".codex", "config.toml")) : null;
    if (detected.binPath !== null) {
      const verProbe = await probeVersion(detected.binPath, provider);
      version = verProbe.version;
      broken = verProbe.broken;
      if (!broken) {
        const discoverPromise = provider.discoverArgs !== void 0 ? runCapture(detected.binPath, provider.discoverArgs, 15e3, provider) : Promise.resolve(null);
        const probePromise = provider.probeArgs !== void 0 ? runCapture(detected.binPath, provider.probeArgs, 2e4, provider) : Promise.resolve(null);
        const discoverRun = await discoverPromise;
        if (discoverRun !== null && discoverRun.ok) {
          discovered = parseModelList(discoverRun.out);
        }
        if (discovered.length === 0 && typeof provider.modelsCachePath === "string" && provider.modelsCachePath !== "") {
          const cacheFile = join9(homedir5(), provider.modelsCachePath);
          const rawCache = readJson(cacheFile);
          if (rawCache !== void 0) discovered = parseCodexModelsCache(rawCache);
        }
        if (discovered.length > 0) {
          setCachedModels(provider.id, null, discovered);
          const hasPendingProbe = provider.probeArgs !== void 0 || Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0 || provider.quotaSource === "codex-app-server";
          if (hasPendingProbe) {
            probeCache.set(provider.id, {
              discovered,
              version,
              broken: false,
              missing: false,
              signedIn: prev?.signedIn ?? null,
              quota: Array.isArray(prev?.quota) ? prev.quota : [],
              quotaUpdatedAt: typeof prev?.quotaUpdatedAt === "number" ? prev.quotaUpdatedAt : null,
              configFastMode,
              partial: true
            });
            emitModelsUpdated(provider.route);
            publishedEarly = true;
          }
        }
        const probeRun = await probePromise;
        const envCredential = typeof detected.credentialPath === "string" && detected.credentialPath.startsWith("env:") || hasEnvCredential(provider);
        if (probeRun !== null) {
          signedIn = parseSignInProbe(probeRun);
          if (signedIn === false && envCredential && inferSignInFromDiscover(discoverRun, discovered) === true) {
            signedIn = true;
          }
        } else if (discoverRun !== null) {
          signedIn = inferSignInFromDiscover(discoverRun, discovered);
        }
        if (signedIn === false) {
          discovered = [];
        }
        if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0 && signedIn !== false) {
          const usageRun = probeRun !== null && sameArgs(provider.probeArgs, provider.quotaArgs) ? probeRun : await runCapture(detected.binPath, provider.quotaArgs, 3e4, provider);
          if (usageRun.ok) quota = parseQuota(usageRun.out);
        } else if (provider.quotaSource === "codex-app-server" && signedIn !== false) {
          quota = await fetchCodexQuota(detected.binPath, provider);
        }
      }
    }
    const missing = detected.binPath === null;
    if (missing || broken || signedIn === false) {
      clearCachedModels(provider.id, null);
      forgetModels(provider.route);
    } else if (discovered.length > 0) {
      setCachedModels(provider.id, null, discovered);
    }
    const latestCached = probeCache.get(provider.id);
    const finalQuota = missing || broken || signedIn === false ? [] : quota.length > 0 ? quota : Array.isArray(latestCached?.quota) ? latestCached.quota : [];
    const finalQuotaUpdatedAt = finalQuota.length > 0 ? quota.length > 0 ? Date.now() : typeof latestCached?.quotaUpdatedAt === "number" ? latestCached.quotaUpdatedAt : Date.now() : null;
    probeCache.set(provider.id, {
      discovered,
      version,
      broken,
      missing,
      signedIn,
      quota: finalQuota,
      quotaUpdatedAt: finalQuotaUpdatedAt,
      configFastMode
    });
    if (missing || broken || signedIn === false) {
      emitModelsUpdated(provider.route);
    } else if (!publishedEarly && (discovered.length > 0 || isConnected(provider.route))) {
      emitModelsUpdated(provider.route);
    }
    return { provider, detected, version, broken, discovered, signedIn, quota: finalQuota };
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
            const usageRun = await services.wslEnv.runWslCapture(["-d", distro, "--", binPath, ...provider.quotaArgs], 3e4);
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
            const usageRun = await runCapture(binPath, provider.quotaArgs, 3e4, provider);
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
              missing: false,
              signedIn: detected.credentialPath !== null ? true : null,
              quota: nextQuota,
              quotaUpdatedAt: Date.now(),
              configFastMode: null,
              partial: true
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
    let result;
    inFlightActions.set(provider.id, "install");
    try {
      const existing = quickDetect(provider);
      if (existing.binPath !== null) {
        const refreshed = await refreshProvider(provider);
        result = {
          action: "install",
          status: "already-installed",
          afterVersion: refreshed.version,
          loginHint: provider.loginHint ?? null
        };
      } else {
        const installCmd = installCommandFor(provider);
        if (installCmd === null || installCmd.trim() === "") {
          result = { action: "install", status: "failed", error: `No install command is configured for ${provider.name}.` };
        } else {
          const run = await runShellCommand(installCmd, INSTALL_TIMEOUT_MS, provider);
          const combined = cleanOutput(`${run.out}
${run.err}`);
          if (!run.ok) {
            result = {
              action: "install",
              status: "failed",
              error: conciseError(combined, `Failed to install ${provider.name}.`)
            };
          } else {
            await refreshSystemPath();
            const refreshed = await refreshProvider(provider);
            const status = refreshed.detected.binPath !== null ? "installed" : "installed-restart-needed";
            result = {
              action: "install",
              status,
              afterVersion: refreshed.version,
              loginHint: provider.loginHint ?? null
            };
          }
        }
      }
    } finally {
      inFlightActions.delete(provider.id);
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot()
    };
  }
  async function runWinGetUpgrade(provider, packageId, source) {
    const winget = whichSync(["winget"], pathDirs()) ?? "winget.exe";
    const args = ["upgrade", "--id", packageId, "--exact", "--source", source, "--disable-interactivity"];
    const run = await runCapture(winget, args, INSTALL_TIMEOUT_MS, provider);
    return isWinGetUpToDate(run.code) ? { ...run, ok: true, upToDate: true } : run;
  }
  let codexStoreUpdate = null;
  function updateCodexStore(provider) {
    codexStoreUpdate ??= runWinGetUpgrade(provider, CODEX_STORE_PACKAGE_ID, "msstore").finally(() => {
      codexStoreUpdate = null;
    });
    return codexStoreUpdate;
  }
  async function updateProvider(route) {
    const provider = byRoute.get(route);
    if (provider === void 0) return { httpStatus: 400, ok: false, error: `Unknown provider "${String(route)}".` };
    if (inFlightActions.has(provider.id)) {
      return { httpStatus: 409, ok: false, error: `${provider.name} is already busy.` };
    }
    let result = null;
    inFlightActions.set(provider.id, "update");
    try {
      await refreshSystemPath();
      const detected = quickDetect(provider);
      if (detected.binPath === null) {
        await refreshProvider(provider);
        result = { action: "update", status: "not-installed", beforeVersion: null, afterVersion: null };
      } else {
        const beforeVersion = (await probeVersion(detected.binPath, provider)).version ?? probeCache.get(provider.id)?.version ?? null;
        const beforeSemver = extractSemver(beforeVersion);
        const windows = process.platform === "win32";
        const store = windows && !provider.customUpdate && isCodexStoreExecutable(provider, detected.binPath);
        const winGetId = windows && !store && !provider.customUpdate ? winGetPackageId(provider, detected.binPath) : null;
        const hasUpdateArgs = Array.isArray(provider.updateArgs) && provider.updateArgs.length > 0;
        const updateCmd = updateCommandFor(provider);
        if (windows && !store && winGetId === null && !provider.customUpdate && provider.npmPackage !== void 0 && (isNpmManaged(detected.binPath, provider.npmPackage) || !hasUpdateArgs)) {
          const npmBin = whichSync(["npm"], [dirname3(detected.binPath), ...pathDirs()]);
          if (npmBin !== void 0) {
            let latestVersion = null;
            const viewRun = await runCapture(npmBin, ["view", provider.npmPackage, "version"], 15e3, provider);
            if (viewRun.ok) {
              latestVersion = parseVersionLine(viewRun.out);
              const latestSemver = extractSemver(latestVersion);
              if (beforeSemver !== null && latestSemver !== null) {
                const cmp = compareSemver(beforeSemver, latestSemver);
                if (cmp !== null && cmp >= 0) {
                  const refreshed = await refreshProvider(provider);
                  result = {
                    action: "update",
                    status: "up-to-date",
                    beforeVersion,
                    afterVersion: refreshed.version ?? beforeVersion,
                    latestVersion: latestSemver
                  };
                }
              }
            }
            if (result === null) {
              const upgradeRun = await runCapture(npmBin, ["install", "-g", `${provider.npmPackage}@latest`], INSTALL_TIMEOUT_MS, provider);
              const combined = cleanOutput(`${upgradeRun.out}
${upgradeRun.err}`);
              if (!upgradeRun.ok) {
                result = {
                  action: "update",
                  status: "failed",
                  beforeVersion,
                  error: conciseError(combined, `Failed to update ${provider.name}.`)
                };
              } else {
                await refreshSystemPath();
                const refreshed = await refreshProvider(provider);
                const status = classifyUpdateOutcome({ beforeVersion, afterVersion: refreshed.version, output: combined });
                result = {
                  action: "update",
                  status,
                  beforeVersion,
                  afterVersion: refreshed.version,
                  latestVersion
                };
              }
            }
          }
        }
        if (result === null) {
          let run = null;
          const busyRetryOptions = {
            ...typeof deps.updateBusyRetryMs === "number" ? { waitMs: deps.updateBusyRetryMs } : {},
            ...typeof deps.updateBusyMaxWaitMs === "number" ? { maxWaitMs: deps.updateBusyMaxWaitMs } : {},
            ...typeof deps.sleep === "function" ? { sleep: deps.sleep } : {},
            ...typeof deps.now === "function" ? { now: deps.now } : {}
          };
          if (store) {
            run = await updateCodexStore(provider);
          } else if (winGetId !== null) {
            run = await runWinGetUpgrade(provider, winGetId, "winget");
          } else if (!windows && !provider.customUpdateUnix && isCodexDesktopWslExecutable(provider, detected.binPath)) {
            const fetchImpl = typeof deps.fetch === "function" ? deps.fetch : globalThis.fetch;
            const syncFn = typeof deps.syncCodexDesktopRuntime === "function" ? deps.syncCodexDesktopRuntime : syncCodexDesktopRuntime;
            try {
              const targetVersion = typeof deps.fetchLatestCodexVersion === "function" ? await deps.fetchLatestCodexVersion() : await fetchLatestCodexVersion({ fetchImpl });
              const cmp = beforeSemver !== null ? compareSemver(beforeSemver, targetVersion) : null;
              if (cmp !== null && cmp >= 0) {
                run = { ok: true, code: 0, out: "", err: "", upToDate: true };
              } else {
                run = await syncFn({
                  version: targetVersion,
                  runLinux: (script, timeout = INSTALL_TIMEOUT_MS) => runShellCommand(script, timeout, provider),
                  fromWindowsPath: false,
                  fetchImpl
                });
              }
            } catch (error) {
              run = { ok: false, code: 1, out: "", err: error instanceof Error ? error.message : String(error) };
            }
          } else if (!windows && (hasUpdateArgs || updateCmd !== null)) {
            const retried = await runUpdateWithBusyRetry(async () => {
              let attempt = await runShellCommand(linuxUpdateScript(provider, detected.binPath, { wsl: CURRENT_WSL_DISTRO !== null }), INSTALL_TIMEOUT_MS, provider);
              if (!provider.customUpdateUnix && provider.npmPackage === void 0 && updateCmd !== null && !attempt.ok && UNKNOWN_UPDATE_CMD_RE.test(`${attempt.out}
${attempt.err}`)) {
                const command = CURRENT_WSL_DISTRO === null ? updateCmd : `${WSL_CLEAN_PATH_SH}
${updateCmd}`;
                attempt = await runShellCommand(command, INSTALL_TIMEOUT_MS, provider);
              }
              return attempt;
            }, busyRetryOptions);
            run = retried.run;
          } else if (windows && !provider.customUpdate && hasUpdateArgs) {
            const retried = await runUpdateWithBusyRetry(async () => {
              let attempt = await runCapture(detected.binPath, provider.updateArgs, INSTALL_TIMEOUT_MS, provider);
              if (!attempt.ok && provider.npmPackage === void 0 && updateCmd !== null && UNKNOWN_UPDATE_CMD_RE.test(`${attempt.out}
${attempt.err}`)) {
                attempt = await runShellCommand(updateCmd, INSTALL_TIMEOUT_MS, provider);
              }
              return attempt;
            }, busyRetryOptions);
            run = retried.run;
          } else if (updateCmd !== null) {
            run = await runShellCommand(updateCmd, INSTALL_TIMEOUT_MS, provider);
          } else {
            result = {
              action: "update",
              status: "failed",
              beforeVersion,
              error: `No update command is configured for ${provider.name}.`
            };
          }
          if (result === null && run !== null) {
            const combined = cleanOutput(`${run.out}
${run.err}`);
            if (!run.ok && isUpdateAlreadyInProgress(run)) {
              await refreshSystemPath();
              const refreshed = await refreshProvider(provider);
              if (beforeVersion !== null && refreshed.version !== null && beforeVersion !== refreshed.version) {
                result = {
                  action: "update",
                  status: "updated",
                  beforeVersion,
                  afterVersion: refreshed.version,
                  latestVersion: null
                };
              } else {
                result = {
                  action: "update",
                  status: "update-in-progress",
                  beforeVersion,
                  afterVersion: refreshed.version ?? beforeVersion
                };
              }
            } else if (!run.ok) {
              result = {
                action: "update",
                status: "failed",
                beforeVersion,
                error: conciseError(combined, `Failed to update ${provider.name}.`)
              };
            } else {
              await refreshSystemPath();
              const refreshed = await refreshProvider(provider);
              let status = classifyUpdateOutcome({ beforeVersion, afterVersion: refreshed.version, output: combined });
              if (store && !run.upToDate && status === "up-to-date") status = "updated-restart-needed";
              result = {
                action: "update",
                status,
                beforeVersion,
                afterVersion: refreshed.version,
                latestVersion: null
              };
            }
          }
        }
      }
    } finally {
      inFlightActions.delete(provider.id);
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot()
    };
  }
  return {
    runCapture,
    runShellCommand,
    refreshSystemPath,
    resolveLocalBinary,
    probeVersion,
    fetchCodexQuota,
    refreshProvider,
    providerSupportsQuota,
    refreshProviderQuota,
    refreshVersions,
    installProvider,
    updateCodexStore,
    updateProvider
  };
}

// plugins/cli-bridge/src/host/http.js
import { randomBytes } from "node:crypto";
import { homedir as homedir7 } from "node:os";

// plugins/cli-bridge/src/host/terminal-session.js
import { mkdirSync as mkdirSync3, renameSync as renameSync2, writeFileSync as writeFileSync4 } from "node:fs";
import { readdir as readdir2, readFile, stat } from "node:fs/promises";
import { homedir as homedir6 } from "node:os";
import { join as join11 } from "node:path";

// plugins/cli-bridge/src/host/prompt.js
import { createHash as createHash2 } from "node:crypto";
import { copyFileSync, existsSync as existsSync2, writeFileSync as writeFileSync3 } from "node:fs";
import { join as join10 } from "node:path";
function normalizeTextForHash(text) {
  return String(text ?? "").replace(/\r\n/g, "\n").trim();
}
function hashText(text) {
  return createHash2("sha256").update(normalizeTextForHash(text), "utf8").digest("hex");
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
  const hash = createHash2("sha256");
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
          canonicalBlocks.push(["tool-call", block.id, String(block.name ?? ""), String(block.arguments ?? "")]);
        } else if (block.type === "image") {
          const att = block.attachment ?? {};
          canonicalBlocks.push(["image", String(att.attachmentId ?? att.id ?? att.path ?? att.name ?? att.mediaType ?? "")]);
        } else if (block.type === "file") {
          const att = block.attachment ?? {};
          canonicalBlocks.push(["file", String(att.attachmentId ?? att.id ?? att.path ?? att.name ?? "")]);
        }
      }
    }
    hash.update(JSON.stringify([role, message.source?.kind, message.source?.name, message.toolCallId, message.isError, canonicalBlocks]) + "\n", "utf8");
  }
  return hash.digest("hex");
}
var automaticSources = /* @__PURE__ */ new Set(["runtime-context", "skill-catalog", "agent-instructions", "system-prompt", "time-context", "latest-reminder"]);
function isReminder(text) {
  if (typeof text !== "string") return false;
  const trimmed = text.trim();
  return trimmed.startsWith("<system-reminder>") && trimmed.endsWith("</system-reminder>");
}
function selectCliMessages(messages, includeSystemPrompt = false, sessionInstructions = false) {
  if (!Array.isArray(messages)) return [];
  if (includeSystemPrompt) return messages;
  const selected = [];
  for (const message of messages) {
    if (!message) continue;
    if (sessionInstructions && (message.source?.kind === "agent-instructions" || message.source?.kind === "system-prompt")) {
      selected.push(message);
      continue;
    }
    if (message.role === "system" || message.role === "developer") continue;
    const kind = message.source?.kind;
    if (message.role === "user" && kind !== "user" && kind !== "skill-invocation") {
      if (automaticSources.has(kind)) continue;
      if (isReminder(message.content)) continue;
      if (Array.isArray(message.content)) {
        const content = message.content.filter((block) => block?.type !== "text" || !isReminder(block.text));
        if (content.length === 0) continue;
        if (content.length !== message.content.length) {
          selected.push({ ...message, content });
          continue;
        }
      }
    }
    selected.push(message);
  }
  return selected;
}
function estimateMessagesChars(options, includeSystemPrompt = false) {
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
        parts.push(`[assistant called tool "${block.name}"${block.id ? ` (${block.id})` : ""} with ${String(block.arguments ?? "").slice(0, 2e3)}]`);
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
  const file = join10(dir, `image-${index}.${extension}`);
  try {
    const hostPath = typeof attachments?.imageHostPath === "function" ? attachments.imageHostPath(ref) : void 0;
    if (typeof hostPath === "string" && hostPath !== "" && existsSync2(hostPath)) {
      copyFileSync(hostPath, file);
      return file;
    }
  } catch {
  }
  try {
    if (typeof attachments?.readImage === "function") {
      const stored = await attachments.readImage(ref);
      if (stored?.data !== void 0 && stored.data !== null) {
        writeFileSync3(file, stored.data);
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
  if (lastEntry.text.length + 120 >= budget) {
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
async function materializeImageSlots(entries, imageSlots, { images, tempDir, attachments, savedImages, translatePath, native }) {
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
      const marker = `[Attached image #${slot.index}: ${displayFile}]`;
      native?.images.push({
        marker,
        hostPath: rawFile,
        path: displayFile,
        name: slot.attachment.name || "image-" + slot.index,
        mimeType: slot.attachment.mediaType ?? "image/png"
      });
      replacements.set(slot.token, marker);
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
  if (native || saved.length === 0) return null;
  return [
    `### IMAGES (${saved.length})`,
    "The user attached these image files to the conversation (also referenced inline at each turn). Open each one with",
    "your file-reading tool before answering, and describe what it shows instead of talking about the file itself:",
    ...saved.map((file, index) => `${index + 1}. ${file}`)
  ].join("\n");
}
function formatTranscriptEntries(messages, { includeSystemPrompt, images, imageSlots, preserveToolLedger, simple = false }) {
  const entries = [];
  for (const message of messages ?? []) {
    if (message === null || typeof message !== "object") continue;
    const blockOpts = {
      imageSlots: images === true ? imageSlots : void 0,
      preserveToolLedger
    };
    if (message.role === "system" || message.role === "developer" || includeSystemPrompt && message.source?.kind === "agent-instructions") {
      if (!includeSystemPrompt) continue;
      const text = blocksToText(message.content, blockOpts);
      if (text !== "") entries.push({ role: "system", text: `### SYSTEM
${text}` });
      continue;
    }
    if (message.role === "user") {
      const text = blocksToText(message.content, blockOpts);
      if (text !== "") entries.push({ role: "user", skill: message.source?.kind === "skill-invocation", text: simple ? text : `### USER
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
      const id = message.toolCallId ?? message.source?.callId;
      const label = message.isError ? "TOOL ERROR" : "TOOL RESULT";
      entries.push({ role: "tool", text: `### ${label}${id ? " " + id : ""}
${text || "[empty result]"}` });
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
function budgetNativeTurn(entries, budget, { native, tempDir, translatePath }) {
  const start = entries.findLastIndex((e) => e.role === "assistant" || e.role === "tool") + 1;
  const current = entries.slice(start);
  if (!current.some((entry) => entry.role === "user")) return entries;
  const combined = () => current.map((entry) => entry.text).join("\n\n");
  if (tempDir && combined().length > budget) {
    const spill = (name, text) => {
      const hostPath = join10(tempDir, name);
      writeFileSync3(hostPath, text, { mode: 384 });
      const path = translatePath ? translatePath(hostPath) : hostPath;
      const marker = "Read the full " + name + " before answering: " + JSON.stringify(path);
      native.files.push({ name, path, marker });
      return marker;
    };
    let index = 0;
    for (const entry of current) {
      if (entry.skill && combined().length > budget) {
        entry.text = spill("skill-" + ++index + ".md", entry.text);
      }
    }
    if (combined().length > budget) {
      const full = combined();
      const ref = spill("request.md", full);
      if (budget < ref.length) throw new Error("maxPromptChars is too small for the request file path.");
      let preview = full;
      const kept = [ref];
      let remaining = budget - ref.length;
      for (const { marker } of [...native.images, ...native.files]) {
        if (!preview.includes(marker) || marker.length + 2 > remaining) continue;
        kept.push(marker);
        remaining -= marker.length + 2;
        preview = preview.replaceAll(marker, "");
      }
      kept.push(sliceOversizedText(preview, Math.max(0, remaining - 2)));
      return [{ role: "user", text: kept.filter(Boolean).join("\n\n") }];
    }
  }
  return [...entries.slice(0, start), { role: "user", text: combined() }];
}
async function composePrompt(options, config, delta) {
  const {
    cwd,
    includeSystemPrompt,
    maxPromptChars,
    images,
    preserveToolLedger = true,
    permissionMode,
    handoff = null,
    native,
    skillCatalog
  } = config;
  const limit = Number.isFinite(maxPromptChars) && maxPromptChars > 0 ? maxPromptChars : DEFAULT_MAX_PROMPT_CHARS;
  const list = selectCliMessages(options.messages, includeSystemPrompt, config.sessionInstructions);
  const simple = !handoff && list.every((m) => m?.role === "user");
  const imageSlots = [];
  let entries = formatTranscriptEntries(native ? await nativeMessages(list, config) : list, {
    includeSystemPrompt: includeSystemPrompt || config.sessionInstructions,
    images,
    imageSlots,
    preserveToolLedger,
    simple
  });
  const imageSection = await materializeImageSlots(entries, imageSlots, config);
  const prefix = [];
  const system = typeof options.system === "string" ? options.system.trim() : "";
  if (!delta && includeSystemPrompt && system) {
    const cap = Math.floor(limit * 0.25);
    prefix.push("<harness_system_prompt>\n" + sliceOversizedText(system, cap) + "\n</harness_system_prompt>");
  }
  if (!delta && skillCatalog) {
    const cap = Math.min(16e3, Math.floor(limit * 0.15));
    if (cap > 120) {
      const catalog = skillCatalog.length > cap ? skillCatalog.slice(0, skillCatalog.lastIndexOf("\n", cap)) : skillCatalog;
      if (catalog.includes("\n")) prefix.push(catalog);
    }
  }
  const notice = formatHandoffSection(handoff);
  if (notice) prefix.push(notice);
  const suffix = [imageSection, config.toolInstructions].filter(Boolean);
  if (includeSystemPrompt) {
    const permission = formatPermissionSection(permissionMode);
    if (permission) suffix.push(permission);
    suffix.push([
      delta ? "DeepSeek Harness is continuing this session with one model turn." : "DeepSeek Harness is routing one model turn to you.",
      "Session workspace: " + cwd,
      "Reply with the assistant message for this session, in the language of the last USER message.",
      "Do not echo the transcript, do not print section headers, and do not ask interactive follow-up questions.",
      "If the request needs file edits or commands, do them in the session workspace."
    ].join("\n"));
  }
  const overhead = [...prefix, ...suffix].reduce((sum, section) => sum + section.length + 2, 0);
  if (config.toolInstructions && overhead >= limit) throw new Error("maxPromptChars is too small for tool and permission instructions.");
  const budget = Math.max(0, limit - overhead);
  if (native) entries = budgetNativeTurn(entries, budget, config);
  const body = trimTranscriptEntries(entries, budget);
  let prompt = [...prefix, body, ...suffix].filter(Boolean).join("\n\n");
  if (native) {
    native.images = native.images.filter((image) => prompt.includes(image.marker));
    if (config.savedImages) config.savedImages.splice(0, config.savedImages.length, ...native.images.map((i) => i.path));
    if (native.provider === "codex" && native.images.length) {
      for (const image of native.images) prompt = prompt.replace(image.marker, "");
      prompt = prompt.trim();
    }
  }
  return sliceOversizedText(prompt, limit);
}
function buildPrompt(options, config) {
  return composePrompt(options, config, false);
}
function buildDeltaPrompt(messages, config) {
  return composePrompt({ messages }, config, true);
}

// plugins/cli-bridge/src/host/terminal-session.js
var validId = (id) => typeof id === "string" && /^[a-zA-Z0-9_][a-zA-Z0-9._-]{0,127}$/.test(id);
function createTerminalBindings(stateFile) {
  const root = stateFile ? stateFile + ".terminals" : null;
  const memory = /* @__PURE__ */ new Map();
  const key = (sessionId, route, cwd) => hashText(JSON.stringify([sessionId, route, cwd]));
  return {
    save(sessionId, route, cwd, text, nativeId) {
      if (!sessionId || !validId(nativeId) || !text) return;
      const id = key(sessionId, route, cwd);
      const entry = { nativeId, answer: hashText(text) };
      memory.set(id, entry);
      if (memory.size > 256) memory.delete(memory.keys().next().value);
      if (!root) return;
      try {
        mkdirSync3(root, { recursive: true, mode: 448 });
        const path = join11(root, id + ".json");
        const temp = path + "." + process.pid + ".tmp";
        writeFileSync4(temp, JSON.stringify(entry), { mode: 384 });
        renameSync2(temp, path);
      } catch {
      }
    },
    lookup(sessionId, route, cwd, text) {
      const id = key(sessionId, route, cwd);
      const entry = memory.get(id) ?? (root && readJson(join11(root, id + ".json")));
      return validId(entry?.nativeId) && entry.answer === hashText(text) ? entry.nativeId : null;
    }
  };
}
async function legacyAntigravityId(root, message, text, time) {
  if (!root || !text || !Array.isArray(message.content)) return null;
  const ids = /* @__PURE__ */ new Set();
  for (const block of message.content) {
    if (block.type !== "reasoning" || typeof block.text !== "string") continue;
    for (const match of block.text.replaceAll("\\", "/").matchAll(/antigravity-cli\/brain\/([a-f\d-]{36})\/\.system_generated\/steps\//gi)) {
      ids.add(match[1]);
    }
  }
  if (ids.size !== 1) return null;
  const [id] = ids;
  try {
    const file = join11(root, id, ".system_generated", "logs", "transcript.jsonl");
    if ((await stat(file)).size > 16 * 1024 * 1024) return null;
    const lines = (await readFile(file, "utf8")).trim().split("\n");
    const last = JSON.parse(lines.at(-1));
    if (last.type === "PLANNER_RESPONSE" && last.source === "MODEL" && Math.abs(Date.parse(last.created_at) - time) < 12e4 && hashText(last.content) === hashText(text)) return id;
  } catch {
  }
  return null;
}
async function legacyCodexId(home, cwd, turns, time, text) {
  if (!text || !cwd || !Number.isFinite(time)) return null;
  const minutes = /* @__PURE__ */ new Map();
  for (const turn of turns) {
    if (!Number.isFinite(turn)) continue;
    for (let offset = -1; offset <= 2; offset++) {
      const date = new Date(turn + offset * 6e4);
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 6e4).toISOString();
      const day = local.slice(0, 10);
      if (!minutes.has(day)) minutes.set(day, /* @__PURE__ */ new Set());
      minutes.get(day).add(local.slice(0, 16).replace(":", "-"));
    }
  }
  const digest = hashText(text);
  let match = null;
  for (const [day, starts] of minutes) {
    const dir = join11(home, "sessions", ...day.split("-"));
    const files = await readdir2(dir, { withFileTypes: true }).catch(() => []);
    for (const file of files) {
      if (!file.isFile() || !file.name.startsWith("rollout-") || !starts.has(file.name.slice(8, 24)) || !file.name.endsWith(".jsonl")) continue;
      try {
        const path = join11(dir, file.name);
        if ((await stat(path)).size > 32 * 1024 * 1024) continue;
        const lines = (await readFile(path, "utf8")).trim().split("\n");
        const { type, payload: meta } = JSON.parse(lines[0]);
        if (type !== "session_meta" || meta.originator !== "dsh_cli_bridge" || meta.cwd !== cwd || !validId(meta.id) || !file.name.endsWith("-" + meta.id + ".jsonl")) continue;
        let answer = "";
        let completed = null;
        for (const line of lines.slice(1)) {
          const { type: type2, payload, timestamp } = JSON.parse(line);
          if (type2 === "event_msg" && payload.type === "task_started") {
            answer = "";
            completed = null;
          } else if (type2 === "response_item" && payload.type === "message" && payload.role === "assistant") {
            for (const block of payload.content) if (block.type === "output_text") answer += block.text;
          } else if (type2 === "event_msg" && payload.type === "task_complete") {
            completed = Date.parse(timestamp);
          }
        }
        if (!Number.isFinite(completed) || Math.abs(completed - time) > 1e4 || hashText(answer) !== digest) continue;
        if (match && match !== meta.id) return null;
        match = meta.id;
      } catch {
      }
    }
  }
  return match;
}
async function terminalSession(rt, { sessionId, route }) {
  const target = rt.resolveRoute(route);
  if (!target || typeof sessionId !== "string" || !sessionId) throw Error("Invalid CLI session");
  const { ctx, services, terminalBindings } = rt;
  const activity = await services.activity.handle({ action: "cli-activity", sessionId, route });
  if (activity?.running) return { status: "running" };
  const session = ctx.get("sessions")?.get(sessionId) ?? await ctx.get("sessionData")?.open(sessionId, { mode: "read" });
  if (!session?.readEvents) return { status: "missing" };
  const cwd = rt.cfg.cwd || session.header.cwd;
  const distro = target.distro ?? parseWslUncPath(cwd)?.distro;
  const events = await session.readEvents();
  const visible = session.surface?.nodes && new Set(session.surface.nodes);
  const isChat = (e) => e.type === "assistant/message" || e.type === "user/message";
  const latest = events.findLast((e) => isChat(e) && (!visible || visible.has(e.seq)));
  if (!latest && events.some(isChat)) return { status: "missing" };
  let nativeId = null;
  if (latest) {
    const message = latest.data.message;
    if (!rt.nativeSessionsEnabled || target.provider.nativeSession === false || latest.seq < session.inheritedEventCount || latest.type !== "assistant/message" || message?.source?.provider !== route) return { status: "missing" };
    const text = extractAssistantPlainText(message);
    nativeId = terminalBindings.lookup(sessionId, route, cwd, text);
    if (!nativeId && !distro) {
      if (target.provider.id === "antigravity") {
        nativeId = await legacyAntigravityId(rt.thoughtRoot, message, text, latest.time);
      } else if (target.provider.id === "codex") {
        const home = target.provider.env?.CODEX_HOME || process.env.CODEX_HOME || join11(homedir6(), ".codex");
        const turns = events.filter((e) => e.type === "user/message" && (!visible || visible.has(e.seq)) && e.seq >= (session.inheritedEventCount ?? 0)).map((e) => e.time);
        nativeId = await legacyCodexId(home, cwd, turns, latest.time, text);
      }
      if (nativeId) terminalBindings.save(sessionId, route, cwd, text, nativeId);
    }
    if (!nativeId) return { status: "missing" };
  }
  const binPath = distro ? rt.wslProbeCache.get(distro)?.providers?.[target.provider.id]?.binPath : await services.detection.resolveLocalBinary(target.provider);
  if (!binPath && !distro) return { status: "unavailable" };
  return { status: nativeId ? "resume" : "blank", nativeId, messageId: latest?.data.message.id ?? null, binPath, cwd };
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

// plugins/cli-bridge/src/host/http.js
function registerHttpRoute(rt) {
  const { ctx, cfg, services, currentFastModeMap } = rt;
  const nonce = randomBytes(16).toString("hex");
  const requestAllowed = createRequestAllowed({
    ctx,
    headerName: "x-dsh-workbench-cli-bridge",
    nonce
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
            if (payload?.action === "cli-terminal") {
              const terminal = await terminalSession(rt, payload);
              jsonResponse(res, 200, { ok: true, nonce, terminal });
              return;
            }
            if (["cli-activity", "cli-answer", "cli-steer", "cli-cancel-child"].includes(payload?.action)) {
              const activity = await services.activity.handle(payload);
              jsonResponse(res, 200, { ok: true, nonce, activity });
              return;
            }
            if (payload?.action === "cli-catalog") {
              const target = rt.resolveRoute(payload.route);
              if (target?.provider.id !== "grok" || !ctx.get("sessions")?.get(payload.sessionId)) {
                jsonResponse(res, 400, { ok: false, error: "Invalid Grok session" });
                return;
              }
              const linuxHome = rt.wslProbeCache.get(target.distro)?.home;
              const home = target.distro ? linuxHome && toWslUncPath(target.distro, linuxHome) : homedir7();
              const catalog = await grokCatalog([rt.sessionCwd(payload), home].filter(Boolean));
              jsonResponse(res, 200, { ok: true, nonce, catalog });
              return;
            }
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
            if (payload?.action === "set-model-visibility") {
              const result = await services.controller.setModelVisibility(
                payload?.route,
                payload?.modelId,
                payload?.visible,
                targetDistro
              );
              jsonResponse(res, result.ok ? 200 : 400, { ...result, nonce });
              return;
            }
            if (payload?.action === "set-models-visibility") {
              const result = await services.controller.setModelsVisibility({
                route: payload?.route ?? null,
                distro: targetDistro,
                modelIds: Array.isArray(payload?.modelIds) ? payload.modelIds : null,
                visible: payload?.visible,
                targets: Array.isArray(payload?.targets) ? payload.targets : null
              });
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
              jsonResponse(res, httpStatus, { ...body, nonce });
              return;
            }
            if (payload?.action === "update") {
              const { httpStatus, ...body } = targetDistro !== null ? await services.wslEnv.updateWslProvider(targetDistro, payload?.route) : await services.detection.updateProvider(payload?.route);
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
      const disposeInject = ctx.on("webserver/index-inject", (table) => {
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
    const off = ctx.on("internal/service", onService);
    return () => {
      off();
      if (detach !== null) {
        detach();
        detach = null;
      }
    };
  }, "dsh-workbench: settings route");
}

// plugins/cli-bridge/src/host/runtime-context.js
import { existsSync as existsSync3, rmSync as rmSync2 } from "node:fs";
import { homedir as homedir8 } from "node:os";
import { join as join12 } from "node:path";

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
    commands,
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
        commands,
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
function createRuntimeContext(ctx, config) {
  const cfg = config !== null && typeof config === "object" ? config : {};
  const providers = buildProviders(cfg);
  const byRoute = new Map(providers.map((provider) => [provider.route, provider]));
  const stateFile = cfg.stateFile === null ? null : typeof cfg.stateFile === "string" && cfg.stateFile.trim() !== "" ? cfg.stateFile : STATE_FILE;
  const state = stateFile !== null ? readState(stateFile) : { connected: {}, wslConnected: {}, fastMode: {}, hiddenModels: {} };
  const saveState = () => stateFile !== null ? writeState(state, stateFile) : true;
  const modelCacheFile = cfg.modelCacheFile === null ? null : typeof cfg.modelCacheFile === "string" && cfg.modelCacheFile.trim() !== "" ? cfg.modelCacheFile : MODELS_CACHE_FILE;
  const modelCache = modelCacheFile !== null ? readModelCache(modelCacheFile) : { version: 1, local: {}, wsl: {} };
  function getCachedModels(providerId, distro = null) {
    const entry = distro !== null ? modelCache.wsl?.[distro]?.[providerId] : modelCache.local?.[providerId];
    return Array.isArray(entry?.models) ? entry.models : [];
  }
  function setCachedModels(providerId, distro, models) {
    const clean = sanitizeCachedModels(models);
    if (clean.length === 0) return false;
    const prev = getCachedModels(providerId, distro);
    if (prev.length > 0 && sameCachedModels(prev, clean)) return false;
    const nextEntry = { updatedAt: Date.now(), models: clean };
    if (distro !== null) {
      modelCache.wsl[distro] = modelCache.wsl[distro] ?? {};
      modelCache.wsl[distro][providerId] = nextEntry;
    } else {
      modelCache.local[providerId] = nextEntry;
    }
    if (modelCacheFile !== null) writeModelCache(modelCache, modelCacheFile);
    return true;
  }
  function clearCachedModels(providerId, distro = null) {
    if (distro !== null) {
      if (modelCache.wsl?.[distro]?.[providerId] === void 0) return false;
      delete modelCache.wsl[distro][providerId];
      if (Object.keys(modelCache.wsl[distro]).length === 0) delete modelCache.wsl[distro];
      if (modelCacheFile !== null) writeModelCache(modelCache, modelCacheFile);
      return true;
    }
    if (modelCache.local?.[providerId] === void 0) return false;
    delete modelCache.local[providerId];
    if (modelCacheFile !== null) writeModelCache(modelCache, modelCacheFile);
    return true;
  }
  const includeSystemPrompt = cfg.includeSystemPrompt === true;
  const strictWorkspaceIsolation = cfg.strictWorkspaceIsolation !== false;
  const nativeSessionsEnabled = cfg.nativeSessions !== false;
  const preserveToolLedger = cfg.preserveToolLedger !== false;
  const acpIdleTtlMs = Number.isFinite(cfg.acpIdleTtlMs) && cfg.acpIdleTtlMs >= 0 ? cfg.acpIdleTtlMs : DEFAULT_ACP_IDLE_TTL_MS;
  const maxAcpPoolSize = Number.isFinite(cfg.maxAcpPoolSize) && cfg.maxAcpPoolSize >= 1 ? Math.floor(cfg.maxAcpPoolSize) : DEFAULT_MAX_ACP_POOL_SIZE;
  const timeoutMs = Number.isFinite(cfg.timeoutMs) && cfg.timeoutMs > 0 ? cfg.timeoutMs : DEFAULT_TIMEOUT_MS;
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
        defaultReasoningEffort: typeof model.defaultReasoningEffort === "string" && model.defaultReasoningEffort !== "" ? model.defaultReasoningEffort : void 0,
        effortModelIds: model.effortModelIds !== null && typeof model.effortModelIds === "object" ? { ...model.effortModelIds } : void 0,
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
      if (entry.defaultReasoningEffort !== void 0) item.defaultReasoningEffort = entry.defaultReasoningEffort;
      if (entry.effortModelIds !== void 0) item.effortModelIds = entry.effortModelIds;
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
  function hiddenModelsOf(route) {
    return sanitizeHiddenModelsList(state.hiddenModels?.[route]);
  }
  function isModelHidden(route, modelId) {
    if (typeof modelId !== "string" || modelId.trim() === "") return false;
    const list = state.hiddenModels?.[route];
    return Array.isArray(list) && list.includes(modelId.trim());
  }
  function spawnEnv(provider) {
    const env = envWithDiscoveredPath({ ...process.env });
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
      const sessions = ctx.get("sessions");
      const session = options?.sessionId !== void 0 && sessions !== void 0 ? sessions.get(options.sessionId) : void 0;
      const cwd = session?.header?.cwd;
      if (typeof cwd === "string" && cwd !== "") return cwd;
    } catch {
    }
    try {
      const directory = ctx.get("workingDirectory");
      if (typeof directory?.defaultDirectory === "string") return directory.defaultDirectory;
    } catch {
    }
    return process.cwd();
  }
  function permissionModeOf(options) {
    if (cfg.respectPermissionPresets === false) return "danger-full-access";
    try {
      const session = options?.sessionId && ctx.get("sessions")?.get(options.sessionId);
      if (!session) return "read-only";
      const policy = ctx.get("sandboxPolicy");
      return effectiveSandboxMode(policy?.resolve?.({ session })?.mode ?? policy?.overrideOf?.(session) ?? policy?.defaultMode);
    } catch {
      return "read-only";
    }
  }
  function normalizeAvailableModels(provider, rawList) {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const model of rawList) {
      if (isDefaultModel(model?.id) || seen.has(model.id)) continue;
      seen.add(model.id);
      const item = { id: model.id, name: model.name || model.id };
      if (Array.isArray(model.reasoningEfforts) && model.reasoningEfforts.length > 0) {
        item.reasoningEfforts = model.reasoningEfforts;
      }
      if (typeof model.defaultReasoningEffort === "string" && model.defaultReasoningEffort !== "") {
        item.defaultReasoningEffort = model.defaultReasoningEffort;
      }
      if (model.effortModelIds !== null && typeof model.effortModelIds === "object") {
        item.effortModelIds = { ...model.effortModelIds };
      }
      if (Number.isFinite(model.contextWindow) && model.contextWindow > 0) {
        item.contextWindow = model.contextWindow;
      }
      if (provider.id === "claude" && !claudeFastModel(model.id)) {
        item.fastTier = null;
      } else if (model.fastTier !== void 0) {
        item.fastTier = model.fastTier;
      }
      out.push(item);
    }
    return provider.collapseEffortVariants === true ? collapseEffortVariantModels(out) : out;
  }
  function availableModelsOf(provider) {
    const cached = probeCache.get(provider.id);
    let discovered = cached?.discovered;
    const hasLiveDiscovered = Array.isArray(discovered) && discovered.length > 0;
    if (!hasLiveDiscovered && cached?.broken !== true && cached?.signedIn !== false && cached?.missing !== true) {
      if (quickDetect(provider).binPath !== null || isConnected(provider.route)) {
        if (typeof provider.modelsCachePath === "string" && provider.modelsCachePath !== "") {
          const rawCache = readJson(join12(homedir8(), provider.modelsCachePath));
          if (rawCache !== void 0) discovered = parseCodexModelsCache(rawCache);
        }
        if (!Array.isArray(discovered) || discovered.length === 0) {
          const persisted = getCachedModels(provider.id, null);
          if (persisted.length > 0) discovered = persisted;
        }
      }
    }
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models;
    return normalizeAvailableModels(provider, list);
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
      return readCodexConfigFastMode(join12(homedir8(), ".codex", "config.toml"));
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
    if (provider.id === "claude") {
      if (!claudeFastModel(modelId)) return void 0;
      return enabled ? "fast" : state.fastMode?.[route] === false ? "default" : void 0;
    }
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
    const cached = probeCache.get(provider.id);
    if (cached?.signedIn === false || cached?.broken === true || cached?.missing === true) return [];
    return rememberModels(provider.route, availableModelsOf(provider)).filter((model) => !isModelHidden(provider.route, model.id)).map((model) => ({
      provider: provider.route,
      id: model.id,
      name: model.name,
      inputModalities: modalitiesOf(provider)
    }));
  }
  function buildModelInfo(route, provider, availableModels, modelId) {
    const remembered = rememberModels(route, availableModels);
    const match = remembered.find((entry) => entry.id === modelId);
    if (match === void 0 && provider.collapseEffortVariants === true) {
      for (const entry of remembered) {
        const variants = entry.effortModelIds;
        if (variants === void 0 || variants === null || typeof variants !== "object") continue;
        const found = Object.entries(variants).find(([, variantId]) => variantId === modelId);
        if (found !== void 0) {
          const [effort] = found;
          return {
            provider: route,
            id: modelId,
            name: `${entry.name} (${formatReasoningEffortName(effort) || effort})`,
            inputModalities: modalitiesOf(provider),
            context: { contextWindow: entry.contextWindow ?? contextWindow },
            defaultMaxTokens: maxTokens
          };
        }
      }
    }
    const info = {
      provider: route,
      id: modelId,
      name: match?.name ?? modelId,
      inputModalities: modalitiesOf(provider),
      context: { contextWindow: match?.contextWindow ?? contextWindow },
      defaultMaxTokens: maxTokens
    };
    const efforts = Array.isArray(match?.reasoningEfforts) && match.reasoningEfforts.length > 0 ? match.reasoningEfforts : Array.isArray(provider.reasoningEfforts) ? provider.reasoningEfforts : [];
    if (efforts.length > 0 && !(provider.id === "claude" && /haiku/i.test(modelId))) {
      const defaultEffort = typeof match?.defaultReasoningEffort === "string" && efforts.includes(match.defaultReasoningEffort) ? match.defaultReasoningEffort : void 0;
      info.reasoning = {
        efforts: efforts.map((id) => ({ id, name: formatReasoningEffortName(id) || id })),
        ...defaultEffort !== void 0 ? { defaultEffort } : {}
      };
    }
    return info;
  }
  function resolveCliModelId(provider, modelId, reasoningEffort, distro = null) {
    if (isDefaultModel(modelId)) return modelId;
    if (provider?.collapseEffortVariants !== true) return modelId;
    const route = distro !== null ? wslRouteFor(distro, provider.id) : provider.route;
    const models = distro !== null ? wslAvailableModelsOf(distro, provider) : availableModelsOf(provider);
    const list = rememberModels(route, models);
    const normalizedEffort = typeof reasoningEffort === "string" && reasoningEffort.trim() !== "" ? reasoningEffort.trim().toLowerCase() : null;
    const match = list.find((entry) => entry.id === modelId);
    if (match !== void 0) {
      const variants = match.effortModelIds;
      if (variants !== void 0 && variants !== null && typeof variants === "object") {
        const picked = pickClosestEffortVariant(variants, normalizedEffort, match.defaultReasoningEffort);
        if (picked !== null) return picked;
      }
      return modelId;
    }
    for (const entry of list) {
      const variants = entry.effortModelIds;
      if (variants === void 0 || variants === null || typeof variants !== "object") continue;
      if (Object.values(variants).includes(modelId)) {
        if (normalizedEffort !== null && typeof variants[normalizedEffort] === "string") {
          return variants[normalizedEffort];
        }
        return modelId;
      }
    }
    if (normalizedEffort !== null && parseEffortVariantId(modelId) === null) {
      return `${modelId}-${normalizedEffort}`;
    }
    return modelId;
  }
  function modelInfo(provider, modelId) {
    return buildModelInfo(provider.route, provider, availableModelsOf(provider), modelId);
  }
  function attachmentsService() {
    try {
      return ctx.get("attachments");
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
      rmSync2(dir, { recursive: true, force: true });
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
    const info = wslProbeCache.get(distro)?.providers?.[provider.id];
    let discovered = info?.discovered;
    const hasLiveDiscovered = Array.isArray(discovered) && discovered.length > 0;
    if (!hasLiveDiscovered && info?.broken !== true && info?.signedIn !== false && info?.binPath !== null) {
      const persisted = getCachedModels(provider.id, distro);
      if (persisted.length > 0) discovered = persisted;
    }
    const list = Array.isArray(discovered) && discovered.length > 0 ? discovered : provider.models;
    return normalizeAvailableModels(provider, list);
  }
  function wslModelsOf(distro, provider) {
    if (!isWslConnected(distro, provider.id)) return [];
    const info = wslProbeCache.get(distro)?.providers?.[provider.id];
    if (info?.signedIn === false || info?.broken === true || info?.binPath === null) return [];
    const route = wslRouteFor(distro, provider.id);
    return rememberModels(route, wslAvailableModelsOf(distro, provider)).filter((model) => !isModelHidden(route, model.id)).map((model) => ({
      provider: route,
      id: model.id,
      name: model.name,
      inputModalities: modalitiesOf(provider)
    }));
  }
  function wslModelInfo(distro, provider, modelId) {
    const route = wslRouteFor(distro, provider.id);
    return buildModelInfo(route, provider, wslAvailableModelsOf(distro, provider), modelId);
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
    ctx,
    cfg,
    providers,
    byRoute,
    state,
    saveState,
    hiddenModelsOf,
    isModelHidden,
    includeSystemPrompt,
    includeSkillCatalog: cfg.includeSkillCatalog === true,
    includeSessionInstructions: cfg.includeSessionInstructions === true,
    harnessToolsEnabled: cfg.harnessTools === true,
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
    terminalBindings: createTerminalBindings(stateFile),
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
    getCachedModels,
    setCachedModels,
    clearCachedModels,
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
    resolveCliModelId,
    wslModelsOf,
    wslModelInfo,
    resolveRoute,
    attachmentsService,
    mapUsage,
    removeTempDir
  };
}

// plugins/cli-bridge/src/host/skills.js
import { existsSync as existsSync4, readdirSync as readdirSync2, readFileSync as readFileSync5, statSync as statSync2 } from "node:fs";
import { homedir as homedir9 } from "node:os";
import { dirname as dirname4, join as join13 } from "node:path";
function createSkillsService(rt) {
  const {
    ctx,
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
        const entryDir = join13(root.dir, entry.name);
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
          text = readFileSync5(join13(entryDir, "SKILL.md"), "utf8");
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
    const cacheDir = join13(rootHome, ".codex", "plugins", "cache");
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
      const marketDir = join13(cacheDir, market.name);
      let plugins;
      try {
        plugins = readdirSync2(marketDir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const plugin of plugins) {
        if (!plugin.isDirectory() || plugin.name.startsWith(".")) continue;
        const pluginDir = join13(marketDir, plugin.name);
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
        { dir: join13(rootHome, ".codex", "skills"), builtin: false },
        { dir: join13(rootHome, ".agents", "skills"), builtin: false },
        { dir: join13(rootHome, ".codex", "skills", ".system"), builtin: true }
      ]);
    }
    if (providerId === "claude") {
      return scanSkillRoots([
        { dir: join13(rootHome, ".claude", "skills"), builtin: false },
        { dir: join13(rootHome, ".agents", "skills"), builtin: false }
      ]);
    }
    if (providerId === "grok") {
      return scanSkillRoots([
        { dir: join13(rootHome, ".grok", "skills"), builtin: false },
        { dir: join13(rootHome, ".agents", "skills"), builtin: false }
      ]);
    }
    return scanSkillRoots([
      { dir: join13(rootHome, ".gemini", "config", "skills"), builtin: false },
      { dir: join13(rootHome, ".gemini", "skills"), builtin: false },
      { dir: join13(rootHome, ".gemini", "antigravity", "skills"), builtin: false },
      { dir: join13(rootHome, ".agents", "skills"), builtin: false },
      { dir: join13(rootHome, ".gemini", "antigravity-cli", "builtin", "skills"), builtin: true },
      { dir: join13(rootHome, ".gemini", "antigravity-cli", "builtin", "contrib", "skills"), builtin: true },
      { dir: join13(rootHome, ".gemini", "antigravity", "builtin", "skills"), builtin: true },
      { dir: join13(rootHome, ".gemini", "antigravity", "builtin", "contrib", "skills"), builtin: true }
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
        if (existsSync4(join13(cur, ".git"))) return cur;
      } catch {
        break;
      }
      const parent = dirname4(cur);
      if (parent === cur) break;
      cur = parent;
    }
    return null;
  }
  function buildSkillCandidate({ entryName, hostPath, resourceDir, source, rank, distro = null, linuxFile = null }) {
    let text;
    try {
      text = readFileSync5(hostPath, "utf8");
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
          { dir: join13(base, ".codex", "skills"), source: "project-codex", rank: 220 + offset },
          { dir: join13(base, ".claude", "skills"), source: "project-claude", rank: 225 + offset },
          { dir: join13(base, ".gemini", "skills"), source: "project-antigravity", rank: 230 + offset },
          { dir: join13(base, ".grok", "skills"), source: "project-grok", rank: 235 + offset }
        );
      };
      addProject(cwd, 0);
      const gitRoot = findGitRootLocal(cwd);
      if (gitRoot !== null && gitRoot.toLowerCase() !== cwd.toLowerCase()) {
        addProject(gitRoot, 1);
      }
    }
    const home = homedir9();
    if (typeof home === "string" && home !== "") {
      roots.push(
        { dir: join13(home, ".codex", "skills"), source: "user-codex", rank: 520 },
        { dir: join13(home, ".claude", "skills"), source: "user-claude", rank: 525 },
        { dir: join13(home, ".gemini", "config", "skills"), source: "user-antigravity", rank: 530 },
        { dir: join13(home, ".gemini", "skills"), source: "user-antigravity", rank: 531 },
        { dir: join13(home, ".gemini", "antigravity", "skills"), source: "user-antigravity", rank: 532 },
        { dir: join13(home, ".grok", "skills"), source: "user-grok", rank: 535 }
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
        const entryDir = join13(root.dir, entry.name);
        if (!entry.isDirectory()) {
          if (!entry.isSymbolicLink()) continue;
          try {
            if (!statSync2(entryDir).isDirectory()) continue;
          } catch {
            continue;
          }
        }
        const hostPath = join13(entryDir, "SKILL.md");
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
      rootHome = homedir9();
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
    ctx.effect(() => {
      let detach = null;
      const attach = () => {
        if (detach !== null) return;
        const skillsService = ctx.get("skills");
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
                  text = readFileSync5(locator.hostPath, "utf8");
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
          ctx.logger?.warn?.(`dsh-workbench-cli-bridge: skill provider registration failed: ${error instanceof Error ? error.message : String(error)}`);
        }
      };
      const onService = (name) => {
        if (name === "skills") attach();
      };
      attach();
      const off = ctx.on("internal/service", onService);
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
import { mkdirSync as mkdirSync4 } from "node:fs";
import { tmpdir as tmpdir2 } from "node:os";
import { join as join15 } from "node:path";

// plugins/cli-bridge/src/host/harness.js
import { randomUUID as randomUUID3 } from "node:crypto";
import { writeFileSync as writeFileSync5 } from "node:fs";
import { join as join14 } from "node:path";
function service(ctx, name) {
  try {
    return ctx.get?.(name);
  } catch {
    return void 0;
  }
}
function beginHarnessTurn(rt, options, provider) {
  const { ctx, cfg } = rt;
  const id = options.sessionId;
  const agent = id ? service(ctx, "agents")?.get?.(id) : void 0;
  const plan = !!agent && service(ctx, "planMode")?.get?.(agent)?.active === true;
  const permissionMode = plan ? "read-only" : rt.permissionModeOf(options);
  const interrupt = new AbortController();
  const signal = options.signal ? AbortSignal.any([options.signal, interrupt.signal]) : interrupt.signal;
  let dispose;
  if (agent && cfg.interruptOnSteer !== false && ctx.on) {
    const check = (messages) => {
      if (messages?.some((m) => m.source?.kind === "user")) interrupt.abort();
    };
    dispose = ctx.on("session/event", (session, event) => {
      if (session === agent.session && event.type === "agent/inbox/spliced" && event.data.target === "next-step") {
        check(event.data.inserted);
      }
    });
    check(agent.inbox?.nextStep);
  }
  const approval = agent && service(ctx, "approval");
  const interactive = permissionMode === "workspace-write" && !!approval?.request;
  const web = !!agent && !!rt.services.activity && !!service(ctx, "webServer");
  let writableRoots = [];
  if (interactive) {
    try {
      const roots = service(ctx, "sandboxPolicy")?.resolve?.({ session: agent.session })?.additionalWritableRoots;
      if (Array.isArray(roots)) writableRoots = roots.filter((path) => typeof path === "string" && path !== "");
    } catch {
    }
  }
  let asked = false;
  const approve = async (tool, input, requestSignal = signal) => {
    asked = true;
    if (requestSignal.aborted || permissionMode === "read-only") return false;
    if (permissionMode === "danger-full-access") return true;
    if (!approval?.request) return false;
    try {
      const details = JSON.stringify(input ?? {});
      if (details.length > 16e3) return false;
      const result = await approval.request({
        agent,
        signal: requestSignal,
        toolName: provider.id + "." + tool,
        reason: provider.name + " \xB7 " + tool + "\n" + details
      });
      return result === "allowed-once" && !requestSignal.aborted;
    } catch {
      return false;
    }
  };
  return {
    signal,
    permissionMode,
    plan,
    approve,
    writableRoots,
    web,
    approvalStdio: provider.id === "claude" && (interactive || web),
    codexServer: provider.id === "codex" && (interactive || web) && cfg.codexAppServer !== false,
    get asked() {
      return asked;
    },
    get steered() {
      return interrupt.signal.aborted && !options.signal?.aborted;
    },
    close() {
      if (typeof dispose === "function") dispose();
    }
  };
}
function harnessTools(options, plan, enabled) {
  const tools = /* @__PURE__ */ new Map();
  if (!enabled || !Array.isArray(options.tools)) return tools;
  for (const tool of options.tools) {
    if (!tool?.name || typeof tool.name !== "string" || tool.deferLoading) continue;
    if (plan && !["exit_plan_mode", "ask_user_question"].includes(tool.name)) continue;
    if (tool.name === "exit_plan_mode" && !plan) continue;
    tools.set(tool.name, { name: tool.name, description: tool.description, parameters: tool.parameters });
  }
  return tools;
}
function createToolChannel(tools, plan, config) {
  const marker = "DSH_CALL_" + randomUUID3().replaceAll("-", "") + " ";
  const sections = [];
  if (plan) {
    sections.push("DSH plan mode is active. Inspect only. Do not implement changes or use a vendor plan approval. " + (tools.has("exit_plan_mode") ? "Submit the complete Markdown plan starting with # via exit_plan_mode for user review." : "Reply with a plan for review."));
  }
  if (tools.size) {
    let catalog = JSON.stringify([...tools.values()]);
    const cap = Math.min(12e3, Math.floor(config.maxPromptChars * 0.2));
    if (catalog.length > cap) {
      const hostPath = join14(config.tempDir, "dsh-tools.json");
      writeFileSync5(hostPath, catalog, { mode: 384 });
      const path = config.translatePath ? config.translatePath(hostPath) : hostPath;
      const ref = "Read the tool schemas at " + JSON.stringify(path);
      config.native.files.push({ marker: ref, path, name: "dsh-tools.json" });
      const names = [...tools.keys()].join(", ");
      catalog = ref + (names.length < cap ? "\nAvailable names: " + names : "");
    }
    sections.push([
      "DSH tools for this step (including any connected MCP tools and subagents). Use these for DSH operations.",
      "To request one, return ONLY the following single line, replacing NAME and the arguments object. No Markdown or explanation.",
      marker + '{"name":"NAME","arguments":{}}',
      "Only use this step\u2019s marker. DSH validates and runs the call, then returns its result on the next step. Otherwise answer normally.",
      catalog
    ].join("\n"));
  }
  let pending = "";
  let possible = tools.size > 0;
  return {
    instructions: sections.join("\n\n"),
    filter(chunk, trusted = true) {
      if (!possible) return chunk;
      pending += chunk;
      const start = pending.trimStart();
      if (trusted && (marker.startsWith(start) || start.startsWith(marker))) return "";
      possible = false;
      const plain = pending;
      pending = "";
      return plain;
    },
    get pending() {
      return pending;
    },
    call() {
      const raw = pending.trim();
      if (!raw.startsWith(marker)) return;
      let parsed;
      try {
        parsed = JSON.parse(raw.slice(marker.length));
      } catch {
        return;
      }
      if (!tools.has(parsed?.name) || Object.keys(parsed).length !== 2 || !parsed.arguments || typeof parsed.arguments !== "object" || Array.isArray(parsed.arguments)) return;
      return { type: "tool-call", id: "call_" + randomUUID3().replaceAll("-", ""), name: parsed.name, arguments: JSON.stringify(parsed.arguments) };
    }
  };
}
function* toolCallEvents(block, index) {
  yield { type: "block-start", index, blockType: "tool-call" };
  yield { type: "tool-call-delta", index, id: block.id, name: block.name, argumentsDelta: block.arguments };
  yield { type: "block-end", index, block };
}

// plugins/cli-bridge/src/host/codex-turn.js
function codexTurn({
  cwd,
  model,
  prompt,
  imageFiles,
  effort,
  serviceTier,
  resumeSessionId,
  persistSession,
  approve,
  writableRoots,
  activity,
  ask,
  permissionMode = "workspace-write",
  command
}) {
  const initial = { id: 1, method: "initialize", params: { clientInfo: { name: "dsh_cli_bridge", version: "1.0.0" } } };
  const base = { cwd, approvalPolicy: permissionMode === "workspace-write" ? "on-request" : "never", sandbox: permissionMode };
  if (!isDefaultModel(model)) base.model = model;
  const streamed = /* @__PURE__ */ new Set();
  const summaries = /* @__PURE__ */ new Map();
  const pending = /* @__PURE__ */ new Map();
  const inputs = /* @__PURE__ */ new Map();
  let serial = 4;
  let hasText = false;
  let threadId;
  let turnId;
  let usage;
  let done = false;
  let submitted = false;
  let restricted = false;
  return {
    initial: JSON.stringify(initial) + "\n",
    get done() {
      return done;
    },
    get submitted() {
      return submitted;
    },
    handle(packet, send, emit, signal) {
      if (done || !packet) return;
      const { id, method, params, result, error } = packet;
      if (!method && pending.has(id)) {
        pending.get(id)(error);
        return;
      }
      const fail = (message) => {
        done = true;
        emit({ type: "turn.failed", error: { message } });
      };
      if (!method && error) return fail(error.message ?? "Codex app-server failed");
      if (!method && id === 1) {
        send({ method: "initialized", params: {} });
        send(resumeSessionId ? { id: 2, method: command?.fork ? "thread/fork" : "thread/resume", params: { ...base, threadId: resumeSessionId } } : { id: 2, method: "thread/start", params: { ...base, ephemeral: !persistSession } });
        return;
      }
      if (!method && id === 2) {
        threadId = result?.thread?.id;
        if (!threadId) return fail("Codex returned no thread id");
        emit({ type: "thread.started", thread_id: threadId });
        restricted = permissionMode === "read-only" || result.sandbox?.type === "readOnly";
        if (restricted && permissionMode !== "read-only") emit({ type: "bridge.notice", text: "Codex \u542F\u52A8\u65F6\u8FD4\u56DE\u53EA\u8BFB\u6743\u9650\uFF0C\u672C\u6B21\u6309\u53EA\u8BFB\u8FD0\u884C\u3002" });
        if (command?.fork) {
          done = true;
          emit({ type: "text", text: "Codex \u5DF2\u5207\u6362\u81F3\u65B0\u5206\u652F `" + threadId + "`\uFF0C\u539F\u7EBF\u7A0B `" + resumeSessionId + "`\u3002" });
          emit({ type: "turn.completed" });
          return;
        }
        const input = [{ type: "text", text: prompt }, ...imageFiles.map((path) => ({ type: "localImage", path }))];
        submitted = true;
        if (command?.review) {
          send({ id: 3, method: "review/start", params: { threadId, target: command.review, delivery: "inline" } });
          return;
        }
        send({ id: 3, method: "turn/start", params: {
          threadId,
          input,
          cwd,
          effort,
          serviceTier,
          approvalPolicy: base.approvalPolicy,
          sandboxPolicy: restricted ? { type: "readOnly", networkAccess: false } : permissionMode === "danger-full-access" && result.sandbox?.type === "dangerFullAccess" ? { type: "dangerFullAccess" } : { type: "workspaceWrite", writableRoots, networkAccess: false }
        } });
        return;
      }
      if (!method && id === 3) {
        turnId = result?.turn?.id;
        if (turnId && !command) activity?.bindSteer((text) => new Promise((resolve, reject) => {
          if (done || signal.aborted) return reject(Error("Codex turn ended"));
          const id2 = serial++;
          const abort = () => finish(Error("Codex turn ended"));
          const timer = setTimeout(() => finish(Error("Codex steer acknowledgement timed out")), 15e3);
          function finish(error2) {
            clearTimeout(timer);
            signal.removeEventListener("abort", abort);
            pending.delete(id2);
            if (error2) reject(Error(error2.message));
            else {
              activity.record("steer:" + id2, "turn/steer", text, "accepted");
              resolve();
            }
          }
          pending.set(id2, finish);
          signal.addEventListener("abort", abort, { once: true });
          send({ id: id2, method: "turn/steer", params: { threadId, expectedTurnId: turnId, input: [{ type: "text", text }] } });
        }));
        return;
      }
      const sameTurn = threadId && params?.threadId === threadId && (!turnId || !params.turnId || params.turnId === turnId);
      if (method && id != null) {
        if (sameTurn && method === "item/tool/requestUserInput") {
          const scope = new AbortController();
          inputs.set(id, scope);
          const requestSignal = AbortSignal.any([signal, scope.signal]);
          const reply = (values) => {
            inputs.delete(id);
            if (requestSignal.aborted || done) return;
            const answers = values ? Object.fromEntries(params.questions.map((q, i) => [q.id, { answers: values[i] }])) : {};
            send({ id, result: { answers } });
          };
          Promise.resolve().then(() => ask?.(params.questions, requestSignal)).then(reply, () => reply(null));
          return;
        }
        const permissions = method === "item/permissions/requestApproval";
        const supported = permissions || method === "item/commandExecution/requestApproval" || method === "item/fileChange/requestApproval";
        if (!supported || !sameTurn) {
          send({ id, error: { code: -32601, message: "Unsupported or unrelated request" } });
          return;
        }
        const respond = (ok) => {
          if (signal.aborted || done) return;
          send({ id, result: permissions ? { permissions: ok ? params.permissions : {}, scope: "turn" } : { decision: ok ? "accept" : "decline" } });
        };
        if (restricted) respond(false);
        else Promise.resolve().then(() => approve(method, params, signal)).then(respond, () => respond(false));
        return;
      }
      if (!sameTurn) return;
      if (method === "serverRequest/resolved") {
        inputs.get(params.requestId)?.abort();
      } else if (method === "item/agentMessage/delta" && params.delta) {
        hasText = true;
        streamed.add(params.itemId);
        emit({ type: "text", text: params.delta });
      } else if (method === "turn/plan/updated") {
        activity?.update({ plan: params.plan, explanation: params.explanation });
      } else if (method === "turn/diff/updated") {
        activity?.record("turn:diff", "Diff", params.diff);
      } else if (method === "item/commandExecution/outputDelta" || method === "item/fileChange/outputDelta") {
        activity?.record(params.itemId, null, params.delta, "running", true);
      } else if (method === "item/reasoning/summaryTextDelta") {
        summaries.set(params.itemId, (summaries.get(params.itemId) ?? "") + params.delta);
        activity?.record("summary:" + params.itemId, "Codex", params.delta, null, true);
      } else if (method === "item/plan/delta") {
        activity?.record(params.itemId, "Plan", params.delta, null, true);
      } else if (method === "item/started" || method === "item/completed") {
        const item = params.item;
        if (!item || item.type === "agentMessage" && streamed.has(item.id)) return;
        if (item.type === "reasoning") {
          if (method === "item/completed") {
            const text = item.summary?.join("\n") || summaries.get(item.id);
            summaries.delete(item.id);
            if (text) emit({ type: "reasoning", text });
          }
          return;
        }
        if (item.type === "exitedReviewMode" && method === "item/completed" && !hasText && item.review) {
          emit({ type: "text", text: item.review });
          return;
        }
        if (item.type === "agentMessage" && item.text) hasText = true;
        if (["collabAgentToolCall", "plan", "imageGeneration", "dynamicToolCall"].includes(item.type)) {
          activity?.record(item.id, item.tool ?? item.type, item.text ?? item, item.status ?? method);
        }
        const type = {
          agentMessage: "agent_message",
          commandExecution: "command_execution",
          fileChange: "file_change",
          mcpToolCall: "mcp_tool_call",
          webSearch: "web_search"
        }[item.type];
        if (type) emit({ type: method.replace("/", "."), item: {
          ...item,
          type,
          exit_code: item.exitCode,
          aggregated_output: item.aggregatedOutput
        } });
      } else if (method === "thread/tokenUsage/updated") {
        const tokens = params.tokenUsage?.last;
        if (tokens) usage = {
          input_tokens: tokens.inputTokens,
          output_tokens: tokens.outputTokens,
          cached_input_tokens: tokens.cachedInputTokens,
          total_tokens: tokens.totalTokens
        };
      } else if (method === "turn/completed" && (!turnId || params.turn?.id === turnId)) {
        if (params.turn?.status !== "completed") return fail(params.turn?.error?.message ?? "Codex turn failed");
        for (const text of summaries.values()) emit({ type: "reasoning", text });
        done = true;
        emit({ type: "turn.completed", usage });
      }
    }
  };
}

// plugins/cli-bridge/src/host/stream.js
var AGY_NETWORK_WARNING = /(?:^|\r?\n)[ \t]*⚠\uFE0F?[ \t]+(There was a network issue connecting to the server, please try again\.)\s*$/i;
function createStreamService(rt) {
  const {
    ctx,
    providers,
    state,
    includeSystemPrompt,
    includeSessionInstructions: sessionInstructions,
    harnessToolsEnabled,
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
    resolveServiceTier,
    modelsOf,
    modelInfo,
    resolveCliModelId,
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
    const turn = beginHarnessTurn(rt, options, provider);
    try {
      const route = explicitWslDistro ? wslRouteFor(explicitWslDistro, provider.id) : provider.route;
      turn.activity = services.activity?.begin(options.sessionId, route);
      yield* runTurn(provider, options, explicitWslDistro, turn);
    } finally {
      turn.activity?.close();
      turn.close();
    }
  }
  async function* runTurn(provider, options, explicitWslDistro, turn) {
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
      const binPath = typeof services.detection?.resolveLocalBinary === "function" ? await services.detection.resolveLocalBinary(provider) : quickDetect(provider).binPath;
      if (binPath === null) {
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
      resolvedBinPath = binPath;
    }
    const cwd = wslDistro !== null ? toWslLinuxPath(wslDistro, hostCwd) : hostCwd;
    const acceptsImages = provider.supportsImages === true;
    const { permissionMode } = turn;
    const offered = harnessTools(options, turn.plan, harnessToolsEnabled);
    const dshSessionId = typeof options?.sessionId === "string" && options.sessionId.trim() !== "" ? options.sessionId.trim() : null;
    const allowNative = nativeSessionsEnabled && provider.nativeSession === true && dshSessionId !== null;
    const messages = selectCliMessages(options?.messages, includeSystemPrompt, sessionInstructions);
    const skillCatalog = !includeSystemPrompt && rt.includeSkillCatalog ? nativeSkillCatalog(options.messages) : "";
    const systemHash = hashText(JSON.stringify([
      includeSystemPrompt ? options.system : skillCatalog,
      turn.plan,
      [...offered.values()],
      provider.id === "grok" ? options.reasoningEffort : null,
      turn.codexServer,
      turn.writableRoots
    ]));
    const fullContextChars = estimateMessagesChars({ system: options.system, messages }, includeSystemPrompt) + skillCatalog.length;
    const vendorKey = sessionStore.vendorKeyOf(provider.id, wslDistro);
    const translatePath = wslDistro !== null ? (file) => toWslLinuxPath(wslDistro, file) : null;
    const activeThoughtRoot = provider.thoughtSummaries === true ? wslDistro !== null ? wslProbeCache.get(wslDistro)?.home ? toWslUncPath(wslDistro, `${wslProbeCache.get(wslDistro).home}/.gemini/antigravity-cli/brain`) : null : thoughtRoot : null;
    let effectiveModel = resolveCliModelId(provider, options.model, options.reasoningEffort, wslDistro);
    let plan = sessionStore.planTurn({
      dshSessionId,
      provider,
      model: effectiveModel,
      wslDistro,
      cwd,
      permissionMode,
      systemHash,
      messages,
      allowNative
    });
    let command;
    let oneTurnText;
    try {
      command = nativeCommand(messages, provider, turn, plan);
      if (command?.model) {
        const models = wslDistro ? wslModelsOf(wslDistro, provider) : modelsOf(provider);
        if (!models.some((m) => m.id === command.model) || isDefaultModel(command.model)) throw Error("\u8BF7\u9009\u62E9\u5217\u8868\u4E2D\u7684\u6A21\u578B ID\u3002");
        effectiveModel = resolveCliModelId(provider, command.model, options.reasoningEffort, wslDistro);
        oneTurnText = command.text;
        command = void 0;
      }
    } catch (error) {
      yield { type: "finish", reason: { kind: "error", failure: { message: error.message, code: "CLI_COMMAND" } } };
      return;
    }
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const attemptPlan = plan;
      const isDeltaAttempt = attemptPlan.mode === "delta";
      const tempDir = join15(tmpdir2(), "dsh-cli-bridge", randomBytes2(12).toString("hex"));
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
      let channel;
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
      function* emitText(chunk, trusted = true) {
        text += chunk;
        yield* answer(channel ? channel.filter(chunk, trusted) : chunk);
      }
      function* answer(chunk) {
        if (chunk === "") return;
        if (open === null || open.type !== "text") {
          for (const event of closeRows()) yield event;
          for (const event of beginBlock("text")) yield event;
        }
        for (const event of appendOpen(chunk)) yield event;
      }
      function* consumeLine(line) {
        const trimmed = line.trim();
        if (trimmed === "") return;
        let payload;
        try {
          payload = JSON.parse(trimmed);
        } catch {
          for (const event of emitText(cleanOutput(line), false)) yield event;
          return;
        }
        observeOutput(turn.activity, payload);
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
            const lineText = describeToolStep(toolName, step.tool_info?.parameters, stepLabel);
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
              const lineText = describeToolStep(block.name, block.input);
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
        if (payload?.type === "bridge.notice") {
          yield* emitProcess("\u22EF " + payload.text);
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
            const { summary, detail } = describeShellCommand(item.command);
            for (const event of beginTool(itemId, formatToolBlock(summary, detail))) yield event;
          } else if (item.type === "mcp_tool_call") {
            const toolName = item.server ? `${item.server}/${item.tool ?? "tool"}` : item.tool ?? "mcp";
            for (const event of beginTool(itemId, describeToolStep(toolName, item.arguments))) yield event;
          } else if (item.type === "file_change") {
            const changes = describeFileChanges(item.changes);
            for (const event of beginTool(itemId, formatToolBlock(changes ? `\u4FEE\u6539\u6587\u4EF6 \xB7 ${changes}` : "\u4FEE\u6539\u6587\u4EF6"))) yield event;
          } else if (item.type === "web_search") {
            const q = shortValue(item.query, 80);
            for (const event of beginTool(itemId, formatToolBlock(q ? `\u8054\u7F51\u641C\u7D22 "${q}"` : "\u8054\u7F51\u641C\u7D22"))) yield event;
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
            const changes = describeFileChanges(item.changes);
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
          const lineText = describeAcpToolCall({
            title: payload.title,
            kind: payload.kind,
            locations: payload.locations,
            name: toolName,
            args: toolParams
          });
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
      let retainedAcpSession = false;
      try {
        const native = { provider: provider.id, images: [], files: [] };
        let prompt;
        try {
          mkdirSync4(tempDir, { recursive: true, mode: 448 });
          const config = {
            cwd,
            includeSystemPrompt,
            sessionInstructions,
            skillCatalog,
            maxPromptChars,
            native,
            attachments: attachmentsService(),
            images: acceptsImages,
            tempDir,
            translatePath,
            permissionMode,
            preserveToolLedger,
            handoff: attemptPlan.handoff
          };
          if (harnessToolsEnabled) {
            channel = createToolChannel(offered, turn.plan, config);
            config.toolInstructions = channel.instructions;
          }
          const input = isDeltaAttempt ? attemptPlan.deltaMessages : options.messages;
          const outgoing = oneTurnText ? [...input.slice(0, -1), { ...input.at(-1), content: oneTurnText }] : input;
          prompt = isDeltaAttempt ? await buildDeltaPrompt(outgoing, config) : await buildPrompt({ ...options, messages: outgoing }, config);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          yield { type: "finish", reason: { kind: "error", failure: { message: `Could not build the prompt: ${message}`, code: "PROMPT_FAILED" } } };
          return;
        }
        const resumeCliOnly = isDeltaAttempt && attemptPlan.resumeEntry?.transport === "cli";
        const useAcp = !turn.signal.aborted && provider.acp === true && !resumeCliOnly;
        let acpSubmitted = false;
        let acpProduced = false;
        if (useAcp) {
          const acpArgv = typeof provider.acpArgs === "function" ? [...provider.extraArgs, ...provider.acpArgs({ permissionMode, model: effectiveModel, effort: options.reasoningEffort })] : [...provider.extraArgs, "acp"];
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
          const MAX_EMPTY_REPLY_CONTINUES = 2;
          const CONTINUE_PROMPT = "Continue and complete any remaining work, then provide your final reply to the user.";
          let acpPrompt = command?.acp ?? prompt;
          let emptyReplyContinues = 0;
          while (true) {
            for await (const event of activeAcpSession.runTurn({
              prompt: acpPrompt,
              native: emptyReplyContinues === 0 ? native : void 0,
              model: effectiveModel,
              timeoutMs,
              signal: turn.signal,
              permissionMode,
              approve: turn.approve,
              activity: turn.activity,
              ask: turn.web ? turn.activity?.ask : void 0,
              nativeCommand: command?.acp,
              onSubmitted: () => {
                acpSubmitted = true;
              },
              keepAlive: true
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
            if (failure === void 0 && provider.id === "antigravity") {
              const networkWarning = AGY_NETWORK_WARNING.exec(text);
              if (networkWarning !== null) {
                failure = { message: networkWarning[1], code: "CLI_NETWORK_ERROR" };
              }
            }
            if (!aborted && failure === void 0 && acpProduced && !command && text.trim() === "" && activeAcpSession.isAlive() && emptyReplyContinues < MAX_EMPTY_REPLY_CONTINUES) {
              emptyReplyContinues += 1;
              for (const chunk of emitProcess(`\u22EF ${provider.vendor} paused before replying, continuing (${emptyReplyContinues}/${MAX_EMPTY_REPLY_CONTINUES})...`)) yield chunk;
              acpPrompt = CONTINUE_PROMPT;
              continue;
            }
            break;
          }
          if (!allowNative && activeAcpSession !== null) {
            acpPool.release(activeAcpSession);
            activeAcpSession = null;
          }
          if (!command && isDeltaAttempt && !acpSubmitted && !emittedAnyOutput && !aborted && (failure !== void 0 || text.trim() === "")) {
            acpPool.release(activeAcpSession);
            activeAcpSession = null;
            retryFullAfterFinally = true;
          } else {
            const acpRefused = !isDeltaAttempt && !acpSubmitted && !acpProduced && failure !== void 0 && (failure.code === "ACP_FAILED" || failure.code === "CLI_START_FAILED") && !aborted && failure.code !== "CLI_TIMEOUT";
            if (acpRefused) {
              acpPool.release(activeAcpSession);
              activeAcpSession = null;
              failure = void 0;
              usedTransport = null;
              for (const chunk of emitProcess(`\u22EF ACP unavailable, falling back to headless mode`)) yield chunk;
            }
          }
        }
        const useLegacy = !turn.signal.aborted && !aborted && !retryFullAfterFinally && (!useAcp || !command && !acpSubmitted && !acpProduced && failure === void 0);
        if (useLegacy) {
          usedTransport = "cli";
          const printTimeout = provider.printTimeout === true && timeoutMs > 2e3 ? `${Math.max(1, Math.round((timeoutMs - 2e3) / 1e3))}s` : void 0;
          const serviceTier = resolveServiceTier(provider, options.model, wslDistro);
          const resumeSessionId = resumeCliOnly ? attemptPlan.resumeEntry?.nativeSessionId : void 0;
          const persistSession = allowNative && resumeSessionId === void 0;
          let input;
          try {
            input = headlessInput(provider, command?.claude ?? prompt, native, tempDir, translatePath);
          } catch (error) {
            yield { type: "finish", reason: { kind: "error", failure: { message: String(error), code: "PROMPT_FAILED" } } };
            return;
          }
          const protocol = turn.codexServer ? codexTurn({
            activity: turn.activity,
            ask: turn.web ? turn.activity?.ask : void 0,
            permissionMode,
            command,
            cwd,
            model: effectiveModel,
            prompt,
            effort: options.reasoningEffort,
            serviceTier,
            imageFiles: native.images.map((image) => image.path),
            resumeSessionId,
            persistSession,
            approve: turn.approve,
            writableRoots: turn.writableRoots.map((path) => translatePath ? translatePath(path) : path)
          }) : void 0;
          const argv = protocol ? [...provider.extraArgs, "app-server", "--listen", "stdio://"] : [
            ...provider.extraArgs,
            ...provider.args(effectiveModel, prompt, {
              effort: options.reasoningEffort,
              serviceTier,
              printTimeout,
              permissionMode,
              imageFiles: native.images.map((image) => image.path),
              streamInput: input.streamInput,
              approvalStdio: input.streamInput && turn.approvalStdio,
              promptFile: input.promptFile,
              resumeSessionId,
              persistSession
            })
          ];
          const stdinText = protocol?.initial ?? input.stdinText;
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
            signal: turn.signal,
            stdinText,
            controller: cliController,
            protocol,
            ask: turn.web ? turn.activity?.ask : void 0,
            approve: input.streamInput && turn.approvalStdio ? turn.approve : void 0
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
                for (const chunk of emitText(clean, false)) yield chunk;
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
            if (event.kind === "exit" && !aborted && protocol && !protocol.done && event.code === 0) {
              failure = { message: "Codex app-server closed before the turn completed.", code: "CLI_FAILED" };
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
          if (!command && isDeltaAttempt && !turn.asked && !protocol?.submitted && !emittedAnyOutput && !aborted && (failure !== void 0 || text.trim() === "")) {
            retryFullAfterFinally = true;
          }
        }
        if (turn.signal.aborted) aborted = true;
        if (turn.steered) {
          sessionStore.invalidateVendor(dshSessionId, vendorKey);
          yield* closeRows();
          yield* emitNote("\u22EF \u5DF2\u6536\u5230\u63D2\u8BDD\uFF0C\u5F53\u524D CLI \u6B65\u9AA4\u5DF2\u4E2D\u65AD\u3002\u5DF2\u5B8C\u6210\u7684\u64CD\u4F5C\u53EF\u80FD\u4ECD\u7136\u751F\u6548\u3002");
          yield { type: "finish", reason: { kind: "stop" } };
          return;
        }
        if (!aborted && retryFullAfterFinally && attempt === 0) {
          sessionStore.invalidateVendor(dshSessionId, vendorKey);
          plan = sessionStore.planTurn({
            dshSessionId,
            provider,
            model: effectiveModel,
            wslDistro,
            cwd,
            permissionMode,
            systemHash,
            messages,
            allowNative: false
          });
          continue;
        }
        if (command?.acp && acpSubmitted && !failure && !aborted && !text.trim()) yield* emitText("CLI \u547D\u4EE4\u5DF2\u5B8C\u6210\u3002", false);
        const call = !command && !aborted && !failure && !turn.signal.aborted ? channel?.call() : void 0;
        if (!call && channel?.pending && !failure && !aborted) yield* answer(channel.pending);
        yield* closeRows();
        if (call) yield* toolCallEvents(call, nextIndex++);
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
              failure: emittedAnyOutput ? {
                message: `${provider.vendor} finished the turn without a final text reply.`,
                code: "CLI_EMPTY_REPLY"
              } : {
                message: `${provider.vendor} returned no output. Check that the CLI is signed in (${provider.loginHint}).`,
                code: "CLI_NO_OUTPUT"
              }
            }
          };
          return;
        }
        if (call) {
          sessionStore.invalidateVendor(dshSessionId, vendorKey);
          yield { type: "finish", reason: { kind: "tool-calls" } };
          return;
        }
        if (dshSessionId !== null) {
          if (allowNative) {
            const route = explicitWslDistro ? wslRouteFor(explicitWslDistro, provider.id) : provider.route;
            turn.activity?.update({ nativeId: capturedNativeSessionId });
            rt.terminalBindings.save(dshSessionId, route, hostCwd, text, capturedNativeSessionId);
          }
          const keepAcp = allowNative && usedTransport === "acp" && !(oneTurnText && isDefaultModel(options.model)) ? activeAcpSession : null;
          sessionStore.recordSuccess({
            dshSessionId,
            provider,
            model: effectiveModel,
            wslDistro,
            cwd,
            permissionMode,
            systemHash,
            messages,
            assistantText: text,
            transport: usedTransport,
            nativeSessionId: allowNative ? capturedNativeSessionId : null,
            commands: turn.activity?.snapshot({}).commands,
            acpSession: keepAcp
          });
          retainedAcpSession = keepAcp !== null;
        } else if (activeAcpSession !== null) {
          acpPool.release(activeAcpSession);
          activeAcpSession = null;
        }
        if (services.detection.providerSupportsQuota(provider)) {
          const completedRoute = wslDistro !== null ? wslRouteFor(wslDistro, provider.id) : provider.route;
          void services.detection.refreshProviderQuota(completedRoute, wslDistro, { force: true }).catch(() => {
          });
        }
        yield { type: "finish", reason: { kind: "stop" } };
        return;
      } finally {
        if (activeAcpSession !== null && !retainedAcpSession) {
          acpPool.release(activeAcpSession);
        }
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
      const suffix = CURRENT_WSL_DISTRO !== null ? `WSL: ${CURRENT_WSL_DISTRO}` : "CLI";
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
        wslAdapterHandle = ctx.llm.registerAdapter(routes, adapter);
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
          wslAdapterHandle = ctx.llm.registerAdapter(routes, adapter);
        } catch {
          wslAdapterHandle = null;
        }
      }
    }
  }
  ctx.effect(() => {
    const disposeLocal = ctx.llm.registerAdapter(providers.map((provider) => provider.route), adapter);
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
import { chmodSync, existsSync as existsSync5, mkdirSync as mkdirSync5, readdirSync as readdirSync3, readFileSync as readFileSync6, rmSync as rmSync3, statSync as statSync3, writeFileSync as writeFileSync6 } from "node:fs";
import { tmpdir as tmpdir3 } from "node:os";
import { dirname as dirname5, join as join16 } from "node:path";
function buildLinuxLoginShellCommand(binPath, loginArgs) {
  const binDir = posixDirname(binPath);
  const cmdParts = [shSingleQuote(binPath), ...(loginArgs ?? []).map(shSingleQuote)].join(" ");
  return [
    "cd 2>/dev/null || true",
    "unset CI",
    `PATH=${shSingleQuote(binDir)}:$HOME/.local/bin:$HOME/.npm-global/bin:$HOME/.local/share/pnpm:$HOME/.pnpm-global/bin:$HOME/.bun/bin:$HOME/.volta/bin:$HOME/.cargo/bin:$HOME/.grok/bin:$HOME/.gemini/bin:$HOME/.claude/local:$HOME/.claude/bin:$HOME/bin:$PATH`,
    "export PATH",
    `exec ${cmdParts}`
  ].join("; ");
}
function createWslEnvService(rt, deps = {}) {
  const {
    ctx,
    providers,
    byRoute,
    state,
    saveState,
    timeoutMs,
    contextWindow,
    probeCache,
    inFlightActions,
    wslProbeCache,
    services,
    forgetModels,
    setCachedModels,
    clearCachedModels,
    wslRouteFor,
    isWslConnected,
    resolveRoute
  } = rt;
  function runWslCapture(args, timeoutMs2 = 15e3, stdinText) {
    if (typeof deps.runWslCapture === "function") {
      return deps.runWslCapture(args, timeoutMs2, stdinText);
    }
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
          code,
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
    const hiddenModelsMap = {};
    for (const provider of providers) {
      const wslRoute = wslRouteFor(distro, provider.id);
      const list = sanitizeHiddenModelsList(state.hiddenModels?.[wslRoute]);
      if (list.length > 0) {
        hiddenModelsMap[provider.route] = list;
      }
    }
    const payload = {
      connected: connectedMap,
      ...Object.keys(fastModeMap).length > 0 ? { fastMode: fastModeMap } : {},
      ...Object.keys(hiddenModelsMap).length > 0 ? { hiddenModels: hiddenModelsMap } : {}
    };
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
          if (remoteState?.hiddenModels !== null && typeof remoteState?.hiddenModels === "object") {
            state.hiddenModels = state.hiddenModels ?? {};
            for (const provider of providers) {
              const wslRoute = wslRouteFor(distro, provider.id);
              const clean = sanitizeHiddenModelsList(remoteState.hiddenModels[provider.route]);
              if (clean.length > 0 && state.hiddenModels[wslRoute] === void 0) {
                state.hiddenModels[wslRoute] = clean;
                changed = true;
              }
            }
          }
          if (changed) {
            saveState();
            services.stream.registerWslRoutes();
          }
        } catch {
        }
      }
    }
    const prevEntry = wslProbeCache.get(distro);
    const resultMap = { ...prevEntry?.providers ?? {} };
    const entry = { probedAt: prevEntry?.probedAt ?? 0, home: wslHome, providers: resultMap, partial: true };
    wslProbeCache.set(distro, entry);
    const emitWslRoute = (route) => {
      try {
        ctx.emit("llm/models-updated", route);
      } catch {
      }
    };
    await Promise.all(providers.map(async (provider) => {
      const base = foundById.get(provider.id) ?? { binPath: null, credentialPath: null };
      const prevInfo = prevEntry?.providers?.[provider.id] ?? null;
      const route = wslRouteFor(distro, provider.id);
      let binPath = base.binPath;
      let version = null;
      let broken = false;
      let discovered = [];
      let signedIn = null;
      let quota = [];
      let publishedEarly = false;
      if (binPath !== null) {
        const verRun = await runWslCapture(["-d", distro, "--", binPath, "--version"], 8e3);
        const verCombined = cleanOutput(`${verRun.out}
${verRun.err}`);
        if (!verRun.ok && BROKEN_STUB_RE.test(verCombined)) {
          broken = true;
          binPath = null;
        } else {
          version = parseVersionLine(verRun.out || verRun.err);
          const discoverPromise = provider.discoverArgs !== void 0 ? runWslCapture(["-d", distro, "--", binPath, ...provider.discoverArgs], 15e3) : Promise.resolve(null);
          const probePromise = provider.probeArgs !== void 0 ? runWslCapture(["-d", distro, "--", binPath, ...provider.probeArgs], 2e4) : Promise.resolve(null);
          const discoverRun = await discoverPromise;
          if (discoverRun !== null && discoverRun.ok) {
            discovered = parseModelList(discoverRun.out);
          }
          if (discovered.length === 0 && provider.id === "codex" && wslCodexModels.length > 0) {
            discovered = wslCodexModels;
          }
          if (discovered.length > 0) {
            setCachedModels(provider.id, distro, discovered);
            const hasPendingProbe = provider.probeArgs !== void 0 || Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0 || provider.quotaSource === "codex-app-server";
            if (hasPendingProbe) {
              resultMap[provider.id] = {
                binPath,
                credentialPath: base.credentialPath,
                version,
                broken: false,
                discovered,
                signedIn: prevInfo?.signedIn ?? null,
                quota: Array.isArray(prevInfo?.quota) ? prevInfo.quota : [],
                quotaUpdatedAt: typeof prevInfo?.quotaUpdatedAt === "number" ? prevInfo.quotaUpdatedAt : null,
                configFastMode: provider.id === "codex" ? wslCodexConfigFastMode : null,
                partial: true
              };
              emitWslRoute(route);
              publishedEarly = true;
            }
          }
          const probeRun = await probePromise;
          const envCredential = typeof base.credentialPath === "string" && base.credentialPath.startsWith("env:");
          if (probeRun !== null) {
            signedIn = parseSignInProbe(probeRun);
            if (signedIn === false && envCredential && inferSignInFromDiscover(discoverRun, discovered) === true) {
              signedIn = true;
            }
          } else if (discoverRun !== null) {
            signedIn = inferSignInFromDiscover(discoverRun, discovered);
          }
          if (signedIn === false) {
            discovered = [];
          }
          if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0 && signedIn !== false) {
            const usageRun = probeRun !== null && sameArgs(provider.probeArgs, provider.quotaArgs) ? probeRun : await runWslCapture(["-d", distro, "--", binPath, ...provider.quotaArgs], 3e4);
            if (usageRun.ok) quota = parseQuota(usageRun.out);
          } else if (provider.quotaSource === "codex-app-server" && signedIn !== false) {
            quota = await services.detection.fetchCodexQuota(binPath, provider, distro);
          }
        }
      }
      const latestInfo = resultMap[provider.id];
      const finalQuota = binPath === null || broken || signedIn === false ? [] : quota.length > 0 ? quota : Array.isArray(latestInfo?.quota) ? latestInfo.quota : [];
      const finalQuotaUpdatedAt = finalQuota.length > 0 ? quota.length > 0 ? Date.now() : typeof latestInfo?.quotaUpdatedAt === "number" ? latestInfo.quotaUpdatedAt : Date.now() : null;
      resultMap[provider.id] = {
        binPath,
        credentialPath: base.credentialPath,
        version,
        broken,
        discovered,
        signedIn,
        quota: finalQuota,
        quotaUpdatedAt: finalQuotaUpdatedAt,
        configFastMode: provider.id === "codex" ? wslCodexConfigFastMode : null
      };
      if (binPath === null || broken || signedIn === false) {
        clearCachedModels(provider.id, distro);
        forgetModels(route);
        emitWslRoute(route);
      } else {
        if (discovered.length > 0) setCachedModels(provider.id, distro, discovered);
        if (!publishedEarly && (discovered.length > 0 || isWslConnected(distro, provider.id))) {
          emitWslRoute(route);
        }
      }
    }));
    entry.probedAt = Date.now();
    delete entry.partial;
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
    const envCreds = (provider.envCredentials ?? []).map((e) => JSON.stringify(e)).join(" ");
    const lines = [
      WSL_CLEAN_PATH_SH,
      'b=""',
      `for n in ${bins}; do p=$(command -v "$n" 2>/dev/null || true); if [ -n "$p" ]; then b="$p"; break; fi; done`,
      'c=""',
      `for rel in ${creds}; do if [ -e "$HOME/$rel" ]; then c="$HOME/$rel"; break; fi; done`,
      ...envCreds ? [`if [ -z "$c" ]; then for ev in ${envCreds}; do eval "_val=\\$$ev"; if [ -n "$_val" ]; then c="env:$ev"; break; fi; done; fi`] : [],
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
        const envCredential = typeof credentialPath === "string" && credentialPath.startsWith("env:");
        if (signedIn !== false || envCredential) {
          let discoverRun = null;
          if (provider.discoverArgs !== void 0) {
            discoverRun = await runWslCapture(["-d", distro, "--", binPath, ...provider.discoverArgs], 15e3);
            if (discoverRun.ok) discovered = parseModelList(discoverRun.out);
          }
          if (provider.probeArgs === void 0) {
            signedIn = inferSignInFromDiscover(discoverRun, discovered);
          } else if (signedIn === false && envCredential && inferSignInFromDiscover(discoverRun, discovered) === true) {
            signedIn = true;
          }
          if (signedIn === false) {
            discovered = [];
          }
          if (signedIn !== false) {
            if (discovered.length === 0 && provider.id === "codex" && wslCodexModels.length > 0) {
              discovered = wslCodexModels;
            }
            if (Array.isArray(provider.quotaArgs) && provider.quotaArgs.length > 0) {
              const usageRun = probeRun !== null && sameArgs(provider.probeArgs, provider.quotaArgs) ? probeRun : await runWslCapture(["-d", distro, "--", binPath, ...provider.quotaArgs], 3e4);
              if (usageRun.ok) quota = parseQuota(usageRun.out);
            } else if (provider.quotaSource === "codex-app-server" && signedIn !== false) {
              quota = await services.detection.fetchCodexQuota(binPath, provider, distro);
            }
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
    if (binPath === null || broken || signedIn === false) {
      clearCachedModels(provider.id, distro);
    } else if (discovered.length > 0) {
      setCachedModels(provider.id, distro, discovered);
    }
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
    const env = envWithDiscoveredPath({ ...process.env });
    delete env.CI;
    for (const [key, value] of Object.entries(provider?.env ?? {})) {
      if (typeof value === "string") env[key] = value;
    }
    return env;
  }
  function sweepOldLoginScripts(dir) {
    try {
      const cutoff = Date.now() - 60 * 6e4;
      for (const entry of readdirSync3(dir)) {
        const full = join16(dir, entry);
        try {
          if (statSync3(full).mtimeMs < cutoff) rmSync3(full, { force: true });
        } catch {
        }
      }
    } catch {
    }
  }
  async function launchCliTerminal({ provider, binPath, distro, displayCommand, operation = "sign-in", args = provider.loginArgs ?? [] }) {
    if (typeof deps.launchCliTerminal === "function") {
      return deps.launchCliTerminal({ provider, binPath, distro, displayCommand, operation, args });
    }
    const label = distro !== null ? `${provider.name} (WSL: ${distro})` : provider.name;
    const action = operation === "update" ? "Update" : "Sign in to";
    const title = operation === "update" ? "Update" : "Sign in";
    const completion = operation === "update" ? "Update finished. Click Refresh in DeepSeek Harness to check the CLI version." : "Sign-in finished. You can return to DeepSeek Harness.";
    const loginDir = join16(tmpdir3(), "dsh-cli-bridge", "login");
    mkdirSync5(loginDir, { recursive: true });
    sweepOldLoginScripts(loginDir);
    const stamp = `${provider.id}-${Date.now()}-${randomBytes3(3).toString("hex")}`;
    if (process.platform === "win32") {
      const scriptPath2 = join16(loginDir, `login-${stamp}.ps1`);
      const psArgs = args.map(psSingleQuote).join(", ");
      const invokeLines = distro !== null ? [
        `$env:WSL_UTF8 = '1'`,
        `$linuxCmd = ${psSingleQuote(buildLinuxLoginShellCommand(binPath, args))}`,
        `& wsl.exe -d ${psSingleQuote(distro)} -e sh -c $linuxCmd`
      ] : [
        `$bin = ${psSingleQuote(binPath)}`,
        `$argsList = @(${psArgs})`,
        "& $bin @argsList"
      ];
      const psScript = [
        "[Console]::InputEncoding = [System.Text.Encoding]::UTF8",
        "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8",
        "Remove-Item Env:CI -ErrorAction SilentlyContinue",
        `$Host.UI.RawUI.WindowTitle = ${psSingleQuote(`${title} \xB7 ${label}`)}`,
        "try {",
        '  Write-Host ""',
        `  Write-Host ${psSingleQuote(`DeepSeek Harness \xB7 CLI Bridge`)} -ForegroundColor Cyan`,
        `  Write-Host ${psSingleQuote(`${action} ${label}`)} -ForegroundColor White`,
        `  Write-Host ${psSingleQuote(`Command: ${displayCommand}`)} -ForegroundColor DarkGray`,
        ...operation === "sign-in" ? ["  Write-Host 'Complete sign-in below. DeepSeek Harness will detect it automatically.' -ForegroundColor DarkGray"] : [],
        '  Write-Host ""',
        ...invokeLines.map((line) => `  ${line}`),
        "  $exitCode = $LASTEXITCODE",
        '  Write-Host ""',
        "  if ($null -eq $exitCode -or $exitCode -eq 0) {",
        `    Write-Host ${psSingleQuote(completion)} -ForegroundColor Green`,
        "    Start-Sleep -Seconds 2",
        "  } else {",
        `    Write-Host "${title} command exited with code $exitCode. Review the output above, then press Enter to close." -ForegroundColor Yellow`,
        '    Read-Host "Press Enter to close" | Out-Null',
        "  }",
        "} finally {",
        "  Remove-Item -LiteralPath $MyInvocation.MyCommand.Path -Force -ErrorAction SilentlyContinue",
        "}"
      ].join("\r\n");
      writeFileSync6(scriptPath2, `\uFEFF${psScript}`, "utf8");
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
        rmSync3(scriptPath2, { force: true });
      } catch {
      }
      return { status: "failed", error: conciseError(launch.err, "Failed to open PowerShell terminal.") };
    }
    if (process.platform === "linux" && CURRENT_WSL_DISTRO !== null) {
      const winPs = "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe";
      const exactDistro = process.env.DSH_WORKBENCH_WSL_DISTRO?.trim() || process.env.WSL_DISTRO_NAME?.trim() || null;
      if (isFile(winPs) && exactDistro !== null) {
        const linuxCmd = buildLinuxLoginShellCommand(binPath, args);
        const psInner = [
          "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8",
          `$Host.UI.RawUI.WindowTitle = ${psSingleQuote(`${title} \xB7 ${label}`)}`,
          `$env:WSL_UTF8 = '1'`,
          `& wsl.exe -d ${psSingleQuote(exactDistro)} -e sh -c ${psSingleQuote(linuxCmd)}`,
          'if ($LASTEXITCODE -ne 0) { Read-Host "Press Enter to close" | Out-Null }'
        ].join("; ");
        const encoded = Buffer.from(psInner, "utf16le").toString("base64");
        const launchCmd = `Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoLogo -NoProfile -EncodedCommand ${encoded}' -WindowStyle Normal`;
        const launch = await services.detection.runCapture(winPs, ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", launchCmd], 1e4, provider);
        if (launch.ok) return { status: "launched", terminal: "powershell" };
      }
    }
    const scriptPath = join16(loginDir, `login-${stamp}.sh`);
    const shCmd = [shSingleQuote(binPath), ...args.map(shSingleQuote)].join(" ");
    const binDir = dirname5(binPath);
    const shScript = [
      "#!/usr/bin/env sh",
      `trap 'rm -f "$0"' EXIT`,
      "unset CI",
      `export PATH=${shSingleQuote(binDir)}:"$PATH"`,
      'printf "\\nDeepSeek Harness \xB7 CLI Bridge\\n"',
      `printf "%s\\n" ${shSingleQuote(`${action} ${label}`)}`,
      `printf "Command: %s\\n\\n" ${shSingleQuote(displayCommand)}`,
      shCmd,
      "_code=$?",
      'printf "\\n"',
      'if [ "$_code" -eq 0 ]; then',
      `  printf '%s\\n' ${shSingleQuote(completion)}`,
      "  sleep 2",
      "else",
      `  printf "${title} exited with code %s. Press Enter to close...\\n" "$_code"`,
      "  read -r _dummy",
      "fi"
    ].join("\n");
    writeFileSync6(scriptPath, shScript, "utf8");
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
        rmSync3(scriptPath, { force: true });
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
      rmSync3(scriptPath, { force: true });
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
    let result;
    inFlightActions.set(provider.id, "login");
    try {
      let detected = quickDetect(provider);
      if (detected.binPath === null) {
        await services.detection.refreshSystemPath();
        detected = quickDetect(provider);
      }
      const command = displayLoginCommand(provider, null);
      if (detected.binPath === null) {
        result = { action: "login", status: "not-installed", command };
      } else {
        const launch = await launchCliTerminal({
          provider,
          binPath: detected.binPath,
          distro: null,
          displayCommand: command
        });
        result = {
          action: "login",
          status: launch.status,
          command,
          terminal: launch.terminal ?? null,
          error: launch.error ?? null
        };
      }
    } finally {
      inFlightActions.delete(provider.id);
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot()
    };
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
    let result;
    inFlightActions.set(lockKey, "login");
    try {
      let cached = wslProbeCache.get(distro);
      if (cached === void 0) cached = await probeWslDistro(distro);
      const info = cached?.providers?.[provider.id];
      const command = displayLoginCommand(provider, distro, info?.binPath ?? null);
      if (!info?.binPath || info.broken) {
        result = { action: "login", status: "not-installed", command };
      } else {
        const launch = await launchCliTerminal({
          provider,
          binPath: info.binPath,
          distro,
          displayCommand: command
        });
        result = {
          action: "login",
          status: launch.status,
          command,
          terminal: launch.terminal ?? null,
          error: launch.error ?? null
        };
      }
    } finally {
      inFlightActions.delete(lockKey);
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot()
    };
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
    let result;
    inFlightActions.set(lockKey, "install");
    try {
      const cmd = provider.installUnix ?? provider.install;
      if (!cmd) {
        result = { action: "install", status: "failed", error: `No Linux install command configured for ${provider.name}.` };
      } else {
        const run = await runWslCapture(["-d", distro, "--", "bash", "-s"], INSTALL_TIMEOUT_MS, `${WSL_CLEAN_PATH_SH}
${cmd}`);
        const combined = cleanOutput(`${run.out}
${run.err}`);
        if (!run.ok) {
          result = { action: "install", status: "failed", error: conciseError(combined, `Failed to install ${provider.name} in ${distro}.`) };
        } else {
          const refreshed = await probeWslDistro(distro);
          const info = refreshed?.providers?.[provider.id];
          result = {
            action: "install",
            status: info?.binPath ? "installed" : "installed-restart-needed",
            afterVersion: info?.version ?? null,
            loginHint: displayLoginCommand(provider, distro, info?.binPath ?? null)
          };
        }
      }
    } finally {
      inFlightActions.delete(lockKey);
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot()
    };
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
    let result;
    inFlightActions.set(lockKey, "update");
    try {
      const before = (await probeWslDistro(distro))?.providers?.[provider.id];
      if (!before?.binPath) {
        result = { action: "update", status: "not-installed", beforeVersion: null, afterVersion: null };
      } else {
        const usesDesktop = !provider.customUpdateUnix && isCodexDesktopWslExecutable(provider, before.binPath);
        const runLinuxScript = (script, timeout = INSTALL_TIMEOUT_MS) => runWslCapture(["-d", distro, "--", "bash", "-s"], timeout, script);
        const busyRetryOptions = {
          ...typeof deps.updateBusyRetryMs === "number" ? { waitMs: deps.updateBusyRetryMs } : {},
          ...typeof deps.updateBusyMaxWaitMs === "number" ? { maxWaitMs: deps.updateBusyMaxWaitMs } : {},
          ...typeof deps.sleep === "function" ? { sleep: deps.sleep } : {},
          ...typeof deps.now === "function" ? { now: deps.now } : {}
        };
        let run;
        let syncedDesktopRuntime = false;
        if (usesDesktop) {
          run = await services.detection.updateCodexStore(provider);
          if (run.ok) {
            if (!run.upToDate && probeCache.has(provider.id)) {
              await services.detection.refreshSystemPath();
              await services.detection.refreshProvider(provider);
            }
            const localVersion = probeCache.get(provider.id)?.version ?? null;
            const wslSemver = extractSemver(before.version);
            const localSemver = extractSemver(localVersion);
            const behindDesktop = localSemver !== null && (wslSemver === null || compareSemver(wslSemver, localSemver) < 0);
            if (behindDesktop) {
              const syncFn = typeof deps.syncCodexDesktopRuntime === "function" ? deps.syncCodexDesktopRuntime : syncCodexDesktopRuntime;
              run = await syncFn({
                version: localSemver,
                runLinux: runLinuxScript,
                fromWindowsPath: true,
                ...typeof deps.fetch === "function" ? { fetchImpl: deps.fetch } : {}
              });
              syncedDesktopRuntime = true;
            }
          }
        } else {
          const retried = await runUpdateWithBusyRetry(async () => {
            let attempt = await runLinuxScript(linuxUpdateScript(provider, before.binPath, { wsl: true }));
            const fallback = provider.updateUnix ?? provider.installUnix;
            if (!provider.customUpdateUnix && provider.npmPackage === void 0 && fallback != null && !attempt.ok && UNKNOWN_UPDATE_CMD_RE.test(`${attempt.out}
${attempt.err}`)) {
              attempt = await runLinuxScript(`${WSL_CLEAN_PATH_SH}
${fallback}`);
            }
            return attempt;
          }, busyRetryOptions);
          run = retried.run;
        }
        const combined = cleanOutput(`${run.out}
${run.err}`);
        if (!provider.customUpdateUnix && provider.id === "claude" && needsClaudeAptAuthentication(run)) {
          const launch = await launchCliTerminal({
            provider,
            binPath: "/bin/sh",
            distro,
            displayCommand: CLAUDE_APT_UPDATE_COMMAND,
            operation: "update",
            args: ["-c", CLAUDE_APT_UPDATE_COMMAND]
          });
          result = launch.status === "launched" ? { action: "update", status: "update-terminal-opened", beforeVersion: before.version } : { action: "update", status: "failed", beforeVersion: before.version, error: conciseError(combined, `Failed to launch ${provider.name} update in ${distro}.`) };
        } else if (!run.ok && isUpdateAlreadyInProgress(run)) {
          const after = (await probeWslDistro(distro))?.providers?.[provider.id];
          const afterVersion = after?.version ?? null;
          if (before.version !== null && afterVersion !== null && before.version !== afterVersion) {
            result = { action: "update", status: "updated", beforeVersion: before.version, afterVersion, latestVersion: null };
          } else {
            result = { action: "update", status: "update-in-progress", beforeVersion: before.version, afterVersion: afterVersion ?? before.version };
          }
        } else if (!run.ok) {
          result = { action: "update", status: "failed", beforeVersion: before.version, error: conciseError(combined, `Failed to update ${provider.name} in ${distro}.`) };
        } else {
          const after = (await probeWslDistro(distro))?.providers?.[provider.id];
          const afterVersion = after?.version ?? null;
          let status = classifyUpdateOutcome({ beforeVersion: before.version, afterVersion, output: combined });
          if (usesDesktop && !syncedDesktopRuntime && status === "up-to-date") {
            const localVersion = probeCache.get(provider.id)?.version ?? null;
            const wslSemver = extractSemver(afterVersion);
            const localSemver = extractSemver(localVersion);
            const behindDesktop = wslSemver !== null && localSemver !== null && compareSemver(wslSemver, localSemver) < 0;
            if (!run.upToDate || behindDesktop) status = "updated-restart-needed";
          }
          result = { action: "update", status, beforeVersion: before.version, afterVersion, latestVersion: null };
        }
      }
    } finally {
      inFlightActions.delete(lockKey);
    }
    return {
      httpStatus: 200,
      ok: true,
      result,
      state: services.controller.fullStateSnapshot()
    };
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
function apply(ctx, config) {
  const rt = createRuntimeContext(ctx, config);
  rt.services.activity = createActivityStore();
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
  ctx.effect(() => {
    void detection.refreshVersions().catch(() => {
    });
    if (process.platform === "win32") {
      void (async () => {
        const distros = await wslEnv.refreshWslDistros();
        const targets = distros.filter((item) => item.running || rt.state.wslConnected?.[item.name] !== void 0);
        await Promise.all(targets.map((item) => wslEnv.probeWslDistro(item.name).catch(() => {
        })));
        controller.announceModels();
        skills.invalidateSkillCatalog();
      })().catch(() => {
      });
    }
    return () => {
      rt.sessionStore.clear();
      rt.services.activity.clear();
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
  createSessionContinuityStore,
  describeShellCommand,
  describeToolStep,
  describeAcpToolCall,
  describeFileChanges
};
export {
  __internals,
  apply,
  inject
};
