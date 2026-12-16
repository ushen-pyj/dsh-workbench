// Auto-generated from plugins/remote-ssh/src/client/ — run `pnpm build` after editing src/.
window.__ModuleLoader__.load({
  id: "@dsh-workbench/remote-ssh",
  factory(require) {
    const module = { exports: {} };
    const exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// plugins/remote-ssh/src/client/index.js
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);

// shared/client/react.js
var React = require("react");
var ReactDOM = null;
try {
  ReactDOM = require("react-dom");
} catch {
  ReactDOM = null;
}
var h = React.createElement;

// shared/client/remote-registry.js
var REGISTRY_KEY = "__DSH_WORKBENCH_REMOTE_REGISTRY__";
function getRegistry() {
  let reg = globalThis[REGISTRY_KEY];
  if (reg == null || typeof reg !== "object" || typeof reg.providers?.get !== "function") {
    reg = {
      providers: /* @__PURE__ */ new Map(),
      listeners: /* @__PURE__ */ new Set()
    };
    globalThis[REGISTRY_KEY] = reg;
  }
  return reg;
}
function notify() {
  const reg = getRegistry();
  for (const fn of [...reg.listeners]) {
    try {
      fn();
    } catch {
    }
  }
}
function registerRemoteProvider(provider) {
  if (provider == null || typeof provider.id !== "string" || provider.id === "") {
    return () => {
    };
  }
  const reg = getRegistry();
  reg.providers.set(provider.id, provider);
  notify();
  return () => {
    if (reg.providers.get(provider.id) === provider) {
      reg.providers.delete(provider.id);
      notify();
    }
  };
}
function listRemoteProviders() {
  const reg = getRegistry();
  return [...reg.providers.values()].sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
}
function subscribeRemoteProviders(listener) {
  const reg = getRegistry();
  reg.listeners.add(listener);
  return () => {
    reg.listeners.delete(listener);
  };
}
function useRemoteProviders() {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    let providerUnsubs = [];
    const resubProviders = () => {
      for (const fn of providerUnsubs) {
        try {
          fn();
        } catch {
        }
      }
      providerUnsubs = listRemoteProviders().map((p) => typeof p.subscribe === "function" ? p.subscribe(bump) : null).filter((fn) => typeof fn === "function");
    };
    resubProviders();
    const unsubReg = subscribeRemoteProviders(() => {
      resubProviders();
      bump();
    });
    return () => {
      unsubReg();
      for (const fn of providerUnsubs) {
        try {
          fn();
        } catch {
        }
      }
    };
  }, []);
  return listRemoteProviders();
}

// shared/client/transport.js
function createNonceTransport({
  routePath,
  headerName,
  bootGlobal,
  strictOk = false,
  onBody = null
}) {
  const bootInfo2 = (() => {
    const raw = globalThis[bootGlobal];
    return raw !== null && typeof raw === "object" ? raw : {};
  })();
  let requestNonce = typeof bootInfo2.nonce === "string" ? bootInfo2.nonce : null;
  function resolveEndpointUrl() {
    if (typeof routePath === "string" && routePath.startsWith("/") && typeof document !== "undefined" && typeof document?.baseURI === "string" && document.baseURI !== "") {
      try {
        return new URL(routePath.replace(/^\/+/, ""), document.baseURI).href;
      } catch {
      }
    }
    return routePath;
  }
  async function send(method, payload, nonce) {
    const headers = { [headerName]: nonce ?? "", accept: "application/json" };
    if (method === "POST") headers["content-type"] = "application/json";
    return fetch(resolveEndpointUrl(), {
      method,
      headers,
      credentials: "same-origin",
      cache: "no-store",
      body: method === "POST" ? JSON.stringify(payload ?? {}) : void 0
    });
  }
  async function request(method, payload) {
    let response = await send(method, payload, requestNonce);
    if (response.status === 403 && method === "POST") {
      const probe = await send("GET", void 0, requestNonce);
      const probeBody = await probe.json().catch(() => null);
      if (typeof probeBody?.nonce === "string") {
        requestNonce = probeBody.nonce;
        response = await send(method, payload, requestNonce);
      }
    }
    if (strictOk && response.status === 403) {
      const error = new Error("forbidden");
      error.code = "forbidden";
      throw error;
    }
    const body = await response.json().catch(() => null);
    if (typeof body?.nonce === "string") requestNonce = body.nonce;
    const failed = strictOk ? body === null || body.ok !== true : !response.ok || body === null || body.ok === false;
    if (failed) {
      const error = new Error(body?.error ?? `HTTP ${response.status}`);
      if (strictOk) error.code = "refused";
      throw error;
    }
    if (typeof onBody === "function") onBody(body);
    return body;
  }
  return { bootInfo: bootInfo2, send, request };
}

// plugins/remote-ssh/src/client/protocol.js
var EMBED_STYLE_TAG_ID = "dsh-workbench-remote-ssh-embed";
var MSG_SOURCE_CONTROLLER = "dsh-workbench-ssh-controller";
var MSG_SOURCE_GUEST = "dsh-workbench-ssh-guest";
function isLoopbackOrigin(origin) {
  if (typeof origin !== "string") return false;
  return /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(origin);
}
function isTrustedEmbedOrigin(origin) {
  if (typeof origin !== "string") return false;
  return isLoopbackOrigin(origin) || origin === "dsh-app://app";
}
function workspaceKey(hostId, path) {
  const norm = String(path ?? "").trim().replace(/\\/g, "/").replace(/\/+$/, "") || "/";
  return `${hostId}::${norm}`;
}
function buildEmbedUrl(baseUrl, {
  workspaceId,
  path,
  sessionId,
  theme,
  parentOrigin,
  parentHostname
} = {}) {
  const hashParams = new URLSearchParams();
  hashParams.set("sshb_embed", "1");
  if (typeof parentOrigin === "string" && parentOrigin !== "" && parentOrigin !== "null") {
    hashParams.set("sshb_parent_origin", parentOrigin);
  }
  if (typeof workspaceId === "string" && workspaceId !== "") hashParams.set("sshb_workspace", workspaceId);
  if (typeof path === "string" && path !== "") hashParams.set("sshb_path", path);
  if (typeof sessionId === "string" && sessionId !== "") hashParams.set("sshb_session", sessionId);
  if (typeof theme === "string" && theme !== "") hashParams.set("sshb_theme", theme);
  const hash = hashParams.toString();
  if (typeof baseUrl === "string" && baseUrl.startsWith("/")) {
    const cleanBase = baseUrl.split("#", 1)[0];
    return `${cleanBase}#${hash}`;
  }
  try {
    const url = new URL(baseUrl);
    if (parentHostname === "localhost" && url.hostname === "127.0.0.1") {
      url.hostname = "localhost";
    }
    url.hash = hash;
    return url.toString();
  } catch {
    return `${baseUrl}#${hash}`;
  }
}

// plugins/remote-ssh/src/client/api.js
var ROUTE_PATH = "/plugin/dsh-workbench/remote-ssh";
var PANEL_ID = "dsh-workbench-remote-ssh";
var STYLE_TAG_ID = "dsh-workbench-remote-ssh-icons";
var PRESET_COLORS = [
  "#0EA5E9",
  "#6366F1",
  "#14B8A6",
  "#8B5CF6",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#06B6D4"
];
var transport = createNonceTransport({
  routePath: ROUTE_PATH,
  headerName: "x-dsh-workbench-remote-ssh",
  bootGlobal: "__DSH_WORKBENCH_REMOTE_SSH__",
  strictOk: false
});
var bootInfo = transport.bootInfo;
var api = transport.request;
var storeListeners = /* @__PURE__ */ new Set();
var sharedState = {
  loaded: false,
  error: null,
  data: null,
  selectedHost: null,
  activeTarget: null,
  // { hostId, workspaceId, path, sessionId }
  guestLiveByHost: {},
  // hostId -> { phase, activeWorkspaceId, activeSessionId, hasRunningSessions, workspaces }
  connectingByHost: {},
  // hostId -> 'starting' | 'deploying'
  connectErrorByHost: {},
  // hostId -> string
  warmingFrameByHost: {},
  // hostId -> true while pre-mounted keep-alive iframe finishes initial load
  readyFrameKeyByHost: {},
  // hostId -> `${hostId}:${port}:${tick}` once iframe posts ready/state-sync or fallback fires
  mountedHosts: [],
  expandedWorkspaces: {},
  // workspaceKey -> boolean
  frameTickByHost: {},
  // hostId -> number (manual reload only)
  sshPanelActive: false
};
function getSharedState() {
  return sharedState;
}
function notifyStore() {
  for (const listener of storeListeners) {
    try {
      listener();
    } catch {
    }
  }
}
function setSharedState(patch) {
  sharedState = typeof patch === "function" ? { ...sharedState, ...patch(sharedState) } : { ...sharedState, ...patch };
  notifyStore();
}
function useSharedState() {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const listener = () => setTick((n) => n + 1);
    storeListeners.add(listener);
    return () => {
      storeListeners.delete(listener);
    };
  }, []);
  return sharedState;
}
var frameCommandHandler = null;
function registerFrameCommandHandler(fn) {
  frameCommandHandler = fn;
  return () => {
    if (frameCommandHandler === fn) frameCommandHandler = null;
  };
}
function sendFrameCommand(hostId, command) {
  if (typeof frameCommandHandler === "function") {
    frameCommandHandler(hostId, command);
  }
}
function ensureHostMounted(hostId) {
  if (typeof hostId !== "string" || hostId === "") return;
  if (sharedState.mountedHosts.includes(hostId)) return;
  setSharedState((prev) => prev.mountedHosts.includes(hostId) ? {} : { mountedHosts: [...prev.mountedHosts, hostId] });
}
function bumpFrameTick(hostId) {
  if (typeof hostId !== "string" || hostId === "") return;
  setSharedState((prev) => ({
    frameTickByHost: {
      ...prev.frameTickByHost,
      [hostId]: (prev.frameTickByHost[hostId] ?? 0) + 1
    }
  }));
}
function setHostConnecting(hostId, phase) {
  if (typeof hostId !== "string" || hostId === "") return;
  setSharedState((prev) => {
    const nextConnecting = { ...prev.connectingByHost };
    const nextErrors = { ...prev.connectErrorByHost };
    if (phase === "starting" || phase === "deploying") {
      nextConnecting[hostId] = phase;
      delete nextErrors[hostId];
    } else {
      delete nextConnecting[hostId];
    }
    return {
      connectingByHost: nextConnecting,
      connectErrorByHost: nextErrors
    };
  });
}
function setHostConnectError(hostId, error) {
  if (typeof hostId !== "string" || hostId === "") return;
  setSharedState((prev) => {
    const nextErrors = { ...prev.connectErrorByHost };
    if (error) nextErrors[hostId] = String(error);
    else delete nextErrors[hostId];
    return { connectErrorByHost: nextErrors };
  });
}
function effectiveHostStatus(hostInfo, connectingPhase = null) {
  const raw = hostInfo?.hostState?.status ?? "stopped";
  if (raw === "running" || raw === "deploying" || raw === "starting") return raw;
  if (connectingPhase === "deploying" || connectingPhase === "starting") return connectingPhase;
  return raw;
}
function expectedFrameKey(store, hostInfo, hostId) {
  if (!hostId || hostInfo?.hostState?.status !== "running" || !Number.isInteger(hostInfo?.hostState?.port)) {
    return null;
  }
  const tick = store?.frameTickByHost?.[hostId] ?? 0;
  return `${hostId}:${hostInfo.hostState.port}:${tick}`;
}
function isHostConnecting(store, hostInfo, hostId) {
  if (!hostId) return false;
  const status = effectiveHostStatus(hostInfo, store?.connectingByHost?.[hostId]);
  if (status === "starting" || status === "deploying") return true;
  if (status === "running" && store?.warmingFrameByHost?.[hostId] === true) {
    const key = expectedFrameKey(store, hostInfo, hostId);
    if (key !== null && store?.readyFrameKeyByHost?.[hostId] !== key) return true;
  }
  return false;
}
function markHostFrameReady(hostId, frameKey) {
  if (typeof hostId !== "string" || hostId === "" || typeof frameKey !== "string" || frameKey === "") return;
  setSharedState((prev) => {
    const alreadyReady = prev.readyFrameKeyByHost?.[hostId] === frameKey;
    const wasWarming = prev.warmingFrameByHost?.[hostId] === true;
    if (alreadyReady && !wasWarming) return {};
    const nextReady = { ...prev.readyFrameKeyByHost, [hostId]: frameKey };
    const nextWarming = { ...prev.warmingFrameByHost };
    delete nextWarming[hostId];
    return {
      readyFrameKeyByHost: nextReady,
      warmingFrameByHost: nextWarming
    };
  });
}
function clearStoppedHostFrameState(runningHostSet) {
  setSharedState((prev) => {
    let changed = false;
    const nextReady = {};
    for (const [hostId, key] of Object.entries(prev.readyFrameKeyByHost ?? {})) {
      if (runningHostSet.has(hostId)) nextReady[hostId] = key;
      else changed = true;
    }
    const nextWarming = {};
    for (const [hostId, flag] of Object.entries(prev.warmingFrameByHost ?? {})) {
      if (runningHostSet.has(hostId)) nextWarming[hostId] = flag;
      else changed = true;
    }
    return changed ? { readyFrameKeyByHost: nextReady, warmingFrameByHost: nextWarming } : {};
  });
}
function hostsWithWorkspaces(data) {
  const hosts = Array.isArray(data?.hosts) ? data.hosts : [];
  const hostById = new Map(hosts.map((h2) => [h2.id, h2]));
  const hiddenSet = new Set((data?.settings?.hiddenHosts ?? []).map((n) => String(n).toLowerCase()));
  const out = [];
  for (const [hostId, list] of Object.entries(data?.sshWorkspaces ?? {})) {
    if (!Array.isArray(list) || list.length === 0) continue;
    const info = hostById.get(hostId);
    if (info?.source === "ssh-config" && hiddenSet.has(hostId.toLowerCase())) continue;
    if (info?.hidden) continue;
    if (hosts.length > 0 && info === void 0) continue;
    out.push(hostId);
  }
  return out;
}
async function refreshState({ deep = false, onBeforeCommit = null } = {}) {
  try {
    const body = deep ? await api("POST", { action: "refresh", deep: true }) : await api("GET");
    const data = body.state ?? null;
    const visible = (data?.hosts ?? []).filter((h2) => !h2.hidden);
    let selected = sharedState.selectedHost;
    if (!selected || !visible.some((h2) => h2.id === selected)) {
      selected = data?.settings?.lastHost && visible.some((h2) => h2.id === data.settings.lastHost) ? data.settings.lastHost : visible[0]?.id ?? null;
    }
    const extra = typeof onBeforeCommit === "function" ? onBeforeCommit(data, sharedState) ?? {} : {};
    setSharedState({ ...extra, loaded: true, error: null, data, selectedHost: selected });
    return data;
  } catch (error) {
    setSharedState({ loaded: true, error: error instanceof Error ? error.message : String(error) });
    return null;
  }
}
function workspacesForHost(store, hostId) {
  const live = store.guestLiveByHost?.[hostId];
  if (live !== void 0 && Array.isArray(live.workspaces)) {
    return live.workspaces;
  }
  const cached = store.data?.sshWorkspaces?.[hostId];
  return Array.isArray(cached) ? cached : [];
}

// plugins/remote-ssh/src/client/features/icon-styler.js
function fallbackColorForHost(hostId) {
  const n = String(hostId ?? "").toLowerCase();
  const palette = ["#0EA5E9", "#6366F1", "#14B8A6", "#8B5CF6", "#F59E0B", "#EC4899", "#10B981", "#06B6D4"];
  let hash = 0;
  for (let i = 0; i < n.length; i += 1) hash = (hash << 5) - hash + n.charCodeAt(i) | 0;
  return palette[Math.abs(hash) % palette.length];
}
function colorForHost(data, hostId) {
  const settings = data?.settings;
  if (settings?.iconColorMode === "unified" && typeof settings.iconColor === "string") {
    return settings.iconColor;
  }
  const listed = (data?.hosts ?? []).find((h2) => h2.id.toLowerCase() === String(hostId).toLowerCase());
  if (typeof listed?.color === "string") return listed.color;
  const custom = settings?.hostColors?.[hostId];
  if (typeof custom === "string" && custom !== "") return custom;
  if (data?.mode === "guest" && typeof settings?.iconColor === "string") return settings.iconColor;
  return fallbackColorForHost(hostId);
}
function escapeCssAttr(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
function escapeCssContent(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
function installWorkspaceIconStyler(context) {
  let styleEl = document.getElementById(STYLE_TAG_ID);
  if (styleEl === null) {
    styleEl = document.createElement("style");
    styleEl.id = STYLE_TAG_ID;
    document.head.appendChild(styleEl);
  }
  const rebuildStyles = () => {
    const data = getSharedState().data;
    const isGuest = data?.mode === "guest" || bootInfo.mode === "guest";
    if (!isGuest) {
      styleEl.textContent = "";
      return;
    }
    const guestHost = data?.guestHost ?? bootInfo.guestHost ?? "SSH";
    const guestLabel = data?.guestHostLabel ?? bootInfo.guestHostLabel ?? guestHost;
    const showBadge = data?.settings?.showHostBadge !== false;
    const items = context?.workspaces?.list?.getSnapshot?.()?.items ?? [];
    const color = colorForHost(data, guestHost);
    const rules = [];
    for (const ws of items) {
      const rowKey = escapeCssAttr(`workspace:${ws.workspaceId}`);
      rules.push(
        `div[data-row-key="${rowKey}"] > span:first-child { color: color-mix(in srgb, ${color} 82%, var(--dsw-alias-label-secondary)) !important; }`,
        `div[data-row-key="${rowKey}"] > span:first-child[class*="folderActive"] { color: ${color} !important; }`
      );
      if (showBadge) {
        rules.push(
          `div[data-row-key="${rowKey}"] [class*="title"]::after { content: "${escapeCssContent(guestLabel)}"; margin-left: 6px; padding: 0 5px; border-radius: 999px; font-size: 10.5px; font-weight: 500; line-height: 15px; display: inline-flex; align-items: center; vertical-align: 1px; color: ${color}; background: color-mix(in srgb, ${color} 14%, transparent); border: 1px solid color-mix(in srgb, ${color} 32%, transparent); }`
        );
      }
    }
    styleEl.textContent = rules.join("\n");
  };
  const unsubWorkspaces = context?.workspaces?.list?.subscribe?.(rebuildStyles);
  storeListeners.add(rebuildStyles);
  rebuildStyles();
  return () => {
    storeListeners.delete(rebuildStyles);
    if (typeof unsubWorkspaces === "function") unsubWorkspaces();
    if (styleEl.parentNode !== null) styleEl.parentNode.removeChild(styleEl);
  };
}

// plugins/remote-ssh/src/client/styles/remote-ssh.css
var remote_ssh_default = '.sshb-page { display: flex; flex-direction: column; gap: 16px; max-width: 820px; }\n.sshb-head { display: flex; flex-direction: column; gap: 6px; }\n.sshb-title { margin: 0; font-size: 16px; font-weight: 500; color: var(--dsw-alias-label-primary); }\n.sshb-desc { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }\n.sshb-section { display: flex; flex-direction: column; gap: 10px; }\n.sshb-section-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }\n.sshb-section-title { font-size: 13.5px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.sshb-card {\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n  border-radius: 12px;\n  padding: 12px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.sshb-card[data-running="true"] {\n  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 42%, var(--dsw-alias-border-l2));\n}\n.sshb-card-head { display: flex; align-items: flex-start; gap: 8px; }\n.sshb-card-head[data-expandable="true"] { cursor: pointer; }\n.sshb-card-head .sshb-row { flex: 1; min-width: 0; }\n.sshb-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; }\n.sshb-expand-btn {\n  flex: none; display: inline-flex; align-items: center; justify-content: center;\n  width: 24px; height: 24px; margin-top: -1px; padding: 0; border: none; border-radius: 6px;\n  background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer;\n  user-select: none; transition: background .12s ease, color .12s ease;\n}\n@media (hover: hover) {\n  .sshb-card-head[data-expandable="true"]:hover .sshb-expand-btn,\n  .sshb-expand-btn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n}\n.sshb-expand-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }\n.sshb-expand-caret { width: 12px; height: 12px; transition: transform .15s ease; }\n.sshb-card-body {\n  display: flex; flex-direction: column; gap: 8px;\n  padding-top: 8px; border-top: 1px solid var(--dsw-alias-border-l1);\n}\n.sshb-row-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }\n.sshb-row-right { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.sshb-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-idle-primary); }\n.sshb-dot[data-state="running"] { background: var(--dsw-alias-state-success-primary); }\n.sshb-dot[data-state="starting"], .sshb-dot[data-state="deploying"] { background: var(--dsw-alias-state-warn-primary); }\n.sshb-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }\n.sshb-host-name { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.sshb-host-addr {\n  font-size: 12px; color: var(--dsw-alias-label-tertiary);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n}\n.sshb-pill {\n  display: inline-flex; align-items: center; gap: 4px;\n  font-size: 11px; line-height: 16px; padding: 1px 8px; border-radius: 999px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  color: var(--dsw-alias-label-secondary);\n  background: var(--dsw-alias-bg-layer-2);\n}\n.sshb-pill[data-tone="ok"] {\n  color: var(--dsw-alias-state-success-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l2));\n}\n.sshb-pill[data-tone="warn"] {\n  color: var(--dsw-alias-state-warn-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2));\n}\n.sshb-pill[data-tone="err"] {\n  color: var(--dsw-alias-state-error-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2));\n}\n.sshb-meta-grid {\n  display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 6px 12px;\n  padding: 8px 10px; border-radius: 8px;\n  background: var(--dsw-alias-bg-layer-2);\n  border: 1px solid var(--dsw-alias-border-l1);\n  font-size: 12px;\n}\n.sshb-meta-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }\n.sshb-meta-k { font-size: 11px; color: var(--dsw-alias-label-tertiary); }\n.sshb-meta-v { color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; overflow-wrap: anywhere; }\n.sshb-form-grid {\n  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px;\n}\n@media (max-width: 560px) {\n  .sshb-form-grid { grid-template-columns: 1fr; }\n}\n.sshb-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }\n.sshb-field-full { grid-column: 1 / -1; }\n.sshb-field-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }\n.sshb-btn {\n  font: inherit; font-size: 12.5px; line-height: 1;\n  padding: 6px 11px; border-radius: 8px; cursor: pointer;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  display: inline-flex; align-items: center; gap: 6px;\n}\n@media (hover: hover) { .sshb-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); } }\n.sshb-btn:disabled { opacity: .55; cursor: default; }\n.sshb-btn[data-primary="true"] {\n  background: var(--dsw-alias-brand-primary);\n  border-color: var(--dsw-alias-brand-primary);\n  color: var(--dsw-alias-bg-base);\n}\n.sshb-btn[data-danger="true"] {\n  color: var(--dsw-alias-state-error-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));\n}\n.sshb-logs {\n  max-height: 220px; overflow: auto; margin: 0; padding: 8px 10px; border-radius: 8px;\n  background: #0d1117; color: #c9d1d9;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px; line-height: 1.45; white-space: pre-wrap; word-break: break-word;\n}\n.sshb-swatches { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.sshb-swatch {\n  width: 22px; height: 22px; border-radius: 999px; border: 2px solid transparent; cursor: pointer; padding: 0;\n}\n.sshb-swatch[data-active="true"] {\n  border-color: var(--dsw-alias-label-primary);\n  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1) inset;\n}\n.sshb-color-input {\n  width: 26px; height: 24px; padding: 0; border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 6px; background: transparent; cursor: pointer;\n}\n.sshb-check {\n  display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--dsw-alias-label-primary); cursor: pointer;\n}\n.sshb-input {\n  font: inherit; font-size: 13px; padding: 6px 10px; border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  outline: none; width: 100%; box-sizing: border-box;\n}\n.sshb-input:focus { border-color: var(--dsw-alias-brand-primary); }\n.sshb-seg {\n  display: inline-flex; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; overflow: hidden;\n  background: var(--dsw-alias-bg-layer-2);\n}\n.sshb-seg-btn {\n  font: inherit; font-size: 12.5px; padding: 5px 12px; border: none; background: transparent;\n  color: var(--dsw-alias-label-secondary); cursor: pointer;\n}\n.sshb-seg-btn[data-active="true"] {\n  background: var(--dsw-alias-brand-primary);\n  color: var(--dsw-alias-bg-base);\n}\n.sshb-error {\n  font-size: 12.5px; color: var(--dsw-alias-state-error-primary);\n  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));\n  background: var(--dsw-alias-bg-layer-1); border-radius: 10px; padding: 10px 12px;\n  white-space: pre-wrap; word-break: break-word;\n}\n\n/* Directory Flow Modal */\n.sshb-backdrop {\n  position: fixed; inset: 0; z-index: 1200;\n  background: rgba(0, 0, 0, 0.48);\n  display: flex; align-items: center; justify-content: center; padding: 16px;\n}\n.sshb-modal {\n  width: min(680px, 100%); max-height: min(620px, calc(100dvh - 32px));\n  background: var(--dsw-alias-bg-layer-1);\n  border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 14px;\n  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);\n  display: flex; flex-direction: column; overflow: hidden;\n  color: var(--dsw-alias-label-primary);\n}\n.sshb-modal-head {\n  display: flex; align-items: center; justify-content: space-between; gap: 12px;\n  padding: 14px 18px; border-bottom: 1px solid var(--dsw-alias-border-l2); flex-wrap: wrap;\n}\n.sshb-modal-title { font-size: 15px; font-weight: 600; margin: 0; }\n.sshb-modal-body {\n  padding: 14px 18px; display: flex; flex-direction: column; gap: 12px;\n  flex: 1 1 auto; min-height: 0; overflow: auto;\n}\n.sshb-modal-foot {\n  padding: 12px 18px; border-top: 1px solid var(--dsw-alias-border-l2);\n  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;\n}\n.sshb-host-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.sshb-host-chip {\n  display: inline-flex; align-items: center; gap: 6px;\n  font: inherit; font-size: 12.5px; padding: 5px 10px; border-radius: 999px; cursor: pointer;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n}\n.sshb-host-chip[data-active="true"] {\n  border-color: var(--sshb-accent, var(--dsw-alias-brand-primary));\n  background: color-mix(in srgb, var(--sshb-accent, var(--dsw-alias-brand-primary)) 15%, var(--dsw-alias-bg-layer-2));\n}\n.sshb-path-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.sshb-path-input { flex: 1 1 220px; min-width: 140px; width: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.sshb-dir-list {\n  flex: 1 1 200px; min-height: 170px; max-height: 260px; overflow: auto;\n  border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px;\n  background: var(--dsw-alias-bg-layer-2); padding: 4px;\n  display: flex; flex-direction: column; gap: 2px;\n}\n.sshb-dir-item {\n  display: flex; align-items: center; gap: 8px; width: 100%; text-align: left;\n  font: inherit; font-size: 13px; padding: 6px 10px; border-radius: 7px; border: none;\n  background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer;\n}\n@media (hover: hover) { .sshb-dir-item:hover { background: var(--dsw-alias-interactive-bg-hover); } }\n.sshb-dir-empty { padding: 24px 12px; text-align: center; font-size: 13px; color: var(--dsw-alias-label-secondary); }\n.sshb-hint-mono {\n  font-size: 11.5px; color: var(--dsw-alias-label-secondary);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  overflow-wrap: anywhere;\n}\n.sshb-box {\n  padding: 24px 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 12px;\n  background: var(--dsw-alias-bg-layer-2);\n  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px;\n}\n\n/* Remote SSH Embedded Workbench Panel & Frameless Keep-Alive Stage */\n.sshb-wb {\n  display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0;\n  background: var(--dsw-alias-bg-base);\n}\n.sshb-stage {\n  flex: 1 1 auto; width: 100%; height: 100%; min-height: 0;\n  display: flex; flex-direction: column; position: relative;\n  background: var(--dsw-alias-bg-base);\n}\n.sshb-frame-pool {\n  position: absolute; inset: 0; pointer-events: none !important; overflow: hidden;\n}\n.sshb-frame-slot {\n  position: absolute; display: flex; background: var(--dsw-alias-bg-base);\n  transition: opacity .18s ease;\n}\n.sshb-wb-frame {\n  width: 100%; height: 100%; border: none; flex: 1 1 auto; background: var(--dsw-alias-bg-base);\n}\n.sshb-wb-empty {\n  flex: 1 1 auto; display: flex; flex-direction: column; align-items: center; justify-content: center;\n  padding: 28px; gap: 14px; text-align: center; max-width: 580px; margin: 0 auto;\n}\n@keyframes sshb-spin {\n  from { transform: rotate(0deg); }\n  to { transform: rotate(360deg); }\n}\n.sshb-loader-badge {\n  position: relative; display: inline-flex; align-items: center; justify-content: center;\n  flex: none; color: var(--dsw-alias-label-primary);\n}\n.sshb-loader-ring {\n  position: absolute; inset: 0; width: 100%; height: 100%;\n  animation: sshb-spin 1s linear infinite;\n}\n.sshb-loader-track { stroke: var(--dsw-alias-border-l2); }\n.sshb-loader-arc { stroke: var(--dsw-alias-brand-primary); }\n.sshb-loader-icon {\n  position: relative; display: inline-flex; align-items: center; justify-content: center;\n  color: var(--dsw-alias-label-primary);\n}\n.sshb-spinner {\n  flex: none; display: inline-block; animation: sshb-spin 0.85s linear infinite;\n}\n.sshb-spinner-track { stroke: currentColor; opacity: 0.22; }\n.sshb-spinner-arc { stroke: currentColor; }\n.sshb-loading-status {\n  display: inline-flex; align-items: center; justify-content: center;\n  gap: 8px; font-size: 13.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary);\n}\n.sshb-sb-busy { flex: none; display: inline-flex; align-items: center; justify-content: center; }\n.sshb-sb-spinner {\n  flex: none; display: inline-block;\n  color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-brand-primary));\n  animation: sshb-spin 0.85s linear infinite;\n}\n@media (prefers-reduced-motion: reduce) {\n  .sshb-loader-ring, .sshb-spinner, .sshb-sb-spinner { animation-duration: 2.4s; }\n}\n\n/* Unified Left-Sidebar SSH Workspaces Section */\n.sshb-sb-portal-host:empty { display: none; }\n.sshb-sb-portal-host {\n  margin-top: 8px; padding-top: 6px;\n  border-top: 0.5px solid var(--dsw-alias-border-l2);\n}\n.sshb-sb-section { display: flex; flex-direction: column; gap: 2px; padding: 0 6px 8px; }\n.sshb-sb-head {\n  display: flex; align-items: center; justify-content: space-between; gap: 6px;\n  padding: 4px 6px; color: var(--dsw-alias-label-tertiary);\n  font-size: 11.5px; font-weight: 500; user-select: none;\n}\n.sshb-sb-head-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }\n.sshb-sb-head-status {\n  flex: none; display: inline-flex; align-items: center; gap: 4px;\n  font-size: 11px; font-weight: 500;\n  color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-brand-primary));\n}\n.sshb-sb-list { display: flex; flex-direction: column; gap: 2px; }\n.sshb-sb-ws-group { display: flex; flex-direction: column; gap: 1px; }\n.sshb-sb-ws-row {\n  display: flex; align-items: center; gap: 5px;\n  padding: 5px 6px; border-radius: 8px; cursor: pointer;\n  color: var(--dsw-alias-label-primary);\n  font-size: 13px; line-height: 1.35;\n  transition: background .12s ease; user-select: none;\n}\n@media (hover: hover) {\n  .sshb-sb-ws-row:not([data-busy="true"]):hover { background: var(--dsw-alias-interactive-bg-hover); }\n  .sshb-sb-ws-row:not([data-busy="true"]):hover .sshb-sb-actions { opacity: 1; }\n}\n.sshb-sb-ws-row[data-busy="true"], .sshb-sb-ws-row[data-busy="true"] * { cursor: not-allowed; }\n.sshb-sb-ws-row[data-busy="true"] > :not(.sshb-sb-busy) { opacity: 0.62; }\n.sshb-sb-ws-row[data-active="true"] {\n  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));\n  font-weight: 500;\n}\n.sshb-sb-caret-btn {\n  flex: none; display: inline-flex; align-items: center; justify-content: center;\n  width: 16px; height: 16px; padding: 0; border: none; border-radius: 4px;\n  background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer;\n}\n.sshb-sb-caret-btn:disabled { cursor: not-allowed; }\n.sshb-sb-caret { width: 10px; height: 10px; transition: transform .14s ease; }\n.sshb-sb-folder { flex: none; display: inline-flex; align-items: center; justify-content: center; }\n.sshb-sb-title {\n  flex: 1 1 auto; min-width: 0;\n  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;\n}\n.sshb-sb-badge {\n  flex: none; padding: 0 5px; border-radius: 999px; border: 1px solid transparent;\n  font-size: 10px; font-weight: 500; line-height: 15px;\n  max-width: 88px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;\n}\n.sshb-sb-live-dot {\n  flex: none; width: 6px; height: 6px; border-radius: 50%;\n  background: var(--dsw-alias-state-success-primary);\n}\n.sshb-sb-error-dot {\n  flex: none; width: 6px; height: 6px; border-radius: 50%;\n  background: var(--dsw-alias-state-error-primary);\n}\n.sshb-sb-pulse {\n  flex: none; width: 7px; height: 7px; border-radius: 50%;\n  background: var(--dsw-alias-state-success-primary);\n  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-success-primary) 28%, transparent);\n}\n.sshb-sb-actions {\n  flex: none; display: inline-flex; align-items: center; gap: 2px;\n  opacity: 0; transition: opacity .12s ease;\n}\n.sshb-sb-icon-btn {\n  display: inline-flex; align-items: center; justify-content: center;\n  width: 20px; height: 20px; padding: 0; border: none; border-radius: 5px;\n  background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer;\n}\n@media (hover: hover) {\n  .sshb-sb-icon-btn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n}\n.sshb-sb-icon-btn:disabled { opacity: 0.45; cursor: default; }\n.sshb-sb-sessions { display: flex; flex-direction: column; gap: 1px; padding-left: 22px; }\n.sshb-sb-sess-row {\n  display: flex; align-items: center; gap: 6px; width: 100%; text-align: left; font: inherit;\n  padding: 4px 8px; border: none; border-radius: 7px;\n  background: transparent; color: var(--dsw-alias-label-secondary);\n  font-size: 12.5px; line-height: 1.35; cursor: pointer;\n  transition: background .12s ease, color .12s ease;\n}\n@media (hover: hover) {\n  .sshb-sb-sess-row:not(:disabled):not([data-busy="true"]):hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n    color: var(--dsw-alias-label-primary);\n  }\n}\n.sshb-sb-sess-row[data-busy="true"], .sshb-sb-sess-row:disabled { opacity: 0.52; cursor: not-allowed; }\n.sshb-sb-sess-row[data-active="true"] {\n  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));\n  color: var(--dsw-alias-label-primary); font-weight: 500;\n}\n.sshb-sb-sess-title {\n  flex: 1 1 auto; min-width: 0;\n  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;\n}\n\n/* Hero New-Session Workspace Picker Popover */\n.sshb-hero-menu {\n  position: fixed; z-index: 1100; min-width: 224px; max-width: 340px; padding: 5px;\n  border-radius: 12px; border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.14), 0 2px 8px rgba(0, 0, 0, 0.06);\n  color: var(--dsw-alias-label-primary);\n  display: flex; flex-direction: column;\n}\n.sshb-hero-menu-list { display: flex; flex-direction: column; gap: 1px; overflow-y: auto; }\n.sshb-hero-menu-section {\n  padding: 4px 10px 2px; font-size: 11px; font-weight: 500;\n  color: var(--dsw-alias-label-tertiary); user-select: none;\n}\n.sshb-hero-menu-divider {\n  height: 1px; margin: 4px 4px;\n  background: var(--dsw-alias-border-l1, var(--dsw-alias-border-l2));\n}\n.sshb-hero-menu-item {\n  display: flex; align-items: center; gap: 8px; width: 100%;\n  padding: 7px 10px; border: none; border-radius: 8px;\n  background: transparent; color: var(--dsw-alias-label-primary);\n  font: inherit; font-size: 13.5px; line-height: 1.35; text-align: left;\n  cursor: pointer; transition: background .1s ease;\n}\n@media (hover: hover) {\n  .sshb-hero-menu-item:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }\n}\n.sshb-hero-menu-item:disabled { opacity: 0.5; cursor: default; }\n.sshb-hero-menu-item[data-busy="true"] { cursor: not-allowed; }\n.sshb-hero-menu-icon {\n  flex: none; display: inline-flex; align-items: center; justify-content: center;\n  color: var(--dsw-alias-label-secondary);\n}\n.sshb-hero-menu-label {\n  flex: 1 1 auto; min-width: 0; display: inline-flex; align-items: baseline; gap: 6px;\n}\n.sshb-hero-menu-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.sshb-hero-menu-suffix { flex: none; font-size: 12px; color: var(--dsw-alias-label-tertiary); }\n.sshb-menu-check { flex: none; color: var(--dsw-alias-label-primary); }\n';

// plugins/remote-ssh/src/client/components/icons.js
function SshIcon({ size }) {
  const edge = Number.isFinite(size) && size > 0 ? size : 16;
  return h("svg", {
    viewBox: "0 0 16 16",
    width: edge,
    height: edge,
    "aria-hidden": true,
    focusable: "false",
    style: { display: "block" }
  }, [
    h("rect", {
      key: "top",
      x: 1.8,
      y: 2,
      width: 12.4,
      height: 4.6,
      rx: 1.4,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.35
    }),
    h("circle", { key: "d1", cx: 4.2, cy: 4.3, r: 0.75, fill: "currentColor" }),
    h("path", {
      key: "l1",
      d: "M7 4.3 H11.8",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.25,
      strokeLinecap: "round"
    }),
    h("rect", {
      key: "bot",
      x: 1.8,
      y: 8.6,
      width: 12.4,
      height: 5.4,
      rx: 1.4,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.35
    }),
    h("path", {
      key: "pr",
      d: "M4.2 10.4 L5.9 11.3 L4.2 12.2 M7.2 12.2 H10.8",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.25,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })
  ]);
}
function FolderSvg({ color, size = 15 }) {
  return h("svg", {
    viewBox: "0 0 16 16",
    width: size,
    height: size,
    "aria-hidden": true,
    style: { flex: "none", color: color ?? "currentColor" }
  }, [
    h("path", {
      key: "p",
      d: "M1.8 4.2A1.4 1.4 0 0 1 3.2 2.8h3.1c.4 0 .78.18 1.04.48l.72.84c.14.16.34.26.56.26h4.18A1.4 1.4 0 0 1 14.2 5.78v6.02a1.4 1.4 0 0 1-1.4 1.4H3.2a1.4 1.4 0 0 1-1.4-1.4V4.2Z",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.35,
      strokeLinejoin: "round"
    })
  ]);
}
function SpinnerSvg({ size = 14, className = "sshb-spinner" }) {
  return h("svg", {
    className,
    viewBox: "0 0 16 16",
    width: size,
    height: size,
    fill: "none",
    "aria-hidden": true
  }, [
    h("circle", {
      key: "t",
      className: "sshb-spinner-track",
      cx: 8,
      cy: 8,
      r: 6,
      strokeWidth: 1.8
    }),
    h("path", {
      key: "a",
      className: "sshb-spinner-arc",
      d: "M8 2a6 6 0 0 1 6 6",
      strokeWidth: 1.8,
      strokeLinecap: "round"
    })
  ]);
}
function SshLoader({ size = 56, iconSize = 24 }) {
  return h("div", {
    className: "sshb-loader-badge",
    style: { width: `${size}px`, height: `${size}px` },
    role: "status",
    "aria-hidden": true
  }, [
    h("svg", {
      key: "ring",
      className: "sshb-loader-ring",
      viewBox: "0 0 48 48",
      width: size,
      height: size,
      fill: "none"
    }, [
      h("circle", {
        key: "track",
        className: "sshb-loader-track",
        cx: 24,
        cy: 24,
        r: 21,
        strokeWidth: 2.2
      }),
      h("circle", {
        key: "arc",
        className: "sshb-loader-arc",
        cx: 24,
        cy: 24,
        r: 21,
        strokeWidth: 2.4,
        strokeLinecap: "round",
        strokeDasharray: "42 96"
      })
    ]),
    h("span", { key: "ic", className: "sshb-loader-icon" }, [
      h(SshIcon, { key: "w", size: iconSize })
    ])
  ]);
}

// plugins/remote-ssh/src/client/components/directory-flow.js
function SshDirectoryTab({ open, busy, onCancel, openSshWorkspace, t }) {
  const store = useSharedState();
  const data = store.data;
  const settings = data?.settings ?? {};
  const visibleHosts = (data?.hosts ?? []).filter((item) => !item.hidden);
  const [loadingHosts, setLoadingHosts] = React.useState(false);
  const [hostId, setHostId] = React.useState(null);
  const [pathInput, setPathInput] = React.useState("~");
  const [curPath, setCurPath] = React.useState("~");
  const [parentPath, setParentPath] = React.useState(null);
  const [homePath, setHomePath] = React.useState("~");
  const [entries, setEntries] = React.useState([]);
  const [showHidden, setShowHidden] = React.useState(false);
  const [loadingDir, setLoadingDir] = React.useState(false);
  const [dirError, setDirError] = React.useState(null);
  const [creatingFolder, setCreatingFolder] = React.useState(false);
  const [newFolderName, setNewFolderName] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [probing, setProbing] = React.useState(false);
  const [deploying, setDeploying] = React.useState(false);
  const [addingHost, setAddingHost] = React.useState(false);
  const [quickTarget, setQuickTarget] = React.useState("");
  const [quickAlias, setQuickAlias] = React.useState("");
  const loadDirectory = React.useCallback(async (targetHostId, targetPath, hidden) => {
    if (!targetHostId) return;
    setLoadingDir(true);
    setDirError(null);
    try {
      const res = await api("POST", {
        action: "list-dir",
        hostId: targetHostId,
        path: targetPath || "~",
        showHidden: hidden
      });
      if (res.ok === false) {
        setDirError(res.error || "Directory not accessible");
        setEntries([]);
      } else {
        setCurPath(res.path);
        setPathInput(res.path);
        setParentPath(res.parent ?? null);
        setHomePath(res.home ?? "~");
        setEntries(Array.isArray(res.entries) ? res.entries : []);
      }
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error));
      setEntries([]);
    } finally {
      setLoadingDir(false);
    }
  }, []);
  const probeHost = React.useCallback(async (targetHostId) => {
    if (!targetHostId) return null;
    setProbing(true);
    try {
      const body = await api("POST", { action: "inspect", hostId: targetHostId });
      if (body.state) setSharedState({ data: body.state });
      if (body.probe?.ok === false && body.probe?.error) {
        setDirError(body.probe.error);
      }
      return body.probe ?? null;
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error));
      return null;
    } finally {
      setProbing(false);
    }
  }, []);
  React.useEffect(() => {
    if (!open) return void 0;
    let alive = true;
    setSubmitting(false);
    setCreatingFolder(false);
    setNewFolderName("");
    setAddingHost(false);
    setDirError(null);
    setLoadingHosts(true);
    void (async () => {
      const fresh = await refreshState();
      if (!alive) return;
      setLoadingHosts(false);
      const freshSettings = fresh?.settings ?? settings;
      const list = (fresh?.hosts ?? []).filter((item) => !item.hidden);
      const chosen = freshSettings.lastHost && list.some((item) => item.id === freshSettings.lastHost) ? freshSettings.lastHost : list[0]?.id ?? null;
      setHostId(chosen);
      if (chosen !== null) {
        const listed = list.find((item) => item.id === chosen);
        const probed = listed?.probe ?? await probeHost(chosen);
        if (!alive) return;
        if (probed?.dshReady === true) {
          const startPath = freshSettings.lastPathByHost?.[chosen] || listed?.defaultPath || "~";
          await loadDirectory(chosen, startPath, false);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [open]);
  const selectedInfo = visibleHosts.find((item) => item.id === hostId) ?? null;
  const selectedLabel = selectedInfo?.label || hostId || "SSH";
  const selectedProbe = selectedInfo?.probe ?? null;
  const hostReady = selectedProbe?.dshReady === true;
  const checkingHost = probing && selectedProbe === null;
  const handleSelectHost = (id) => {
    setHostId(id);
    setCreatingFolder(false);
    setAddingHost(false);
    setDirError(null);
    const listed = visibleHosts.find((item) => item.id === id);
    const saved = settings.lastPathByHost?.[id] || listed?.defaultPath || "~";
    void (async () => {
      const probed = listed?.probe ?? await probeHost(id);
      if (probed?.dshReady === true) await loadDirectory(id, saved, showHidden);
    })();
  };
  const handleQuickAddHost = async () => {
    const raw = quickTarget.trim();
    if (!raw) return;
    setDirError(null);
    try {
      const body = await api("POST", {
        action: "add-host",
        host: {
          quickTarget: raw,
          ...quickAlias.trim() !== "" ? { id: quickAlias.trim(), label: quickAlias.trim() } : {}
        }
      });
      if (body.state) setSharedState({ data: body.state });
      const createdId = body.host?.id;
      setAddingHost(false);
      setQuickTarget("");
      setQuickAlias("");
      if (createdId) {
        setHostId(createdId);
        const probed = await probeHost(createdId);
        if (probed?.dshReady === true) {
          await loadDirectory(createdId, "~", showHidden);
        }
      }
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error));
    }
  };
  const handleDeployHost = async () => {
    if (!hostId || deploying) return;
    setDeploying(true);
    setDirError(null);
    try {
      const body = await api("POST", { action: "start-host", hostId });
      if (body.state) setSharedState({ data: body.state });
      if (body.ok === false && body.error) {
        setDirError(body.error);
        return;
      }
      const installed = body.state?.hosts?.find((item) => item.id === hostId)?.probe;
      if (installed?.dshReady !== true) return;
      const startPath = settings.lastPathByHost?.[hostId] || "~";
      await loadDirectory(hostId, startPath, showHidden);
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error));
    } finally {
      setDeploying(false);
    }
  };
  const handleCreateFolder = async () => {
    const clean = newFolderName.trim();
    if (!clean || !hostId) return;
    try {
      const created = await api("POST", { action: "mkdir", hostId, parentPath: curPath, name: clean });
      setCreatingFolder(false);
      setNewFolderName("");
      await loadDirectory(hostId, created.path, showHidden);
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error));
    }
  };
  const handleAddSsh = async () => {
    if (!hostId || submitting || busy) return;
    if (!hostReady) {
      setDirError(t("sshNotReadyTitle", { host: selectedLabel }));
      return;
    }
    setSubmitting(true);
    setDirError(null);
    try {
      const targetPath = pathInput.trim() || curPath || "~";
      const res = await api("POST", {
        action: "add-ssh-workspace",
        hostId,
        linuxPath: targetPath
      });
      if (res.state) setSharedState({ data: res.state });
      if (!res.ok) {
        setSubmitting(false);
        setDirError(res.error || "Failed to add Remote SSH workspace.");
        return;
      }
      setSubmitting(false);
      onCancel();
      if (typeof openSshWorkspace === "function") {
        openSshWorkspace(hostId, {
          workspaceId: res.workspace?.workspaceId ?? null,
          path: res.workspace?.path ?? targetPath
        });
      }
    } catch (error) {
      setSubmitting(false);
      setDirError(error instanceof Error ? error.message : String(error));
    }
  };
  const selectedColor = hostId ? colorForHost(data, hostId) : "#0EA5E9";
  const quickAddForm = addingHost ? h("div", { key: "qadd", className: "sshb-card", style: { gap: "8px" } }, [
    h("div", { key: "t", className: "sshb-section-title" }, t("addHostTitle")),
    h("div", { key: "r1", className: "sshb-path-bar" }, [
      h("input", {
        key: "qt",
        type: "text",
        className: "sshb-input sshb-path-input",
        autoFocus: true,
        value: quickTarget,
        placeholder: t("quickParsePlaceholder"),
        onChange: (e) => setQuickTarget(e.target.value),
        onKeyDown: (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void handleQuickAddHost();
          }
        }
      }),
      h("input", {
        key: "qa",
        type: "text",
        className: "sshb-input",
        style: { width: "140px" },
        value: quickAlias,
        placeholder: t("fieldAliasPlaceholder"),
        onChange: (e) => setQuickAlias(e.target.value)
      })
    ]),
    h("div", { key: "r2", className: "sshb-row-right" }, [
      h("button", { key: "ok", type: "button", className: "sshb-btn", "data-primary": "true", disabled: !quickTarget.trim(), onClick: () => void handleQuickAddHost() }, t("btnSaveHost")),
      h("button", { key: "c", type: "button", className: "sshb-btn", onClick: () => setAddingHost(false) }, t("btnCancel"))
    ])
  ]) : null;
  const probeMeta = selectedProbe ? h("div", { key: "meta", className: "sshb-meta-grid", style: { width: "100%", textAlign: "left" } }, [
    h("div", { key: "n", className: "sshb-meta-item" }, [
      h("span", { key: "k", className: "sshb-meta-k" }, t("envNode")),
      h("span", { key: "v", className: "sshb-meta-v" }, selectedProbe.nodeVersion || t("envMissing"))
    ]),
    h("div", { key: "d", className: "sshb-meta-item" }, [
      h("span", { key: "k", className: "sshb-meta-k" }, t("envDsh")),
      h("span", { key: "v", className: "sshb-meta-v" }, selectedProbe.dshReady ? selectedProbe.dshVersion || t("envInstalled") : t("envMissing"))
    ]),
    h("div", { key: "c", className: "sshb-meta-item" }, [
      h("span", { key: "k", className: "sshb-meta-k" }, t("envCliBridge")),
      h("span", { key: "v", className: "sshb-meta-v" }, selectedProbe.hasCliBridge ? t("envInstalled") : t("envMissing"))
    ]),
    h("div", { key: "cl", className: "sshb-meta-item" }, [
      h("span", { key: "k", className: "sshb-meta-k" }, t("envClis")),
      h("span", { key: "v", className: "sshb-meta-v" }, selectedProbe.clis?.length ? selectedProbe.clis.map((c) => c.id).join(", ") : t("envNone"))
    ])
  ]) : null;
  const bodyContent = loadingHosts && visibleHosts.length === 0 ? [h("div", { className: "sshb-dir-empty", key: "loading" }, t("readingHost"))] : visibleHosts.length === 0 ? [
    dirError ? h("div", { key: "err", className: "sshb-error" }, dirError) : null,
    quickAddForm ?? h("div", { className: "sshb-box", key: "empty" }, [
      h(SshIcon, { key: "ic", size: 28 }),
      h("div", { key: "d", className: "sshb-desc" }, t("hostsEmpty")),
      h("button", {
        key: "add",
        type: "button",
        className: "sshb-btn",
        "data-primary": "true",
        onClick: () => setAddingHost(true)
      }, t("btnAddHost"))
    ])
  ] : [
    h("div", { className: "sshb-host-bar", key: "hbar" }, [
      ...visibleHosts.map((item) => {
        const accent = colorForHost(data, item.id);
        const active = item.id === hostId;
        const ready = item.probe?.dshReady === true;
        const running = item.hostState?.status === "running";
        const pill = running ? t("sshHostRunningPill") : ready ? t("sshHostDeployedPill") : t("sshHostMissingPill");
        return h("button", {
          key: item.id,
          type: "button",
          className: "sshb-host-chip",
          "data-active": String(active),
          style: { "--sshb-accent": accent },
          onClick: () => handleSelectHost(item.id)
        }, [
          h("span", { key: "c", className: "sshb-dot", "data-state": running ? "running" : ready ? "idle" : "error" }),
          h("span", { key: "n" }, item.label || item.id),
          h("span", {
            key: "p",
            className: "sshb-pill",
            "data-tone": running ? "ok" : ready ? "warn" : void 0,
            style: { padding: "0 5px", fontSize: "10px" }
          }, pill)
        ]);
      }),
      h("button", {
        key: "add-host-btn",
        type: "button",
        className: "sshb-btn",
        style: { padding: "4px 9px", fontSize: "12px" },
        onClick: () => setAddingHost((v) => !v)
      }, t("btnAddHost"))
    ]),
    quickAddForm,
    dirError ? h("div", { key: "err", className: "sshb-error" }, dirError) : null,
    checkingHost ? h("div", { className: "sshb-dir-empty", key: "checking" }, t("sshChecking")) : !hostReady ? h("div", { className: "sshb-box", key: "setup" }, [
      h(SshIcon, { key: "ic", size: 30 }),
      h("div", { key: "st", style: { fontSize: "14px", fontWeight: 600 } }, t("sshNotReadyTitle", { host: selectedLabel })),
      h("div", { key: "sd", className: "sshb-desc" }, t("sshNotReadyDesc", { host: selectedLabel })),
      probeMeta,
      deploying ? h("div", { key: "dh", className: "sshb-desc" }, t("sshDeployingHint", { host: selectedLabel })) : h("div", { key: "acts", className: "sshb-row-right" }, [
        h("button", {
          key: "dep",
          type: "button",
          className: "sshb-btn",
          "data-primary": "true",
          disabled: !hostId || deploying,
          onClick: () => void handleDeployHost()
        }, t("sshDeployBtn")),
        h("button", {
          key: "recheck",
          type: "button",
          className: "sshb-btn",
          disabled: !hostId || probing,
          onClick: () => void probeHost(hostId)
        }, t("btnInspect"))
      ]),
      h("div", { key: "hint", className: "sshb-desc", style: { fontSize: "12px" } }, t("sshNotReadyHint")),
      h("div", { key: "more", className: "sshb-desc", style: { fontSize: "12px" } }, t("sshUnavailableHint"))
    ]) : [
      h("form", {
        key: "pbar",
        className: "sshb-path-bar",
        onSubmit: (e) => {
          e.preventDefault();
          if (hostId) void loadDirectory(hostId, pathInput, showHidden);
        }
      }, [
        h("button", {
          key: "home",
          type: "button",
          className: "sshb-btn",
          onClick: () => hostId && void loadDirectory(hostId, homePath || "~", showHidden)
        }, "~"),
        h("button", {
          key: "root",
          type: "button",
          className: "sshb-btn",
          onClick: () => hostId && void loadDirectory(hostId, "/", showHidden)
        }, "/"),
        h("button", {
          key: "up",
          type: "button",
          className: "sshb-btn",
          disabled: parentPath === null,
          onClick: () => hostId && parentPath && void loadDirectory(hostId, parentPath, showHidden)
        }, t("sshUp")),
        h("input", {
          key: "inp",
          type: "text",
          className: "sshb-input sshb-path-input",
          value: pathInput,
          placeholder: t("sshPathPlaceholder"),
          onChange: (e) => setPathInput(e.target.value)
        }),
        h("button", { key: "go", type: "submit", className: "sshb-btn" }, t("sshGo")),
        h("button", {
          key: "mk",
          type: "button",
          className: "sshb-btn",
          onClick: () => setCreatingFolder((v) => !v)
        }, `+ ${t("sshNewFolder")}`)
      ]),
      creatingFolder ? h("div", { key: "mkrow", className: "sshb-path-bar" }, [
        h("input", {
          key: "mki",
          type: "text",
          className: "sshb-input sshb-path-input",
          autoFocus: true,
          value: newFolderName,
          placeholder: t("sshFolderNamePlaceholder"),
          onChange: (e) => setNewFolderName(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleCreateFolder();
            }
          }
        }),
        h("button", { key: "mkok", type: "button", className: "sshb-btn", "data-primary": "true", onClick: () => void handleCreateFolder() }, t("sshCreate")),
        h("button", { key: "mkc", type: "button", className: "sshb-btn", onClick: () => setCreatingFolder(false) }, t("sshCancel"))
      ]) : null,
      h("div", { key: "list", className: "sshb-dir-list" }, loadingDir ? h("div", { className: "sshb-dir-empty" }, t("sshLoadingDir")) : entries.length === 0 ? h("div", { className: "sshb-dir-empty" }, t("sshEmptyDir")) : entries.map((entry) => h("button", {
        key: entry.path,
        type: "button",
        className: "sshb-dir-item",
        onClick: () => hostId && void loadDirectory(hostId, entry.path, showHidden)
      }, [
        h(FolderSvg, { key: "ic", color: selectedColor }),
        h("span", { key: "nm", style: { flex: "1 1 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, entry.name),
        entry.isSymlink ? h("span", { key: "sl", className: "sshb-pill" }, "\u2192") : null
      ]))),
      h("div", { key: "opts", className: "sshb-row" }, [
        h("label", { key: "hid", className: "sshb-check", style: { fontSize: "12px" } }, [
          h("input", {
            key: "cb",
            type: "checkbox",
            checked: showHidden,
            onChange: (e) => {
              const next = e.target.checked;
              setShowHidden(next);
              if (hostId) void loadDirectory(hostId, curPath, next);
            }
          }),
          h("span", { key: "lb" }, t("sshShowHidden"))
        ]),
        h("span", { key: "native-hint", className: "sshb-hint-mono" }, t("sshNativeRunHint", { host: selectedLabel, path: pathInput || curPath }))
      ])
    ]
  ];
  return h(React.Fragment, null, [
    h("style", { key: "css" }, remote_ssh_default),
    h("div", { className: "sshb-modal-body", key: "body-ssh" }, bodyContent),
    h("div", { className: "sshb-modal-foot", key: "foot-ssh" }, [
      h("button", {
        key: "cancel",
        type: "button",
        className: "sshb-btn",
        disabled: busy || submitting,
        onClick: () => onCancel()
      }, t("sshCancel")),
      h("button", {
        key: "confirm",
        type: "button",
        className: "sshb-btn",
        "data-primary": "true",
        disabled: !hostId || !hostReady || busy || submitting || loadingDir || deploying,
        onClick: () => void handleAddSsh()
      }, submitting ? t("sshAdding") : t("sshAddBtn"))
    ])
  ]);
}
function SshDirectoryFlow({
  open,
  busy,
  onPicked,
  onCancel,
  onError,
  nativePick,
  openSshWorkspace,
  t
}) {
  const store = useSharedState();
  const settings = store.data?.settings ?? {};
  const providers = useRemoteProviders();
  const extraProviders = providers.filter((p) => p.id !== "ssh" && typeof p.DirectoryTab === "function");
  const [tab, setTab] = React.useState("ssh");
  const [pickingNative, setPickingNative] = React.useState(false);
  React.useEffect(() => {
    if (!open) return void 0;
    setPickingNative(false);
    const nextTab = settings.defaultPickerTab === "local" ? "local" : settings.defaultPickerTab === "ssh" ? "ssh" : settings.lastPickerTab === "local" ? "local" : "ssh";
    setTab(nextTab);
    return void 0;
  }, [open]);
  React.useEffect(() => {
    if (!open) return void 0;
    const onKey = (event) => {
      if (event.key === "Escape" && !busy && !pickingNative) {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, pickingNative, onCancel]);
  if (!open) return null;
  const handlePickLocal = async () => {
    if (pickingNative || busy) return;
    setPickingNative(true);
    try {
      void api("POST", { action: "settings", patch: { lastPickerTab: "local" } }).catch(() => {
      });
      const picked = await nativePick();
      setPickingNative(false);
      if (picked === null || picked === void 0) onCancel();
      else onPicked(picked);
    } catch (error) {
      setPickingNative(false);
      onError(error instanceof Error ? error.message : String(error));
    }
  };
  const activeExtra = extraProviders.find((p) => p.id === tab) ?? null;
  const modal = h("div", {
    className: "sshb-backdrop",
    onClick: (e) => {
      if (e.target === e.currentTarget && !busy && !pickingNative) onCancel();
    }
  }, [
    h("style", { key: "style" }, remote_ssh_default),
    h("div", { className: "sshb-modal", key: "modal", role: "dialog", "aria-modal": true }, [
      h("div", { className: "sshb-modal-head", key: "head" }, [
        h("h2", { className: "sshb-modal-title", key: "t" }, t("addTitle")),
        h("div", { className: "sshb-seg", key: "seg" }, [
          h("button", {
            key: "local",
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String(tab === "local"),
            onClick: () => setTab("local")
          }, t("modeLocal")),
          ...extraProviders.map((prov) => h("button", {
            key: prov.id,
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String(tab === prov.id),
            onClick: () => setTab(prov.id)
          }, prov.getTabLabel?.() ?? prov.id)),
          h("button", {
            key: "ssh",
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String(tab === "ssh"),
            onClick: () => setTab("ssh")
          }, t("modeSsh"))
        ])
      ]),
      tab === "local" ? [
        h("div", { className: "sshb-modal-body", key: "body-local" }, [
          h("div", { className: "sshb-box", key: "box" }, [
            h(FolderSvg, { key: "ic", size: 28 }),
            h("div", { key: "wt", style: { fontSize: "14px", fontWeight: 600 } }, t("localPromptTitle")),
            h("div", { key: "wd", className: "sshb-desc" }, t("localPromptDesc")),
            h("button", {
              key: "pick",
              type: "button",
              className: "sshb-btn",
              "data-primary": "true",
              disabled: pickingNative || busy,
              onClick: () => void handlePickLocal()
            }, pickingNative ? t("localPicking") : t("localPickBtn"))
          ])
        ]),
        h("div", { className: "sshb-modal-foot", key: "foot-local" }, [
          h("button", {
            key: "cancel",
            type: "button",
            className: "sshb-btn",
            disabled: busy,
            onClick: () => onCancel()
          }, t("sshCancel"))
        ])
      ] : activeExtra !== null ? h(activeExtra.DirectoryTab, { key: `prov-${activeExtra.id}`, open, busy, onCancel }) : h(SshDirectoryTab, { key: "ssh-tab", open, busy, onCancel, openSshWorkspace, t })
    ])
  ]);
  return ReactDOM.createPortal(modal, document.body);
}

// plugins/remote-ssh/src/client/components/frame-pool.js
function getService(context, name) {
  if (context == null) return void 0;
  if (typeof context.get === "function") {
    const svc = context.get(name);
    if (svc !== void 0) return svc;
  }
  return context[name];
}
function currentThemePreference(context) {
  try {
    return getService(context, "theme")?.getTheme?.()?.preference ?? null;
  } catch {
    return null;
  }
}
function SshFramePool({ context }) {
  const store = useSharedState();
  const poolRef = React.useRef(null);
  const iframesRef = React.useRef(/* @__PURE__ */ new Map());
  const readyRef = React.useRef(/* @__PURE__ */ new Set());
  const pendingCmdRef = React.useRef(/* @__PURE__ */ new Map());
  const persistTimersRef = React.useRef(/* @__PURE__ */ new Map());
  const initialUrlByKeyRef = React.useRef(/* @__PURE__ */ new Map());
  const activeFrameKeyByHostRef = React.useRef(/* @__PURE__ */ new Map());
  const loadFallbackTimersRef = React.useRef(/* @__PURE__ */ new Map());
  const mountSafetyTimersRef = React.useRef(/* @__PURE__ */ new Map());
  const [stageRect, setStageRect] = React.useState(null);
  const markFrameReady = React.useCallback((hostId, frameKeyOverride = null) => {
    const key = frameKeyOverride ?? activeFrameKeyByHostRef.current.get(hostId);
    if (!key) return;
    const fallback = loadFallbackTimersRef.current.get(key);
    if (fallback !== void 0) {
      clearTimeout(fallback);
      loadFallbackTimersRef.current.delete(key);
    }
    const safety = mountSafetyTimersRef.current.get(key);
    if (safety !== void 0) {
      clearTimeout(safety);
      mountSafetyTimersRef.current.delete(key);
    }
    markHostFrameReady(hostId, key);
  }, []);
  React.useEffect(() => {
    const panelInfo = context?.layout?.panelInfo;
    const syncPanel = () => {
      const active = panelInfo?.getSnapshot?.()?.activePanelId === PANEL_ID;
      if (getSharedState().sshPanelActive !== active) {
        setSharedState({ sshPanelActive: active });
      }
    };
    syncPanel();
    const unsub = panelInfo?.subscribe?.(syncPanel);
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, [context]);
  const postToHost = React.useCallback((hostId, command) => {
    const iframe = iframesRef.current.get(hostId);
    if (iframe == null || iframe.contentWindow == null || !readyRef.current.has(hostId)) {
      if (command.type !== "set-theme") {
        pendingCmdRef.current.set(hostId, command);
      }
      return false;
    }
    try {
      const targetOrigin = new URL(iframe.src, window?.location?.href).origin;
      iframe.contentWindow.postMessage({ source: MSG_SOURCE_CONTROLLER, ...command }, targetOrigin);
      return true;
    } catch {
      return false;
    }
  }, []);
  React.useEffect(() => registerFrameCommandHandler(postToHost), [postToHost]);
  React.useEffect(() => {
    if (typeof context?.on !== "function") return void 0;
    const off = context.on("theme/change", (snapshot) => {
      const pref = snapshot?.preference;
      if (typeof pref !== "string" || pref === "") return;
      for (const hostId of iframesRef.current.keys()) {
        postToHost(hostId, { type: "set-theme", preference: pref });
      }
    });
    return () => {
      if (typeof off === "function") off();
    };
  }, [context, postToHost]);
  React.useEffect(() => {
    if (typeof window?.addEventListener !== "function") return void 0;
    const onMessage = (event) => {
      if (!isTrustedEmbedOrigin(event?.origin)) return;
      const msg = event?.data;
      if (msg === null || typeof msg !== "object" || msg.source !== MSG_SOURCE_GUEST) return;
      const hostId = typeof msg.hostId === "string" ? msg.hostId : null;
      if (hostId === null || hostId === "") return;
      const knownIframe = iframesRef.current.get(hostId);
      if (knownIframe != null && knownIframe.contentWindow !== event.source) return;
      if (msg.type === "ready") {
        readyRef.current.add(hostId);
        markFrameReady(hostId);
        const pref = currentThemePreference(context);
        if (pref) postToHost(hostId, { type: "set-theme", preference: pref });
        const queued = pendingCmdRef.current.get(hostId);
        if (queued !== void 0) {
          pendingCmdRef.current.delete(hostId);
          postToHost(hostId, queued);
        }
        postToHost(hostId, { type: "request-sync" });
        return;
      }
      if (msg.type === "state-sync" && Array.isArray(msg.workspaces)) {
        readyRef.current.add(hostId);
        markFrameReady(hostId);
        const queued = pendingCmdRef.current.get(hostId);
        if (queued !== void 0) {
          pendingCmdRef.current.delete(hostId);
          postToHost(hostId, queued);
        }
        const liveEntry = {
          phase: msg.phase ?? "ready",
          activeWorkspaceId: msg.activeWorkspaceId ?? null,
          activeSessionId: msg.activeSessionId ?? null,
          hasRunningSessions: msg.hasRunningSessions === true,
          workspaces: msg.workspaces
        };
        setSharedState((prev) => {
          const next = {
            guestLiveByHost: {
              ...prev.guestLiveByHost,
              [hostId]: liveEntry
            }
          };
          if (prev.sshPanelActive && prev.selectedHost === hostId && liveEntry.activeWorkspaceId !== null) {
            const activeWs = liveEntry.workspaces.find((w) => w.workspaceId === liveEntry.activeWorkspaceId);
            next.activeTarget = {
              hostId,
              workspaceId: liveEntry.activeWorkspaceId,
              path: activeWs?.path ?? prev.activeTarget?.path ?? null,
              sessionId: liveEntry.activeSessionId ?? null
            };
          }
          return next;
        });
        const existingTimer = persistTimersRef.current.get(hostId);
        if (existingTimer !== void 0) clearTimeout(existingTimer);
        const timerId = setTimeout(() => {
          persistTimersRef.current.delete(hostId);
          void api("POST", {
            action: "sync-ssh-snapshot",
            hostId,
            workspaces: liveEntry.workspaces,
            hasRunningSessions: liveEntry.hasRunningSessions
          }).catch(() => {
          });
        }, 600);
        persistTimersRef.current.set(hostId, timerId);
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      for (const id of persistTimersRef.current.values()) clearTimeout(id);
      persistTimersRef.current.clear();
      for (const id of loadFallbackTimersRef.current.values()) clearTimeout(id);
      loadFallbackTimersRef.current.clear();
      for (const id of mountSafetyTimersRef.current.values()) clearTimeout(id);
      mountSafetyTimersRef.current.clear();
    };
  }, [context, postToHost, markFrameReady]);
  const activeHostId = store.selectedHost;
  const activeHostInfo = (store.data?.hosts ?? []).find((h2) => h2.id === activeHostId) ?? null;
  const activeHostRunning = activeHostInfo?.hostState?.status === "running" && Boolean(activeHostInfo?.hostState?.url);
  React.useEffect(() => {
    if (store.sshPanelActive && activeHostId && activeHostRunning) {
      ensureHostMounted(activeHostId);
    }
  }, [store.sshPanelActive, activeHostId, activeHostRunning]);
  const runningHostSet = React.useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    for (const h2 of store.data?.hosts ?? []) {
      if (h2.hostState?.status === "running" && h2.hostState?.url) set.add(h2.id);
    }
    return set;
  }, [store.data]);
  React.useEffect(() => {
    for (const hostId of [...readyRef.current]) {
      if (!runningHostSet.has(hostId)) {
        readyRef.current.delete(hostId);
      }
    }
    clearStoppedHostFrameState(runningHostSet);
  }, [runningHostSet]);
  React.useEffect(() => {
    if (!store.sshPanelActive || !activeHostRunning) {
      setStageRect(null);
      return void 0;
    }
    let rafId = 0;
    let observedStage = null;
    let resizeObserver = null;
    const measure = () => {
      const poolEl = poolRef.current;
      const stageEl = document.querySelector('[data-sshb-stage="true"]');
      if (poolEl === null || stageEl === null) {
        setStageRect(null);
        return;
      }
      if (stageEl !== observedStage) {
        if (resizeObserver !== null) resizeObserver.disconnect();
        observedStage = stageEl;
        if (typeof ResizeObserver === "function") {
          resizeObserver = new ResizeObserver(scheduleMeasure);
          resizeObserver.observe(stageEl);
          resizeObserver.observe(poolEl);
        }
      }
      const pRect = poolEl.getBoundingClientRect();
      const sRect = stageEl.getBoundingClientRect();
      if (sRect.width <= 0 || sRect.height <= 0) {
        setStageRect(null);
        return;
      }
      const next = {
        left: Math.round(sRect.left - pRect.left),
        top: Math.round(sRect.top - pRect.top),
        width: Math.round(sRect.width),
        height: Math.round(sRect.height)
      };
      setStageRect((prev) => prev !== null && prev.left === next.left && prev.top === next.top && prev.width === next.width && prev.height === next.height ? prev : next);
    };
    const scheduleMeasure = () => {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        measure();
      });
    };
    measure();
    const mutationObserver = typeof MutationObserver === "function" ? new MutationObserver(scheduleMeasure) : null;
    if (mutationObserver !== null && document.body != null) {
      mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["style", "data-sidebar-collapsed", "data-rightbar-collapsed", "data-animating"]
      });
    }
    window.addEventListener("resize", scheduleMeasure);
    window.addEventListener("transitionend", scheduleMeasure, true);
    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      if (resizeObserver !== null) resizeObserver.disconnect();
      if (mutationObserver !== null) mutationObserver.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("transitionend", scheduleMeasure, true);
    };
  }, [store.sshPanelActive, activeHostRunning, activeHostId]);
  const mountedEntries = (store.mountedHosts ?? []).map((hostId) => {
    const info = (store.data?.hosts ?? []).find((h2) => h2.id === hostId);
    const embedBaseUrl = info?.hostState?.proxyPath || info?.hostState?.authUrl || info?.hostState?.url;
    if (!info || info.hostState?.status !== "running" || !embedBaseUrl) return null;
    const tick = store.frameTickByHost?.[hostId] ?? 0;
    const frameKey = `${hostId}:${info.hostState.port}:${tick}`;
    let src = initialUrlByKeyRef.current.get(frameKey);
    if (src === void 0) {
      const target = store.activeTarget?.hostId === hostId ? store.activeTarget : {};
      src = buildEmbedUrl(embedBaseUrl, {
        workspaceId: target.workspaceId,
        path: target.path,
        sessionId: target.sessionId,
        theme: currentThemePreference(context),
        parentOrigin: window?.location?.origin,
        parentHostname: window?.location?.hostname
      });
      initialUrlByKeyRef.current.set(frameKey, src);
    }
    activeFrameKeyByHostRef.current.set(hostId, frameKey);
    return { hostId, label: info.label || hostId, frameKey, src };
  }).filter(Boolean);
  const mountedKeySignature = mountedEntries.map((e) => e.frameKey).join("|");
  React.useEffect(() => {
    const activeKeys = new Set(mountedEntries.map((e) => e.frameKey));
    for (const [key, id] of mountSafetyTimersRef.current.entries()) {
      if (!activeKeys.has(key)) {
        clearTimeout(id);
        mountSafetyTimersRef.current.delete(key);
      }
    }
    for (const { hostId, frameKey } of mountedEntries) {
      if (getSharedState().readyFrameKeyByHost?.[hostId] === frameKey) continue;
      if (mountSafetyTimersRef.current.has(frameKey)) continue;
      const id = setTimeout(() => {
        mountSafetyTimersRef.current.delete(frameKey);
        markFrameReady(hostId, frameKey);
      }, 12e3);
      mountSafetyTimersRef.current.set(frameKey, id);
    }
  }, [mountedKeySignature, markFrameReady]);
  return h("div", { ref: poolRef, className: "sshb-frame-pool", "data-sshb-frame-pool": "true" }, [
    h("style", { key: "css" }, remote_ssh_default),
    ...mountedEntries.map(({ hostId, label, frameKey, src }) => {
      const isVisible = store.sshPanelActive && activeHostId === hostId && stageRect !== null;
      const isReady = store.readyFrameKeyByHost?.[hostId] === frameKey;
      const style = isVisible ? {
        left: `${stageRect.left}px`,
        top: `${stageRect.top}px`,
        width: `${stageRect.width}px`,
        height: `${stageRect.height}px`,
        visibility: "visible",
        opacity: isReady ? 1 : 0,
        pointerEvents: isReady ? "auto" : "none",
        zIndex: isReady ? 1 : 0
      } : {
        left: "0px",
        top: "0px",
        width: "1px",
        height: "1px",
        visibility: "hidden",
        opacity: 0,
        pointerEvents: "none",
        zIndex: -1
      };
      return h("div", { key: frameKey, className: "sshb-frame-slot", "data-ready": String(isReady), style }, [
        h("iframe", {
          key: "if",
          className: "sshb-wb-frame",
          src,
          title: `Remote SSH DSH Host (${label})`,
          onLoad: () => {
            if (getSharedState().readyFrameKeyByHost?.[hostId] === frameKey) return;
            const existing = loadFallbackTimersRef.current.get(frameKey);
            if (existing !== void 0) clearTimeout(existing);
            const id = setTimeout(() => {
              loadFallbackTimersRef.current.delete(frameKey);
              markFrameReady(hostId, frameKey);
            }, 1200);
            loadFallbackTimersRef.current.set(frameKey, id);
          },
          ref: (node) => {
            if (node !== null) iframesRef.current.set(hostId, node);
            else if (iframesRef.current.get(hostId)?.src === src) {
              iframesRef.current.delete(hostId);
              readyRef.current.delete(hostId);
            }
          }
        })
      ]);
    })
  ]);
}

// plugins/remote-ssh/src/client/components/hero-workspace-picker.js
var DEFAULT_WORKSPACE_DIRECTORY = "default-workspace";
function CheckSvg() {
  return h("svg", {
    className: "sshb-menu-check",
    width: 14,
    height: 14,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, [
    h("path", { key: "p", d: "M3.2 8.4L6.4 11.6L12.8 4.8" })
  ]);
}
function PlusSvg() {
  return h("svg", {
    width: 15,
    height: 15,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round"
  }, [
    h("path", { key: "p", d: "M8 3.2v9.6M3.2 8h9.6" })
  ]);
}
function distinguishingSuffixes(rows) {
  const counts = /* @__PURE__ */ new Map();
  for (const row of rows) counts.set(row.title, (counts.get(row.title) ?? 0) + 1);
  const suffixes = /* @__PURE__ */ new Map();
  for (const row of rows) {
    if ((counts.get(row.title) ?? 0) <= 1 || !row.path) continue;
    const parts = String(row.path).replace(/\\/g, "/").split("/").filter(Boolean);
    if (parts.length >= 2) {
      suffixes.set(row.id, parts.slice(-2, -1)[0]);
    }
  }
  return suffixes;
}
function useNativeWorkspaces(context) {
  const listStore = context?.workspaces?.list;
  const [snap, setSnap] = React.useState(() => listStore?.getSnapshot?.() ?? { phase: "ready", items: [] });
  React.useEffect(() => {
    if (listStore == null) return void 0;
    const sync = () => {
      try {
        const next = listStore.getSnapshot?.();
        if (next != null) setSnap(next);
      } catch {
      }
    };
    sync();
    const unsub = listStore.subscribe?.(sync);
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, [listStore]);
  return snap;
}
function SshHeroWorkspacePicker({
  context,
  open,
  anchorRef,
  selectedId,
  onPick,
  onClose,
  nativePick,
  openSshWorkspace,
  newSshSession,
  t
}) {
  const store = useSharedState();
  const data = store.data;
  const showBadge = data?.settings?.showHostBadge !== false;
  const wsSnap = useNativeWorkspaces(context);
  const providers = useRemoteProviders();
  const extraProviders = providers.filter((p) => p.id !== "ssh" && typeof p.getHeroItems === "function");
  const menuRef = React.useRef(null);
  const [pos, setPos] = React.useState(null);
  const [flowOpen, setFlowOpen] = React.useState(false);
  const [pickingFolder, setPickingFolder] = React.useState(false);
  const [adoptError, setAdoptError] = React.useState(null);
  const defaultName = t("heroDefaultWorkspace");
  const localItems = React.useMemo(() => {
    const raw = Array.isArray(wsSnap?.items) ? wsSnap.items : [];
    const rows = raw.map((ws) => ({
      id: ws.workspaceId,
      title: ws.title === DEFAULT_WORKSPACE_DIRECTORY ? defaultName : ws.title || ws.path || defaultName,
      path: ws.path ?? ""
    }));
    const suffixes = distinguishingSuffixes(rows);
    return rows.map((row) => ({ ...row, suffix: suffixes.get(row.id) ?? null }));
  }, [wsSnap, defaultName]);
  const sshItems = React.useMemo(() => {
    const visibleHosts = (data?.hosts ?? []).filter((item) => !item.hidden);
    const hostIds = new Set(visibleHosts.map((item) => item.id));
    for (const key of Object.keys(data?.sshWorkspaces ?? {})) hostIds.add(key);
    for (const key of Object.keys(store.guestLiveByHost ?? {})) hostIds.add(key);
    const out = [];
    for (const hostId of hostIds) {
      const hostInfo = (data?.hosts ?? []).find((item) => item.id === hostId);
      if (hostInfo?.hidden) continue;
      const hostLabel = hostInfo?.label || hostId;
      const hostBusy = isHostConnecting(store, hostInfo, hostId);
      const wsList = workspacesForHost(store, hostId);
      for (const ws of wsList) {
        out.push({
          key: workspaceKey(hostId, ws.path),
          hostId,
          hostLabel,
          hostBusy,
          color: colorForHost(data, hostId),
          workspaceId: ws.workspaceId ?? null,
          path: ws.path,
          title: ws.title || ws.path
        });
      }
    }
    return out;
  }, [
    data,
    store.guestLiveByHost,
    store.connectingByHost,
    store.warmingFrameByHost,
    store.readyFrameKeyByHost,
    store.frameTickByHost
  ]);
  const useLayout = React.useLayoutEffect ?? React.useEffect;
  useLayout(() => {
    if (!open || typeof window === "undefined") {
      setPos(null);
      return void 0;
    }
    if (!store.loaded) void refreshState();
    const updatePosition = () => {
      const anchor = anchorRef?.current;
      if (anchor == null || typeof anchor.getBoundingClientRect !== "function") {
        setPos(null);
        return;
      }
      const rect = anchor.getBoundingClientRect();
      const gap = 6;
      const estWidth = Math.max(220, Math.min(340, rect.width + 60));
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - estWidth - 8));
      const spaceBelow = window.innerHeight - rect.bottom - gap - 12;
      const spaceAbove = rect.top - gap - 12;
      if (spaceBelow < 180 && spaceAbove > spaceBelow) {
        setPos({ left, bottom: Math.max(8, window.innerHeight - rect.top + gap), maxHeight: Math.max(160, Math.min(360, spaceAbove)) });
      } else {
        setPos({ left, top: rect.bottom + gap, maxHeight: Math.max(160, Math.min(360, spaceBelow)) });
      }
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, anchorRef]);
  React.useEffect(() => {
    if (!open || typeof document === "undefined") return void 0;
    const onPointerDown = (e) => {
      const target = e.target;
      if (menuRef.current != null && menuRef.current.contains(target)) return;
      if (anchorRef?.current != null && anchorRef.current.contains(target)) return;
      onClose?.();
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open, anchorRef, onClose]);
  const openAddFlow = () => {
    setAdoptError(null);
    onClose?.();
    setFlowOpen(true);
  };
  const handlePickedLocalPath = async (pickedPath) => {
    if (!pickedPath) return;
    setPickingFolder(true);
    setAdoptError(null);
    try {
      const created = await context.workspaces.create({ path: pickedPath });
      setFlowOpen(false);
      if (created?.workspaceId) onPick?.(created.workspaceId);
    } catch (error) {
      setFlowOpen(false);
      setAdoptError(error instanceof Error ? error.message : String(error));
    } finally {
      setPickingFolder(false);
    }
  };
  const extraSections = extraProviders.map((prov) => ({
    id: prov.id,
    heading: prov.getSectionLabel?.() ?? prov.id,
    items: prov.getHeroItems?.() ?? []
  })).filter((sec) => sec.items.length > 0);
  const menuEl = open && pos !== null && typeof document !== "undefined" && document.body != null ? ReactDOM.createPortal(
    h("div", {
      ref: menuRef,
      className: "sshb-hero-menu",
      role: "menu",
      style: {
        left: `${pos.left}px`,
        ...pos.top !== void 0 ? { top: `${pos.top}px` } : {},
        ...pos.bottom !== void 0 ? { bottom: `${pos.bottom}px` } : {}
      }
    }, [
      h("style", { key: "css" }, remote_ssh_default),
      h("div", {
        key: "scroll",
        className: "sshb-hero-menu-list",
        style: { maxHeight: `${pos.maxHeight}px` }
      }, [
        ...localItems.map((ws) => {
          const isSelected = ws.id === selectedId;
          return h("button", {
            key: `local:${ws.id}`,
            type: "button",
            role: "menuitem",
            className: "sshb-hero-menu-item",
            "data-selected": String(isSelected),
            title: ws.path || ws.title,
            disabled: pickingFolder,
            onClick: () => {
              onPick?.(ws.id);
            }
          }, [
            h("span", { key: "ic", className: "sshb-hero-menu-icon" }, [
              h(FolderSvg, { key: "f", size: 15 })
            ]),
            h("span", { key: "lb", className: "sshb-hero-menu-label" }, [
              h("span", { key: "t", className: "sshb-hero-menu-title" }, ws.title),
              ws.suffix ? h("span", { key: "s", className: "sshb-hero-menu-suffix" }, ws.suffix) : null
            ]),
            isSelected ? h(CheckSvg, { key: "ck" }) : null
          ]);
        }),
        ...extraSections.flatMap((sec) => [
          h("div", { key: `div-${sec.id}`, className: "sshb-hero-menu-divider" }),
          h("div", { key: `sec-${sec.id}`, className: "sshb-hero-menu-section" }, sec.heading),
          ...sec.items.map((item) => h("button", {
            key: `${sec.id}:${item.key}`,
            type: "button",
            role: "menuitem",
            className: "sshb-hero-menu-item",
            "data-busy": String(Boolean(item.busy)),
            title: item.tooltip || item.path || item.title,
            disabled: pickingFolder || Boolean(item.busy),
            onClick: () => {
              if (item.busy) return;
              onClose?.();
              item.onSelect?.();
            }
          }, [
            h("span", { key: "ic", className: "sshb-hero-menu-icon", style: { color: item.color } }, [
              h(FolderSvg, { key: "f", size: 15, color: item.color })
            ]),
            h("span", { key: "lb", className: "sshb-hero-menu-label" }, [
              h("span", { key: "t", className: "sshb-hero-menu-title" }, item.title)
            ]),
            item.busy ? h(SpinnerSvg, { key: "sp", size: 12, className: "sshb-sb-spinner" }) : null,
            item.showBadge && item.badge ? h("span", {
              key: "bg",
              className: "sshb-sb-badge",
              style: {
                color: item.color,
                background: `color-mix(in srgb, ${item.color} 14%, transparent)`,
                borderColor: `color-mix(in srgb, ${item.color} 32%, transparent)`
              }
            }, item.badge) : null
          ]))
        ]),
        sshItems.length > 0 && (localItems.length > 0 || extraSections.length > 0) ? h("div", { key: "ssh-div", className: "sshb-hero-menu-divider" }) : null,
        sshItems.length > 0 ? h("div", { key: "ssh-sec", className: "sshb-hero-menu-section" }, t("sbHeading")) : null,
        ...sshItems.map((item) => h("button", {
          key: `ssh:${item.key}`,
          type: "button",
          role: "menuitem",
          className: "sshb-hero-menu-item",
          "data-busy": String(item.hostBusy),
          title: item.hostBusy ? `${item.hostLabel}:${item.path} \xB7 ${t("sbConnecting")}` : `${item.hostLabel}:${item.path}`,
          disabled: pickingFolder || item.hostBusy,
          onClick: () => {
            if (item.hostBusy) return;
            onClose?.();
            newSshSession(item.hostId, { workspaceId: item.workspaceId, path: item.path });
          }
        }, [
          h("span", { key: "ic", className: "sshb-hero-menu-icon", style: { color: item.color } }, [
            h(FolderSvg, { key: "f", size: 15, color: item.color })
          ]),
          h("span", { key: "lb", className: "sshb-hero-menu-label" }, [
            h("span", { key: "t", className: "sshb-hero-menu-title" }, item.title)
          ]),
          item.hostBusy ? h(SpinnerSvg, { key: "sp", size: 12, className: "sshb-sb-spinner" }) : null,
          showBadge ? h("span", {
            key: "bg",
            className: "sshb-sb-badge",
            style: {
              color: item.color,
              background: `color-mix(in srgb, ${item.color} 14%, transparent)`,
              borderColor: `color-mix(in srgb, ${item.color} 32%, transparent)`
            }
          }, item.hostLabel) : null
        ]))
      ]),
      h("div", { key: "foot-div", className: "sshb-hero-menu-divider" }),
      h("button", {
        key: "add",
        type: "button",
        role: "menuitem",
        className: "sshb-hero-menu-item",
        disabled: pickingFolder,
        onClick: openAddFlow
      }, [
        h("span", { key: "ic", className: "sshb-hero-menu-icon" }, [h(PlusSvg, { key: "p" })]),
        h("span", { key: "lb", className: "sshb-hero-menu-label" }, [
          h("span", { key: "t", className: "sshb-hero-menu-title" }, t("heroAddWorkspace"))
        ])
      ])
    ]),
    document.body
  ) : null;
  const errorModal = adoptError !== null && typeof document !== "undefined" && document.body != null ? ReactDOM.createPortal(
    h("div", { className: "sshb-backdrop", onClick: () => setAdoptError(null) }, [
      h("style", { key: "css" }, remote_ssh_default),
      h("div", { className: "sshb-modal", style: { maxWidth: "420px" }, onClick: (e) => e.stopPropagation() }, [
        h("div", { key: "h", className: "sshb-modal-head" }, [
          h("h3", { key: "t", className: "sshb-modal-title" }, t("addTitle"))
        ]),
        h("div", { key: "b", className: "sshb-modal-body" }, [
          h("div", { key: "e", className: "sshb-error" }, adoptError)
        ]),
        h("div", { key: "f", className: "sshb-modal-foot" }, [
          h("button", { key: "c", type: "button", className: "sshb-btn", onClick: () => setAdoptError(null) }, t("sshCancel")),
          h("button", { key: "r", type: "button", className: "sshb-btn", "data-primary": "true", onClick: openAddFlow }, t("retry"))
        ])
      ])
    ]),
    document.body
  ) : null;
  return h(React.Fragment, null, [
    menuEl,
    h(SshDirectoryFlow, {
      key: "flow",
      open: flowOpen,
      busy: pickingFolder,
      nativePick,
      openSshWorkspace,
      t,
      onPicked: (pickedPath) => void handlePickedLocalPath(pickedPath),
      onCancel: () => setFlowOpen(false),
      onError: (msg) => {
        setFlowOpen(false);
        setAdoptError(msg);
      }
    }),
    errorModal
  ]);
}

// plugins/remote-ssh/src/client/components/settings-page.js
var EMPTY_FORM = {
  editingId: null,
  quickCommand: "",
  id: "",
  label: "",
  host: "",
  port: "22",
  user: "",
  identityFile: "",
  proxyJump: "",
  extraArgs: ""
};
function parseQuickCommandClient(raw) {
  const tokens = String(raw ?? "").trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;
  let idx = tokens[0].toLowerCase() === "ssh" || tokens[0].toLowerCase() === "ssh.exe" ? 1 : 0;
  let host = "";
  let user = "";
  let port = "22";
  let identityFile = "";
  let proxyJump = "";
  const extra = [];
  for (let i = idx; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok === "-p" && i + 1 < tokens.length) {
      port = tokens[++i];
      continue;
    }
    if (tok === "-l" && i + 1 < tokens.length) {
      user = tokens[++i];
      continue;
    }
    if (tok === "-i" && i + 1 < tokens.length) {
      identityFile = tokens[++i];
      continue;
    }
    if (tok === "-J" && i + 1 < tokens.length) {
      proxyJump = tokens[++i];
      continue;
    }
    if (tok === "-o" && i + 1 < tokens.length) {
      extra.push("-o", tokens[++i]);
      continue;
    }
    if (tok.startsWith("-")) {
      extra.push(tok);
      continue;
    }
    if (host === "") host = tok;
  }
  if (!host) return null;
  const at = host.lastIndexOf("@");
  if (at > 0) {
    if (!user) user = host.slice(0, at);
    host = host.slice(at + 1);
  }
  const colon = host.indexOf(":");
  if (colon > 0 && colon === host.lastIndexOf(":") && /^\d+$/.test(host.slice(colon + 1))) {
    port = host.slice(colon + 1);
    host = host.slice(0, colon);
  }
  return { host, user, port, identityFile, proxyJump, extraArgs: extra.join(" ") };
}
function formatHostEndpoint(item) {
  const userPart = item.user ? `${item.user}@` : "";
  const portPart = item.port && item.port !== 22 ? `:${item.port}` : "";
  return `${userPart}${item.host}${portPart}`;
}
function SshSettingsPage({ t, openWorkbenchFor }) {
  const store = useSharedState();
  const data = store.data;
  const [refreshing, setRefreshing] = React.useState(false);
  const [busyHost, setBusyHost] = React.useState(null);
  const [openHosts, setOpenHosts] = React.useState({});
  const [openLogs, setOpenLogs] = React.useState({});
  const [hiddenInput, setHiddenInput] = React.useState("");
  const [actionError, setActionError] = React.useState(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [savingHost, setSavingHost] = React.useState(false);
  React.useEffect(() => {
    void (async () => {
      const fresh = await refreshState();
      if (fresh?.settings?.hiddenHosts) {
        setHiddenInput(fresh.settings.hiddenHosts.join(", "));
      }
    })();
  }, []);
  const anyBusy = (data?.hosts ?? []).some((item) => {
    const status = effectiveHostStatus(item, store.connectingByHost?.[item.id]);
    return status === "deploying" || status === "starting";
  }) || Object.keys(store.connectingByHost ?? {}).length > 0;
  React.useEffect(() => {
    if (!anyBusy) return void 0;
    const id = setInterval(() => {
      void refreshState();
    }, 1200);
    return () => clearInterval(id);
  }, [anyBusy]);
  const patchSettings = async (patch) => {
    try {
      const res = await api("POST", { action: "settings", patch });
      if (res.state) setSharedState({ data: res.state });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    }
  };
  const runHostAction = async (hostId, action) => {
    setBusyHost(`${hostId}:${action}`);
    setActionError(null);
    const isStartLike = action === "start-host" || action === "setup-host" || action === "restart-host";
    if (isStartLike) {
      setHostConnecting(hostId, action === "setup-host" ? "deploying" : "starting");
    }
    try {
      const res = await api("POST", { action, hostId });
      if (res.state) setSharedState({ data: res.state });
      else await refreshState();
      if (res.ok === false && res.error) setActionError(res.error);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
      await refreshState();
    } finally {
      if (isStartLike) setHostConnecting(hostId, null);
      setBusyHost(null);
    }
  };
  const handleRefresh = async () => {
    setRefreshing(true);
    setActionError(null);
    await refreshState({ deep: false });
    setRefreshing(false);
  };
  const openAddForm = () => {
    setActionError(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };
  const openEditForm = (item) => {
    setActionError(null);
    setForm({
      editingId: item.id,
      quickCommand: "",
      id: item.id,
      label: item.label || item.id,
      host: item.host || "",
      port: String(item.port || 22),
      user: item.user || "",
      identityFile: item.identityFile || "",
      proxyJump: item.proxyJump || "",
      extraArgs: item.extraArgs || ""
    });
    setFormOpen(true);
  };
  const applyQuickParse = () => {
    const parsed = parseQuickCommandClient(form.quickCommand);
    if (parsed === null) return;
    setForm((prev) => ({
      ...prev,
      host: parsed.host || prev.host,
      user: parsed.user || prev.user,
      port: parsed.port || prev.port,
      identityFile: parsed.identityFile || prev.identityFile,
      proxyJump: parsed.proxyJump || prev.proxyJump,
      extraArgs: parsed.extraArgs || prev.extraArgs,
      label: prev.label || (parsed.user ? `${parsed.user}@${parsed.host}` : parsed.host),
      id: prev.id || (parsed.user ? `${parsed.user}@${parsed.host}` : parsed.host)
    }));
  };
  const handleSaveHost = async (e) => {
    e?.preventDefault?.();
    const cleanHost = form.host.trim();
    if (!cleanHost) return;
    setSavingHost(true);
    setActionError(null);
    try {
      const payload = {
        id: (form.id || form.label || cleanHost).trim(),
        label: (form.label || form.id || cleanHost).trim(),
        host: cleanHost,
        port: Number(form.port) || 22,
        user: form.user.trim() || null,
        identityFile: form.identityFile.trim() || null,
        proxyJump: form.proxyJump.trim() || null,
        extraArgs: form.extraArgs.trim()
      };
      const res = form.editingId ? await api("POST", { action: "update-host", hostId: form.editingId, patch: payload }) : await api("POST", { action: "add-host", host: payload });
      if (res.state) setSharedState({ data: res.state });
      setFormOpen(false);
      setForm(EMPTY_FORM);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      setSavingHost(false);
    }
  };
  if (!store.loaded) {
    return h("div", { className: "sshb-page" }, [
      h("style", { key: "s" }, remote_ssh_default),
      h("div", { className: "sshb-desc", key: "l" }, t("readingHost"))
    ]);
  }
  if (store.error !== null && data === null) {
    return h("div", { className: "sshb-page" }, [
      h("style", { key: "s" }, remote_ssh_default),
      h("div", { className: "sshb-error", key: "e" }, `${t("loadFailed")} (${store.error})`),
      h("button", { key: "r", type: "button", className: "sshb-btn", onClick: () => void handleRefresh() }, t("retry"))
    ]);
  }
  if (data?.mode === "guest") {
    const settings2 = data.settings ?? {};
    return h("div", { className: "sshb-page" }, [
      h("style", { key: "s" }, remote_ssh_default),
      h("div", { className: "sshb-head", key: "head" }, [
        h("h2", { className: "sshb-title", key: "t" }, t("guestTitle", { host: data.guestHostLabel || data.guestHost || "SSH" })),
        h("p", { className: "sshb-desc", key: "d" }, t("guestDesc"))
      ]),
      h("div", { className: "sshb-card", key: "appearance" }, [
        h("div", { className: "sshb-section-title", key: "at" }, t("appearanceHeading")),
        h("div", { className: "sshb-swatches", key: "sw" }, [
          ...PRESET_COLORS.map((hex) => h("button", {
            key: hex,
            type: "button",
            className: "sshb-swatch",
            style: { background: hex },
            "data-active": String((settings2.iconColor ?? "").toLowerCase() === hex.toLowerCase()),
            onClick: () => void patchSettings({ iconColorMode: "unified", iconColor: hex })
          })),
          h("input", {
            key: "custom",
            type: "color",
            className: "sshb-color-input",
            value: settings2.iconColor ?? "#0EA5E9",
            onChange: (e) => void patchSettings({ iconColorMode: "unified", iconColor: e.target.value })
          })
        ]),
        h("label", { className: "sshb-check", key: "badge" }, [
          h("input", {
            key: "cb",
            type: "checkbox",
            checked: settings2.showHostBadge !== false,
            onChange: (e) => void patchSettings({ showHostBadge: e.target.checked })
          }),
          h("span", { key: "lb" }, t("showBadgeLabel"))
        ])
      ])
    ]);
  }
  if (data?.mode !== "controller") {
    return h("div", { className: "sshb-page" }, [
      h("style", { key: "s" }, remote_ssh_default),
      h("div", { className: "sshb-desc", key: "u" }, t("unsupportedHost"))
    ]);
  }
  const settings = data.settings ?? {};
  const hosts = data.hosts ?? [];
  return h("div", { className: "sshb-page" }, [
    h("style", { key: "s" }, remote_ssh_default),
    h("div", { className: "sshb-head", key: "head" }, [
      h("h2", { className: "sshb-title", key: "t" }, t("sectionTitle")),
      h("p", { className: "sshb-desc", key: "d" }, t("sectionDesc"))
    ]),
    actionError ? h("div", { className: "sshb-error", key: "err" }, actionError) : null,
    h("div", { className: "sshb-section", key: "hosts" }, [
      h("div", { className: "sshb-section-head", key: "sh" }, [
        h("div", { className: "sshb-section-title", key: "st" }, t("hostsHeading")),
        h("div", { className: "sshb-row-right", key: "sr" }, [
          h("button", {
            key: "add",
            type: "button",
            className: "sshb-btn",
            "data-primary": "true",
            onClick: openAddForm
          }, t("btnAddHost")),
          h("button", {
            key: "ref",
            type: "button",
            className: "sshb-btn",
            disabled: refreshing,
            onClick: () => void handleRefresh()
          }, refreshing ? t("refreshing") : t("refresh"))
        ])
      ]),
      formOpen ? h("form", { className: "sshb-card", key: "host-form", onSubmit: (e) => void handleSaveHost(e) }, [
        h("div", { className: "sshb-section-title", key: "ft" }, form.editingId ? t("editHostTitle") : t("addHostTitle")),
        !form.editingId ? h("div", { className: "sshb-field", key: "quick" }, [
          h("label", { key: "l", className: "sshb-field-label" }, t("quickParseLabel")),
          h("div", { key: "r", className: "sshb-path-bar" }, [
            h("input", {
              key: "qi",
              type: "text",
              className: "sshb-input sshb-path-input",
              value: form.quickCommand,
              placeholder: t("quickParsePlaceholder"),
              onChange: (e) => setForm((p) => ({ ...p, quickCommand: e.target.value }))
            }),
            h("button", { key: "qb", type: "button", className: "sshb-btn", onClick: applyQuickParse }, t("quickParseBtn"))
          ])
        ]) : null,
        h("div", { className: "sshb-form-grid", key: "grid" }, [
          h("div", { className: "sshb-field", key: "alias" }, [
            h("label", { key: "l", className: "sshb-field-label" }, t("fieldAlias")),
            h("input", {
              key: "i",
              type: "text",
              className: "sshb-input",
              value: form.label,
              placeholder: t("fieldAliasPlaceholder"),
              onChange: (e) => setForm((p) => ({
                ...p,
                label: e.target.value,
                ...p.editingId ? {} : { id: e.target.value }
              }))
            })
          ]),
          h("div", { className: "sshb-field", key: "host" }, [
            h("label", { key: "l", className: "sshb-field-label" }, t("fieldHost")),
            h("input", {
              key: "i",
              type: "text",
              className: "sshb-input",
              required: true,
              value: form.host,
              placeholder: t("fieldHostPlaceholder"),
              onChange: (e) => setForm((p) => ({ ...p, host: e.target.value }))
            })
          ]),
          h("div", { className: "sshb-field", key: "user" }, [
            h("label", { key: "l", className: "sshb-field-label" }, t("fieldUser")),
            h("input", {
              key: "i",
              type: "text",
              className: "sshb-input",
              value: form.user,
              placeholder: t("fieldUserPlaceholder"),
              onChange: (e) => setForm((p) => ({ ...p, user: e.target.value }))
            })
          ]),
          h("div", { className: "sshb-field", key: "port" }, [
            h("label", { key: "l", className: "sshb-field-label" }, t("fieldPort")),
            h("input", {
              key: "i",
              type: "number",
              min: 1,
              max: 65535,
              className: "sshb-input",
              value: form.port,
              onChange: (e) => setForm((p) => ({ ...p, port: e.target.value }))
            })
          ]),
          h("div", { className: "sshb-field", key: "identity" }, [
            h("label", { key: "l", className: "sshb-field-label" }, t("fieldIdentity")),
            h("input", {
              key: "i",
              type: "text",
              className: "sshb-input",
              value: form.identityFile,
              placeholder: t("fieldIdentityPlaceholder"),
              onChange: (e) => setForm((p) => ({ ...p, identityFile: e.target.value }))
            })
          ]),
          h("div", { className: "sshb-field", key: "jump" }, [
            h("label", { key: "l", className: "sshb-field-label" }, t("fieldProxyJump")),
            h("input", {
              key: "i",
              type: "text",
              className: "sshb-input",
              value: form.proxyJump,
              placeholder: t("fieldProxyJumpPlaceholder"),
              onChange: (e) => setForm((p) => ({ ...p, proxyJump: e.target.value }))
            })
          ]),
          h("div", { className: "sshb-field sshb-field-full", key: "extra" }, [
            h("label", { key: "l", className: "sshb-field-label" }, t("fieldExtraArgs")),
            h("input", {
              key: "i",
              type: "text",
              className: "sshb-input",
              value: form.extraArgs,
              placeholder: t("fieldExtraArgsPlaceholder"),
              onChange: (e) => setForm((p) => ({ ...p, extraArgs: e.target.value }))
            })
          ])
        ]),
        h("div", { className: "sshb-row-right", key: "acts" }, [
          h("button", { key: "sv", type: "submit", className: "sshb-btn", "data-primary": "true", disabled: savingHost || !form.host.trim() }, t("btnSaveHost")),
          h("button", { key: "cl", type: "button", className: "sshb-btn", onClick: () => setFormOpen(false) }, t("btnCancel"))
        ])
      ]) : null,
      hosts.length === 0 ? h("div", { className: "sshb-card", key: "empty" }, h("div", { className: "sshb-desc" }, t("hostsEmpty"))) : hosts.map((item) => {
        const hostState = item.hostState ?? { status: "stopped", url: null, logs: [] };
        const hostStatus = effectiveHostStatus(item, store.connectingByHost?.[item.id]);
        const probe = item.probe ?? null;
        const accent = colorForHost(data, item.id);
        const hasDetails = probe !== null;
        const isExpanded = openHosts[item.id] === true;
        const detailsId = `sshb-details-${item.id}`;
        const logsVisible = openLogs[item.id] === true;
        const isBusy = busyHost?.startsWith(`${item.id}:`) || hostStatus === "deploying" || hostStatus === "starting";
        const toggleHost = () => {
          if (!hasDetails) return;
          setOpenHosts((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
        };
        const onHeaderClick = (event) => {
          if (!hasDetails) return;
          if (event.target?.closest?.("button, input, a, label")) return;
          if (typeof window !== "undefined" && window.getSelection?.()?.toString()) return;
          toggleHost();
        };
        const hostLabel = {
          running: t("hostRunning"),
          starting: t("hostStarting"),
          deploying: t("hostDeploying"),
          stopped: probe?.dshReady ? t("hostStopped") : t("hostNotDeployed"),
          error: t("hostError")
        }[hostStatus] ?? t("hostStopped");
        const hostTone = hostStatus === "running" ? "ok" : hostStatus === "error" ? "err" : hostStatus === "starting" || hostStatus === "deploying" ? "warn" : void 0;
        return h("div", {
          key: item.id,
          className: "sshb-card",
          "data-running": String(hostState.status === "running"),
          "data-expanded": String(hasDetails && isExpanded),
          style: item.hidden ? { opacity: 0.6 } : void 0
        }, [
          h("div", {
            className: "sshb-card-head",
            key: "head",
            "data-expandable": hasDetails ? "true" : "false",
            onClick: onHeaderClick
          }, [
            h("div", { className: "sshb-row", key: "top" }, [
              h("div", { className: "sshb-row-left", key: "l" }, [
                h("input", {
                  key: "col",
                  type: "color",
                  className: "sshb-color-input",
                  title: item.label || item.id,
                  value: accent,
                  onChange: (e) => void patchSettings({ hostColors: { [item.id]: e.target.value } })
                }),
                h("span", { key: "nm", className: "sshb-host-name" }, item.label || item.id),
                h("span", { key: "addr", className: "sshb-host-addr" }, formatHostEndpoint(item)),
                h("span", { key: "src", className: "sshb-pill" }, item.source === "ssh-config" ? t("sourceSshConfig") : t("sourceManual")),
                h("span", { key: "hst", className: "sshb-pill", "data-tone": hostTone }, [
                  hostStatus === "starting" || hostStatus === "deploying" ? h(SpinnerSvg, { key: "sp", size: 10 }) : null,
                  h("span", { key: "tx" }, hostLabel)
                ])
              ]),
              h("div", { className: "sshb-row-right", key: "r" }, [
                hostState.status === "running" ? [
                  h("button", {
                    key: "open",
                    type: "button",
                    className: "sshb-btn",
                    "data-primary": "true",
                    onClick: () => openWorkbenchFor(item.id, { autoStart: false })
                  }, t("btnOpenEmbedded")),
                  h("button", {
                    key: "tab",
                    type: "button",
                    className: "sshb-btn",
                    onClick: () => window.open(hostState.proxyPath || hostState.authUrl || hostState.url, "_blank", "noopener")
                  }, t("btnOpenTab")),
                  h("button", {
                    key: "restart",
                    type: "button",
                    className: "sshb-btn",
                    disabled: isBusy,
                    onClick: () => void runHostAction(item.id, "restart-host")
                  }, t("btnRestart")),
                  h("button", {
                    key: "stop",
                    type: "button",
                    className: "sshb-btn",
                    "data-danger": "true",
                    disabled: isBusy,
                    onClick: () => void runHostAction(item.id, "stop-host")
                  }, t("btnStop"))
                ] : [
                  h("button", {
                    key: "start",
                    type: "button",
                    className: "sshb-btn",
                    "data-primary": "true",
                    disabled: isBusy,
                    onClick: () => void runHostAction(item.id, "start-host")
                  }, probe?.dshReady ? t("btnStart") : t("wbDeployAndStart")),
                  probe?.dshReady ? h("button", {
                    key: "redep",
                    type: "button",
                    className: "sshb-btn",
                    disabled: isBusy,
                    onClick: () => void runHostAction(item.id, "setup-host")
                  }, t("btnRedeploy")) : null
                ],
                h("button", {
                  key: "insp",
                  type: "button",
                  className: "sshb-btn",
                  disabled: isBusy,
                  onClick: () => void runHostAction(item.id, "inspect")
                }, t("btnInspect")),
                item.source === "manual" ? [
                  h("button", {
                    key: "edit",
                    type: "button",
                    className: "sshb-btn",
                    disabled: isBusy,
                    onClick: () => openEditForm(item)
                  }, t("btnEdit")),
                  h("button", {
                    key: "del",
                    type: "button",
                    className: "sshb-btn",
                    "data-danger": "true",
                    disabled: isBusy,
                    onClick: () => void runHostAction(item.id, "remove-host")
                  }, t("btnDelete"))
                ] : null,
                hostState.logs?.length > 0 ? h("button", {
                  key: "log",
                  type: "button",
                  className: "sshb-btn",
                  onClick: () => setOpenLogs((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                }, logsVisible ? t("btnHideLogs") : t("btnLogs")) : null
              ])
            ]),
            hasDetails ? h("button", {
              key: "expand",
              type: "button",
              className: "sshb-expand-btn",
              "aria-expanded": isExpanded ? "true" : "false",
              "aria-controls": detailsId,
              "aria-label": isExpanded ? t("collapseDetails") : t("expandDetails"),
              title: isExpanded ? t("collapseDetails") : t("expandDetails"),
              onClick: (event) => {
                event.stopPropagation();
                toggleHost();
              }
            }, h("svg", {
              className: "sshb-expand-caret",
              viewBox: "0 0 12 12",
              "aria-hidden": true,
              style: { transform: isExpanded ? "rotate(180deg)" : "none" }
            }, h("path", {
              d: "M2.5 4.5L6 8l3.5-3.5",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: 1.5,
              strokeLinecap: "round",
              strokeLinejoin: "round"
            }))) : null
          ]),
          hasDetails && isExpanded ? h("div", { className: "sshb-card-body", id: detailsId, key: "body" }, [
            probe.error ? h("div", { className: "sshb-error", key: "perr" }, probe.error) : null,
            h("div", { className: "sshb-meta-grid", key: "meta" }, [
              h("div", { key: "n", className: "sshb-meta-item" }, [
                h("span", { key: "k", className: "sshb-meta-k" }, t("envNode")),
                h("span", { key: "v", className: "sshb-meta-v" }, probe.nodeVersion || t("envMissing"))
              ]),
              h("div", { key: "d", className: "sshb-meta-item" }, [
                h("span", { key: "k", className: "sshb-meta-k" }, t("envDsh")),
                h("span", { key: "v", className: "sshb-meta-v" }, probe.dshReady ? probe.dshVersion || t("envInstalled") : t("envMissing"))
              ]),
              h("div", { key: "c", className: "sshb-meta-item" }, [
                h("span", { key: "k", className: "sshb-meta-k" }, t("envCliBridge")),
                h("span", { key: "v", className: "sshb-meta-v" }, probe.hasCliBridge ? t("envInstalled") : t("envMissing"))
              ]),
              h("div", { key: "cl", className: "sshb-meta-item" }, [
                h("span", { key: "k", className: "sshb-meta-k" }, t("envClis")),
                h("span", { key: "v", className: "sshb-meta-v" }, probe.clis?.length ? probe.clis.map((c) => c.id).join(", ") : t("envNone"))
              ])
            ])
          ]) : null,
          hostState.lastError ? h("div", { className: "sshb-error", key: "herr" }, hostState.lastError) : null,
          logsVisible && hostState.logs?.length > 0 ? h("pre", { className: "sshb-logs", key: "lpre" }, hostState.logs.join("\n")) : null
        ]);
      })
    ]),
    h("div", { className: "sshb-card", key: "appearance" }, [
      h("div", { className: "sshb-section-title", key: "at" }, t("appearanceHeading")),
      h("div", { className: "sshb-desc", key: "ad" }, t("appearanceDesc")),
      h("div", { className: "sshb-row", key: "mode" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("colorModeLabel")),
        h("div", { className: "sshb-seg", key: "seg" }, [
          h("button", {
            key: "ph",
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String(settings.iconColorMode !== "unified"),
            onClick: () => void patchSettings({ iconColorMode: "per-host" })
          }, t("colorModePerHost")),
          h("button", {
            key: "un",
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String(settings.iconColorMode === "unified"),
            onClick: () => void patchSettings({ iconColorMode: "unified" })
          }, t("colorModeUnified"))
        ])
      ]),
      settings.iconColorMode === "unified" ? h("div", { className: "sshb-row", key: "ucol" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("unifiedColorLabel")),
        h("div", { className: "sshb-swatches", key: "sw" }, [
          ...PRESET_COLORS.map((hex) => h("button", {
            key: hex,
            type: "button",
            className: "sshb-swatch",
            style: { background: hex },
            "data-active": String((settings.iconColor ?? "").toLowerCase() === hex.toLowerCase()),
            onClick: () => void patchSettings({ iconColor: hex })
          })),
          h("input", {
            key: "custom",
            type: "color",
            className: "sshb-color-input",
            value: settings.iconColor ?? "#0EA5E9",
            onChange: (e) => void patchSettings({ iconColor: e.target.value })
          })
        ])
      ]) : null,
      h("label", { className: "sshb-check", key: "badge" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.showHostBadge !== false,
          onChange: (e) => void patchSettings({ showHostBadge: e.target.checked })
        }),
        h("span", { key: "lb" }, t("showBadgeLabel"))
      ])
    ]),
    h("div", { className: "sshb-card", key: "picker" }, [
      h("div", { className: "sshb-section-title", key: "pt" }, t("pickerHeading")),
      h("div", { className: "sshb-row", key: "dtab" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("defaultTabLabel")),
        h("div", { className: "sshb-seg", key: "seg" }, [
          h("button", {
            key: "rem",
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String(settings.defaultPickerTab === "remember"),
            onClick: () => void patchSettings({ defaultPickerTab: "remember" })
          }, t("tabRemember")),
          h("button", {
            key: "ssh",
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String(settings.defaultPickerTab === "ssh"),
            onClick: () => void patchSettings({ defaultPickerTab: "ssh" })
          }, t("tabSsh")),
          h("button", {
            key: "loc",
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String(settings.defaultPickerTab === "local"),
            onClick: () => void patchSettings({ defaultPickerTab: "local" })
          }, t("tabLocal"))
        ])
      ]),
      h("div", { className: "sshb-row", key: "idle" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("idleSleepLabel")),
        h("div", { className: "sshb-seg", key: "seg" }, [
          ...[
            [0, t("idleSleepOff")],
            [15, t("idleSleep15m")],
            [30, t("idleSleep30m")],
            [60, t("idleSleep60m")]
          ].map(([mins, label]) => h("button", {
            key: String(mins),
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String((settings.idleSleepMinutes ?? 0) === mins),
            onClick: () => void patchSettings({ idleSleepMinutes: mins })
          }, label))
        ])
      ]),
      h("div", { className: "sshb-row", key: "hk" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("hostKeyLabel")),
        h("div", { className: "sshb-seg", key: "seg" }, [
          ...[
            ["accept-new", t("hostKeyAcceptNew")],
            ["yes", t("hostKeyYes")],
            ["no", t("hostKeyNo")]
          ].map(([mode, label]) => h("button", {
            key: mode,
            type: "button",
            className: "sshb-seg-btn",
            "data-active": String((settings.strictHostKeyChecking ?? "accept-new") === mode),
            onClick: () => void patchSettings({ strictHostKeyChecking: mode })
          }, label))
        ])
      ]),
      h("label", { className: "sshb-check", key: "sshcfg" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.useSshConfig !== false,
          onChange: (e) => void patchSettings({ useSshConfig: e.target.checked })
        }),
        h("span", { key: "lb" }, t("useSshConfigLabel"))
      ]),
      h("label", { className: "sshb-check", key: "syncdsh" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.syncDshSettings !== false,
          onChange: (e) => void patchSettings({ syncDshSettings: e.target.checked })
        }),
        h("span", { key: "lb" }, t("syncDshSettingsLabel"))
      ]),
      h("label", { className: "sshb-check", key: "synccli" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.syncCliBridge !== false,
          onChange: (e) => void patchSettings({ syncCliBridge: e.target.checked })
        }),
        h("span", { key: "lb" }, t("syncCliBridgeLabel"))
      ]),
      h("label", { className: "sshb-check", key: "synccred" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.syncCredentials !== false,
          onChange: (e) => void patchSettings({ syncCredentials: e.target.checked })
        }),
        h("span", { key: "lb" }, t("syncCredsLabel"))
      ]),
      h("div", { className: "sshb-row", key: "hid" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("hiddenHostsLabel")),
        h("div", { className: "sshb-row-right", key: "r" }, [
          h("input", {
            key: "inp",
            type: "text",
            className: "sshb-input",
            style: { width: "240px" },
            value: hiddenInput,
            onChange: (e) => setHiddenInput(e.target.value)
          }),
          h("button", {
            key: "sv",
            type: "button",
            className: "sshb-btn",
            onClick: () => void patchSettings({
              hiddenHosts: hiddenInput.split(",").map((s) => s.trim()).filter(Boolean)
            })
          }, t("saveHidden"))
        ])
      ])
    ])
  ]);
}

// shared/client/sidebar-portal.js
function useSidebarPortal(attribute, className) {
  const [mountNode, setMountNode] = React.useState(null);
  React.useEffect(() => {
    if (typeof document === "undefined" || !document.body) return;
    const host = document.createElement("div");
    host.className = className;
    host.setAttribute(attribute, "true");
    host.setAttribute("data-workbench-sidebar", "");
    const ensureMounted = () => {
      const list = document.querySelector("[data-sidebar-list-area]");
      const target = list ?? document.querySelector('[class*="regionArea"]');
      const tree = list?.querySelector(":scope > :not([data-workbench-sidebar])");
      if (!target || list && !tree) {
        host.remove();
        return;
      }
      if (host.parentNode !== target || tree && host.compareDocumentPosition(tree) & Node.DOCUMENT_POSITION_FOLLOWING) {
        target.appendChild(host);
      }
    };
    ensureMounted();
    setMountNode(host);
    const observer = typeof MutationObserver === "function" ? new MutationObserver(ensureMounted) : null;
    observer?.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer?.disconnect();
      host.remove();
    };
  }, [attribute, className]);
  return mountNode;
}

// plugins/remote-ssh/src/client/components/sidebar-workspaces.js
var PORTAL_ATTR = "data-sshb-sidebar-root";
function ChevronSvg({ expanded }) {
  return h("svg", {
    className: "sshb-sb-caret",
    viewBox: "0 0 12 12",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style: { transform: expanded ? "rotate(90deg)" : "rotate(0deg)" }
  }, [
    h("path", { key: "p", d: "M4.2 2.5L7.8 6L4.2 9.5" })
  ]);
}
function PlusSvg2() {
  return h("svg", {
    width: 13,
    height: 13,
    viewBox: "0 0 14 14",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round"
  }, [
    h("path", { key: "a", d: "M7 2.5v9M2.5 7h9" })
  ]);
}
function SshSidebarSection({ openSshWorkspace, openSshSession, newSshSession, onWorkspaceContextMenu, t }) {
  const store = useSharedState();
  const data = store.data;
  const visibleHosts = (data?.hosts ?? []).filter((item) => !item.hidden);
  const showBadge = data?.settings?.showHostBadge !== false;
  const items = React.useMemo(() => {
    const out = [];
    const hostIds = new Set(visibleHosts.map((item) => item.id));
    for (const key of Object.keys(data?.sshWorkspaces ?? {})) hostIds.add(key);
    for (const key of Object.keys(store.guestLiveByHost ?? {})) hostIds.add(key);
    for (const hostId of hostIds) {
      const hostInfo = (data?.hosts ?? []).find((item) => item.id === hostId);
      if (hostInfo?.hidden) continue;
      const label = hostInfo?.label || hostId;
      const status = effectiveHostStatus(hostInfo, store.connectingByHost?.[hostId]);
      const hostBusy = isHostConnecting(store, hostInfo, hostId);
      const hostError = !hostBusy ? store.connectErrorByHost?.[hostId] || (status === "error" ? hostInfo?.hostState?.lastError || t("hostError") : null) : null;
      const wsList = workspacesForHost(store, hostId);
      for (const ws of wsList) {
        out.push({
          key: workspaceKey(hostId, ws.path),
          hostId,
          hostLabel: label,
          hostRunning: !hostBusy && status === "running",
          hostBusy,
          hostError,
          hostStatus: status,
          color: colorForHost(data, hostId),
          workspaceId: ws.workspaceId ?? null,
          path: ws.path,
          title: ws.title || ws.path,
          sessions: Array.isArray(ws.sessions) ? ws.sessions : []
        });
      }
    }
    return out;
  }, [
    data,
    visibleHosts,
    store.guestLiveByHost,
    store.connectingByHost,
    store.connectErrorByHost,
    store.warmingFrameByHost,
    store.readyFrameKeyByHost,
    store.frameTickByHost,
    t
  ]);
  if (items.length === 0) return null;
  const anyConnecting = items.some((item) => item.hostBusy);
  const anyDeploying = items.some((item) => item.hostBusy && item.hostStatus === "deploying");
  const toggleExpand = (key) => {
    setSharedState((prev) => ({
      expandedWorkspaces: {
        ...prev.expandedWorkspaces,
        [key]: prev.expandedWorkspaces?.[key] === false
      }
    }));
  };
  return h("div", { className: "sshb-sb-section" }, [
    h("div", { key: "head", className: "sshb-sb-head" }, [
      h("span", { key: "lbl", className: "sshb-sb-head-label" }, [
        h(SshIcon, { key: "ic", size: 13 }),
        h("span", { key: "tx" }, t("sbHeading"))
      ]),
      anyConnecting ? h("span", { key: "conn", className: "sshb-sb-head-status", "aria-live": "polite" }, [
        h(SpinnerSvg, { key: "sp", size: 11, className: "sshb-sb-spinner" }),
        h("span", { key: "tx" }, anyDeploying ? t("hostDeploying") : t("sbConnecting"))
      ]) : null
    ]),
    h("div", { key: "list", className: "sshb-sb-list" }, items.map((item) => {
      const expanded = store.expandedWorkspaces?.[item.key] !== false;
      const isWorkspaceActive = !item.hostBusy && store.sshPanelActive && store.activeTarget?.hostId === item.hostId && (item.workspaceId !== null && store.activeTarget?.workspaceId === item.workspaceId || store.activeTarget?.path === item.path);
      const hasRunning = !item.hostBusy && item.hostRunning && item.sessions.some((s) => s.running);
      const busyLabel = item.hostStatus === "deploying" ? t("hostDeploying") : t("sbConnecting");
      return h("div", {
        key: item.key,
        className: "sshb-sb-ws-group",
        "data-busy": String(item.hostBusy)
      }, [
        h("div", {
          key: "row",
          className: "sshb-sb-ws-row",
          "data-active": String(isWorkspaceActive && !store.activeTarget?.sessionId),
          "data-busy": String(item.hostBusy),
          "aria-disabled": item.hostBusy ? "true" : void 0,
          "aria-busy": item.hostBusy ? "true" : void 0,
          title: item.hostBusy ? `${item.hostLabel}:${item.path} \xB7 ${busyLabel}` : `${item.hostLabel}:${item.path}`,
          onClick: (e) => {
            if (item.hostBusy) {
              e?.preventDefault?.();
              e?.stopPropagation?.();
              return;
            }
            setSharedState((prev) => ({
              expandedWorkspaces: { ...prev.expandedWorkspaces, [item.key]: true }
            }));
            openSshWorkspace(item.hostId, { workspaceId: item.workspaceId, path: item.path });
          },
          onContextMenu: (e) => {
            if (item.hostBusy) {
              e?.preventDefault?.();
              e?.stopPropagation?.();
              return;
            }
            if (typeof onWorkspaceContextMenu !== "function") return;
            e.preventDefault();
            e.stopPropagation();
            onWorkspaceContextMenu(item, { x: e.clientX, y: e.clientY });
          }
        }, [
          h("button", {
            key: "car",
            type: "button",
            className: "sshb-sb-caret-btn",
            disabled: item.hostBusy,
            "aria-label": expanded ? t("collapseDetails") : t("expandDetails"),
            onClick: (e) => {
              e?.stopPropagation?.();
              if (item.hostBusy) return;
              toggleExpand(item.key);
            }
          }, [h(ChevronSvg, { key: "c", expanded })]),
          h("span", { key: "ic", className: "sshb-sb-folder", style: { color: item.color } }, [
            h(FolderSvg, { key: "f", size: 15, color: item.color })
          ]),
          h("span", { key: "nm", className: "sshb-sb-title" }, item.title),
          showBadge ? h("span", {
            key: "bg",
            className: "sshb-sb-badge",
            style: {
              color: item.color,
              background: `color-mix(in srgb, ${item.color} 14%, transparent)`,
              borderColor: `color-mix(in srgb, ${item.color} 32%, transparent)`
            }
          }, item.hostLabel) : null,
          item.hostBusy ? h("span", {
            key: "busy",
            className: "sshb-sb-busy",
            title: busyLabel,
            role: "status",
            "aria-label": busyLabel
          }, [
            h(SpinnerSvg, { key: "sp", size: 13, className: "sshb-sb-spinner" })
          ]) : hasRunning ? h("span", { key: "run", className: "sshb-sb-pulse", title: t("hostRunning") }) : item.hostRunning ? h("span", { key: "on", className: "sshb-sb-live-dot", title: t("hostRunning") }) : item.hostError ? h("span", { key: "err", className: "sshb-sb-error-dot", title: item.hostError }) : null,
          !item.hostBusy ? h("span", { key: "acts", className: "sshb-sb-actions" }, [
            h("button", {
              key: "new",
              type: "button",
              className: "sshb-sb-icon-btn",
              title: t("sbNewSession"),
              "aria-label": t("sbNewSession"),
              onClick: (e) => {
                e.stopPropagation();
                newSshSession(item.hostId, { workspaceId: item.workspaceId, path: item.path });
              }
            }, [h(PlusSvg2, { key: "p" })])
          ]) : null
        ]),
        expanded && item.sessions.length > 0 ? h("div", { key: "sess", className: "sshb-sb-sessions" }, item.sessions.map((sess) => {
          const isSessionActive = !item.hostBusy && store.sshPanelActive && store.activeTarget?.hostId === item.hostId && store.activeTarget?.sessionId === sess.sessionId;
          const label = sess.title && sess.title.trim() !== "" ? sess.title : t("sbUntitledSession");
          return h("button", {
            key: sess.sessionId,
            type: "button",
            className: "sshb-sb-sess-row",
            disabled: item.hostBusy,
            "data-active": String(isSessionActive),
            "data-busy": String(item.hostBusy),
            "aria-disabled": item.hostBusy ? "true" : void 0,
            title: item.hostBusy ? `${label} \xB7 ${busyLabel}` : label,
            onClick: (e) => {
              if (item.hostBusy) {
                e?.preventDefault?.();
                return;
              }
              openSshSession(item.hostId, {
                workspaceId: item.workspaceId,
                path: item.path,
                sessionId: sess.sessionId
              });
            }
          }, [
            !item.hostBusy && item.hostRunning && sess.running ? h("span", { key: "p", className: "sshb-sb-pulse" }) : null,
            h("span", { key: "t", className: "sshb-sb-sess-title" }, label)
          ]);
        })) : null
      ]);
    }))
  ]);
}
function SshSidebarPortal(props) {
  const mountNode = useSidebarPortal(PORTAL_ATTR, "sshb-sb-portal-host");
  if (mountNode === null) return null;
  return ReactDOM.createPortal(h(SshSidebarSection, props), mountNode);
}

// plugins/remote-ssh/src/client/components/workbench-panel.js
function SshWorkbenchPanel({ t }) {
  const store = useSharedState();
  const data = store.data;
  const visibleHosts = (data?.hosts ?? []).filter((item) => !item.hidden);
  const selectedId = store.selectedHost ?? visibleHosts[0]?.id ?? null;
  const selected = visibleHosts.find((item) => item.id === selectedId) ?? visibleHosts[0] ?? null;
  const [actionBusy, setActionBusy] = React.useState(false);
  const [actionError, setActionError] = React.useState(null);
  React.useEffect(() => {
    if (!store.loaded) void refreshState();
  }, [store.loaded]);
  const activeHostId = selected?.id ?? selectedId;
  const activeHostLabel = selected?.label || activeHostId || "SSH";
  const pendingPhase = activeHostId ? store.connectingByHost?.[activeHostId] ?? null : null;
  const hostStatus = effectiveHostStatus(selected, pendingPhase);
  React.useEffect(() => {
    if (hostStatus !== "deploying" && hostStatus !== "starting") return void 0;
    const id = setInterval(() => {
      void refreshState();
    }, 1e3);
    return () => clearInterval(id);
  }, [hostStatus]);
  React.useEffect(() => {
    if (selected?.id && hostStatus === "running") {
      ensureHostMounted(selected.id);
    }
  }, [selected?.id, hostStatus]);
  const runHostAction = async (action, targetHostId) => {
    if (!targetHostId || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    if (action === "start-host" || action === "setup-host") {
      const targetInfo = visibleHosts.find((item) => item.id === targetHostId);
      const phase = action === "setup-host" || targetInfo?.probe && !targetInfo.probe.dshReady ? "deploying" : "starting";
      setHostConnecting(targetHostId, phase);
    }
    try {
      const res = await api("POST", { action, hostId: targetHostId });
      if (res.state) setSharedState({ data: res.state });
      else await refreshState();
      if (res.ok === false && res.error) {
        setActionError(res.error);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setActionError(message);
      setHostConnectError(targetHostId, message);
      await refreshState();
    } finally {
      if (action === "start-host" || action === "setup-host") {
        setHostConnecting(targetHostId, null);
      }
      setActionBusy(false);
    }
  };
  if (!store.loaded) {
    return h("div", { className: "sshb-wb" }, [
      h("style", { key: "s" }, remote_ssh_default),
      h("div", { className: "sshb-wb-empty", key: "l", "data-state": "loading" }, [
        h(SshLoader, { key: "ld", size: 52, iconSize: 22 }),
        h("div", { key: "tx", className: "sshb-desc" }, t("readingHost"))
      ])
    ]);
  }
  if (visibleHosts.length === 0 || selected === null) {
    if (activeHostId && (pendingPhase === "starting" || pendingPhase === "deploying")) {
      return h("div", { className: "sshb-wb" }, [
        h("style", { key: "s" }, remote_ssh_default),
        h("div", { className: "sshb-wb-empty", key: "conn", "data-state": pendingPhase }, [
          h(SshLoader, { key: "ld", size: 56, iconSize: 24 }),
          h("h2", { key: "h", className: "sshb-title" }, pendingPhase === "deploying" ? t("wbDeployingTitle", { host: activeHostLabel }) : t("wbConnectingTitle", { host: activeHostLabel })),
          h("div", { key: "hint", className: "sshb-loading-status" }, [
            h(SpinnerSvg, { key: "sp", size: 14 }),
            h("span", { key: "tx" }, pendingPhase === "deploying" ? t("wbDeployingHint", { host: activeHostLabel }) : t("wbStartingHint", { host: activeHostLabel }))
          ])
        ])
      ]);
    }
    return h("div", { className: "sshb-wb" }, [
      h("style", { key: "s" }, remote_ssh_default),
      h("div", { className: "sshb-wb-empty", key: "e" }, [
        h("div", { key: "m", className: "sshb-desc" }, t("wbNoHosts")),
        h("button", { key: "r", type: "button", className: "sshb-btn", onClick: () => void refreshState() }, t("refresh"))
      ])
    ]);
  }
  const hostState = selected.hostState ?? { status: "stopped", url: null, logs: [] };
  const probe = selected.probe ?? null;
  const isConnecting = hostStatus === "deploying" || hostStatus === "starting";
  const connectError = store.connectErrorByHost?.[selected.id] ?? null;
  if (hostState.status === "running" && hostState.url) {
    return h("div", { className: "sshb-wb" }, [
      h("style", { key: "s" }, remote_ssh_default),
      h("div", {
        key: "stage",
        className: "sshb-stage",
        "data-sshb-stage": "true",
        "data-host": selected.id
      }, [
        h("div", { key: "loading-bg", className: "sshb-wb-empty", "data-state": "connecting" }, [
          h(SshLoader, { key: "ld", size: 56, iconSize: 24 }),
          h("h2", { key: "h", className: "sshb-title" }, t("wbConnectingTitle", { host: activeHostLabel })),
          h("div", { key: "tx", className: "sshb-loading-status" }, [
            h(SpinnerSvg, { key: "sp", size: 14 }),
            h("span", { key: "st" }, t("wbConnectingHint", { host: activeHostLabel }))
          ]),
          h("div", { key: "acts", className: "sshb-row-right" }, [
            h("button", {
              key: "reload",
              type: "button",
              className: "sshb-btn",
              onClick: () => bumpFrameTick(selected.id)
            }, t("wbReloadFrame")),
            h("button", {
              key: "tab",
              type: "button",
              className: "sshb-btn",
              onClick: () => window.open(hostState.proxyPath || hostState.authUrl || hostState.url, "_blank", "noopener")
            }, t("btnOpenTab"))
          ])
        ])
      ])
    ]);
  }
  const displayError = isConnecting ? null : actionError || connectError || hostState.lastError;
  return h("div", { className: "sshb-wb" }, [
    h("style", { key: "s" }, remote_ssh_default),
    h("div", { className: "sshb-wb-empty", key: "setup", "data-state": hostStatus }, [
      isConnecting ? h(SshLoader, { key: "ld", size: 56, iconSize: 24 }) : h(SshIcon, { key: "ic", size: 36 }),
      h("h2", { key: "h", className: "sshb-title" }, isConnecting ? hostStatus === "deploying" ? t("wbDeployingTitle", { host: activeHostLabel }) : t("wbConnectingTitle", { host: activeHostLabel }) : t("wbSetupTitle", { host: activeHostLabel })),
      isConnecting ? h("div", { key: "hint", className: "sshb-loading-status" }, [
        h(SpinnerSvg, { key: "sp", size: 14 }),
        h("span", { key: "tx" }, hostStatus === "deploying" ? t("wbDeployingHint", { host: activeHostLabel }) : t("wbStartingHint", { host: activeHostLabel }))
      ]) : h("p", { key: "d", className: "sshb-desc" }, t("wbSetupDesc", { host: activeHostLabel })),
      displayError ? h("div", { key: "err", className: "sshb-error", style: { width: "100%", textAlign: "left" } }, displayError) : null,
      probe ? h("div", { key: "meta", className: "sshb-meta-grid", style: { width: "100%", textAlign: "left" } }, [
        h("div", { key: "n", className: "sshb-meta-item" }, [
          h("span", { key: "k", className: "sshb-meta-k" }, t("envNode")),
          h("span", { key: "v", className: "sshb-meta-v" }, probe.nodeVersion || t("envMissing"))
        ]),
        h("div", { key: "dsh", className: "sshb-meta-item" }, [
          h("span", { key: "k", className: "sshb-meta-k" }, t("envDsh")),
          h("span", { key: "v", className: "sshb-meta-v" }, probe.dshReady ? probe.dshVersion || t("envInstalled") : t("envMissing"))
        ]),
        h("div", { key: "cb", className: "sshb-meta-item" }, [
          h("span", { key: "k", className: "sshb-meta-k" }, t("envCliBridge")),
          h("span", { key: "v", className: "sshb-meta-v" }, probe.hasCliBridge ? t("envInstalled") : t("envMissing"))
        ]),
        h("div", { key: "clis", className: "sshb-meta-item" }, [
          h("span", { key: "k", className: "sshb-meta-k" }, t("envClis")),
          h("span", { key: "v", className: "sshb-meta-v" }, probe.clis?.length ? probe.clis.map((c) => c.id).join(", ") : t("envNone"))
        ])
      ]) : null,
      isConnecting ? null : h("button", {
        key: "go",
        type: "button",
        className: "sshb-btn",
        "data-primary": "true",
        disabled: actionBusy,
        onClick: () => void runHostAction("start-host", selected.id)
      }, probe?.dshReady ? t("btnStart") : t("wbDeployAndStart")),
      hostState.logs?.length > 0 ? h("pre", { key: "inline-logs", className: "sshb-logs", style: { width: "100%", textAlign: "left" } }, hostState.logs.join("\n")) : null
    ])
  ]);
}

// plugins/remote-ssh/src/client/features/guest-embed.js
var EMBED_CSS = `
html[data-sshb-embedded="1"] [class*="sidebarCol"],
html[data-sshb-embedded="1"] [class*="handle"][data-side="sidebar"],
html[data-sshb-embedded="1"] [data-shell-leading],
html[data-sshb-embedded="1"] [data-sidebar-mask],
html[data-sshb-embedded="1"] [data-windows-menu] {
  display: none !important;
}
html[data-sshb-embedded="1"] {
  --dsh-windows-titlebar-height: 0px !important;
  --dsh-frame-top-clearance: 0px !important;
  --dsh-frame-chrome-top: 0px !important;
}
html[data-sshb-embedded="1"] [class*="frame"] > [class*="centerCol"] {
  grid-column: 1 / 3 !important;
  border-radius: 0 !important;
  border-left: none !important;
}
html[data-sshb-embedded="1"] [class*="frame"] {
  padding-top: 0 !important;
  --dsh-frame-leading-clearance: 0px !important;
}
html[data-sshb-embedded="1"] [class*="frame"]::before {
  display: none !important;
}
`;
function normalizePath(value) {
  const raw = String(value ?? "").trim().replace(/\\/g, "/");
  if (raw === "" || raw === "/") return "/";
  return raw.replace(/\/+$/, "") || "/";
}
function getService2(context, name) {
  if (context == null) return void 0;
  if (typeof context.get === "function") {
    const svc = context.get(name);
    if (svc !== void 0) return svc;
  }
  return context[name];
}
function isEmbeddedContext() {
  try {
    const search = typeof window?.location?.search === "string" ? window.location.search : "";
    const hash = typeof window?.location?.hash === "string" ? window.location.hash : "";
    if (search.includes("sshb_embed=1") || hash.includes("sshb_embed=1")) return true;
    if (typeof window !== "undefined" && window.self !== window.top) return true;
  } catch {
    return true;
  }
  return false;
}
function readBootQuery() {
  try {
    const searchParams = new URLSearchParams(window?.location?.search ?? "");
    const rawHash = typeof window?.location?.hash === "string" ? window.location.hash.replace(/^#/, "") : "";
    const hashParams = new URLSearchParams(rawHash);
    const getParam = (key) => hashParams.get(key) || searchParams.get(key) || null;
    return {
      parentOrigin: getParam("sshb_parent_origin"),
      workspaceId: getParam("sshb_workspace"),
      path: getParam("sshb_path"),
      sessionId: getParam("sshb_session"),
      theme: getParam("sshb_theme")
    };
  } catch {
    return { parentOrigin: null, workspaceId: null, path: null, sessionId: null, theme: null };
  }
}
function installGuestEmbedBridge(context) {
  if (!isEmbeddedContext()) return () => {
  };
  const guestHost = globalThis.__DSH_WORKBENCH_REMOTE_SSH__?.guestHost ?? "SSH";
  const query = readBootQuery();
  let targetParentOrigin = isTrustedEmbedOrigin(query.parentOrigin) ? query.parentOrigin : "*";
  const rootEl = document.documentElement;
  if (rootEl?.dataset) rootEl.dataset.sshbEmbedded = "1";
  let styleEl = document.getElementById(EMBED_STYLE_TAG_ID);
  if (styleEl === null && document.head !== null && typeof document.createElement === "function") {
    styleEl = document.createElement("style");
    styleEl.id = EMBED_STYLE_TAG_ID;
    styleEl.textContent = EMBED_CSS;
    document.head.appendChild(styleEl);
  }
  const postToParent = (payload) => {
    try {
      if (window?.parent && window.parent !== window) {
        window.parent.postMessage({ source: MSG_SOURCE_GUEST, hostId: guestHost, ...payload }, targetParentOrigin);
      }
    } catch {
    }
  };
  const applyThemePreference = (preference) => {
    if (typeof preference !== "string" || preference === "") return;
    const theme = getService2(context, "theme");
    if (theme === void 0 || typeof theme.setTheme !== "function") return;
    try {
      const current = theme.getTheme?.()?.preference;
      if (current !== preference) theme.setTheme(preference);
    } catch {
    }
  };
  let disposed = false;
  let pendingNav = null;
  let navInProgress = false;
  let navFlushTimer = null;
  if (query.sessionId) {
    pendingNav = { type: "select-session", sessionId: query.sessionId, workspaceId: query.workspaceId, path: query.path };
  } else if (query.workspaceId || query.path) {
    pendingNav = { type: "select-workspace", workspaceId: query.workspaceId, path: query.path };
  }
  const findWorkspace = (items, workspaceId, path) => {
    if (!Array.isArray(items)) return null;
    if (typeof workspaceId === "string" && workspaceId !== "") {
      const byId = items.find((w) => w.workspaceId === workspaceId);
      if (byId !== void 0) return byId;
    }
    if (typeof path === "string" && path !== "") {
      const norm = normalizePath(path);
      const byPath = items.find((w) => normalizePath(w.path) === norm);
      if (byPath !== void 0) return byPath;
    }
    return null;
  };
  const resolveNavigationPlan = (cmd) => {
    const workspacesSvc = getService2(context, "workspaces");
    const sessionsSvc = getService2(context, "sessions");
    const uiWorkspace = getService2(context, "uiWorkspace");
    const layout = getService2(context, "layout");
    if (workspacesSvc?.list === void 0 || uiWorkspace === void 0) {
      return { status: "wait" };
    }
    const wsSnap = workspacesSvc.list.getSnapshot?.() ?? { phase: "idle", items: [], archivedSessionIds: [] };
    const sessSnap = sessionsSvc?.list?.getSnapshot?.() ?? { phase: "ready", ids: [], byId: {} };
    if (cmd.type === "select-session" && typeof cmd.sessionId === "string" && cmd.sessionId !== "") {
      if (sessSnap.phase !== "ready" && sessSnap.byId?.[cmd.sessionId] === void 0) {
        return { status: "wait" };
      }
      return { status: "run", kind: "open-session", sessionId: cmd.sessionId, uiWorkspace, layout };
    }
    if (wsSnap.phase !== "ready" && (wsSnap.items?.length ?? 0) === 0) {
      return { status: "wait" };
    }
    const target = findWorkspace(wsSnap.items, cmd.workspaceId, cmd.path);
    if (target === null) {
      return wsSnap.phase === "ready" ? { status: "drop" } : { status: "wait" };
    }
    if (cmd.type === "new-session") {
      return { status: "run", kind: "new-session", workspaceId: target.workspaceId, uiWorkspace, layout };
    }
    const candidateIds = Array.isArray(target.sessionIds) ? target.sessionIds : [];
    if (candidateIds.length > 0 && sessSnap.phase !== "ready") {
      return { status: "wait" };
    }
    const archived = new Set(Array.isArray(wsSnap.archivedSessionIds) ? wsSnap.archivedSessionIds : []);
    const byId = sessSnap.byId ?? {};
    let bestSession = null;
    let bestTs = -1;
    for (const id of candidateIds) {
      if (archived.has(id)) continue;
      const row = byId[id];
      if (row === void 0 || row.blank) continue;
      const ts = typeof row.updatedAt === "number" ? row.updatedAt : 0;
      if (bestSession === null || ts > bestTs) {
        bestSession = id;
        bestTs = ts;
      }
    }
    if (bestSession !== null && typeof uiWorkspace.openSession === "function") {
      return { status: "run", kind: "open-session", sessionId: bestSession, uiWorkspace, layout };
    }
    return { status: "run", kind: "open-workspace", workspaceId: target.workspaceId, uiWorkspace, layout };
  };
  const runNavigationPlan = (plan) => {
    try {
      plan.layout?.selectPanel?.(null);
    } catch {
    }
    if (plan.kind === "open-session") {
      plan.uiWorkspace.openSession?.(plan.sessionId);
      return;
    }
    if (plan.kind === "new-session") {
      if (typeof plan.uiWorkspace.openWorkspace === "function") {
        void plan.uiWorkspace.openWorkspace(plan.workspaceId).catch(() => {
        });
      } else {
        plan.uiWorkspace.startSession?.(plan.workspaceId);
      }
      return;
    }
    if (plan.kind === "open-workspace" && typeof plan.uiWorkspace.openWorkspace === "function") {
      void plan.uiWorkspace.openWorkspace(plan.workspaceId).catch(() => {
      });
    }
  };
  const scheduleNavFlush = () => {
    if (disposed || pendingNav === null || navFlushTimer !== null) return;
    navFlushTimer = setTimeout(() => {
      navFlushTimer = null;
      if (!disposed) flushPendingNav();
    }, 0);
  };
  const flushPendingNav = () => {
    if (disposed || pendingNav === null || navInProgress) return;
    const cmd = pendingNav;
    const plan = resolveNavigationPlan(cmd);
    if (plan.status === "wait") return;
    pendingNav = null;
    if (plan.status === "drop") return;
    navInProgress = true;
    try {
      runNavigationPlan(plan);
    } catch {
    } finally {
      navInProgress = false;
      if (pendingNav !== null) scheduleNavFlush();
    }
  };
  let lastDigest = "";
  let syncTimer = null;
  const emitStateSync = (force = false) => {
    const workspacesSvc = getService2(context, "workspaces");
    const sessionsSvc = getService2(context, "sessions");
    const wsSnap = workspacesSvc?.list?.getSnapshot?.();
    if (wsSnap === void 0) return;
    const sessSnap = sessionsSvc?.list?.getSnapshot?.() ?? { ids: [], byId: {} };
    const byId = sessSnap.byId ?? {};
    const archived = new Set(Array.isArray(wsSnap.archivedSessionIds) ? wsSnap.archivedSessionIds : []);
    let activeSessionId = null;
    let activeWorkspaceId = null;
    let hasRunningSessions = false;
    for (const row of Object.values(byId)) {
      if (row === null || typeof row !== "object") continue;
      if (row.running === true) hasRunningSessions = true;
      if ((row.retainedBy?.mainView ?? 0) > 0) {
        activeSessionId = row.sessionId ?? row.id ?? activeSessionId;
      }
    }
    const workspaces = (Array.isArray(wsSnap.items) ? wsSnap.items : []).map((ws) => {
      const sessionIds = Array.isArray(ws.sessionIds) ? ws.sessionIds : [];
      if (activeSessionId !== null && sessionIds.includes(activeSessionId)) {
        activeWorkspaceId = ws.workspaceId;
      }
      const sessions = sessionIds.filter((id) => !archived.has(id)).map((id) => {
        const row = byId[id];
        if (row === void 0) return null;
        return {
          sessionId: id,
          title: typeof row.title === "string" ? row.title : "",
          blank: row.blank === true,
          running: row.running === true,
          updatedAt: typeof row.updatedAt === "number" ? row.updatedAt : null
        };
      }).filter((item) => item !== null && (!item.blank || item.sessionId === activeSessionId)).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)).slice(0, 40);
      return {
        workspaceId: ws.workspaceId,
        path: ws.path,
        title: ws.title,
        sessions
      };
    });
    const payload = {
      type: "state-sync",
      phase: wsSnap.phase ?? "ready",
      activeWorkspaceId,
      activeSessionId,
      hasRunningSessions,
      workspaces
    };
    const digest = JSON.stringify(payload);
    if (!force && digest === lastDigest) return;
    lastDigest = digest;
    postToParent(payload);
  };
  const scheduleSync = () => {
    if (disposed) return;
    if (pendingNav !== null) scheduleNavFlush();
    if (syncTimer !== null) return;
    syncTimer = setTimeout(() => {
      syncTimer = null;
      if (!disposed) emitStateSync(false);
    }, 100);
  };
  const onMessage = (event) => {
    if (disposed) return;
    if (!isTrustedEmbedOrigin(event?.origin)) return;
    const data = event?.data;
    if (data === null || typeof data !== "object" || data.source !== MSG_SOURCE_CONTROLLER) return;
    targetParentOrigin = event.origin;
    if (data.type === "set-theme") {
      applyThemePreference(data.preference);
      return;
    }
    if (data.type === "request-sync") {
      emitStateSync(true);
      return;
    }
    if (data.type === "select-workspace" || data.type === "select-session" || data.type === "new-session") {
      pendingNav = data;
      flushPendingNav();
      setTimeout(() => {
        if (!disposed) emitStateSync(true);
      }, 180);
    }
  };
  if (typeof window?.addEventListener === "function") {
    window.addEventListener("message", onMessage);
  }
  const unsubWorkspaces = getService2(context, "workspaces")?.list?.subscribe?.(scheduleSync);
  const unsubSessions = getService2(context, "sessions")?.list?.subscribe?.(scheduleSync);
  if (query.theme) applyThemePreference(query.theme);
  postToParent({ type: "ready" });
  scheduleSync();
  return () => {
    disposed = true;
    if (navFlushTimer !== null) {
      clearTimeout(navFlushTimer);
      navFlushTimer = null;
    }
    if (syncTimer !== null) {
      clearTimeout(syncTimer);
      syncTimer = null;
    }
    if (typeof window?.removeEventListener === "function") {
      window.removeEventListener("message", onMessage);
    }
    if (typeof unsubWorkspaces === "function") unsubWorkspaces();
    if (typeof unsubSessions === "function") unsubSessions();
    if (rootEl?.dataset) delete rootEl.dataset.sshbEmbedded;
    if (styleEl !== null && styleEl.parentNode !== null) {
      styleEl.parentNode.removeChild(styleEl);
    }
  };
}

// shared/client/i18n.js
function createI18n({ en, zh, namespace = null }) {
  function dictFor2(context) {
    try {
      const locale = context?.locale?.getLocale?.();
      const id = String(locale?.active ?? locale?.id ?? "en");
      return id.toLowerCase().startsWith("zh") ? zh : en;
    } catch {
      return en;
    }
  }
  function makeTranslate2(context) {
    const fallback = dictFor2(context);
    let bound;
    if (namespace !== null) {
      try {
        bound = context?.locale?.bind?.(namespace);
      } catch {
        bound = void 0;
      }
    }
    return (key, values) => {
      let text;
      if (typeof bound === "function") {
        try {
          const translated = bound(key);
          text = typeof translated === "string" && translated !== "" && translated !== key ? translated : void 0;
        } catch {
          text = void 0;
        }
      }
      if (text === void 0) text = fallback[key] ?? en[key] ?? key;
      if (values !== void 0) {
        for (const [name, value] of Object.entries(values)) {
          text = text.split(`{${name}}`).join(String(value));
        }
      }
      return text;
    };
  }
  function withTranslate2(context, Component, props = {}) {
    return function Translated(props_) {
      const merged = { ...props, ...props_ };
      const [tick, setTick] = React.useState(0);
      React.useEffect(() => {
        let dispose;
        try {
          dispose = context?.locale?.subscribe?.(() => setTick((value) => value + 1));
        } catch {
          dispose = void 0;
        }
        return () => {
          if (typeof dispose === "function") dispose();
        };
      }, []);
      const t = React.useMemo(() => makeTranslate2(context), [context, tick]);
      return h(Component, { ...merged, t });
    };
  }
  return { dictFor: dictFor2, makeTranslate: makeTranslate2, withTranslate: withTranslate2 };
}

// plugins/remote-ssh/src/client/i18n/en.js
var EN = {
  sectionTitle: "Remote SSH",
  sectionDesc: "Deploy and run native Linux DSH Hosts on remote SSH Linux servers, tunneled via SSH local port forwarding and embedded framelessly in one unified sidebar.",
  refresh: "Refresh",
  refreshing: "Checking\u2026",
  hostsHeading: "SSH Hosts & Remote Linux DSH Hosts",
  hostsEmpty: 'No SSH hosts configured yet. Click "Add SSH Host" below or enable ~/.ssh/config auto-discovery.',
  addHostTitle: "Add SSH Host",
  editHostTitle: "Edit SSH Host",
  btnAddHost: "+ Add SSH Host",
  btnEdit: "Edit",
  btnDelete: "Delete",
  btnSaveHost: "Save Host",
  btnCancel: "Cancel",
  quickParseLabel: "Quick-paste SSH command (optional)",
  quickParsePlaceholder: "e.g. ssh -p 2222 -i ~/.ssh/id_ed25519 dev@192.168.1.50",
  quickParseBtn: "Parse",
  fieldAlias: "Display Name / ID",
  fieldAliasPlaceholder: "e.g. dev-gpu",
  fieldHost: "Hostname / IP",
  fieldHostPlaceholder: "e.g. 192.168.1.50 or dev.example.com",
  fieldPort: "Port",
  fieldUser: "Username",
  fieldUserPlaceholder: "Defaults to local user or SSH config",
  fieldIdentity: "Identity File (optional)",
  fieldIdentityPlaceholder: "e.g. ~/.ssh/id_ed25519",
  fieldProxyJump: "ProxyJump (optional)",
  fieldProxyJumpPlaceholder: "e.g. bastion or user@jump:22",
  fieldExtraArgs: "Extra SSH Args (optional)",
  fieldExtraArgsPlaceholder: "e.g. -o ForwardAgent=yes",
  sourceManual: "Custom",
  sourceSshConfig: "SSH Config",
  guestTitle: "Running on Remote SSH ({host})",
  guestDesc: "This DeepSeek Harness Host is running natively on a remote Linux server via SSH. Workspace icons use your Remote SSH accent style, and CLI connections manage CLIs installed on this server.",
  hostRunning: "Host Running",
  hostStarting: "Connecting\u2026",
  hostDeploying: "Deploying\u2026",
  hostStopped: "Host Stopped",
  hostError: "Host Error",
  hostNotDeployed: "Not Deployed",
  btnDeploy: "Deploy Remote Host",
  btnRedeploy: "Redeploy",
  btnStart: "Connect & Start",
  btnStop: "Disconnect",
  btnRestart: "Restart",
  btnOpenEmbedded: "Open Workbench",
  btnOpenTab: "Open in Tab",
  btnLogs: "Logs",
  btnHideLogs: "Hide Logs",
  btnInspect: "Test Connection",
  expandDetails: "Expand environment details",
  collapseDetails: "Collapse environment details",
  envNode: "Linux Node",
  envDsh: "Linux DSH",
  envCliBridge: "CLI Bridge",
  envClis: "Remote CLIs",
  envMissing: "Not installed",
  envInstalled: "Installed",
  envNone: "None detected",
  appearanceHeading: "Workspace Icon Colors",
  appearanceDesc: "Give Remote SSH workspaces a distinct folder icon color in the sidebar and workspace picker.",
  colorModeLabel: "Color strategy",
  colorModePerHost: "Per SSH host",
  colorModeUnified: "Unified SSH color",
  unifiedColorLabel: "SSH icon color",
  showBadgeLabel: "Show SSH host badge next to remote workspace titles",
  pickerHeading: "Connection, Add Workspace & Sync Options",
  defaultTabLabel: "Default Add Workspace tab",
  tabRemember: "Remember last choice",
  tabSsh: "Remote SSH directory",
  tabLocal: "Local folder",
  idleSleepLabel: "Idle remote Host auto-sleep",
  idleSleepOff: "Off",
  idleSleep15m: "15m",
  idleSleep30m: "30m",
  idleSleep60m: "60m",
  hostKeyLabel: "Host key verification (StrictHostKeyChecking)",
  hostKeyAcceptNew: "Trust on first connect (accept-new)",
  hostKeyYes: "Strict (yes)",
  hostKeyNo: "Disable (no)",
  useSshConfigLabel: "Auto-discover SSH hosts from ~/.ssh/config",
  syncDshSettingsLabel: "Sync local DSH settings to remote SSH Hosts automatically (theme, fonts, language, chat view, permission presets, default model, etc.)",
  syncCliBridgeLabel: "Auto-install CLI Connections (@dsh-workbench/cli-bridge) on remote Hosts so each server uses its own CLIs",
  syncCredsLabel: "Copy local DeepSeek credentials to remote server on first deploy (when missing)",
  hiddenHostsLabel: "Hidden ~/.ssh/config hosts (comma-separated)",
  saveHidden: "Save",
  // Directory flow modal
  addTitle: "Add Workspace",
  modeLocal: "Local Folder",
  modeSsh: "Remote SSH",
  localPromptTitle: "Choose a local folder",
  localPromptDesc: "Opens the native directory chooser dialog.",
  localPickBtn: "Choose Local Folder\u2026",
  localPicking: "Waiting for folder selection\u2026",
  sshPathPlaceholder: "/home/user/project",
  sshGo: "Go",
  sshUp: "Up",
  sshNewFolder: "New folder",
  sshFolderNamePlaceholder: "Folder name",
  sshCreate: "Create",
  sshCancel: "Cancel",
  sshShowHidden: "Show hidden",
  sshLoadingDir: "Loading remote directories\u2026",
  sshEmptyDir: "No subdirectories in this folder.",
  sshAddBtn: "Add SSH Workspace",
  sshAdding: "Adding\u2026",
  sshNativeRunHint: "Runs natively via SSH on {host}:{path}",
  sshChecking: "Inspecting remote Linux environment over SSH\u2026",
  sshNotReadyTitle: "Linux DSH Host is not deployed on {host}",
  sshNotReadyDesc: "Add Remote SSH workspaces after installing the Linux DSH Host on this server. Deployment installs a portable Linux Node.js and DSH Host automatically without sudo (requires passwordless SSH key / ssh-agent).",
  sshNotReadyHint: "Finish the install below, then browse and select a remote Linux directory.",
  sshDeployBtn: "Deploy & Start Remote Host",
  sshDeployingHint: "Deploying the Linux DSH Host on {host}\u2026",
  sshHostRunningPill: "Host running",
  sshHostDeployedPill: "Host deployed",
  sshHostMissingPill: "Not deployed",
  sshUnavailableHint: "Manage SSH hosts in Settings \u2192 Remote SSH.",
  // Workbench panel
  wbTitle: "Remote SSH Workbench",
  wbNoHosts: "No SSH hosts found. Add one in Settings \u2192 Remote SSH or configure ~/.ssh/config.",
  wbSetupTitle: "Remote Linux DSH Host is not running on {host}",
  wbSetupDesc: "A native Linux DeepSeek Harness Host runs directly on {host} \u2014 with Linux bash, the Landlock sandbox, a Linux PTY terminal, fast Git diff, and the AI CLIs installed on that server.",
  wbConnectingTitle: "Connecting to {host} Linux DSH Host",
  wbDeployingTitle: "Deploying Linux DSH Host on {host}",
  wbDeployAndStart: "Deploy & Start Remote Host",
  wbStartingHint: "Starting remote Linux DSH Host over SSH tunnel ({host})\u2026",
  wbDeployingHint: "Deploying Linux Node / @deepseek-ai/dsh / plugins on {host}\u2026",
  wbReloadFrame: "Reload View",
  wbConnectingHint: "Connecting to native Linux DSH Host ({host}) via SSH tunnel\u2026",
  // Unified sidebar
  sbHeading: "SSH Workspaces",
  sbConnecting: "Connecting\u2026",
  sbNewSession: "New session on Remote SSH",
  sbUntitledSession: "New session",
  heroDefaultWorkspace: "Default Workspace",
  heroAddWorkspace: "Add workspace\u2026",
  // Context menu
  ctxOpenEmbedded: "Open in Remote SSH Host",
  ctxOpenTab: "Open Remote Host in New Tab",
  ctxDeleteWorkspace: "Delete workspace",
  loadFailed: "Could not reach the Remote SSH host plugin.",
  retry: "Retry",
  readingHost: "Reading Remote SSH state\u2026",
  unsupportedHost: "Remote SSH is not available in the current host mode."
};

// plugins/remote-ssh/src/client/i18n/zh.js
var ZH = {
  sectionTitle: "SSH \u8FDC\u7A0B\u8FDE\u63A5",
  sectionDesc: "\u901A\u8FC7 SSH \u5728\u8FDC\u7A0B Linux \u670D\u52A1\u5668\u4E00\u952E\u90E8\u7F72\u5E76\u8FD0\u884C\u539F\u751F Linux DSH Host\uFF0C\u7ECF\u7531 SSH \u7AEF\u53E3\u8F6C\u53D1\u5B89\u5168\u63A5\u5165\uFF0C\u5E76\u5728\u672C\u5730\u7EDF\u4E00\u4FA7\u8FB9\u680F\u4E2D\u65E0\u58F3\u4FDD\u6D3B\u5D4C\u5165\u8FD0\u884C\u3002",
  refresh: "\u5237\u65B0\u4E3B\u673A",
  refreshing: "\u68C0\u6D4B\u4E2D\u2026",
  hostsHeading: "SSH \u8FDC\u7A0B\u4E3B\u673A\u4E0E Linux DSH Host",
  hostsEmpty: "\u5C1A\u672A\u914D\u7F6E\u4EFB\u4F55 SSH \u4E3B\u673A\u3002\u70B9\u51FB\u4E0B\u65B9\u300C\u6DFB\u52A0 SSH \u4E3B\u673A\u300D\uFF0C\u6216\u5F00\u542F\u81EA\u52A8\u8BFB\u53D6 ~/.ssh/config\u3002",
  addHostTitle: "\u6DFB\u52A0 SSH \u4E3B\u673A",
  editHostTitle: "\u7F16\u8F91 SSH \u4E3B\u673A",
  btnAddHost: "+ \u6DFB\u52A0 SSH \u4E3B\u673A",
  btnEdit: "\u7F16\u8F91",
  btnDelete: "\u5220\u9664",
  btnSaveHost: "\u4FDD\u5B58\u4E3B\u673A",
  btnCancel: "\u53D6\u6D88",
  quickParseLabel: "\u5FEB\u6377\u7C98\u8D34 SSH \u547D\u4EE4\uFF08\u53EF\u9009\uFF09",
  quickParsePlaceholder: "\u4F8B\u5982\uFF1Assh -p 2222 -i ~/.ssh/id_ed25519 dev@192.168.1.50",
  quickParseBtn: "\u89E3\u6790\u586B\u5145",
  fieldAlias: "\u663E\u793A\u540D\u79F0 / ID",
  fieldAliasPlaceholder: "\u4F8B\u5982\uFF1Adev-gpu",
  fieldHost: "\u4E3B\u673A\u5730\u5740 / IP",
  fieldHostPlaceholder: "\u4F8B\u5982\uFF1A192.168.1.50 \u6216 dev.example.com",
  fieldPort: "\u7AEF\u53E3",
  fieldUser: "\u7528\u6237\u540D",
  fieldUserPlaceholder: "\u9ED8\u8BA4\u4F7F\u7528\u5F53\u524D\u7528\u6237\u6216 SSH \u914D\u7F6E",
  fieldIdentity: "\u79C1\u94A5\u8DEF\u5F84\uFF08\u53EF\u9009\uFF09",
  fieldIdentityPlaceholder: "\u4F8B\u5982\uFF1A~/.ssh/id_ed25519",
  fieldProxyJump: "\u8DF3\u677F\u673A ProxyJump\uFF08\u53EF\u9009\uFF09",
  fieldProxyJumpPlaceholder: "\u4F8B\u5982\uFF1Abastion \u6216 user@jump:22",
  fieldExtraArgs: "\u989D\u5916 SSH \u53C2\u6570\uFF08\u53EF\u9009\uFF09",
  fieldExtraArgsPlaceholder: "\u4F8B\u5982\uFF1A-o ForwardAgent=yes",
  sourceManual: "\u624B\u52A8\u6DFB\u52A0",
  sourceSshConfig: "SSH Config",
  guestTitle: "\u5F53\u524D\u8FD0\u884C\u4E8E\u8FDC\u7A0B SSH \u4E3B\u673A\uFF08{host}\uFF09",
  guestDesc: "\u6B64 DeepSeek Harness Host \u6B63\u539F\u751F\u8FD0\u884C\u5728\u8FDC\u7A0B SSH Linux \u670D\u52A1\u5668\u5185\u3002\u5DE5\u4F5C\u533A\u56FE\u6807\u5DF2\u5E94\u7528\u8FDC\u7A0B\u4E3B\u673A\u914D\u8272\uFF0C\u4E14\u300CCLI \u8FDE\u63A5\u300D\u4EC5\u7BA1\u7406\u6B64\u8FDC\u7A0B\u670D\u52A1\u5668\u5185\u5B89\u88C5\u7684 CLI\u3002",
  hostRunning: "Host \u8FD0\u884C\u4E2D",
  hostStarting: "\u8FDE\u63A5\u542F\u52A8\u4E2D\u2026",
  hostDeploying: "\u90E8\u7F72\u4E2D\u2026",
  hostStopped: "Host \u672A\u542F\u52A8",
  hostError: "Host \u5F02\u5E38",
  hostNotDeployed: "\u672A\u90E8\u7F72",
  btnDeploy: "\u4E00\u952E\u90E8\u7F72 Linux Host",
  btnRedeploy: "\u91CD\u65B0\u90E8\u7F72",
  btnStart: "\u8FDE\u63A5\u5E76\u542F\u52A8",
  btnStop: "\u65AD\u5F00\u505C\u6B62",
  btnRestart: "\u91CD\u542F",
  btnOpenEmbedded: "\u8FDB\u5165\u5DE5\u4F5C\u53F0",
  btnOpenTab: "\u65B0\u6807\u7B7E\u9875\u6253\u5F00",
  btnLogs: "\u65E5\u5FD7",
  btnHideLogs: "\u6536\u8D77\u65E5\u5FD7",
  btnInspect: "\u6D4B\u8BD5\u8FDE\u63A5",
  expandDetails: "\u5C55\u5F00\u73AF\u5883\u8BE6\u60C5",
  collapseDetails: "\u6536\u8D77\u73AF\u5883\u8BE6\u60C5",
  envNode: "Linux Node",
  envDsh: "Linux DSH",
  envCliBridge: "CLI \u8FDE\u63A5\u63D2\u4EF6",
  envClis: "\u8FDC\u7A0B Linux CLI",
  envMissing: "\u672A\u5B89\u88C5",
  envInstalled: "\u5DF2\u5B89\u88C5",
  envNone: "\u672A\u68C0\u6D4B\u5230",
  appearanceHeading: "\u5DE5\u4F5C\u533A\u56FE\u6807\u914D\u8272",
  appearanceDesc: "\u8BA9\u4FA7\u8FB9\u680F\u4E0E\u5DE5\u4F5C\u533A\u9009\u62E9\u5668\u91CC\u7684\u8FDC\u7A0B SSH \u5DE5\u4F5C\u533A\u6587\u4EF6\u5939\u56FE\u6807\u5448\u73B0\u9192\u76EE\u7684\u533A\u5206\u989C\u8272\u3002",
  colorModeLabel: "\u7740\u8272\u6A21\u5F0F",
  colorModePerHost: "\u6309 SSH \u4E3B\u673A\u533A\u5206\u989C\u8272",
  colorModeUnified: "\u7EDF\u4E00 SSH \u989C\u8272",
  unifiedColorLabel: "SSH \u7EDF\u4E00\u56FE\u6807\u8272",
  showBadgeLabel: "\u5728\u4FA7\u8FB9\u680F\u8FDC\u7A0B\u5DE5\u4F5C\u533A\u540D\u79F0\u65C1\u663E\u793A SSH \u4E3B\u673A\u5FBD\u7AE0",
  pickerHeading: "\u8FDE\u63A5\u3001\u6DFB\u52A0\u5DE5\u4F5C\u533A\u4E0E\u540C\u6B65\u7B56\u7565",
  defaultTabLabel: "\u70B9\u51FB\u300C\u65B0\u52A0\u5DE5\u4F5C\u533A\u300D\u9ED8\u8BA4\u6A21\u5F0F",
  tabRemember: "\u8BB0\u4F4F\u4E0A\u6B21\u9009\u62E9",
  tabSsh: "SSH \u8FDC\u7A0B\u76EE\u5F55",
  tabLocal: "\u672C\u5730\u76EE\u5F55",
  idleSleepLabel: "\u8FDC\u7A0B Host \u7A7A\u95F2\u81EA\u52A8\u4F11\u7720",
  idleSleepOff: "\u4E0D\u81EA\u52A8\u4F11\u7720",
  idleSleep15m: "15 \u5206\u949F",
  idleSleep30m: "30 \u5206\u949F",
  idleSleep60m: "60 \u5206\u949F",
  hostKeyLabel: "\u4E3B\u673A\u6307\u7EB9\u6821\u9A8C\uFF08StrictHostKeyChecking\uFF09",
  hostKeyAcceptNew: "\u9996\u6B21\u81EA\u52A8\u4FE1\u4EFB (accept-new)",
  hostKeyYes: "\u4E25\u683C\u6821\u9A8C (yes)",
  hostKeyNo: "\u5FFD\u7565\u6821\u9A8C (no)",
  useSshConfigLabel: "\u81EA\u52A8\u8BFB\u53D6\u672C\u673A ~/.ssh/config \u4E2D\u7684\u4E3B\u673A\u914D\u7F6E",
  syncDshSettingsLabel: "\u81EA\u52A8\u5C06\u672C\u5730 DSH \u8BBE\u7F6E\u540C\u6B65\u5230\u8FDC\u7A0B SSH Host\uFF08\u4E3B\u9898\u3001\u5B57\u4F53\u3001\u8BED\u8A00\u3001\u5BF9\u8BDD\u663E\u793A\u3001\u6743\u9650\u9884\u8BBE\u3001\u9ED8\u8BA4\u6A21\u578B\u7B49\uFF09",
  syncCliBridgeLabel: "\u90E8\u7F72\u8FDC\u7A0B Host \u65F6\u81EA\u52A8\u5B89\u88C5\u300CCLI \u8FDE\u63A5\uFF08@dsh-workbench/cli-bridge\uFF09\u300D\uFF0C\u72EC\u7ACB\u8C03\u7528\u8FDC\u7A0B\u670D\u52A1\u5668\u5185\u7684 CLI",
  syncCredsLabel: "\u9996\u6B21\u90E8\u7F72\u65F6\u82E5\u8FDC\u7A0B\u65E0\u51ED\u636E\uFF0C\u81EA\u52A8\u590D\u5236\u672C\u5730\u7684 DeepSeek \u51ED\u636E",
  hiddenHostsLabel: "\u9690\u85CF\u7684 ~/.ssh/config \u4E3B\u673A\uFF08\u82F1\u6587\u9017\u53F7\u5206\u9694\uFF09",
  saveHidden: "\u4FDD\u5B58",
  // Directory flow modal
  addTitle: "\u6DFB\u52A0\u5DE5\u4F5C\u533A",
  modeLocal: "\u672C\u5730\u76EE\u5F55",
  modeSsh: "SSH \u8FDC\u7A0B\u76EE\u5F55",
  localPromptTitle: "\u9009\u62E9\u672C\u673A\u76EE\u5F55",
  localPromptDesc: "\u8C03\u7528\u7CFB\u7EDF\u539F\u751F\u7684\u6587\u4EF6\u5939\u9009\u62E9\u5BF9\u8BDD\u6846\u3002",
  localPickBtn: "\u9009\u62E9\u672C\u5730\u6587\u4EF6\u5939\u2026",
  localPicking: "\u7B49\u5F85\u9009\u62E9\u76EE\u5F55\u2026",
  sshPathPlaceholder: "/home/user/project",
  sshGo: "\u524D\u5F80",
  sshUp: "\u4E0A\u7EA7",
  sshNewFolder: "\u65B0\u5EFA\u76EE\u5F55",
  sshFolderNamePlaceholder: "\u8F93\u5165\u76EE\u5F55\u540D\u79F0",
  sshCreate: "\u521B\u5EFA",
  sshCancel: "\u53D6\u6D88",
  sshShowHidden: "\u663E\u793A\u9690\u85CF\u76EE\u5F55",
  sshLoadingDir: "\u6B63\u5728\u8BFB\u53D6\u8FDC\u7A0B\u76EE\u5F55\u2026",
  sshEmptyDir: "\u5F53\u524D\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939\u3002",
  sshAddBtn: "\u6DFB\u52A0 SSH \u5DE5\u4F5C\u533A",
  sshAdding: "\u6B63\u5728\u6DFB\u52A0\u2026",
  sshNativeRunHint: "\u539F\u751F\u8FD0\u884C\u4E8E SSH {host}:{path}",
  sshChecking: "\u6B63\u5728\u901A\u8FC7 SSH \u68C0\u6D4B\u8FDC\u7A0B\u73AF\u5883\u2026",
  sshNotReadyTitle: "{host} \u5C1A\u672A\u90E8\u7F72 Linux Host",
  sshNotReadyDesc: "\u6DFB\u52A0 SSH \u8FDC\u7A0B\u5DE5\u4F5C\u533A\u524D\uFF0C\u9700\u8981\u5148\u5728\u8BE5 Linux \u670D\u52A1\u5668\u4E0A\u5B89\u88C5 DSH Host\u3002\u5B89\u88C5\u4F1A\u81EA\u52A8\u51C6\u5907\u4FBF\u643A\u7248 Linux Node.js \u4E0E DSH Host\uFF0C\u65E0\u9700 sudo\uFF08\u8BF7\u786E\u4FDD\u5DF2\u914D\u7F6E\u514D\u5BC6 SSH \u5BC6\u94A5\u6216 ssh-agent\uFF09\u3002",
  sshNotReadyHint: "\u5B8C\u6210\u4E0B\u65B9\u5B89\u88C5\u540E\uFF0C\u5373\u53EF\u6D4F\u89C8\u5E76\u9009\u62E9\u8FDC\u7A0B Linux \u76EE\u5F55\u3002",
  sshDeployBtn: "\u90E8\u7F72\u5E76\u542F\u52A8\u8FDC\u7A0B Host",
  sshDeployingHint: "\u6B63\u5728 {host} \u4E0A\u90E8\u7F72 Linux DSH Host\u2026",
  sshHostRunningPill: "Host \u8FD0\u884C\u4E2D",
  sshHostDeployedPill: "\u5DF2\u90E8\u7F72",
  sshHostMissingPill: "\u672A\u90E8\u7F72",
  sshUnavailableHint: "\u53EF\u5728\u300C\u8BBE\u7F6E \u2192 SSH \u8FDC\u7A0B\u8FDE\u63A5\u300D\u4E2D\u96C6\u4E2D\u7BA1\u7406\u6240\u6709 SSH \u4E3B\u673A\u3002",
  // Workbench panel
  wbTitle: "SSH \u8FDC\u7A0B\u5DE5\u4F5C\u53F0",
  wbNoHosts: "\u5C1A\u672A\u914D\u7F6E SSH \u4E3B\u673A\uFF0C\u8BF7\u5148\u5728\u300C\u8BBE\u7F6E \u2192 SSH \u8FDC\u7A0B\u8FDE\u63A5\u300D\u4E2D\u6DFB\u52A0\u4E3B\u673A\u6216\u914D\u7F6E ~/.ssh/config\u3002",
  wbSetupTitle: "{host} \u7684\u8FDC\u7A0B Linux DSH Host \u5C1A\u672A\u8FD0\u884C",
  wbSetupDesc: "\u5728\u8FDC\u7A0B Linux \u670D\u52A1\u5668 {host} \u4E0A\u8FD0\u884C\u5B8C\u6574\u7684\u539F\u751F DeepSeek Harness Host\uFF1A\u539F\u751F Linux bash\u3001Landlock \u6C99\u7BB1\u3001Linux PTY \u7EC8\u7AEF\u3001\u672C\u5730\u7EA7\u901F\u5EA6\u7684 Git Diff\uFF0C\u5E76\u4F7F\u7528\u8FDC\u7A0B\u670D\u52A1\u5668\u5185\u72EC\u7ACB\u5B89\u88C5\u7684 AI CLI\u3002",
  wbConnectingTitle: "\u6B63\u5728\u8FDE\u63A5 {host} \u7684 Linux DSH Host",
  wbDeployingTitle: "\u6B63\u5728\u90E8\u7F72 {host} \u7684 Linux DSH Host",
  wbDeployAndStart: "\u90E8\u7F72\u5E76\u542F\u52A8\u8FDC\u7A0B Host",
  wbStartingHint: "\u6B63\u5728\u901A\u8FC7 SSH \u96A7\u9053\u542F\u52A8 {host} \u7684 Linux DSH Host\u2026",
  wbDeployingHint: "\u6B63\u5728 {host} \u4E0A\u81EA\u52A8\u90E8\u7F72 Node / @deepseek-ai/dsh / \u63D2\u4EF6\u2026",
  wbReloadFrame: "\u5237\u65B0\u89C6\u56FE",
  wbConnectingHint: "\u6B63\u5728\u7ECF\u7531 SSH \u96A7\u9053\u8FDE\u63A5 {host} \u7684\u539F\u751F Linux DSH Host\u2026",
  // Unified sidebar
  sbHeading: "SSH \u8FDC\u7A0B\u5DE5\u4F5C\u533A",
  sbConnecting: "\u8FDE\u63A5\u4E2D\u2026",
  sbNewSession: "\u5728\u8FDC\u7A0B SSH \u4E2D\u65B0\u5EFA\u4F1A\u8BDD",
  sbUntitledSession: "\u65B0\u4F1A\u8BDD",
  heroDefaultWorkspace: "\u9ED8\u8BA4\u5DE5\u4F5C\u533A",
  heroAddWorkspace: "\u6DFB\u52A0\u5DE5\u4F5C\u533A...",
  // Context menu
  ctxOpenEmbedded: "\u5728\u8FDC\u7A0B SSH Host \u4E2D\u6253\u5F00",
  ctxOpenTab: "\u5728\u65B0\u6807\u7B7E\u9875\u6253\u5F00\u8FDC\u7A0B Host",
  ctxDeleteWorkspace: "\u5220\u9664\u5DE5\u4F5C\u533A",
  loadFailed: "\u65E0\u6CD5\u8BFB\u53D6 SSH \u8FDC\u7A0B\u8FDE\u63A5\u72B6\u6001\u3002",
  retry: "\u91CD\u8BD5",
  readingHost: "\u6B63\u5728\u8BFB\u53D6 SSH \u4E3B\u673A\u72B6\u6001\u2026",
  unsupportedHost: "SSH \u8FDC\u7A0B\u8FDE\u63A5\u5728\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u4E0B\u4E0D\u53EF\u7528\u3002"
};

// plugins/remote-ssh/src/client/i18n/index.js
var { dictFor, makeTranslate, withTranslate } = createI18n({ en: EN, zh: ZH });

// plugins/remote-ssh/src/client/index.js
var index_default = {
  inject: ["slots", "locale", "workspaces", "uiWorkspace", "layout", "contextMenus"],
  apply(context) {
    const isGuest = bootInfo.mode === "guest";
    const isController = bootInfo.mode === "controller" || !isGuest && bootInfo.mode !== "unsupported";
    context.effect(() => installWorkspaceIconStyler(context), "dsh-workbench-remote-ssh: icon styler");
    if (isGuest) {
      context.effect(() => installGuestEmbedBridge(context), "dsh-workbench-remote-ssh: guest embed bridge");
    }
    const startInFlightByHost = /* @__PURE__ */ new Map();
    const pendingNavByHost = /* @__PURE__ */ new Map();
    const autoConnectedHosts = /* @__PURE__ */ new Set();
    const bootPollTimers = /* @__PURE__ */ new Map();
    let pluginDisposed = false;
    context.effect(() => () => {
      pluginDisposed = true;
      for (const id of bootPollTimers.values()) clearInterval(id);
      bootPollTimers.clear();
    }, "dsh-workbench-remote-ssh: boot poll cleanup");
    const dispatchNav = (hostId, nav) => {
      ensureHostMounted(hostId);
      if (!nav) return;
      const { workspaceId, path, sessionId, commandType } = nav;
      if (commandType === "select-session" && sessionId) {
        sendFrameCommand(hostId, { type: "select-session", sessionId, workspaceId, path });
      } else if (commandType === "new-session" && (workspaceId || path)) {
        sendFrameCommand(hostId, { type: "new-session", workspaceId, path });
      } else if (workspaceId || path) {
        sendFrameCommand(hostId, { type: "select-workspace", workspaceId, path });
      }
    };
    const startRemoteHost = (hostId, { nav = null, warmFrame = true } = {}) => {
      if (!hostId) return;
      if (nav !== null) pendingNavByHost.set(hostId, nav);
      const hostInfo = (getSharedState().data?.hosts ?? []).find((item) => item.id === hostId);
      const phase = hostInfo?.hostState?.status === "deploying" || hostInfo?.probe && !hostInfo.probe.dshReady ? "deploying" : "starting";
      setHostConnecting(hostId, phase);
      if (startInFlightByHost.has(hostId)) return;
      const job = (async () => {
        try {
          const res = await api("POST", { action: "start-host", hostId });
          const latestNav = pendingNavByHost.get(hostId) ?? null;
          pendingNavByHost.delete(hostId);
          if (res.ok) {
            const nextState = res.state ?? getSharedState().data;
            const nextInfo = (nextState?.hosts ?? []).find((item) => item.id === hostId);
            const isNowRunning = nextInfo?.hostState?.status === "running" && Boolean(nextInfo?.hostState?.url);
            const shouldMount = isNowRunning && (warmFrame || latestNav !== null);
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByHost };
              delete nextConnecting[hostId];
              const nextErrors = { ...prev.connectErrorByHost };
              delete nextErrors[hostId];
              const nextWarming = { ...prev.warmingFrameByHost };
              const nextMounted = shouldMount && !prev.mountedHosts.includes(hostId) ? [...prev.mountedHosts, hostId] : prev.mountedHosts;
              if (shouldMount) {
                const key = expectedFrameKey(prev, nextInfo, hostId);
                if (key !== null && prev.readyFrameKeyByHost?.[hostId] !== key) {
                  nextWarming[hostId] = true;
                }
              } else {
                delete nextWarming[hostId];
              }
              return {
                ...res.state ? { data: res.state } : {},
                connectingByHost: nextConnecting,
                connectErrorByHost: nextErrors,
                warmingFrameByHost: nextWarming,
                mountedHosts: nextMounted
              };
            });
            if (latestNav !== null) {
              if (typeof latestNav.path === "string" && latestNav.path !== "" && latestNav.workspaceId === null) {
                const synced = await api("POST", { action: "sync-workspace", hostId, linuxPath: latestNav.path }).catch(() => null);
                if (synced?.state) setSharedState({ data: synced.state });
              }
              dispatchNav(hostId, latestNav);
            }
          } else {
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByHost };
              delete nextConnecting[hostId];
              const nextWarming = { ...prev.warmingFrameByHost };
              delete nextWarming[hostId];
              const nextErrors = { ...prev.connectErrorByHost };
              if (res.error) nextErrors[hostId] = String(res.error);
              return {
                ...res.state ? { data: res.state } : {},
                connectingByHost: nextConnecting,
                warmingFrameByHost: nextWarming,
                connectErrorByHost: nextErrors
              };
            });
          }
        } catch (error) {
          pendingNavByHost.delete(hostId);
          const message = error instanceof Error ? error.message : String(error);
          setSharedState((prev) => {
            const nextConnecting = { ...prev.connectingByHost };
            delete nextConnecting[hostId];
            const nextWarming = { ...prev.warmingFrameByHost };
            delete nextWarming[hostId];
            return {
              connectingByHost: nextConnecting,
              warmingFrameByHost: nextWarming,
              connectErrorByHost: { ...prev.connectErrorByHost, [hostId]: message }
            };
          });
          await refreshState();
        } finally {
          startInFlightByHost.delete(hostId);
        }
      })();
      startInFlightByHost.set(hostId, job);
    };
    const watchDeployingHost = (hostId) => {
      if (bootPollTimers.has(hostId) || pluginDisposed) return;
      const id = setInterval(() => {
        if (pluginDisposed) {
          clearInterval(id);
          bootPollTimers.delete(hostId);
          return;
        }
        void refreshState().then((fresh) => {
          if (pluginDisposed) return;
          const info = (fresh?.hosts ?? []).find((item) => item.id === hostId);
          const status = info?.hostState?.status ?? "stopped";
          if (status === "deploying" || status === "starting") return;
          clearInterval(id);
          bootPollTimers.delete(hostId);
          if (status === "running" && info?.hostState?.url) {
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByHost };
              delete nextConnecting[hostId];
              const nextWarming = { ...prev.warmingFrameByHost };
              const key = expectedFrameKey(prev, info, hostId);
              if (key !== null && prev.readyFrameKeyByHost?.[hostId] !== key) {
                nextWarming[hostId] = true;
              }
              return {
                connectingByHost: nextConnecting,
                warmingFrameByHost: nextWarming,
                mountedHosts: prev.mountedHosts.includes(hostId) ? prev.mountedHosts : [...prev.mountedHosts, hostId]
              };
            });
          } else {
            setHostConnecting(hostId, null);
          }
        });
      }, 1200);
      bootPollTimers.set(hostId, id);
    };
    void refreshState({
      onBeforeCommit: isController ? (data, prev) => {
        const targets = hostsWithWorkspaces(data).filter((hostId) => !autoConnectedHosts.has(hostId));
        if (targets.length === 0) return {};
        const nextConnecting = { ...prev.connectingByHost };
        const nextWarming = { ...prev.warmingFrameByHost };
        const nextMounted = [...prev.mountedHosts];
        for (const hostId of targets) {
          const info = (data?.hosts ?? []).find((item) => item.id === hostId);
          const rawStatus = info?.hostState?.status ?? "stopped";
          if (rawStatus === "running" && info?.hostState?.url) {
            if (!nextMounted.includes(hostId)) nextMounted.push(hostId);
            const key = expectedFrameKey(prev, info, hostId);
            if (key !== null && prev.readyFrameKeyByHost?.[hostId] !== key) {
              nextWarming[hostId] = true;
            }
          } else if (rawStatus === "stopped" || rawStatus === "starting" || rawStatus === "deploying") {
            nextConnecting[hostId] = rawStatus === "deploying" || info?.probe && !info.probe.dshReady ? "deploying" : "starting";
          }
        }
        return {
          connectingByHost: nextConnecting,
          warmingFrameByHost: nextWarming,
          mountedHosts: nextMounted
        };
      } : null
    }).then((data) => {
      if (!isController || pluginDisposed || !data) return;
      const targets = hostsWithWorkspaces(data).filter((hostId) => !autoConnectedHosts.has(hostId));
      for (const hostId of targets) {
        autoConnectedHosts.add(hostId);
        const info = (data.hosts ?? []).find((item) => item.id === hostId);
        const rawStatus = info?.hostState?.status ?? "stopped";
        if (rawStatus === "stopped" || rawStatus === "starting") {
          startRemoteHost(hostId, { nav: null, warmFrame: true });
        } else if (rawStatus === "deploying") {
          watchDeployingHost(hostId);
        }
      }
    });
    const activateHostTarget = (hostId, {
      workspaceId = null,
      path = null,
      sessionId = null,
      commandType = "select-workspace",
      autoStart = true
    } = {}) => {
      if (!hostId) return;
      const target = { hostId, workspaceId, path, sessionId };
      const nav = { workspaceId, path, sessionId, commandType };
      setSharedState({
        selectedHost: hostId,
        activeTarget: target
      });
      try {
        context.layout?.closeRightbar?.();
      } catch {
      }
      try {
        context.layout?.selectPanel?.(PANEL_ID);
      } catch {
      }
      const hostInfo = (getSharedState().data?.hosts ?? []).find((item) => item.id === hostId);
      const isRunning = hostInfo?.hostState?.status === "running" && Boolean(hostInfo?.hostState?.url);
      if (isRunning) {
        dispatchNav(hostId, nav);
        return;
      }
      if (!autoStart) return;
      startRemoteHost(hostId, { nav, warmFrame: true });
    };
    const openSshWorkspace = (hostId, { workspaceId = null, path = null, autoStart = true } = {}) => {
      activateHostTarget(hostId, { workspaceId, path, sessionId: null, commandType: "select-workspace", autoStart });
    };
    const openSshSession = (hostId, { workspaceId = null, path = null, sessionId = null } = {}) => {
      activateHostTarget(hostId, { workspaceId, path, sessionId, commandType: "select-session", autoStart: true });
    };
    const newSshSession = (hostId, { workspaceId = null, path = null } = {}) => {
      activateHostTarget(hostId, { workspaceId, path, sessionId: null, commandType: "new-session", autoStart: true });
    };
    const openWorkbenchFor = (hostId, { autoStart = false, linuxPath = null } = {}) => {
      activateHostTarget(hostId, { workspaceId: null, path: linuxPath, sessionId: null, commandType: "select-workspace", autoStart });
    };
    const SettingsPage = withTranslate(context, SshSettingsPage, { openWorkbenchFor });
    context.slots.inject("settings.section", () => context.slots.register({
      name: "settings.section",
      id: PANEL_ID,
      order: 27,
      label: () => makeTranslate(context)("sectionTitle")
    }, SettingsPage));
    context.slots.inject("settings.section.icon", () => context.slots.register({
      name: "settings.section.icon",
      id: PANEL_ID,
      order: 27,
      label: () => makeTranslate(context)("sectionTitle")
    }, SshIcon));
    if (!isController) return;
    const SshDirectoryTabBound = withTranslate(context, SshDirectoryTab, { openSshWorkspace });
    context.effect(() => registerRemoteProvider({
      id: "ssh",
      order: 20,
      getTabLabel: () => makeTranslate(context)("modeSsh"),
      getSectionLabel: () => makeTranslate(context)("sbHeading"),
      DirectoryTab: SshDirectoryTabBound,
      subscribe: (listener) => {
        storeListeners.add(listener);
        return () => {
          storeListeners.delete(listener);
        };
      },
      getHeroItems: () => {
        const store = getSharedState();
        const data = store.data;
        const t = makeTranslate(context);
        const showBadge = data?.settings?.showHostBadge !== false;
        const visibleHosts = (data?.hosts ?? []).filter((item) => !item.hidden);
        const hostIds = new Set(visibleHosts.map((item) => item.id));
        for (const key of Object.keys(data?.sshWorkspaces ?? {})) hostIds.add(key);
        for (const key of Object.keys(store.guestLiveByHost ?? {})) hostIds.add(key);
        const out = [];
        for (const hostId of hostIds) {
          const hostInfo = (data?.hosts ?? []).find((item) => item.id === hostId);
          if (hostInfo?.hidden) continue;
          const hostLabel = hostInfo?.label || hostId;
          const hostBusy = isHostConnecting(store, hostInfo, hostId);
          const wsList = workspacesForHost(store, hostId);
          for (const ws of wsList) {
            out.push({
              key: workspaceKey(hostId, ws.path),
              badge: hostLabel,
              showBadge,
              color: colorForHost(data, hostId),
              title: ws.title || ws.path,
              path: ws.path,
              busy: hostBusy,
              tooltip: hostBusy ? `${hostLabel}:${ws.path} \xB7 ${t("sbConnecting")}` : `${hostLabel}:${ws.path}`,
              onSelect: () => newSshSession(hostId, { workspaceId: ws.workspaceId ?? null, path: ws.path })
            });
          }
        }
        return out;
      }
    }), "dsh-workbench-remote-ssh: remote provider registry");
    const workspaceSlotPriority = -99;
    const desktopPicker = globalThis.__DSH_DIRECTORY_PICKER__;
    const nativePick = desktopPicker !== void 0 && typeof desktopPicker.pick === "function" ? () => desktopPicker.pick() : () => context.uiWorkspace.pickDirectory();
    const HeroWorkspacePicker = withTranslate(context, SshHeroWorkspacePicker, {
      context,
      nativePick,
      openSshWorkspace,
      newSshSession
    });
    context.slots.inject("conversation.hero.workspace", () => context.slots.register({
      name: "conversation.hero.workspace",
      priority: workspaceSlotPriority
    }, HeroWorkspacePicker));
    const DirectoryFlow = withTranslate(context, SshDirectoryFlow, { nativePick, openSshWorkspace });
    context.slots.inject("sidebar.workspaces.directoryFlow", () => context.slots.register({
      name: "sidebar.workspaces.directoryFlow",
      priority: workspaceSlotPriority
    }, DirectoryFlow));
    context.slots.inject("workspace.picker.directoryFlow", () => context.slots.register({
      name: "workspace.picker.directoryFlow",
      priority: workspaceSlotPriority
    }, DirectoryFlow));
    const Workbench = withTranslate(context, SshWorkbenchPanel, {});
    context.slots.inject("main", () => context.slots.register({
      name: "main",
      key: PANEL_ID
    }, Workbench));
    const removeSshWorkspace = async ({ hostId, workspaceId = null, path = null }) => {
      if (!hostId) return;
      const res = await api("POST", {
        action: "remove-ssh-workspace",
        hostId,
        workspaceId,
        path
      });
      if (res.state) {
        setSharedState((prev) => {
          const nextLive = { ...prev.guestLiveByHost };
          if (nextLive[hostId]?.workspaces) {
            nextLive[hostId] = {
              ...nextLive[hostId],
              workspaces: nextLive[hostId].workspaces.filter(
                (w) => (workspaceId ? w.workspaceId !== workspaceId : true) && w.path !== path
              )
            };
          }
          const isRemovedActive = prev.activeTarget?.hostId === hostId && (workspaceId !== null && prev.activeTarget?.workspaceId === workspaceId || path !== null && prev.activeTarget?.path === path);
          return {
            data: res.state,
            guestLiveByHost: nextLive,
            ...isRemovedActive ? { activeTarget: null } : {}
          };
        });
      }
    };
    const openSshHostTab = async (hostId, linuxPath = null) => {
      if (!hostId) return;
      const hostInfo = (getSharedState().data?.hosts ?? []).find((item) => item.id === hostId);
      const alreadyRunning = hostInfo?.hostState?.status === "running" && Boolean(hostInfo?.hostState?.url);
      if (!alreadyRunning) {
        setHostConnecting(hostId, hostInfo?.probe && !hostInfo.probe.dshReady ? "deploying" : "starting");
      }
      try {
        const res = await api("POST", { action: "start-host", hostId });
        if (res.state) setSharedState({ data: res.state });
        const targetUrl = res.host?.proxyPath || res.host?.authUrl || res.host?.url;
        if (targetUrl) {
          if (typeof linuxPath === "string" && linuxPath !== "") {
            await api("POST", { action: "sync-workspace", hostId, linuxPath }).catch(() => {
            });
          }
          window.open(targetUrl, "_blank", "noopener");
        }
      } catch {
        openWorkbenchFor(hostId, { autoStart: false, linuxPath });
      } finally {
        if (!alreadyRunning) setHostConnecting(hostId, null);
      }
    };
    const OverlayLayer = withTranslate(context, ({ t }) => h(React.Fragment, null, [
      h(SshFramePool, { key: "pool", context }),
      h(SshSidebarPortal, {
        key: "sidebar",
        openSshWorkspace,
        openSshSession,
        newSshSession,
        onWorkspaceContextMenu: (item, point) => {
          context.contextMenus?.open?.({
            kind: "ssh-workspace",
            value: {
              hostId: item.hostId,
              workspaceId: item.workspaceId,
              path: item.path,
              title: item.title
            }
          }, point);
        },
        t
      })
    ]));
    context.slots.inject("shell.overlay", () => context.slots.register({
      name: "shell.overlay",
      id: `${PANEL_ID}-overlay`
    }, OverlayLayer));
    context.effect(() => context.contextMenus.register({
      id: "dsh-workbench-ssh.ssh-workspace",
      target: "ssh-workspace",
      order: 100,
      resolve: (target) => {
        const t = makeTranslate(context);
        return [
          {
            id: "open-ssh-tab",
            label: t("ctxOpenTab"),
            run: () => openSshHostTab(target.hostId, target.path)
          },
          {
            id: "delete-ssh-workspace",
            label: t("ctxDeleteWorkspace"),
            icon: { key: "workspace.delete" },
            danger: true,
            separatorBefore: true,
            run: () => removeSshWorkspace(target)
          }
        ];
      }
    }), "dsh-workbench-remote-ssh: ssh-workspace context menu");
  }
};
    return module.exports.default ?? module.exports;
  },
});
