// Auto-generated from plugins/wsl-bridge/src/client/ — run `pnpm build` after editing src/.
window.__ModuleLoader__.load({
  id: "@dsh-workbench/wsl-bridge",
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

// plugins/wsl-bridge/src/client/index.js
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

// plugins/wsl-bridge/src/client/protocol.js
var EMBED_STYLE_TAG_ID = "dsh-workbench-wsl-bridge-embed";
var MSG_SOURCE_CONTROLLER = "dsh-workbench-wsl-controller";
var MSG_SOURCE_GUEST = "dsh-workbench-wsl-guest";
function isLoopbackOrigin(origin) {
  if (typeof origin !== "string") return false;
  return /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(origin);
}
function isTrustedEmbedOrigin(origin) {
  if (typeof origin !== "string") return false;
  return isLoopbackOrigin(origin) || origin === "dsh-app://app";
}
function workspaceKey(distro, path) {
  const norm = String(path ?? "").trim().replace(/\\/g, "/").replace(/\/+$/, "") || "/";
  return `${distro}::${norm}`;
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
  hashParams.set("wslb_embed", "1");
  if (typeof parentOrigin === "string" && parentOrigin !== "" && parentOrigin !== "null") {
    hashParams.set("wslb_parent_origin", parentOrigin);
  }
  if (typeof workspaceId === "string" && workspaceId !== "") hashParams.set("wslb_workspace", workspaceId);
  if (typeof path === "string" && path !== "") hashParams.set("wslb_path", path);
  if (typeof sessionId === "string" && sessionId !== "") hashParams.set("wslb_session", sessionId);
  if (typeof theme === "string" && theme !== "") hashParams.set("wslb_theme", theme);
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

// plugins/wsl-bridge/src/client/api.js
var ROUTE_PATH = "/plugin/dsh-workbench/wsl-bridge";
var PANEL_ID = "dsh-workbench-wsl-bridge";
var STYLE_TAG_ID = "dsh-workbench-wsl-bridge-icons";
var PRESET_COLORS = [
  "#10B981",
  "#14B8A6",
  "#E95420",
  "#0EA5E9",
  "#8B5CF6",
  "#D70A53",
  "#F59E0B",
  "#22C55E"
];
var transport = createNonceTransport({
  routePath: ROUTE_PATH,
  headerName: "x-dsh-workbench-wsl-bridge",
  bootGlobal: "__DSH_WORKBENCH_WSL_BRIDGE__",
  strictOk: false
});
var bootInfo = transport.bootInfo;
var api = transport.request;
var storeListeners = /* @__PURE__ */ new Set();
var sharedState = {
  loaded: false,
  error: null,
  data: null,
  selectedDistro: null,
  activeTarget: null,
  // { distro, workspaceId, path, sessionId }
  guestLiveByDistro: {},
  // distro -> { phase, activeWorkspaceId, activeSessionId, hasRunningSessions, workspaces }
  connectingByDistro: {},
  // distro -> 'starting' | 'deploying' | 'updating'
  connectErrorByDistro: {},
  // distro -> string
  warmingFrameByDistro: {},
  // distro -> true while pre-mounted keep-alive iframe finishes initial load
  readyFrameKeyByDistro: {},
  // distro -> `${distro}:${port}:${tick}` once iframe posts ready/state-sync or fallback fires
  mountedDistros: [],
  expandedWorkspaces: {},
  // workspaceKey -> boolean
  frameTickByDistro: {},
  // distro -> number (manual reload only)
  stageLogsOpen: false,
  wslPanelActive: false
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
function sendFrameCommand(distro, command) {
  if (typeof frameCommandHandler === "function") {
    frameCommandHandler(distro, command);
  }
}
function ensureDistroMounted(distro) {
  if (typeof distro !== "string" || distro === "") return;
  if (sharedState.mountedDistros.includes(distro)) return;
  setSharedState((prev) => prev.mountedDistros.includes(distro) ? {} : { mountedDistros: [...prev.mountedDistros, distro] });
}
function bumpFrameTick(distro) {
  if (typeof distro !== "string" || distro === "") return;
  setSharedState((prev) => ({
    frameTickByDistro: {
      ...prev.frameTickByDistro,
      [distro]: (prev.frameTickByDistro[distro] ?? 0) + 1
    }
  }));
}
function setDistroConnecting(distro, phase) {
  if (typeof distro !== "string" || distro === "") return;
  setSharedState((prev) => {
    const nextConnecting = { ...prev.connectingByDistro };
    const nextErrors = { ...prev.connectErrorByDistro };
    if (phase === "starting" || phase === "deploying" || phase === "updating") {
      nextConnecting[distro] = phase;
      delete nextErrors[distro];
    } else {
      delete nextConnecting[distro];
    }
    return {
      connectingByDistro: nextConnecting,
      connectErrorByDistro: nextErrors
    };
  });
}
function setDistroConnectError(distro, error) {
  if (typeof distro !== "string" || distro === "") return;
  setSharedState((prev) => {
    const nextErrors = { ...prev.connectErrorByDistro };
    if (error) nextErrors[distro] = String(error);
    else delete nextErrors[distro];
    return { connectErrorByDistro: nextErrors };
  });
}
function effectiveHostStatus(distroInfo, connectingPhase = null) {
  const raw = distroInfo?.host?.status ?? "stopped";
  if (raw === "running" || raw === "deploying" || raw === "updating" || raw === "starting") return raw;
  if (connectingPhase === "deploying" || connectingPhase === "updating" || connectingPhase === "starting") return connectingPhase;
  return raw;
}
function inferStartPhase(distroInfo, data = null) {
  const raw = distroInfo?.host?.status ?? "stopped";
  if (raw === "updating") return "updating";
  if (raw === "deploying" || distroInfo?.probe && !distroInfo.probe.dshReady) return "deploying";
  if (distroInfo?.dshVersionOutdated === true && data?.settings?.syncDshVersion !== false) return "updating";
  return "starting";
}
function expectedFrameKey(store, distroInfo, distro) {
  if (!distro || distroInfo?.host?.status !== "running" || !Number.isInteger(distroInfo?.host?.port)) {
    return null;
  }
  const tick = store?.frameTickByDistro?.[distro] ?? 0;
  return `${distro}:${distroInfo.host.port}:${tick}`;
}
function isDistroConnecting(store, distroInfo, distro) {
  if (!distro) return false;
  const status = effectiveHostStatus(distroInfo, store?.connectingByDistro?.[distro]);
  if (status === "starting" || status === "deploying" || status === "updating") return true;
  if (status === "running" && store?.warmingFrameByDistro?.[distro] === true) {
    const key = expectedFrameKey(store, distroInfo, distro);
    if (key !== null && store?.readyFrameKeyByDistro?.[distro] !== key) return true;
  }
  return false;
}
function markDistroFrameReady(distro, frameKey) {
  if (typeof distro !== "string" || distro === "" || typeof frameKey !== "string" || frameKey === "") return;
  setSharedState((prev) => {
    const alreadyReady = prev.readyFrameKeyByDistro?.[distro] === frameKey;
    const wasWarming = prev.warmingFrameByDistro?.[distro] === true;
    if (alreadyReady && !wasWarming) return {};
    const nextReady = { ...prev.readyFrameKeyByDistro, [distro]: frameKey };
    const nextWarming = { ...prev.warmingFrameByDistro };
    delete nextWarming[distro];
    return {
      readyFrameKeyByDistro: nextReady,
      warmingFrameByDistro: nextWarming
    };
  });
}
function clearStoppedDistroFrameState(runningDistroSet) {
  setSharedState((prev) => {
    let changed = false;
    const nextReady = {};
    for (const [distro, key] of Object.entries(prev.readyFrameKeyByDistro ?? {})) {
      if (runningDistroSet.has(distro)) nextReady[distro] = key;
      else changed = true;
    }
    const nextWarming = {};
    for (const [distro, flag] of Object.entries(prev.warmingFrameByDistro ?? {})) {
      if (runningDistroSet.has(distro)) nextWarming[distro] = flag;
      else changed = true;
    }
    return changed ? { readyFrameKeyByDistro: nextReady, warmingFrameByDistro: nextWarming } : {};
  });
}
function distrosWithWorkspaces(data) {
  const distros = Array.isArray(data?.distros) ? data.distros : [];
  const distroByName = new Map(distros.map((d) => [d.name, d]));
  const hiddenSet = new Set((data?.settings?.hiddenDistros ?? []).map((n) => String(n).toLowerCase()));
  const out = [];
  for (const [distro, list] of Object.entries(data?.wslWorkspaces ?? {})) {
    if (!Array.isArray(list) || list.length === 0) continue;
    if (hiddenSet.has(distro.toLowerCase())) continue;
    const info = distroByName.get(distro);
    if (info?.hidden) continue;
    if (distros.length > 0 && info === void 0) continue;
    out.push(distro);
  }
  return out;
}
async function refreshState({ deep = false, onBeforeCommit = null } = {}) {
  try {
    const body = deep ? await api("POST", { action: "refresh", deep: true }) : await api("GET");
    const data = body.state ?? null;
    const visible = (data?.distros ?? []).filter((d) => !d.hidden);
    let selected = sharedState.selectedDistro;
    if (!selected || !visible.some((d) => d.name === selected)) {
      selected = data?.settings?.lastDistro && visible.some((d) => d.name === data.settings.lastDistro) ? data.settings.lastDistro : visible.find((d) => d.isDefault)?.name ?? visible[0]?.name ?? null;
    }
    const extra = typeof onBeforeCommit === "function" ? onBeforeCommit(data, sharedState) ?? {} : {};
    setSharedState({ ...extra, loaded: true, error: null, data, selectedDistro: selected });
    return data;
  } catch (error) {
    setSharedState({ loaded: true, error: error instanceof Error ? error.message : String(error) });
    return null;
  }
}
function workspacesForDistro(store, distro) {
  const live = store.guestLiveByDistro?.[distro];
  if (live !== void 0 && Array.isArray(live.workspaces)) {
    return live.workspaces;
  }
  const cached = store.data?.wslWorkspaces?.[distro];
  return Array.isArray(cached) ? cached : [];
}

// plugins/wsl-bridge/src/client/features/icon-styler.js
var WSL_PATH_RE = /^(?:\\\\|\/\/)wsl(?:\.localhost|\$)(?:\\|\/)([^\\/]+)/i;
function extractWslDistroFromPath(rawPath) {
  if (typeof rawPath !== "string") return null;
  const match = WSL_PATH_RE.exec(rawPath.trim());
  return match !== null ? match[1] : null;
}
function fallbackColorForDistro(name) {
  const n = String(name ?? "").toLowerCase();
  if (n.includes("ubuntu")) return "#E95420";
  if (n.includes("debian")) return "#D70A53";
  if (n.includes("arch") || n.includes("manjaro")) return "#1793D1";
  if (n.includes("fedora")) return "#3C6EB4";
  if (n.includes("suse")) return "#73BA25";
  if (n.includes("claude")) return "#D97757";
  const palette = ["#10B981", "#14B8A6", "#0EA5E9", "#8B5CF6", "#F59E0B", "#EC4899"];
  let hash = 0;
  for (let i = 0; i < n.length; i += 1) hash = (hash << 5) - hash + n.charCodeAt(i) | 0;
  return palette[Math.abs(hash) % palette.length];
}
function colorForDistro(data, distro) {
  const settings = data?.settings;
  if (settings?.iconColorMode === "unified" && typeof settings.iconColor === "string") {
    return settings.iconColor;
  }
  const listed = (data?.distros ?? []).find((d) => d.name.toLowerCase() === String(distro).toLowerCase());
  if (typeof listed?.color === "string") return listed.color;
  const custom = settings?.distroColors?.[distro];
  if (typeof custom === "string" && custom !== "") return custom;
  if (data?.mode === "guest" && typeof settings?.iconColor === "string") return settings.iconColor;
  return fallbackColorForDistro(distro);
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
  let wslByTitle = /* @__PURE__ */ new Map();
  let wslByPath = /* @__PURE__ */ new Map();
  const tintPickerMenuItems = () => {
    if (wslByPath.size === 0 && wslByTitle.size === 0) return;
    const sharedState2 = getSharedState();
    const menuItems = document.querySelectorAll('[role="menuitem"], [role="option"]');
    for (const el of menuItems) {
      const titled = el.querySelector("[title]");
      const titleAttr = titled?.getAttribute("title") ?? el.getAttribute("title") ?? "";
      let hit = titleAttr !== "" ? wslByPath.get(titleAttr.toLowerCase()) : void 0;
      if (hit === void 0 && titleAttr !== "") {
        const distro = extractWslDistroFromPath(titleAttr);
        if (distro !== null) hit = { distro, color: colorForDistro(sharedState2.data, distro) };
      }
      if (hit === void 0) {
        const text = (el.textContent ?? "").trim();
        if (text !== "" && wslByTitle.has(text)) hit = wslByTitle.get(text);
      }
      const svg = el.querySelector("svg");
      if (svg !== null) {
        if (hit !== void 0) {
          svg.style.color = hit.color;
        } else if (svg.dataset.wslbTinted === "1") {
          svg.style.color = "";
          delete svg.dataset.wslbTinted;
        }
        if (hit !== void 0) svg.dataset.wslbTinted = "1";
      }
    }
  };
  const rebuildStyles = () => {
    const data = getSharedState().data;
    const isGuest = data?.mode === "guest" || bootInfo.mode === "guest";
    const guestDistro = data?.guestDistro ?? bootInfo.guestDistro ?? "WSL";
    const showBadge = data?.settings?.showDistroBadge !== false;
    const items = context?.workspaces?.list?.getSnapshot?.()?.items ?? [];
    wslByTitle = /* @__PURE__ */ new Map();
    wslByPath = /* @__PURE__ */ new Map();
    const rules = [];
    for (const ws of items) {
      const distro = isGuest ? guestDistro : extractWslDistroFromPath(ws.path);
      if (distro === null) continue;
      const color = colorForDistro(data, distro);
      const rowKey = escapeCssAttr(`workspace:${ws.workspaceId}`);
      wslByPath.set(String(ws.path).toLowerCase(), { distro, color });
      if (typeof ws.title === "string" && ws.title !== "") {
        wslByTitle.set(ws.title, { distro, color });
      }
      rules.push(
        `div[data-row-key="${rowKey}"] > span:first-child { color: color-mix(in srgb, ${color} 82%, var(--dsw-alias-label-secondary)) !important; }`,
        `div[data-row-key="${rowKey}"] > span:first-child[class*="folderActive"] { color: ${color} !important; }`
      );
      if (showBadge) {
        rules.push(
          `div[data-row-key="${rowKey}"] [class*="title"]::after { content: "${escapeCssContent(distro)}"; margin-left: 6px; padding: 0 5px; border-radius: 999px; font-size: 10.5px; font-weight: 500; line-height: 15px; display: inline-flex; align-items: center; vertical-align: 1px; color: ${color}; background: color-mix(in srgb, ${color} 14%, transparent); border: 1px solid color-mix(in srgb, ${color} 32%, transparent); }`
        );
      }
    }
    styleEl.textContent = rules.join("\n");
    tintPickerMenuItems();
  };
  let rafId = 0;
  const scheduleTint = () => {
    if (rafId !== 0) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      tintPickerMenuItems();
    });
  };
  const observer = new MutationObserver(scheduleTint);
  observer.observe(document.body, { childList: true, subtree: true });
  const unsubWorkspaces = context?.workspaces?.list?.subscribe?.(rebuildStyles);
  storeListeners.add(rebuildStyles);
  rebuildStyles();
  return () => {
    observer.disconnect();
    if (rafId !== 0) cancelAnimationFrame(rafId);
    storeListeners.delete(rebuildStyles);
    if (typeof unsubWorkspaces === "function") unsubWorkspaces();
    if (styleEl.parentNode !== null) styleEl.parentNode.removeChild(styleEl);
  };
}

// plugins/wsl-bridge/src/client/styles/wsl-bridge.css
var wsl_bridge_default = '.wslb-page { display: flex; flex-direction: column; gap: 16px; max-width: 820px; }\n.wslb-head { display: flex; flex-direction: column; gap: 6px; }\n.wslb-title { margin: 0; font-size: 16px; font-weight: 500; color: var(--dsw-alias-label-primary); }\n.wslb-desc { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }\n.wslb-section { display: flex; flex-direction: column; gap: 10px; }\n.wslb-section-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }\n.wslb-section-title { font-size: 13.5px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.wslb-card {\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n  border-radius: 12px;\n  padding: 12px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.wslb-card[data-running="true"] {\n  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 42%, var(--dsw-alias-border-l2));\n}\n.wslb-card-head { display: flex; align-items: flex-start; gap: 8px; }\n.wslb-card-head[data-expandable="true"] { cursor: pointer; }\n.wslb-card-head .wslb-row { flex: 1; min-width: 0; }\n.wslb-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; }\n.wslb-expand-btn {\n  flex: none; display: inline-flex; align-items: center; justify-content: center;\n  width: 24px; height: 24px; margin-top: -1px; padding: 0; border: none; border-radius: 6px;\n  background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer;\n  user-select: none; transition: background .12s ease, color .12s ease;\n}\n@media (hover: hover) {\n  .wslb-card-head[data-expandable="true"]:hover .wslb-expand-btn,\n  .wslb-expand-btn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n}\n.wslb-expand-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }\n.wslb-expand-caret { width: 12px; height: 12px; transition: transform .15s ease; }\n.wslb-card-body {\n  display: flex; flex-direction: column; gap: 8px;\n  padding-top: 8px; border-top: 1px solid var(--dsw-alias-border-l1);\n}\n.wslb-row-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }\n.wslb-row-right { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.wslb-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-idle-primary); }\n.wslb-dot[data-state="running"] { background: var(--dsw-alias-state-success-primary); }\n.wslb-dot[data-state="starting"], .wslb-dot[data-state="deploying"], .wslb-dot[data-state="updating"] { background: var(--dsw-alias-state-warn-primary); }\n.wslb-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }\n.wslb-distro-name { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.wslb-pill {\n  display: inline-flex; align-items: center; gap: 4px;\n  font-size: 11px; line-height: 16px; padding: 1px 8px; border-radius: 999px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  color: var(--dsw-alias-label-secondary);\n  background: var(--dsw-alias-bg-layer-2);\n}\n.wslb-pill[data-tone="ok"] {\n  color: var(--dsw-alias-state-success-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l2));\n}\n.wslb-pill[data-tone="warn"] {\n  color: var(--dsw-alias-state-warn-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2));\n}\n.wslb-pill[data-tone="err"] {\n  color: var(--dsw-alias-state-error-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2));\n}\n.wslb-meta-grid {\n  display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 6px 12px;\n  padding: 8px 10px; border-radius: 8px;\n  background: var(--dsw-alias-bg-layer-2);\n  border: 1px solid var(--dsw-alias-border-l1);\n  font-size: 12px;\n}\n.wslb-meta-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }\n.wslb-meta-k { font-size: 11px; color: var(--dsw-alias-label-tertiary); }\n.wslb-meta-v { color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; overflow-wrap: anywhere; }\n.wslb-btn {\n  font: inherit; font-size: 12.5px; line-height: 1;\n  padding: 6px 11px; border-radius: 8px; cursor: pointer;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  display: inline-flex; align-items: center; gap: 6px;\n}\n@media (hover: hover) { .wslb-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); } }\n.wslb-btn:disabled { opacity: .55; cursor: default; }\n.wslb-btn[data-primary="true"] {\n  background: var(--dsw-alias-brand-primary);\n  border-color: var(--dsw-alias-brand-primary);\n  color: var(--dsw-alias-bg-base);\n}\n.wslb-btn[data-danger="true"] {\n  color: var(--dsw-alias-state-error-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));\n}\n.wslb-logs {\n  max-height: 220px; overflow: auto; margin: 0; padding: 8px 10px; border-radius: 8px;\n  background: #0d1117; color: #c9d1d9;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px; line-height: 1.45; white-space: pre-wrap; word-break: break-word;\n}\n.wslb-swatches { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.wslb-swatch {\n  width: 22px; height: 22px; border-radius: 999px; border: 2px solid transparent; cursor: pointer; padding: 0;\n}\n.wslb-swatch[data-active="true"] {\n  border-color: var(--dsw-alias-label-primary);\n  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1) inset;\n}\n.wslb-color-input {\n  width: 26px; height: 24px; padding: 0; border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 6px; background: transparent; cursor: pointer;\n}\n.wslb-check {\n  display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--dsw-alias-label-primary); cursor: pointer;\n}\n.wslb-input {\n  font: inherit; font-size: 13px; padding: 6px 10px; border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  outline: none;\n}\n.wslb-input:focus { border-color: var(--dsw-alias-brand-primary); }\n.wslb-seg {\n  display: inline-flex; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; overflow: hidden;\n  background: var(--dsw-alias-bg-layer-2);\n}\n.wslb-seg-btn {\n  font: inherit; font-size: 12.5px; padding: 5px 12px; border: none; background: transparent;\n  color: var(--dsw-alias-label-secondary); cursor: pointer;\n}\n.wslb-seg-btn[data-active="true"] {\n  background: var(--dsw-alias-brand-primary);\n  color: var(--dsw-alias-bg-base);\n}\n.wslb-error {\n  font-size: 12.5px; color: var(--dsw-alias-state-error-primary);\n  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));\n  background: var(--dsw-alias-bg-layer-1); border-radius: 10px; padding: 10px 12px;\n}\n\n/* Directory Flow Modal */\n.wslb-backdrop {\n  position: fixed; inset: 0; z-index: 1200;\n  background: rgba(0, 0, 0, 0.48);\n  display: flex; align-items: center; justify-content: center; padding: 16px;\n}\n.wslb-modal {\n  width: min(680px, 100%); max-height: min(600px, calc(100dvh - 32px));\n  background: var(--dsw-alias-bg-layer-1);\n  border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 14px;\n  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);\n  display: flex; flex-direction: column; overflow: hidden;\n  color: var(--dsw-alias-label-primary);\n}\n.wslb-modal-head {\n  display: flex; align-items: center; justify-content: space-between; gap: 12px;\n  padding: 14px 18px; border-bottom: 1px solid var(--dsw-alias-border-l2);\n}\n.wslb-modal-title { font-size: 15px; font-weight: 600; margin: 0; }\n.wslb-modal-body {\n  padding: 14px 18px; display: flex; flex-direction: column; gap: 12px;\n  flex: 1 1 auto; min-height: 0; overflow: hidden;\n}\n.wslb-modal-foot {\n  padding: 12px 18px; border-top: 1px solid var(--dsw-alias-border-l2);\n  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;\n}\n.wslb-distro-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.wslb-distro-chip {\n  display: inline-flex; align-items: center; gap: 6px;\n  font: inherit; font-size: 12.5px; padding: 5px 10px; border-radius: 999px; cursor: pointer;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n}\n.wslb-distro-chip[data-active="true"] {\n  border-color: var(--wslb-accent, var(--dsw-alias-brand-primary));\n  background: color-mix(in srgb, var(--wslb-accent, var(--dsw-alias-brand-primary)) 15%, var(--dsw-alias-bg-layer-2));\n}\n.wslb-path-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.wslb-path-input { flex: 1 1 220px; min-width: 140px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.wslb-dir-list {\n  flex: 1 1 220px; min-height: 180px; max-height: 280px; overflow: auto;\n  border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px;\n  background: var(--dsw-alias-bg-layer-2); padding: 4px;\n  display: flex; flex-direction: column; gap: 2px;\n}\n.wslb-dir-item {\n  display: flex; align-items: center; gap: 8px; width: 100%; text-align: left;\n  font: inherit; font-size: 13px; padding: 6px 10px; border-radius: 7px; border: none;\n  background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer;\n}\n@media (hover: hover) { .wslb-dir-item:hover { background: var(--dsw-alias-interactive-bg-hover); } }\n.wslb-dir-empty { padding: 24px 12px; text-align: center; font-size: 13px; color: var(--dsw-alias-label-secondary); }\n.wslb-unc {\n  font-size: 11.5px; color: var(--dsw-alias-label-secondary);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  overflow-wrap: anywhere;\n}\n.wslb-win-box {\n  padding: 28px 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 12px;\n  background: var(--dsw-alias-bg-layer-2);\n  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px;\n}\n\n/* WSL Embedded Workbench Panel & Frameless Keep-Alive Stage */\n.wslb-wb {\n  display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0;\n  background: var(--dsw-alias-bg-base);\n}\n.wslb-stage {\n  flex: 1 1 auto; width: 100%; height: 100%; min-height: 0;\n  display: flex; flex-direction: column; position: relative;\n  background: var(--dsw-alias-bg-base);\n}\n.wslb-frame-pool {\n  position: absolute; inset: 0; pointer-events: none !important; overflow: hidden;\n}\n.wslb-frame-slot {\n  position: absolute; display: flex; background: var(--dsw-alias-bg-base);\n  transition: opacity .18s ease;\n}\n.wslb-wb-frame {\n  width: 100%; height: 100%; border: none; flex: 1 1 auto; background: var(--dsw-alias-bg-base);\n}\n.wslb-wb-empty {\n  flex: 1 1 auto; display: flex; flex-direction: column; align-items: center; justify-content: center;\n  padding: 28px; gap: 14px; text-align: center; max-width: 580px; margin: 0 auto;\n}\n@keyframes wslb-spin {\n  from { transform: rotate(0deg); }\n  to { transform: rotate(360deg); }\n}\n.wslb-loader-badge {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  color: var(--dsw-alias-label-primary);\n}\n.wslb-loader-ring {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  animation: wslb-spin 1s linear infinite;\n}\n.wslb-loader-track {\n  stroke: var(--dsw-alias-border-l2);\n}\n.wslb-loader-arc {\n  stroke: var(--dsw-alias-brand-primary);\n}\n.wslb-loader-icon {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: var(--dsw-alias-label-primary);\n}\n.wslb-spinner {\n  flex: none;\n  display: inline-block;\n  animation: wslb-spin 0.85s linear infinite;\n}\n.wslb-spinner-track {\n  stroke: currentColor;\n  opacity: 0.22;\n}\n.wslb-spinner-arc {\n  stroke: currentColor;\n}\n.wslb-loading-status {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  font-size: 13.5px;\n  line-height: 1.5;\n  color: var(--dsw-alias-label-secondary);\n}\n.wslb-sb-busy {\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n.wslb-sb-spinner {\n  flex: none;\n  display: inline-block;\n  color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-brand-primary));\n  animation: wslb-spin 0.85s linear infinite;\n}\n@media (prefers-reduced-motion: reduce) {\n  .wslb-loader-ring,\n  .wslb-spinner,\n  .wslb-sb-spinner {\n    animation-duration: 2.4s;\n  }\n}\n\n/* Unified Left-Sidebar WSL Workspaces Section */\n.wslb-sb-portal-host:empty {\n  display: none;\n}\n.wslb-sb-portal-host {\n  margin-top: 8px;\n  padding-top: 6px;\n  border-top: 0.5px solid var(--dsw-alias-border-l2);\n}\n.wslb-sb-section {\n  display: flex; flex-direction: column; gap: 2px;\n  padding: 0 6px 8px;\n}\n.wslb-sb-head {\n  display: flex; align-items: center; justify-content: space-between; gap: 6px;\n  padding: 4px 6px;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 11.5px; font-weight: 500;\n  user-select: none;\n}\n.wslb-sb-head-label {\n  display: inline-flex; align-items: center; gap: 6px; min-width: 0;\n}\n.wslb-sb-head-status {\n  flex: none;\n  display: inline-flex; align-items: center; gap: 4px;\n  font-size: 11px; font-weight: 500;\n  color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-brand-primary));\n}\n.wslb-sb-list {\n  display: flex; flex-direction: column; gap: 2px;\n}\n.wslb-sb-ws-group {\n  display: flex; flex-direction: column; gap: 1px;\n}\n.wslb-sb-ws-row {\n  display: flex; align-items: center; gap: 5px;\n  padding: 5px 6px; border-radius: 8px; cursor: pointer;\n  color: var(--dsw-alias-label-primary);\n  font-size: 13px; line-height: 1.35;\n  transition: background .12s ease;\n  user-select: none;\n}\n@media (hover: hover) {\n  .wslb-sb-ws-row:not([data-busy="true"]):hover { background: var(--dsw-alias-interactive-bg-hover); }\n  .wslb-sb-ws-row:not([data-busy="true"]):hover .wslb-sb-actions { opacity: 1; }\n}\n.wslb-sb-ws-row[data-busy="true"] {\n  cursor: not-allowed;\n}\n.wslb-sb-ws-row[data-busy="true"] * {\n  cursor: not-allowed;\n}\n.wslb-sb-ws-row[data-busy="true"] > :not(.wslb-sb-busy) {\n  opacity: 0.62;\n}\n.wslb-sb-ws-row[data-active="true"] {\n  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));\n  font-weight: 500;\n}\n.wslb-sb-caret-btn {\n  flex: none; display: inline-flex; align-items: center; justify-content: center;\n  width: 16px; height: 16px; padding: 0; border: none; border-radius: 4px;\n  background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer;\n}\n.wslb-sb-caret-btn:disabled {\n  cursor: not-allowed;\n}\n.wslb-sb-caret { width: 10px; height: 10px; transition: transform .14s ease; }\n.wslb-sb-folder {\n  flex: none; display: inline-flex; align-items: center; justify-content: center;\n}\n.wslb-sb-title {\n  flex: 1 1 auto; min-width: 0;\n  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;\n}\n.wslb-sb-badge {\n  flex: none;\n  padding: 0 5px; border-radius: 999px; border: 1px solid transparent;\n  font-size: 10px; font-weight: 500; line-height: 15px;\n  max-width: 76px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;\n}\n.wslb-sb-live-dot {\n  flex: none; width: 6px; height: 6px; border-radius: 50%;\n  background: var(--dsw-alias-state-success-primary);\n}\n.wslb-sb-error-dot {\n  flex: none; width: 6px; height: 6px; border-radius: 50%;\n  background: var(--dsw-alias-state-error-primary);\n}\n.wslb-sb-pulse {\n  flex: none; width: 7px; height: 7px; border-radius: 50%;\n  background: var(--dsw-alias-state-success-primary);\n  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-success-primary) 28%, transparent);\n}\n.wslb-sb-actions {\n  flex: none; display: inline-flex; align-items: center; gap: 2px;\n  opacity: 0; transition: opacity .12s ease;\n}\n.wslb-sb-icon-btn {\n  display: inline-flex; align-items: center; justify-content: center;\n  width: 20px; height: 20px; padding: 0; border: none; border-radius: 5px;\n  background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer;\n}\n@media (hover: hover) {\n  .wslb-sb-icon-btn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n}\n.wslb-sb-icon-btn:disabled { opacity: 0.45; cursor: default; }\n.wslb-sb-sessions {\n  display: flex; flex-direction: column; gap: 1px;\n  padding-left: 22px;\n}\n.wslb-sb-sess-row {\n  display: flex; align-items: center; gap: 6px;\n  width: 100%; text-align: left; font: inherit;\n  padding: 4px 8px; border: none; border-radius: 7px;\n  background: transparent; color: var(--dsw-alias-label-secondary);\n  font-size: 12.5px; line-height: 1.35; cursor: pointer;\n  transition: background .12s ease, color .12s ease;\n}\n@media (hover: hover) {\n  .wslb-sb-sess-row:not(:disabled):not([data-busy="true"]):hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n    color: var(--dsw-alias-label-primary);\n  }\n}\n.wslb-sb-sess-row[data-busy="true"],\n.wslb-sb-sess-row:disabled {\n  opacity: 0.52;\n  cursor: not-allowed;\n}\n.wslb-sb-sess-row[data-active="true"] {\n  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));\n  color: var(--dsw-alias-label-primary);\n  font-weight: 500;\n}\n.wslb-sb-sess-title {\n  flex: 1 1 auto; min-width: 0;\n  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;\n}\n\n/* Hero New-Session Workspace Picker Popover (Windows + WSL unified) */\n.wslb-hero-menu {\n  position: fixed;\n  z-index: 1100;\n  min-width: 224px;\n  max-width: 340px;\n  padding: 5px;\n  border-radius: 12px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.14), 0 2px 8px rgba(0, 0, 0, 0.06);\n  color: var(--dsw-alias-label-primary);\n  display: flex;\n  flex-direction: column;\n}\n.wslb-hero-menu-list {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  overflow-y: auto;\n}\n.wslb-hero-menu-section {\n  padding: 4px 10px 2px;\n  font-size: 11px;\n  font-weight: 500;\n  color: var(--dsw-alias-label-tertiary);\n  user-select: none;\n}\n.wslb-hero-menu-divider {\n  height: 1px;\n  margin: 4px 4px;\n  background: var(--dsw-alias-border-l1, var(--dsw-alias-border-l2));\n}\n.wslb-hero-menu-item {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  width: 100%;\n  padding: 7px 10px;\n  border: none;\n  border-radius: 8px;\n  background: transparent;\n  color: var(--dsw-alias-label-primary);\n  font: inherit;\n  font-size: 13.5px;\n  line-height: 1.35;\n  text-align: left;\n  cursor: pointer;\n  transition: background .1s ease;\n}\n@media (hover: hover) {\n  .wslb-hero-menu-item:hover:not(:disabled) {\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n.wslb-hero-menu-item:disabled {\n  opacity: 0.5;\n  cursor: default;\n}\n.wslb-hero-menu-item[data-busy="true"] {\n  cursor: not-allowed;\n}\n.wslb-hero-menu-icon {\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: var(--dsw-alias-label-secondary);\n}\n.wslb-hero-menu-label {\n  flex: 1 1 auto;\n  min-width: 0;\n  display: inline-flex;\n  align-items: baseline;\n  gap: 6px;\n}\n.wslb-hero-menu-title {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.wslb-hero-menu-suffix {\n  flex: none;\n  font-size: 12px;\n  color: var(--dsw-alias-label-tertiary);\n}\n.wslb-menu-check {\n  flex: none;\n  color: var(--dsw-alias-label-primary);\n}\n';

// plugins/wsl-bridge/src/client/components/icons.js
function WslIcon({ size }) {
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
      key: "a",
      x: 1.5,
      y: 2.2,
      width: 13,
      height: 11.6,
      rx: 2.6,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.4
    }),
    h("path", {
      key: "b",
      d: "M4.4 6.2 L6.8 8 L4.4 9.8 M7.8 9.8 H11.4",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.4,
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
function SpinnerSvg({ size = 14, className = "wslb-spinner" }) {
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
      className: "wslb-spinner-track",
      cx: 8,
      cy: 8,
      r: 6,
      strokeWidth: 1.8
    }),
    h("path", {
      key: "a",
      className: "wslb-spinner-arc",
      d: "M8 2a6 6 0 0 1 6 6",
      strokeWidth: 1.8,
      strokeLinecap: "round"
    })
  ]);
}
function WslLoader({ size = 56, iconSize = 24 }) {
  return h("div", {
    className: "wslb-loader-badge",
    style: { width: `${size}px`, height: `${size}px` },
    role: "status",
    "aria-hidden": true
  }, [
    h("svg", {
      key: "ring",
      className: "wslb-loader-ring",
      viewBox: "0 0 48 48",
      width: size,
      height: size,
      fill: "none"
    }, [
      h("circle", {
        key: "track",
        className: "wslb-loader-track",
        cx: 24,
        cy: 24,
        r: 21,
        strokeWidth: 2.2
      }),
      h("circle", {
        key: "arc",
        className: "wslb-loader-arc",
        cx: 24,
        cy: 24,
        r: 21,
        strokeWidth: 2.4,
        strokeLinecap: "round",
        strokeDasharray: "42 96"
      })
    ]),
    h("span", { key: "ic", className: "wslb-loader-icon" }, [
      h(WslIcon, { key: "w", size: iconSize })
    ])
  ]);
}

// plugins/wsl-bridge/src/client/components/directory-flow.js
function WslDirectoryTab({ open, busy, onCancel, openWslWorkspace, t }) {
  const store = useSharedState();
  const data = store.data;
  const settings = data?.settings ?? {};
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden);
  const [loadingDistros, setLoadingDistros] = React.useState(false);
  const [distro, setDistro] = React.useState(null);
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
  const loadDirectory = React.useCallback(async (targetDistro, targetPath, hidden) => {
    if (!targetDistro) return;
    setLoadingDir(true);
    setDirError(null);
    try {
      const res = await api("POST", {
        action: "list-dir",
        distro: targetDistro,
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
  const probeDistro = React.useCallback(async (name) => {
    if (!name) return null;
    setProbing(true);
    try {
      const body = await api("POST", { action: "inspect", distro: name });
      if (body.state) setSharedState({ data: body.state });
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
    setDirError(null);
    setLoadingDistros(true);
    void (async () => {
      const fresh = await refreshState();
      if (!alive) return;
      setLoadingDistros(false);
      const freshSettings = fresh?.settings ?? settings;
      const list = (fresh?.distros ?? []).filter((d) => !d.hidden);
      const chosen = freshSettings.lastDistro && list.some((d) => d.name === freshSettings.lastDistro) ? freshSettings.lastDistro : list.find((d) => d.isDefault)?.name ?? list[0]?.name ?? null;
      setDistro(chosen);
      if (chosen !== null) {
        const listed = list.find((d) => d.name === chosen);
        const probed = listed?.probe ?? await probeDistro(chosen);
        if (!alive) return;
        if (probed?.dshReady === true) {
          const startPath = freshSettings.lastPathByDistro?.[chosen] || "~";
          await loadDirectory(chosen, startPath, false);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [open]);
  const selectedInfo = visibleDistros.find((d) => d.name === distro) ?? null;
  const selectedProbe = selectedInfo?.probe ?? null;
  const distroReady = selectedProbe?.dshReady === true;
  const checkingDistro = probing && selectedProbe === null;
  const handleSelectDistro = (name) => {
    setDistro(name);
    setCreatingFolder(false);
    setDirError(null);
    const listed = visibleDistros.find((d) => d.name === name);
    const saved = settings.lastPathByDistro?.[name] || "~";
    void (async () => {
      const probed = listed?.probe ?? await probeDistro(name);
      if (probed?.dshReady === true) await loadDirectory(name, saved, showHidden);
    })();
  };
  const handleDeployHost = async () => {
    if (!distro || deploying) return;
    setDeploying(true);
    setDirError(null);
    try {
      const body = await api("POST", { action: "start-host", distro });
      if (body.state) setSharedState({ data: body.state });
      const installed = body.state?.distros?.find((d) => d.name === distro)?.probe;
      if (installed?.dshReady !== true) return;
      const startPath = settings.lastPathByDistro?.[distro] || "~";
      await loadDirectory(distro, startPath, showHidden);
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error));
    } finally {
      setDeploying(false);
    }
  };
  const handleCreateFolder = async () => {
    const clean = newFolderName.trim();
    if (!clean || !distro) return;
    try {
      const created = await api("POST", { action: "mkdir", distro, parentPath: curPath, name: clean });
      setCreatingFolder(false);
      setNewFolderName("");
      await loadDirectory(distro, created.path, showHidden);
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error));
    }
  };
  const handleAddWsl = async () => {
    if (!distro || submitting || busy) return;
    if (!distroReady) {
      setDirError(t("wslNotReadyTitle", { distro }));
      return;
    }
    setSubmitting(true);
    setDirError(null);
    try {
      const targetPath = pathInput.trim() || curPath || "~";
      const res = await api("POST", {
        action: "add-wsl-workspace",
        distro,
        linuxPath: targetPath
      });
      if (res.state) setSharedState({ data: res.state });
      if (!res.ok) {
        setSubmitting(false);
        setDirError(res.error || "Failed to add WSL workspace.");
        return;
      }
      setSubmitting(false);
      onCancel();
      if (typeof openWslWorkspace === "function") {
        openWslWorkspace(distro, {
          workspaceId: res.workspace?.workspaceId ?? null,
          path: res.workspace?.path ?? targetPath
        });
      }
    } catch (error) {
      setSubmitting(false);
      setDirError(error instanceof Error ? error.message : String(error));
    }
  };
  const selectedColor = distro ? colorForDistro(data, distro) : "#10B981";
  const probeMeta = selectedProbe ? h("div", { key: "meta", className: "wslb-meta-grid", style: { width: "100%", textAlign: "left" } }, [
    h("div", { key: "n", className: "wslb-meta-item" }, [
      h("span", { key: "k", className: "wslb-meta-k" }, t("envNode")),
      h("span", { key: "v", className: "wslb-meta-v" }, selectedProbe.nodeVersion || t("envMissing"))
    ]),
    h("div", { key: "d", className: "wslb-meta-item" }, [
      h("span", { key: "k", className: "wslb-meta-k" }, t("envDsh")),
      h("span", { key: "v", className: "wslb-meta-v" }, selectedProbe.dshReady ? selectedProbe.dshVersion || t("envInstalled") : t("envMissing"))
    ]),
    h("div", { key: "c", className: "wslb-meta-item" }, [
      h("span", { key: "k", className: "wslb-meta-k" }, t("envCliBridge")),
      h("span", { key: "v", className: "wslb-meta-v" }, selectedProbe.hasCliBridge ? t("envInstalled") : t("envMissing"))
    ]),
    h("div", { key: "cl", className: "wslb-meta-item" }, [
      h("span", { key: "k", className: "wslb-meta-k" }, t("envClis")),
      h("span", { key: "v", className: "wslb-meta-v" }, selectedProbe.clis?.length ? selectedProbe.clis.map((c) => c.id).join(", ") : t("envNone"))
    ])
  ]) : null;
  const wslPane = loadingDistros && visibleDistros.length === 0 ? [h("div", { className: "wslb-dir-empty", key: "loadingdistros" }, t("readingHost"))] : visibleDistros.length === 0 ? [h("div", { className: "wslb-dir-empty", key: "nodistro" }, t("distrosEmpty"))] : [
    h("div", { className: "wslb-distro-bar", key: "dbar" }, visibleDistros.map((item) => {
      const accent = colorForDistro(data, item.name);
      const active = item.name === distro;
      const ready = item.probe?.dshReady === true;
      const running = item.host?.status === "running";
      const pill = running ? t("wslHostRunningPill") : ready ? t("wslHostDeployedPill") : t("wslHostMissingPill");
      return h("button", {
        key: item.name,
        type: "button",
        className: "wslb-distro-chip",
        "data-active": String(active),
        style: { "--wslb-accent": accent },
        onClick: () => handleSelectDistro(item.name)
      }, [
        h("span", { key: "c", className: "wslb-dot", "data-state": running ? "running" : ready ? "idle" : "error" }),
        h("span", { key: "n" }, item.name),
        h("span", {
          key: "p",
          className: "wslb-pill",
          "data-tone": running ? "ok" : ready ? "warn" : void 0,
          style: { padding: "0 5px", fontSize: "10px" }
        }, pill)
      ]);
    })),
    dirError ? h("div", { key: "err", className: "wslb-error" }, dirError) : null,
    checkingDistro ? h("div", { className: "wslb-dir-empty", key: "checking" }, t("wslChecking")) : !distroReady ? h("div", { className: "wslb-win-box", key: "setup" }, [
      h(WslIcon, { key: "ic", size: 30 }),
      h("div", { key: "st", style: { fontSize: "14px", fontWeight: 600 } }, t("wslNotReadyTitle", { distro: distro ?? "WSL" })),
      h("div", { key: "sd", className: "wslb-desc" }, t("wslNotReadyDesc", { distro: distro ?? "WSL" })),
      probeMeta,
      deploying ? h("div", { key: "dh", className: "wslb-desc" }, t("wslDeployingHint", { distro: distro ?? "WSL" })) : h("button", {
        key: "dep",
        type: "button",
        className: "wslb-btn",
        "data-primary": "true",
        disabled: !distro || deploying,
        onClick: () => void handleDeployHost()
      }, t("wslDeployBtn")),
      h("div", { key: "hint", className: "wslb-desc", style: { fontSize: "12px" } }, t("wslNotReadyHint")),
      h("div", { key: "more", className: "wslb-desc", style: { fontSize: "12px" } }, t("wslUnavailableHint"))
    ]) : [
      h("form", {
        key: "pbar",
        className: "wslb-path-bar",
        onSubmit: (e) => {
          e.preventDefault();
          if (distro) void loadDirectory(distro, pathInput, showHidden);
        }
      }, [
        h("button", {
          key: "home",
          type: "button",
          className: "wslb-btn",
          onClick: () => distro && void loadDirectory(distro, homePath || "~", showHidden)
        }, "~"),
        h("button", {
          key: "root",
          type: "button",
          className: "wslb-btn",
          onClick: () => distro && void loadDirectory(distro, "/", showHidden)
        }, "/"),
        h("button", {
          key: "up",
          type: "button",
          className: "wslb-btn",
          disabled: parentPath === null,
          onClick: () => distro && parentPath && void loadDirectory(distro, parentPath, showHidden)
        }, t("wslUp")),
        h("input", {
          key: "inp",
          type: "text",
          className: "wslb-input wslb-path-input",
          value: pathInput,
          placeholder: t("wslPathPlaceholder"),
          onChange: (e) => setPathInput(e.target.value)
        }),
        h("button", { key: "go", type: "submit", className: "wslb-btn" }, t("wslGo")),
        h("button", {
          key: "mk",
          type: "button",
          className: "wslb-btn",
          onClick: () => setCreatingFolder((v) => !v)
        }, `+ ${t("wslNewFolder")}`)
      ]),
      creatingFolder ? h("div", { key: "mkrow", className: "wslb-path-bar" }, [
        h("input", {
          key: "mki",
          type: "text",
          className: "wslb-input wslb-path-input",
          autoFocus: true,
          value: newFolderName,
          placeholder: t("wslFolderNamePlaceholder"),
          onChange: (e) => setNewFolderName(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleCreateFolder();
            }
          }
        }),
        h("button", { key: "mkok", type: "button", className: "wslb-btn", "data-primary": "true", onClick: () => void handleCreateFolder() }, t("wslCreate")),
        h("button", { key: "mkc", type: "button", className: "wslb-btn", onClick: () => setCreatingFolder(false) }, t("wslCancel"))
      ]) : null,
      h("div", { key: "list", className: "wslb-dir-list" }, loadingDir ? h("div", { className: "wslb-dir-empty" }, t("wslLoadingDir")) : entries.length === 0 ? h("div", { className: "wslb-dir-empty" }, t("wslEmptyDir")) : entries.map((entry) => h("button", {
        key: entry.path,
        type: "button",
        className: "wslb-dir-item",
        onClick: () => distro && void loadDirectory(distro, entry.path, showHidden)
      }, [
        h(FolderSvg, { key: "ic", color: selectedColor }),
        h("span", { key: "nm", style: { flex: "1 1 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, entry.name),
        entry.isSymlink ? h("span", { key: "sl", className: "wslb-pill" }, "\u2192") : null
      ]))),
      h("div", { key: "opts", className: "wslb-row" }, [
        h("label", { key: "hid", className: "wslb-check", style: { fontSize: "12px" } }, [
          h("input", {
            key: "cb",
            type: "checkbox",
            checked: showHidden,
            onChange: (e) => {
              const next = e.target.checked;
              setShowHidden(next);
              if (distro) void loadDirectory(distro, curPath, next);
            }
          }),
          h("span", { key: "lb" }, t("wslShowHidden"))
        ]),
        h("span", { key: "native-hint", className: "wslb-unc" }, t("wslNativeRunHint", { distro: distro ?? "WSL", path: pathInput || curPath }))
      ])
    ]
  ];
  return h(React.Fragment, null, [
    h("style", { key: "css" }, wsl_bridge_default),
    h("div", { className: "wslb-modal-body", key: "body-wsl" }, wslPane),
    h("div", { className: "wslb-modal-foot", key: "foot-wsl" }, [
      h("button", {
        key: "cancel",
        type: "button",
        className: "wslb-btn",
        disabled: busy || submitting,
        onClick: () => onCancel()
      }, t("wslCancel")),
      h("button", {
        key: "confirm",
        type: "button",
        className: "wslb-btn",
        "data-primary": "true",
        disabled: !distro || !distroReady || busy || submitting || loadingDir || deploying,
        onClick: () => void handleAddWsl()
      }, submitting ? t("wslAdding") : t("wslAddBtn"))
    ])
  ]);
}
function WslDirectoryFlow({
  open,
  busy,
  onPicked,
  onCancel,
  onError,
  nativePick,
  openWslWorkspace,
  forceWslTab = false,
  t
}) {
  const store = useSharedState();
  const data = store.data;
  const settings = data?.settings ?? {};
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden);
  const providers = useRemoteProviders();
  const extraProviders = providers.filter((p) => p.id !== "wsl" && typeof p.DirectoryTab === "function");
  const [tab, setTab] = React.useState("wsl");
  const [loadingDistros, setLoadingDistros] = React.useState(false);
  const [distro, setDistro] = React.useState(null);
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
  const [pickingNative, setPickingNative] = React.useState(false);
  const [probing, setProbing] = React.useState(false);
  const [deploying, setDeploying] = React.useState(false);
  const loadDirectory = React.useCallback(async (targetDistro, targetPath, hidden) => {
    if (!targetDistro) return;
    setLoadingDir(true);
    setDirError(null);
    try {
      const res = await api("POST", {
        action: "list-dir",
        distro: targetDistro,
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
  const probeDistro = React.useCallback(async (name) => {
    if (!name) return null;
    setProbing(true);
    try {
      const body = await api("POST", { action: "inspect", distro: name });
      if (body.state) setSharedState({ data: body.state });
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
    setPickingNative(false);
    setCreatingFolder(false);
    setNewFolderName("");
    setDirError(null);
    setLoadingDistros(true);
    void (async () => {
      const fresh = await refreshState();
      if (!alive) return;
      setLoadingDistros(false);
      const freshSettings = fresh?.settings ?? settings;
      const nextTab = forceWslTab ? "wsl" : freshSettings.defaultPickerTab === "windows" ? "windows" : freshSettings.defaultPickerTab === "wsl" ? "wsl" : freshSettings.lastPickerTab === "windows" ? "windows" : "wsl";
      setTab(nextTab);
      const list = (fresh?.distros ?? []).filter((d) => !d.hidden);
      const chosen = freshSettings.lastDistro && list.some((d) => d.name === freshSettings.lastDistro) ? freshSettings.lastDistro : list.find((d) => d.isDefault)?.name ?? list[0]?.name ?? null;
      setDistro(chosen);
      if (chosen !== null) {
        const listed = list.find((d) => d.name === chosen);
        const probed = listed?.probe ?? await probeDistro(chosen);
        if (!alive) return;
        if (probed?.dshReady === true) {
          const startPath = freshSettings.lastPathByDistro?.[chosen] || "~";
          await loadDirectory(chosen, startPath, false);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, forceWslTab]);
  React.useEffect(() => {
    if (!open) return void 0;
    const onKey = (event) => {
      if (event.key === "Escape" && !busy && !submitting && !pickingNative) {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, submitting, pickingNative, onCancel]);
  if (!open) return null;
  const selectedInfo = visibleDistros.find((d) => d.name === distro) ?? null;
  const selectedProbe = selectedInfo?.probe ?? null;
  const distroReady = selectedProbe?.dshReady === true;
  const checkingDistro = probing && selectedProbe === null;
  const handlePickWindows = async () => {
    if (pickingNative || busy) return;
    setPickingNative(true);
    try {
      void api("POST", { action: "settings", patch: { lastPickerTab: "windows" } }).catch(() => {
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
  const handleSelectDistro = (name) => {
    setDistro(name);
    setCreatingFolder(false);
    setDirError(null);
    const listed = visibleDistros.find((d) => d.name === name);
    const saved = settings.lastPathByDistro?.[name] || "~";
    void (async () => {
      const probed = listed?.probe ?? await probeDistro(name);
      if (probed?.dshReady === true) await loadDirectory(name, saved, showHidden);
    })();
  };
  const handleDeployHost = async () => {
    if (!distro || deploying) return;
    setDeploying(true);
    setDirError(null);
    try {
      const body = await api("POST", { action: "start-host", distro });
      if (body.state) setSharedState({ data: body.state });
      const installed = body.state?.distros?.find((d) => d.name === distro)?.probe;
      if (installed?.dshReady !== true) return;
      const startPath = settings.lastPathByDistro?.[distro] || "~";
      await loadDirectory(distro, startPath, showHidden);
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error));
    } finally {
      setDeploying(false);
    }
  };
  const handleCreateFolder = async () => {
    const clean = newFolderName.trim();
    if (!clean || !distro) return;
    try {
      const created = await api("POST", { action: "mkdir", distro, parentPath: curPath, name: clean });
      setCreatingFolder(false);
      setNewFolderName("");
      await loadDirectory(distro, created.path, showHidden);
    } catch (error) {
      setDirError(error instanceof Error ? error.message : String(error));
    }
  };
  const handleAddWsl = async () => {
    if (!distro || submitting || busy) return;
    if (!distroReady) {
      setDirError(t("wslNotReadyTitle", { distro }));
      return;
    }
    setSubmitting(true);
    setDirError(null);
    try {
      const targetPath = pathInput.trim() || curPath || "~";
      const res = await api("POST", {
        action: "add-wsl-workspace",
        distro,
        linuxPath: targetPath
      });
      if (res.state) setSharedState({ data: res.state });
      if (!res.ok) {
        setSubmitting(false);
        setDirError(res.error || "Failed to add WSL workspace.");
        return;
      }
      setSubmitting(false);
      onCancel();
      if (typeof openWslWorkspace === "function") {
        openWslWorkspace(distro, {
          workspaceId: res.workspace?.workspaceId ?? null,
          path: res.workspace?.path ?? targetPath
        });
      }
    } catch (error) {
      setSubmitting(false);
      setDirError(error instanceof Error ? error.message : String(error));
    }
  };
  const selectedColor = distro ? colorForDistro(data, distro) : "#10B981";
  const probeMeta = selectedProbe ? h("div", { key: "meta", className: "wslb-meta-grid", style: { width: "100%", textAlign: "left" } }, [
    h("div", { key: "n", className: "wslb-meta-item" }, [
      h("span", { key: "k", className: "wslb-meta-k" }, t("envNode")),
      h("span", { key: "v", className: "wslb-meta-v" }, selectedProbe.nodeVersion || t("envMissing"))
    ]),
    h("div", { key: "d", className: "wslb-meta-item" }, [
      h("span", { key: "k", className: "wslb-meta-k" }, t("envDsh")),
      h("span", { key: "v", className: "wslb-meta-v" }, selectedProbe.dshReady ? selectedProbe.dshVersion || t("envInstalled") : t("envMissing"))
    ]),
    h("div", { key: "c", className: "wslb-meta-item" }, [
      h("span", { key: "k", className: "wslb-meta-k" }, t("envCliBridge")),
      h("span", { key: "v", className: "wslb-meta-v" }, selectedProbe.hasCliBridge ? t("envInstalled") : t("envMissing"))
    ]),
    h("div", { key: "cl", className: "wslb-meta-item" }, [
      h("span", { key: "k", className: "wslb-meta-k" }, t("envClis")),
      h("span", { key: "v", className: "wslb-meta-v" }, selectedProbe.clis?.length ? selectedProbe.clis.map((c) => c.id).join(", ") : t("envNone"))
    ])
  ]) : null;
  const wslPane = loadingDistros && visibleDistros.length === 0 ? [h("div", { className: "wslb-dir-empty", key: "loadingdistros" }, t("readingHost"))] : visibleDistros.length === 0 ? [h("div", { className: "wslb-dir-empty", key: "nodistro" }, t("distrosEmpty"))] : [
    h("div", { className: "wslb-distro-bar", key: "dbar" }, visibleDistros.map((item) => {
      const accent = colorForDistro(data, item.name);
      const active = item.name === distro;
      const ready = item.probe?.dshReady === true;
      const running = item.host?.status === "running";
      const pill = running ? t("wslHostRunningPill") : ready ? t("wslHostDeployedPill") : t("wslHostMissingPill");
      return h("button", {
        key: item.name,
        type: "button",
        className: "wslb-distro-chip",
        "data-active": String(active),
        style: { "--wslb-accent": accent },
        onClick: () => handleSelectDistro(item.name)
      }, [
        h("span", { key: "c", className: "wslb-dot", "data-state": running ? "running" : ready ? "idle" : "error" }),
        h("span", { key: "n" }, item.name),
        h("span", {
          key: "p",
          className: "wslb-pill",
          "data-tone": running ? "ok" : ready ? "warn" : void 0,
          style: { padding: "0 5px", fontSize: "10px" }
        }, pill)
      ]);
    })),
    dirError ? h("div", { key: "err", className: "wslb-error" }, dirError) : null,
    checkingDistro ? h("div", { className: "wslb-dir-empty", key: "checking" }, t("wslChecking")) : !distroReady ? h("div", { className: "wslb-win-box", key: "setup" }, [
      h(WslIcon, { key: "ic", size: 30 }),
      h("div", { key: "st", style: { fontSize: "14px", fontWeight: 600 } }, t("wslNotReadyTitle", { distro: distro ?? "WSL" })),
      h("div", { key: "sd", className: "wslb-desc" }, t("wslNotReadyDesc", { distro: distro ?? "WSL" })),
      probeMeta,
      deploying ? h("div", { key: "dh", className: "wslb-desc" }, t("wslDeployingHint", { distro: distro ?? "WSL" })) : h("button", {
        key: "dep",
        type: "button",
        className: "wslb-btn",
        "data-primary": "true",
        disabled: !distro || deploying,
        onClick: () => void handleDeployHost()
      }, t("wslDeployBtn")),
      h("div", { key: "hint", className: "wslb-desc", style: { fontSize: "12px" } }, t("wslNotReadyHint")),
      h("div", { key: "more", className: "wslb-desc", style: { fontSize: "12px" } }, t("wslUnavailableHint"))
    ]) : [
      h("form", {
        key: "pbar",
        className: "wslb-path-bar",
        onSubmit: (e) => {
          e.preventDefault();
          if (distro) void loadDirectory(distro, pathInput, showHidden);
        }
      }, [
        h("button", {
          key: "home",
          type: "button",
          className: "wslb-btn",
          onClick: () => distro && void loadDirectory(distro, homePath || "~", showHidden)
        }, "~"),
        h("button", {
          key: "root",
          type: "button",
          className: "wslb-btn",
          onClick: () => distro && void loadDirectory(distro, "/", showHidden)
        }, "/"),
        h("button", {
          key: "up",
          type: "button",
          className: "wslb-btn",
          disabled: parentPath === null,
          onClick: () => distro && parentPath && void loadDirectory(distro, parentPath, showHidden)
        }, t("wslUp")),
        h("input", {
          key: "inp",
          type: "text",
          className: "wslb-input wslb-path-input",
          value: pathInput,
          placeholder: t("wslPathPlaceholder"),
          onChange: (e) => setPathInput(e.target.value)
        }),
        h("button", { key: "go", type: "submit", className: "wslb-btn" }, t("wslGo")),
        h("button", {
          key: "mk",
          type: "button",
          className: "wslb-btn",
          onClick: () => setCreatingFolder((v) => !v)
        }, `+ ${t("wslNewFolder")}`)
      ]),
      creatingFolder ? h("div", { key: "mkrow", className: "wslb-path-bar" }, [
        h("input", {
          key: "mki",
          type: "text",
          className: "wslb-input wslb-path-input",
          autoFocus: true,
          value: newFolderName,
          placeholder: t("wslFolderNamePlaceholder"),
          onChange: (e) => setNewFolderName(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleCreateFolder();
            }
          }
        }),
        h("button", { key: "mkok", type: "button", className: "wslb-btn", "data-primary": "true", onClick: () => void handleCreateFolder() }, t("wslCreate")),
        h("button", { key: "mkc", type: "button", className: "wslb-btn", onClick: () => setCreatingFolder(false) }, t("wslCancel"))
      ]) : null,
      h("div", { key: "list", className: "wslb-dir-list" }, loadingDir ? h("div", { className: "wslb-dir-empty" }, t("wslLoadingDir")) : entries.length === 0 ? h("div", { className: "wslb-dir-empty" }, t("wslEmptyDir")) : entries.map((entry) => h("button", {
        key: entry.path,
        type: "button",
        className: "wslb-dir-item",
        onClick: () => distro && void loadDirectory(distro, entry.path, showHidden)
      }, [
        h(FolderSvg, { key: "ic", color: selectedColor }),
        h("span", { key: "nm", style: { flex: "1 1 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, entry.name),
        entry.isSymlink ? h("span", { key: "sl", className: "wslb-pill" }, "\u2192") : null
      ]))),
      h("div", { key: "opts", className: "wslb-row" }, [
        h("label", { key: "hid", className: "wslb-check", style: { fontSize: "12px" } }, [
          h("input", {
            key: "cb",
            type: "checkbox",
            checked: showHidden,
            onChange: (e) => {
              const next = e.target.checked;
              setShowHidden(next);
              if (distro) void loadDirectory(distro, curPath, next);
            }
          }),
          h("span", { key: "lb" }, t("wslShowHidden"))
        ]),
        h("span", { key: "native-hint", className: "wslb-unc" }, t("wslNativeRunHint", { distro: distro ?? "WSL", path: pathInput || curPath }))
      ])
    ]
  ];
  const modal = h("div", {
    className: "wslb-backdrop",
    onClick: (e) => {
      if (e.target === e.currentTarget && !busy && !submitting && !pickingNative) onCancel();
    }
  }, [
    h("style", { key: "style" }, wsl_bridge_default),
    h("div", { className: "wslb-modal", key: "modal", role: "dialog", "aria-modal": true }, [
      h("div", { className: "wslb-modal-head", key: "head" }, [
        h("h2", { className: "wslb-modal-title", key: "t" }, t("addTitle")),
        !forceWslTab ? h("div", { className: "wslb-seg", key: "seg" }, [
          h("button", {
            key: "win",
            type: "button",
            className: "wslb-seg-btn",
            "data-active": String(tab === "windows"),
            onClick: () => setTab("windows")
          }, t("modeWindows")),
          h("button", {
            key: "wsl",
            type: "button",
            className: "wslb-seg-btn",
            "data-active": String(tab === "wsl"),
            onClick: () => setTab("wsl")
          }, t("modeWsl")),
          ...extraProviders.map((prov) => h("button", {
            key: prov.id,
            type: "button",
            className: "wslb-seg-btn",
            "data-active": String(tab === prov.id),
            onClick: () => setTab(prov.id)
          }, prov.getTabLabel?.() ?? prov.id))
        ]) : null
      ]),
      tab === "windows" ? [
        h("div", { className: "wslb-modal-body", key: "body-win" }, [
          h("div", { className: "wslb-win-box", key: "box" }, [
            h(FolderSvg, { key: "ic", size: 28 }),
            h("div", { key: "wt", style: { fontSize: "14px", fontWeight: 600 } }, t("winPromptTitle")),
            h("div", { key: "wd", className: "wslb-desc" }, t("winPromptDesc")),
            h("button", {
              key: "pick",
              type: "button",
              className: "wslb-btn",
              "data-primary": "true",
              disabled: pickingNative || busy,
              onClick: () => void handlePickWindows()
            }, pickingNative ? t("winPicking") : t("winPickBtn"))
          ])
        ]),
        h("div", { className: "wslb-modal-foot", key: "foot-win" }, [
          h("button", {
            key: "cancel",
            type: "button",
            className: "wslb-btn",
            disabled: busy || submitting,
            onClick: () => onCancel()
          }, t("wslCancel"))
        ])
      ] : tab !== "wsl" && extraProviders.some((p) => p.id === tab) ? h(extraProviders.find((p) => p.id === tab).DirectoryTab, { key: `prov-${tab}`, open, busy, onCancel }) : [
        h("div", { className: "wslb-modal-body", key: "body-wsl" }, wslPane),
        h("div", { className: "wslb-modal-foot", key: "foot-wsl" }, [
          h("button", {
            key: "cancel",
            type: "button",
            className: "wslb-btn",
            disabled: busy || submitting,
            onClick: () => onCancel()
          }, t("wslCancel")),
          h("button", {
            key: "confirm",
            type: "button",
            className: "wslb-btn",
            "data-primary": "true",
            disabled: !distro || !distroReady || busy || submitting || loadingDir || deploying,
            onClick: () => void handleAddWsl()
          }, submitting ? t("wslAdding") : t("wslAddBtn"))
        ])
      ]
    ])
  ]);
  return ReactDOM.createPortal(modal, document.body);
}

// plugins/wsl-bridge/src/client/components/frame-pool.js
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
function WslFramePool({ context }) {
  const store = useSharedState();
  const poolRef = React.useRef(null);
  const iframesRef = React.useRef(/* @__PURE__ */ new Map());
  const readyRef = React.useRef(/* @__PURE__ */ new Set());
  const pendingCmdRef = React.useRef(/* @__PURE__ */ new Map());
  const persistTimersRef = React.useRef(/* @__PURE__ */ new Map());
  const initialUrlByKeyRef = React.useRef(/* @__PURE__ */ new Map());
  const activeFrameKeyByDistroRef = React.useRef(/* @__PURE__ */ new Map());
  const loadFallbackTimersRef = React.useRef(/* @__PURE__ */ new Map());
  const mountSafetyTimersRef = React.useRef(/* @__PURE__ */ new Map());
  const [stageRect, setStageRect] = React.useState(null);
  const markFrameReady = React.useCallback((distro, frameKeyOverride = null) => {
    const key = frameKeyOverride ?? activeFrameKeyByDistroRef.current.get(distro);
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
    markDistroFrameReady(distro, key);
  }, []);
  React.useEffect(() => {
    const panelInfo = context?.layout?.panelInfo;
    const syncPanel = () => {
      const active = panelInfo?.getSnapshot?.()?.activePanelId === PANEL_ID;
      if (getSharedState().wslPanelActive !== active) {
        setSharedState({ wslPanelActive: active });
      }
    };
    syncPanel();
    const unsub = panelInfo?.subscribe?.(syncPanel);
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, [context]);
  const postToDistro = React.useCallback((distro, command) => {
    const iframe = iframesRef.current.get(distro);
    if (iframe == null || iframe.contentWindow == null || !readyRef.current.has(distro)) {
      if (command.type !== "set-theme") {
        pendingCmdRef.current.set(distro, command);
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
  React.useEffect(() => registerFrameCommandHandler(postToDistro), [postToDistro]);
  React.useEffect(() => {
    if (typeof context?.on !== "function") return void 0;
    const off = context.on("theme/change", (snapshot) => {
      const pref = snapshot?.preference;
      if (typeof pref !== "string" || pref === "") return;
      for (const distro of iframesRef.current.keys()) {
        postToDistro(distro, { type: "set-theme", preference: pref });
      }
    });
    return () => {
      if (typeof off === "function") off();
    };
  }, [context, postToDistro]);
  React.useEffect(() => {
    if (typeof window?.addEventListener !== "function") return void 0;
    const onMessage = (event) => {
      if (!isTrustedEmbedOrigin(event?.origin)) return;
      const msg = event?.data;
      if (msg === null || typeof msg !== "object" || msg.source !== MSG_SOURCE_GUEST) return;
      const distro = typeof msg.distro === "string" ? msg.distro : null;
      if (distro === null || distro === "") return;
      const knownIframe = iframesRef.current.get(distro);
      if (knownIframe != null && knownIframe.contentWindow !== event.source) return;
      if (msg.type === "ready") {
        readyRef.current.add(distro);
        markFrameReady(distro);
        const pref = currentThemePreference(context);
        if (pref) postToDistro(distro, { type: "set-theme", preference: pref });
        const queued = pendingCmdRef.current.get(distro);
        if (queued !== void 0) {
          pendingCmdRef.current.delete(distro);
          postToDistro(distro, queued);
        }
        postToDistro(distro, { type: "request-sync" });
        return;
      }
      if (msg.type === "state-sync" && Array.isArray(msg.workspaces)) {
        readyRef.current.add(distro);
        markFrameReady(distro);
        const queued = pendingCmdRef.current.get(distro);
        if (queued !== void 0) {
          pendingCmdRef.current.delete(distro);
          postToDistro(distro, queued);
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
            guestLiveByDistro: {
              ...prev.guestLiveByDistro,
              [distro]: liveEntry
            }
          };
          if (prev.wslPanelActive && prev.selectedDistro === distro && liveEntry.activeWorkspaceId !== null) {
            const activeWs = liveEntry.workspaces.find((w) => w.workspaceId === liveEntry.activeWorkspaceId);
            next.activeTarget = {
              distro,
              workspaceId: liveEntry.activeWorkspaceId,
              path: activeWs?.path ?? prev.activeTarget?.path ?? null,
              sessionId: liveEntry.activeSessionId ?? null
            };
          }
          return next;
        });
        const existingTimer = persistTimersRef.current.get(distro);
        if (existingTimer !== void 0) clearTimeout(existingTimer);
        const timerId = setTimeout(() => {
          persistTimersRef.current.delete(distro);
          void api("POST", {
            action: "sync-wsl-snapshot",
            distro,
            workspaces: liveEntry.workspaces,
            hasRunningSessions: liveEntry.hasRunningSessions
          }).catch(() => {
          });
        }, 600);
        persistTimersRef.current.set(distro, timerId);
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
  }, [context, postToDistro, markFrameReady]);
  const activeDistro = store.selectedDistro;
  const activeDistroInfo = (store.data?.distros ?? []).find((d) => d.name === activeDistro) ?? null;
  const activeHostRunning = activeDistroInfo?.host?.status === "running" && Boolean(activeDistroInfo?.host?.url);
  React.useEffect(() => {
    if (store.wslPanelActive && activeDistro && activeHostRunning) {
      ensureDistroMounted(activeDistro);
    }
  }, [store.wslPanelActive, activeDistro, activeHostRunning]);
  const runningDistroSet = React.useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    for (const d of store.data?.distros ?? []) {
      if (d.host?.status === "running" && d.host?.url) set.add(d.name);
    }
    return set;
  }, [store.data]);
  React.useEffect(() => {
    for (const distro of [...readyRef.current]) {
      if (!runningDistroSet.has(distro)) {
        readyRef.current.delete(distro);
      }
    }
    clearStoppedDistroFrameState(runningDistroSet);
  }, [runningDistroSet]);
  React.useEffect(() => {
    if (!store.wslPanelActive || !activeHostRunning) {
      setStageRect(null);
      return void 0;
    }
    let rafId = 0;
    let observedStage = null;
    let resizeObserver = null;
    const measure = () => {
      const poolEl = poolRef.current;
      const stageEl = document.querySelector('[data-wslb-stage="true"]');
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
  }, [store.wslPanelActive, activeHostRunning, activeDistro]);
  const mountedEntries = (store.mountedDistros ?? []).map((distro) => {
    const info = (store.data?.distros ?? []).find((d) => d.name === distro);
    const embedBaseUrl = info?.host?.proxyPath || info?.host?.authUrl || info?.host?.url;
    if (!info || info.host?.status !== "running" || !embedBaseUrl) return null;
    const tick = store.frameTickByDistro?.[distro] ?? 0;
    const frameKey = `${distro}:${info.host.port}:${tick}`;
    let src = initialUrlByKeyRef.current.get(frameKey);
    if (src === void 0) {
      const target = store.activeTarget?.distro === distro ? store.activeTarget : {};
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
    activeFrameKeyByDistroRef.current.set(distro, frameKey);
    return { distro, frameKey, src };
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
    for (const { distro, frameKey } of mountedEntries) {
      if (getSharedState().readyFrameKeyByDistro?.[distro] === frameKey) continue;
      if (mountSafetyTimersRef.current.has(frameKey)) continue;
      const id = setTimeout(() => {
        mountSafetyTimersRef.current.delete(frameKey);
        markFrameReady(distro, frameKey);
      }, 1e4);
      mountSafetyTimersRef.current.set(frameKey, id);
    }
  }, [mountedKeySignature, markFrameReady]);
  return h("div", { ref: poolRef, className: "wslb-frame-pool", "data-wslb-frame-pool": "true" }, [
    h("style", { key: "css" }, wsl_bridge_default),
    ...mountedEntries.map(({ distro, frameKey, src }) => {
      const isVisible = store.wslPanelActive && activeDistro === distro && stageRect !== null;
      const isReady = store.readyFrameKeyByDistro?.[distro] === frameKey;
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
      return h("div", { key: frameKey, className: "wslb-frame-slot", "data-ready": String(isReady), style }, [
        h("iframe", {
          key: "if",
          className: "wslb-wb-frame",
          src,
          title: `WSL DSH Host (${distro})`,
          onLoad: () => {
            if (getSharedState().readyFrameKeyByDistro?.[distro] === frameKey) return;
            const existing = loadFallbackTimersRef.current.get(frameKey);
            if (existing !== void 0) clearTimeout(existing);
            const id = setTimeout(() => {
              loadFallbackTimersRef.current.delete(frameKey);
              markFrameReady(distro, frameKey);
            }, 1200);
            loadFallbackTimersRef.current.set(frameKey, id);
          },
          ref: (node) => {
            if (node !== null) iframesRef.current.set(distro, node);
            else if (iframesRef.current.get(distro)?.src === src) {
              iframesRef.current.delete(distro);
              readyRef.current.delete(distro);
            }
          }
        })
      ]);
    })
  ]);
}

// plugins/wsl-bridge/src/client/components/hero-workspace-picker.js
var DEFAULT_WORKSPACE_DIRECTORY = "default-workspace";
function CheckSvg() {
  return h("svg", {
    className: "wslb-menu-check",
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
function WslHeroWorkspacePicker({
  context,
  open,
  anchorRef,
  selectedId,
  onPick,
  onClose,
  nativePick,
  openWslWorkspace,
  newWslSession,
  t
}) {
  const store = useSharedState();
  const data = store.data;
  const showBadge = data?.settings?.showDistroBadge !== false;
  const wsSnap = useNativeWorkspaces(context);
  const providers = useRemoteProviders();
  const extraProviders = providers.filter((p) => p.id !== "wsl" && typeof p.getHeroItems === "function");
  const menuRef = React.useRef(null);
  const [pos, setPos] = React.useState(null);
  const [flowOpen, setFlowOpen] = React.useState(false);
  const [pickingFolder, setPickingFolder] = React.useState(false);
  const [adoptError, setAdoptError] = React.useState(null);
  const defaultName = t("heroDefaultWorkspace");
  const winItems = React.useMemo(() => {
    const raw = Array.isArray(wsSnap?.items) ? wsSnap.items : [];
    const rows = raw.map((ws) => ({
      id: ws.workspaceId,
      title: ws.title === DEFAULT_WORKSPACE_DIRECTORY ? defaultName : ws.title || ws.path || defaultName,
      path: ws.path ?? ""
    }));
    const suffixes = distinguishingSuffixes(rows);
    return rows.map((row) => ({ ...row, suffix: suffixes.get(row.id) ?? null }));
  }, [wsSnap, defaultName]);
  const wslItems = React.useMemo(() => {
    const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden);
    const distroNames = new Set(visibleDistros.map((d) => d.name));
    for (const key of Object.keys(data?.wslWorkspaces ?? {})) distroNames.add(key);
    for (const key of Object.keys(store.guestLiveByDistro ?? {})) distroNames.add(key);
    const out = [];
    for (const distro of distroNames) {
      const distroInfo = (data?.distros ?? []).find((d) => d.name === distro);
      if (distroInfo?.hidden) continue;
      const distroBusy = isDistroConnecting(store, distroInfo, distro);
      const wsList = workspacesForDistro(store, distro);
      for (const ws of wsList) {
        out.push({
          key: workspaceKey(distro, ws.path),
          distro,
          distroBusy,
          color: colorForDistro(data, distro),
          workspaceId: ws.workspaceId ?? null,
          path: ws.path,
          title: ws.title || ws.path
        });
      }
    }
    return out;
  }, [
    data,
    store.guestLiveByDistro,
    store.connectingByDistro,
    store.warmingFrameByDistro,
    store.readyFrameKeyByDistro,
    store.frameTickByDistro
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
  const handlePickedWindowsPath = async (pickedPath) => {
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
      className: "wslb-hero-menu",
      role: "menu",
      style: {
        left: `${pos.left}px`,
        ...pos.top !== void 0 ? { top: `${pos.top}px` } : {},
        ...pos.bottom !== void 0 ? { bottom: `${pos.bottom}px` } : {}
      }
    }, [
      h("style", { key: "css" }, wsl_bridge_default),
      h("div", {
        key: "scroll",
        className: "wslb-hero-menu-list",
        style: { maxHeight: `${pos.maxHeight}px` }
      }, [
        ...winItems.map((ws) => {
          const isSelected = ws.id === selectedId;
          return h("button", {
            key: `win:${ws.id}`,
            type: "button",
            role: "menuitem",
            className: "wslb-hero-menu-item",
            "data-selected": String(isSelected),
            title: ws.path || ws.title,
            disabled: pickingFolder,
            onClick: () => {
              onPick?.(ws.id);
            }
          }, [
            h("span", { key: "ic", className: "wslb-hero-menu-icon" }, [
              h(FolderSvg, { key: "f", size: 15 })
            ]),
            h("span", { key: "lb", className: "wslb-hero-menu-label" }, [
              h("span", { key: "t", className: "wslb-hero-menu-title" }, ws.title),
              ws.suffix ? h("span", { key: "s", className: "wslb-hero-menu-suffix" }, ws.suffix) : null
            ]),
            isSelected ? h(CheckSvg, { key: "ck" }) : null
          ]);
        }),
        wslItems.length > 0 && winItems.length > 0 ? h("div", { key: "wsl-div", className: "wslb-hero-menu-divider" }) : null,
        wslItems.length > 0 ? h("div", { key: "wsl-sec", className: "wslb-hero-menu-section" }, t("sbHeading")) : null,
        ...wslItems.map((item) => h("button", {
          key: `wsl:${item.key}`,
          type: "button",
          role: "menuitem",
          className: "wslb-hero-menu-item",
          "data-busy": String(item.distroBusy),
          title: item.distroBusy ? `${item.distro}:${item.path} \xB7 ${t("sbConnecting")}` : `${item.distro}:${item.path}`,
          disabled: pickingFolder || item.distroBusy,
          onClick: () => {
            if (item.distroBusy) return;
            onClose?.();
            newWslSession(item.distro, { workspaceId: item.workspaceId, path: item.path });
          }
        }, [
          h("span", { key: "ic", className: "wslb-hero-menu-icon", style: { color: item.color } }, [
            h(FolderSvg, { key: "f", size: 15, color: item.color })
          ]),
          h("span", { key: "lb", className: "wslb-hero-menu-label" }, [
            h("span", { key: "t", className: "wslb-hero-menu-title" }, item.title)
          ]),
          item.distroBusy ? h(SpinnerSvg, { key: "sp", size: 12, className: "wslb-sb-spinner" }) : null,
          showBadge ? h("span", {
            key: "bg",
            className: "wslb-sb-badge",
            style: {
              color: item.color,
              background: `color-mix(in srgb, ${item.color} 14%, transparent)`,
              borderColor: `color-mix(in srgb, ${item.color} 32%, transparent)`
            }
          }, item.distro) : null
        ])),
        ...extraSections.flatMap((sec) => [
          h("div", { key: `div-${sec.id}`, className: "wslb-hero-menu-divider" }),
          h("div", { key: `sec-${sec.id}`, className: "wslb-hero-menu-section" }, sec.heading),
          ...sec.items.map((item) => h("button", {
            key: `${sec.id}:${item.key}`,
            type: "button",
            role: "menuitem",
            className: "wslb-hero-menu-item",
            "data-busy": String(Boolean(item.busy)),
            title: item.tooltip || item.path || item.title,
            disabled: pickingFolder || Boolean(item.busy),
            onClick: () => {
              if (item.busy) return;
              onClose?.();
              item.onSelect?.();
            }
          }, [
            h("span", { key: "ic", className: "wslb-hero-menu-icon", style: { color: item.color } }, [
              h(FolderSvg, { key: "f", size: 15, color: item.color })
            ]),
            h("span", { key: "lb", className: "wslb-hero-menu-label" }, [
              h("span", { key: "t", className: "wslb-hero-menu-title" }, item.title)
            ]),
            item.busy ? h(SpinnerSvg, { key: "sp", size: 12, className: "wslb-sb-spinner" }) : null,
            item.showBadge && item.badge ? h("span", {
              key: "bg",
              className: "wslb-sb-badge",
              style: {
                color: item.color,
                background: `color-mix(in srgb, ${item.color} 14%, transparent)`,
                borderColor: `color-mix(in srgb, ${item.color} 32%, transparent)`
              }
            }, item.badge) : null
          ]))
        ])
      ]),
      h("div", { key: "foot-div", className: "wslb-hero-menu-divider" }),
      h("button", {
        key: "add",
        type: "button",
        role: "menuitem",
        className: "wslb-hero-menu-item",
        disabled: pickingFolder,
        onClick: openAddFlow
      }, [
        h("span", { key: "ic", className: "wslb-hero-menu-icon" }, [h(PlusSvg, { key: "p" })]),
        h("span", { key: "lb", className: "wslb-hero-menu-label" }, [
          h("span", { key: "t", className: "wslb-hero-menu-title" }, t("heroAddWorkspace"))
        ])
      ])
    ]),
    document.body
  ) : null;
  const errorModal = adoptError !== null && typeof document !== "undefined" && document.body != null ? ReactDOM.createPortal(
    h("div", { className: "wslb-backdrop", onClick: () => setAdoptError(null) }, [
      h("style", { key: "css" }, wsl_bridge_default),
      h("div", { className: "wslb-modal", style: { maxWidth: "420px" }, onClick: (e) => e.stopPropagation() }, [
        h("div", { key: "h", className: "wslb-modal-head" }, [
          h("h3", { key: "t", className: "wslb-modal-title" }, t("addTitle"))
        ]),
        h("div", { key: "b", className: "wslb-modal-body" }, [
          h("div", { key: "e", className: "wslb-error" }, adoptError)
        ]),
        h("div", { key: "f", className: "wslb-modal-foot" }, [
          h("button", { key: "c", type: "button", className: "wslb-btn", onClick: () => setAdoptError(null) }, t("wslCancel")),
          h("button", { key: "r", type: "button", className: "wslb-btn", "data-primary": "true", onClick: openAddFlow }, t("retry"))
        ])
      ])
    ]),
    document.body
  ) : null;
  return h(React.Fragment, null, [
    menuEl,
    h(WslDirectoryFlow, {
      key: "flow",
      open: flowOpen,
      busy: pickingFolder,
      nativePick,
      openWslWorkspace,
      t,
      onPicked: (pickedPath) => void handlePickedWindowsPath(pickedPath),
      onCancel: () => setFlowOpen(false),
      onError: (msg) => {
        setFlowOpen(false);
        setAdoptError(msg);
      }
    }),
    errorModal
  ]);
}

// plugins/wsl-bridge/src/client/components/settings-page.js
function WslSettingsPage({ t, openWorkbenchFor }) {
  const store = useSharedState();
  const data = store.data;
  const [refreshing, setRefreshing] = React.useState(false);
  const [busyDistro, setBusyDistro] = React.useState(null);
  const [openDistros, setOpenDistros] = React.useState({});
  const [openLogs, setOpenLogs] = React.useState({});
  const [hiddenInput, setHiddenInput] = React.useState("");
  const [actionError, setActionError] = React.useState(null);
  React.useEffect(() => {
    void (async () => {
      const fresh = await refreshState({ deep: true });
      if (fresh?.settings?.hiddenDistros) {
        setHiddenInput(fresh.settings.hiddenDistros.join(", "));
      }
    })();
  }, []);
  const anyBusy = (data?.distros ?? []).some((d) => {
    const status = effectiveHostStatus(d, store.connectingByDistro?.[d.name]);
    return status === "deploying" || status === "updating" || status === "starting";
  }) || Object.keys(store.connectingByDistro ?? {}).length > 0;
  React.useEffect(() => {
    if (!anyBusy) return;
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
  const runDistroAction = async (distro, action) => {
    setBusyDistro(`${distro}:${action}`);
    setActionError(null);
    const isStartLike = action === "start-host" || action === "setup-host" || action === "restart-host" || action === "sync-dsh-version";
    if (isStartLike) {
      const targetInfo = (data?.distros ?? []).find((d) => d.name === distro);
      const phase = action === "sync-dsh-version" ? "updating" : action === "setup-host" ? "deploying" : inferStartPhase(targetInfo, data);
      setDistroConnecting(distro, phase);
    }
    try {
      const res = await api("POST", { action, distro });
      if (res.state) setSharedState({ data: res.state });
      else await refreshState();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
      await refreshState();
    } finally {
      if (isStartLike) setDistroConnecting(distro, null);
      setBusyDistro(null);
    }
  };
  const handleRefresh = async () => {
    setRefreshing(true);
    setActionError(null);
    await refreshState({ deep: true });
    setRefreshing(false);
  };
  if (!store.loaded) {
    return h("div", { className: "wslb-page" }, [
      h("style", { key: "s" }, wsl_bridge_default),
      h("div", { className: "wslb-desc", key: "l" }, t("readingHost"))
    ]);
  }
  if (store.error !== null && data === null) {
    return h("div", { className: "wslb-page" }, [
      h("style", { key: "s" }, wsl_bridge_default),
      h("div", { className: "wslb-error", key: "e" }, `${t("loadFailed")} (${store.error})`),
      h("button", { key: "r", type: "button", className: "wslb-btn", onClick: () => void handleRefresh() }, t("retry"))
    ]);
  }
  if (data?.mode === "guest") {
    const settings2 = data.settings ?? {};
    return h("div", { className: "wslb-page" }, [
      h("style", { key: "s" }, wsl_bridge_default),
      h("div", { className: "wslb-head", key: "head" }, [
        h("h2", { className: "wslb-title", key: "t" }, t("guestTitle", { distro: data.guestDistro ?? "WSL" })),
        h("p", { className: "wslb-desc", key: "d" }, t("guestDesc"))
      ]),
      h("div", { className: "wslb-card", key: "appearance" }, [
        h("div", { className: "wslb-section-title", key: "at" }, t("appearanceHeading")),
        h("div", { className: "wslb-swatches", key: "sw" }, [
          ...PRESET_COLORS.map((hex) => h("button", {
            key: hex,
            type: "button",
            className: "wslb-swatch",
            style: { background: hex },
            "data-active": String((settings2.iconColor ?? "").toLowerCase() === hex.toLowerCase()),
            onClick: () => void patchSettings({ iconColorMode: "unified", iconColor: hex })
          })),
          h("input", {
            key: "custom",
            type: "color",
            className: "wslb-color-input",
            value: settings2.iconColor ?? "#10B981",
            onChange: (e) => void patchSettings({ iconColorMode: "unified", iconColor: e.target.value })
          })
        ]),
        h("label", { className: "wslb-check", key: "badge" }, [
          h("input", {
            key: "cb",
            type: "checkbox",
            checked: settings2.showDistroBadge !== false,
            onChange: (e) => void patchSettings({ showDistroBadge: e.target.checked })
          }),
          h("span", { key: "lb" }, t("showBadgeLabel"))
        ])
      ])
    ]);
  }
  if (data?.mode !== "controller") {
    return h("div", { className: "wslb-page" }, [
      h("style", { key: "s" }, wsl_bridge_default),
      h("div", { className: "wslb-desc", key: "u" }, t("unsupportedHost"))
    ]);
  }
  const settings = data.settings ?? {};
  const distros = data.distros ?? [];
  return h("div", { className: "wslb-page" }, [
    h("style", { key: "s" }, wsl_bridge_default),
    h("div", { className: "wslb-head", key: "head" }, [
      h("h2", { className: "wslb-title", key: "t" }, t("sectionTitle")),
      h("p", { className: "wslb-desc", key: "d" }, t("sectionDesc"))
    ]),
    actionError ? h("div", { className: "wslb-error", key: "err" }, actionError) : null,
    h("div", { className: "wslb-section", key: "distros" }, [
      h("div", { className: "wslb-section-head", key: "sh" }, [
        h("div", { className: "wslb-section-title", key: "st" }, t("distrosHeading")),
        h("button", {
          key: "ref",
          type: "button",
          className: "wslb-btn",
          disabled: refreshing,
          onClick: () => void handleRefresh()
        }, refreshing ? t("refreshing") : t("refresh"))
      ]),
      distros.length === 0 ? h("div", { className: "wslb-card", key: "empty" }, h("div", { className: "wslb-desc" }, t("distrosEmpty"))) : distros.map((item) => {
        const host = item.host ?? { status: "stopped", url: null, logs: [] };
        const hostStatus = effectiveHostStatus(item, store.connectingByDistro?.[item.name]);
        const probe = item.probe ?? null;
        const dshOutdated = item.dshVersionOutdated === true && Boolean(data.targetDshVersion);
        const accent = colorForDistro(data, item.name);
        const hasDetails = probe !== null;
        const isExpanded = openDistros[item.name] === true;
        const detailsId = `wslb-details-${item.name}`;
        const logsVisible = openLogs[item.name] === true;
        const isBusy = busyDistro?.startsWith(`${item.name}:`) || hostStatus === "deploying" || hostStatus === "updating" || hostStatus === "starting";
        const toggleDistro = () => {
          if (!hasDetails) return;
          setOpenDistros((prev) => ({ ...prev, [item.name]: !prev[item.name] }));
        };
        const onHeaderClick = (event) => {
          if (!hasDetails) return;
          if (event.target?.closest?.("button, input, a, label")) return;
          if (typeof window !== "undefined" && window.getSelection?.()?.toString()) return;
          toggleDistro();
        };
        const hostLabel = {
          running: t("hostRunning"),
          starting: t("hostStarting"),
          deploying: t("hostDeploying"),
          updating: t("hostUpdating"),
          stopped: probe?.dshReady ? t("hostStopped") : t("hostNotDeployed"),
          error: t("hostError")
        }[hostStatus] ?? t("hostStopped");
        const hostTone = hostStatus === "running" ? "ok" : hostStatus === "error" ? "err" : hostStatus === "starting" || hostStatus === "deploying" || hostStatus === "updating" ? "warn" : void 0;
        return h("div", {
          key: item.name,
          className: "wslb-card",
          "data-running": String(host.status === "running"),
          "data-expanded": String(hasDetails && isExpanded),
          style: item.hidden ? { opacity: 0.6 } : void 0
        }, [
          h("div", {
            className: "wslb-card-head",
            key: "head",
            "data-expandable": hasDetails ? "true" : "false",
            onClick: onHeaderClick
          }, [
            h("div", { className: "wslb-row", key: "top" }, [
              h("div", { className: "wslb-row-left", key: "l" }, [
                h("input", {
                  key: "col",
                  type: "color",
                  className: "wslb-color-input",
                  title: item.name,
                  value: accent,
                  onChange: (e) => void patchSettings({ distroColors: { [item.name]: e.target.value } })
                }),
                h("span", { key: "nm", className: "wslb-distro-name" }, item.name),
                item.isDefault ? h("span", { key: "def", className: "wslb-pill" }, t("defaultBadge")) : null,
                h("span", { key: "ver", className: "wslb-pill" }, `WSL${item.version}`),
                h("span", { key: "wst", className: "wslb-pill", "data-tone": item.running ? "ok" : void 0 }, item.running ? t("statusRunning") : t("statusStopped")),
                h("span", { key: "hst", className: "wslb-pill", "data-tone": hostTone }, [
                  hostStatus === "starting" || hostStatus === "deploying" || hostStatus === "updating" ? h(SpinnerSvg, { key: "sp", size: 10 }) : null,
                  h("span", { key: "tx" }, hostLabel)
                ]),
                dshOutdated && hostStatus !== "deploying" && hostStatus !== "updating" && hostStatus !== "starting" ? h("span", { key: "vsync", className: "wslb-pill", "data-tone": "warn" }, t("dshOutdatedPill", { version: data.targetDshVersion })) : null
              ]),
              h("div", { className: "wslb-row-right", key: "r" }, [
                host.status === "running" ? [
                  h("button", {
                    key: "open",
                    type: "button",
                    className: "wslb-btn",
                    "data-primary": "true",
                    onClick: () => openWorkbenchFor(item.name, { autoStart: false })
                  }, t("btnOpenEmbedded")),
                  h("button", {
                    key: "tab",
                    type: "button",
                    className: "wslb-btn",
                    onClick: () => window.open(host.authUrl || host.url, "_blank", "noopener")
                  }, t("btnOpenTab")),
                  dshOutdated ? h("button", {
                    key: "syncver",
                    type: "button",
                    className: "wslb-btn",
                    disabled: isBusy,
                    onClick: () => void runDistroAction(item.name, "sync-dsh-version")
                  }, t("btnSyncDsh")) : null,
                  h("button", {
                    key: "restart",
                    type: "button",
                    className: "wslb-btn",
                    disabled: isBusy,
                    onClick: () => void runDistroAction(item.name, "restart-host")
                  }, t("btnRestart")),
                  h("button", {
                    key: "stop",
                    type: "button",
                    className: "wslb-btn",
                    "data-danger": "true",
                    disabled: isBusy,
                    onClick: () => void runDistroAction(item.name, "stop-host")
                  }, t("btnStop"))
                ] : [
                  h("button", {
                    key: "start",
                    type: "button",
                    className: "wslb-btn",
                    "data-primary": "true",
                    disabled: isBusy,
                    onClick: () => void runDistroAction(item.name, "start-host")
                  }, probe?.dshReady ? t("btnStart") : t("wbDeployAndStart")),
                  dshOutdated ? h("button", {
                    key: "syncver",
                    type: "button",
                    className: "wslb-btn",
                    disabled: isBusy,
                    onClick: () => void runDistroAction(item.name, "sync-dsh-version")
                  }, t("btnSyncDsh")) : null,
                  probe?.dshReady ? h("button", {
                    key: "redep",
                    type: "button",
                    className: "wslb-btn",
                    disabled: isBusy,
                    onClick: () => void runDistroAction(item.name, "setup-host")
                  }, t("btnRedeploy")) : null
                ],
                h("button", {
                  key: "insp",
                  type: "button",
                  className: "wslb-btn",
                  disabled: isBusy,
                  onClick: () => void runDistroAction(item.name, "inspect")
                }, t("btnInspect")),
                host.logs?.length > 0 ? h("button", {
                  key: "log",
                  type: "button",
                  className: "wslb-btn",
                  onClick: () => setOpenLogs((prev) => ({ ...prev, [item.name]: !prev[item.name] }))
                }, logsVisible ? t("btnHideLogs") : t("btnLogs")) : null
              ])
            ]),
            hasDetails ? h("button", {
              key: "expand",
              type: "button",
              className: "wslb-expand-btn",
              "aria-expanded": isExpanded ? "true" : "false",
              "aria-controls": detailsId,
              "aria-label": isExpanded ? t("collapseDetails") : t("expandDetails"),
              title: isExpanded ? t("collapseDetails") : t("expandDetails"),
              onClick: (event) => {
                event.stopPropagation();
                toggleDistro();
              }
            }, h("svg", {
              className: "wslb-expand-caret",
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
          hasDetails && isExpanded ? h("div", { className: "wslb-card-body", id: detailsId, key: "body" }, [
            h("div", { className: "wslb-meta-grid", key: "meta" }, [
              h("div", { key: "n", className: "wslb-meta-item" }, [
                h("span", { key: "k", className: "wslb-meta-k" }, t("envNode")),
                h("span", { key: "v", className: "wslb-meta-v" }, probe.nodeVersion || t("envMissing"))
              ]),
              h("div", { key: "d", className: "wslb-meta-item" }, [
                h("span", { key: "k", className: "wslb-meta-k" }, t("envDsh")),
                h("span", { key: "v", className: "wslb-meta-v" }, probe.dshReady ? dshOutdated && probe.dshVersion ? t("envDshOutdated", { current: probe.dshVersion, target: data.targetDshVersion }) : probe.dshVersion || t("envInstalled") : t("envMissing"))
              ]),
              h("div", { key: "c", className: "wslb-meta-item" }, [
                h("span", { key: "k", className: "wslb-meta-k" }, t("envCliBridge")),
                h("span", { key: "v", className: "wslb-meta-v" }, probe.hasCliBridge ? t("envInstalled") : t("envMissing"))
              ]),
              h("div", { key: "cl", className: "wslb-meta-item" }, [
                h("span", { key: "k", className: "wslb-meta-k" }, t("envClis")),
                h("span", { key: "v", className: "wslb-meta-v" }, probe.clis?.length ? probe.clis.map((c) => c.id).join(", ") : t("envNone"))
              ])
            ])
          ]) : null,
          host.lastError ? h("div", { className: "wslb-error", key: "herr" }, host.lastError) : null,
          logsVisible && host.logs?.length > 0 ? h("pre", { className: "wslb-logs", key: "lpre" }, host.logs.join("\n")) : null
        ]);
      })
    ]),
    h("div", { className: "wslb-card", key: "appearance" }, [
      h("div", { className: "wslb-section-title", key: "at" }, t("appearanceHeading")),
      h("div", { className: "wslb-desc", key: "ad" }, t("appearanceDesc")),
      h("div", { className: "wslb-row", key: "mode" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("colorModeLabel")),
        h("div", { className: "wslb-seg", key: "seg" }, [
          h("button", {
            key: "pd",
            type: "button",
            className: "wslb-seg-btn",
            "data-active": String(settings.iconColorMode !== "unified"),
            onClick: () => void patchSettings({ iconColorMode: "per-distro" })
          }, t("colorModePerDistro")),
          h("button", {
            key: "un",
            type: "button",
            className: "wslb-seg-btn",
            "data-active": String(settings.iconColorMode === "unified"),
            onClick: () => void patchSettings({ iconColorMode: "unified" })
          }, t("colorModeUnified"))
        ])
      ]),
      settings.iconColorMode === "unified" ? h("div", { className: "wslb-row", key: "ucol" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("unifiedColorLabel")),
        h("div", { className: "wslb-swatches", key: "sw" }, [
          ...PRESET_COLORS.map((hex) => h("button", {
            key: hex,
            type: "button",
            className: "wslb-swatch",
            style: { background: hex },
            "data-active": String((settings.iconColor ?? "").toLowerCase() === hex.toLowerCase()),
            onClick: () => void patchSettings({ iconColor: hex })
          })),
          h("input", {
            key: "custom",
            type: "color",
            className: "wslb-color-input",
            value: settings.iconColor ?? "#10B981",
            onChange: (e) => void patchSettings({ iconColor: e.target.value })
          })
        ])
      ]) : null,
      h("label", { className: "wslb-check", key: "badge" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.showDistroBadge !== false,
          onChange: (e) => void patchSettings({ showDistroBadge: e.target.checked })
        }),
        h("span", { key: "lb" }, t("showBadgeLabel"))
      ])
    ]),
    h("div", { className: "wslb-card", key: "picker" }, [
      h("div", { className: "wslb-section-title", key: "pt" }, t("pickerHeading")),
      h("div", { className: "wslb-row", key: "dtab" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("defaultTabLabel")),
        h("div", { className: "wslb-seg", key: "seg" }, [
          h("button", {
            key: "rem",
            type: "button",
            className: "wslb-seg-btn",
            "data-active": String(settings.defaultPickerTab === "remember"),
            onClick: () => void patchSettings({ defaultPickerTab: "remember" })
          }, t("tabRemember")),
          h("button", {
            key: "wsl",
            type: "button",
            className: "wslb-seg-btn",
            "data-active": String(settings.defaultPickerTab === "wsl"),
            onClick: () => void patchSettings({ defaultPickerTab: "wsl" })
          }, t("tabWsl")),
          h("button", {
            key: "win",
            type: "button",
            className: "wslb-seg-btn",
            "data-active": String(settings.defaultPickerTab === "windows"),
            onClick: () => void patchSettings({ defaultPickerTab: "windows" })
          }, t("tabWindows"))
        ])
      ]),
      h("div", { className: "wslb-row", key: "idle" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("idleSleepLabel")),
        h("div", { className: "wslb-seg", key: "seg" }, [
          ...[
            [0, t("idleSleepOff")],
            [15, t("idleSleep15m")],
            [30, t("idleSleep30m")],
            [60, t("idleSleep60m")]
          ].map(([mins, label]) => h("button", {
            key: String(mins),
            type: "button",
            className: "wslb-seg-btn",
            "data-active": String((settings.idleSleepMinutes ?? 0) === mins),
            onClick: () => void patchSettings({ idleSleepMinutes: mins })
          }, label))
        ])
      ]),
      h("label", { className: "wslb-check", key: "syncver" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.syncDshVersion !== false,
          onChange: (e) => void patchSettings({ syncDshVersion: e.target.checked })
        }),
        h("span", { key: "lb" }, t("syncDshVersionLabel"))
      ]),
      h("label", { className: "wslb-check", key: "syncdsh" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.syncDshSettings !== false,
          onChange: (e) => void patchSettings({ syncDshSettings: e.target.checked })
        }),
        h("span", { key: "lb" }, t("syncDshSettingsLabel"))
      ]),
      h("label", { className: "wslb-check", key: "synccli" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.syncCliBridge !== false,
          onChange: (e) => void patchSettings({ syncCliBridge: e.target.checked })
        }),
        h("span", { key: "lb" }, t("syncCliBridgeLabel"))
      ]),
      h("label", { className: "wslb-check", key: "synccred" }, [
        h("input", {
          key: "cb",
          type: "checkbox",
          checked: settings.syncCredentials !== false,
          onChange: (e) => void patchSettings({ syncCredentials: e.target.checked })
        }),
        h("span", { key: "lb" }, t("syncCredsLabel"))
      ]),
      h("div", { className: "wslb-row", key: "hid" }, [
        h("span", { key: "l", style: { fontSize: "13px" } }, t("hiddenDistrosLabel")),
        h("div", { className: "wslb-row-right", key: "r" }, [
          h("input", {
            key: "inp",
            type: "text",
            className: "wslb-input",
            style: { width: "240px" },
            value: hiddenInput,
            onChange: (e) => setHiddenInput(e.target.value)
          }),
          h("button", {
            key: "sv",
            type: "button",
            className: "wslb-btn",
            onClick: () => void patchSettings({
              hiddenDistros: hiddenInput.split(",").map((s) => s.trim()).filter(Boolean)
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

// plugins/wsl-bridge/src/client/components/sidebar-workspaces.js
var PORTAL_ATTR = "data-wslb-sidebar-root";
function ChevronSvg({ expanded }) {
  return h("svg", {
    className: "wslb-sb-caret",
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
function WslSidebarSection({ openWslWorkspace, openWslSession, newWslSession, onWorkspaceContextMenu, t }) {
  const store = useSharedState();
  const data = store.data;
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden);
  const showBadge = data?.settings?.showDistroBadge !== false;
  const items = React.useMemo(() => {
    const out = [];
    const distroNames = new Set(visibleDistros.map((d) => d.name));
    for (const key of Object.keys(data?.wslWorkspaces ?? {})) distroNames.add(key);
    for (const key of Object.keys(store.guestLiveByDistro ?? {})) distroNames.add(key);
    for (const distro of distroNames) {
      const distroInfo = (data?.distros ?? []).find((d) => d.name === distro);
      if (distroInfo?.hidden) continue;
      const status = effectiveHostStatus(distroInfo, store.connectingByDistro?.[distro]);
      const distroBusy = isDistroConnecting(store, distroInfo, distro);
      const distroError = !distroBusy ? store.connectErrorByDistro?.[distro] || (status === "error" ? distroInfo?.host?.lastError || t("hostError") : null) : null;
      const wsList = workspacesForDistro(store, distro);
      for (const ws of wsList) {
        out.push({
          key: workspaceKey(distro, ws.path),
          distro,
          distroRunning: !distroBusy && status === "running",
          distroBusy,
          distroError,
          distroStatus: status,
          color: colorForDistro(data, distro),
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
    visibleDistros,
    store.guestLiveByDistro,
    store.connectingByDistro,
    store.connectErrorByDistro,
    store.warmingFrameByDistro,
    store.readyFrameKeyByDistro,
    store.frameTickByDistro,
    t
  ]);
  const anyHostBusy = items.some((item) => item.distroStatus === "starting" || item.distroStatus === "deploying" || item.distroStatus === "updating");
  React.useEffect(() => {
    if (!anyHostBusy) return void 0;
    const id = setInterval(() => {
      void refreshState();
    }, 1200);
    return () => clearInterval(id);
  }, [anyHostBusy]);
  if (items.length === 0) return null;
  const anyConnecting = items.some((item) => item.distroBusy);
  const anyUpdating = items.some((item) => item.distroBusy && item.distroStatus === "updating");
  const anyDeploying = items.some((item) => item.distroBusy && item.distroStatus === "deploying");
  const headBusyLabel = anyUpdating ? t("hostUpdating") : anyDeploying ? t("hostDeploying") : t("sbConnecting");
  const toggleExpand = (key) => {
    setSharedState((prev) => ({
      expandedWorkspaces: {
        ...prev.expandedWorkspaces,
        [key]: prev.expandedWorkspaces?.[key] === false
      }
    }));
  };
  return h("div", { className: "wslb-sb-section" }, [
    h("div", { key: "head", className: "wslb-sb-head" }, [
      h("span", { key: "lbl", className: "wslb-sb-head-label" }, [
        h(WslIcon, { key: "ic", size: 13 }),
        h("span", { key: "tx" }, t("sbHeading"))
      ]),
      anyConnecting ? h("span", { key: "conn", className: "wslb-sb-head-status", "aria-live": "polite" }, [
        h(SpinnerSvg, { key: "sp", size: 11, className: "wslb-sb-spinner" }),
        h("span", { key: "tx" }, headBusyLabel)
      ]) : null
    ]),
    h("div", { key: "list", className: "wslb-sb-list" }, items.map((item) => {
      const expanded = store.expandedWorkspaces?.[item.key] !== false;
      const isWorkspaceActive = !item.distroBusy && store.wslPanelActive && store.activeTarget?.distro === item.distro && (item.workspaceId !== null && store.activeTarget?.workspaceId === item.workspaceId || store.activeTarget?.path === item.path);
      const hasRunning = !item.distroBusy && item.distroRunning && item.sessions.some((s) => s.running);
      const busyLabel = item.distroStatus === "updating" ? t("hostUpdating") : item.distroStatus === "deploying" ? t("hostDeploying") : t("sbConnecting");
      return h("div", {
        key: item.key,
        className: "wslb-sb-ws-group",
        "data-busy": String(item.distroBusy)
      }, [
        h("div", {
          key: "row",
          className: "wslb-sb-ws-row",
          "data-active": String(isWorkspaceActive && !store.activeTarget?.sessionId),
          "data-busy": String(item.distroBusy),
          "aria-disabled": item.distroBusy ? "true" : void 0,
          "aria-busy": item.distroBusy ? "true" : void 0,
          title: item.distroBusy ? `${item.distro}:${item.path} \xB7 ${busyLabel}` : `${item.distro}:${item.path}`,
          onClick: (e) => {
            if (item.distroBusy) {
              e?.preventDefault?.();
              e?.stopPropagation?.();
              return;
            }
            setSharedState((prev) => ({
              expandedWorkspaces: { ...prev.expandedWorkspaces, [item.key]: true }
            }));
            openWslWorkspace(item.distro, { workspaceId: item.workspaceId, path: item.path });
          },
          onContextMenu: (e) => {
            if (item.distroBusy) {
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
            className: "wslb-sb-caret-btn",
            disabled: item.distroBusy,
            "aria-label": expanded ? t("collapseDetails") : t("expandDetails"),
            onClick: (e) => {
              e?.stopPropagation?.();
              if (item.distroBusy) return;
              toggleExpand(item.key);
            }
          }, [h(ChevronSvg, { key: "c", expanded })]),
          h("span", { key: "ic", className: "wslb-sb-folder", style: { color: item.color } }, [
            h(FolderSvg, { key: "f", size: 15, color: item.color })
          ]),
          h("span", { key: "nm", className: "wslb-sb-title" }, item.title),
          showBadge ? h("span", {
            key: "bg",
            className: "wslb-sb-badge",
            style: {
              color: item.color,
              background: `color-mix(in srgb, ${item.color} 14%, transparent)`,
              borderColor: `color-mix(in srgb, ${item.color} 32%, transparent)`
            }
          }, item.distro) : null,
          item.distroBusy ? h("span", {
            key: "busy",
            className: "wslb-sb-busy",
            title: busyLabel,
            role: "status",
            "aria-label": busyLabel
          }, [
            h(SpinnerSvg, { key: "sp", size: 13, className: "wslb-sb-spinner" })
          ]) : hasRunning ? h("span", { key: "run", className: "wslb-sb-pulse", title: t("hostRunning") }) : item.distroRunning ? h("span", { key: "on", className: "wslb-sb-live-dot", title: t("hostRunning") }) : item.distroError ? h("span", { key: "err", className: "wslb-sb-error-dot", title: item.distroError }) : null,
          !item.distroBusy ? h("span", { key: "acts", className: "wslb-sb-actions" }, [
            h("button", {
              key: "new",
              type: "button",
              className: "wslb-sb-icon-btn",
              title: t("sbNewSession"),
              "aria-label": t("sbNewSession"),
              onClick: (e) => {
                e.stopPropagation();
                newWslSession(item.distro, { workspaceId: item.workspaceId, path: item.path });
              }
            }, [h(PlusSvg2, { key: "p" })])
          ]) : null
        ]),
        expanded && item.sessions.length > 0 ? h("div", { key: "sess", className: "wslb-sb-sessions" }, item.sessions.map((sess) => {
          const isSessionActive = !item.distroBusy && store.wslPanelActive && store.activeTarget?.distro === item.distro && store.activeTarget?.sessionId === sess.sessionId;
          const label = sess.title && sess.title.trim() !== "" ? sess.title : t("sbUntitledSession");
          return h("button", {
            key: sess.sessionId,
            type: "button",
            className: "wslb-sb-sess-row",
            disabled: item.distroBusy,
            "data-active": String(isSessionActive),
            "data-busy": String(item.distroBusy),
            "aria-disabled": item.distroBusy ? "true" : void 0,
            title: item.distroBusy ? `${label} \xB7 ${busyLabel}` : label,
            onClick: (e) => {
              if (item.distroBusy) {
                e?.preventDefault?.();
                return;
              }
              openWslSession(item.distro, {
                workspaceId: item.workspaceId,
                path: item.path,
                sessionId: sess.sessionId
              });
            }
          }, [
            !item.distroBusy && item.distroRunning && sess.running ? h("span", { key: "p", className: "wslb-sb-pulse" }) : null,
            h("span", { key: "t", className: "wslb-sb-sess-title" }, label)
          ]);
        })) : null
      ]);
    }))
  ]);
}
function WslSidebarPortal(props) {
  const mountNode = useSidebarPortal(PORTAL_ATTR, "wslb-sb-portal-host");
  if (mountNode === null) return null;
  return ReactDOM.createPortal(h(WslSidebarSection, props), mountNode);
}

// plugins/wsl-bridge/src/client/components/workbench-panel.js
function WslWorkbenchPanel({ t }) {
  const store = useSharedState();
  const data = store.data;
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden);
  const selectedName = store.selectedDistro ?? visibleDistros[0]?.name ?? null;
  const selected = visibleDistros.find((d) => d.name === selectedName) ?? visibleDistros[0] ?? null;
  const [actionBusy, setActionBusy] = React.useState(false);
  const [actionError, setActionError] = React.useState(null);
  React.useEffect(() => {
    if (!store.loaded) void refreshState({ deep: true });
  }, [store.loaded]);
  const activeDistroName = selected?.name ?? selectedName;
  const pendingPhase = activeDistroName ? store.connectingByDistro?.[activeDistroName] ?? null : null;
  const hostStatus = effectiveHostStatus(selected, pendingPhase);
  React.useEffect(() => {
    if (hostStatus !== "deploying" && hostStatus !== "updating" && hostStatus !== "starting") return void 0;
    const id = setInterval(() => {
      void refreshState();
    }, 1e3);
    return () => clearInterval(id);
  }, [hostStatus]);
  React.useEffect(() => {
    if (selected?.name && hostStatus === "running") {
      ensureDistroMounted(selected.name);
    }
  }, [selected?.name, hostStatus]);
  const runHostAction = async (action, targetDistro) => {
    if (!targetDistro || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    if (action === "start-host" || action === "setup-host") {
      const targetInfo = visibleDistros.find((d) => d.name === targetDistro);
      const phase = action === "setup-host" ? "deploying" : inferStartPhase(targetInfo, data);
      setDistroConnecting(targetDistro, phase);
    }
    try {
      const res = await api("POST", { action, distro: targetDistro });
      if (res.state) setSharedState({ data: res.state });
      else await refreshState();
      if (res.ok === false && res.error) {
        setActionError(res.error);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setActionError(message);
      setDistroConnectError(targetDistro, message);
      await refreshState();
    } finally {
      if (action === "start-host" || action === "setup-host") {
        setDistroConnecting(targetDistro, null);
      }
      setActionBusy(false);
    }
  };
  if (!store.loaded) {
    return h("div", { className: "wslb-wb" }, [
      h("style", { key: "s" }, wsl_bridge_default),
      h("div", { className: "wslb-wb-empty", key: "l", "data-state": "loading" }, [
        h(WslLoader, { key: "ld", size: 52, iconSize: 22 }),
        h("div", { key: "tx", className: "wslb-desc" }, t("readingHost"))
      ])
    ]);
  }
  if (visibleDistros.length === 0 || selected === null) {
    if (activeDistroName && (pendingPhase === "starting" || pendingPhase === "deploying" || pendingPhase === "updating")) {
      return h("div", { className: "wslb-wb" }, [
        h("style", { key: "s" }, wsl_bridge_default),
        h("div", { className: "wslb-wb-empty", key: "conn", "data-state": pendingPhase }, [
          h(WslLoader, { key: "ld", size: 56, iconSize: 24 }),
          h("h2", { key: "h", className: "wslb-title" }, pendingPhase === "updating" ? t("wbUpdatingTitle", { distro: activeDistroName }) : pendingPhase === "deploying" ? t("wbDeployingTitle", { distro: activeDistroName }) : t("wbConnectingTitle", { distro: activeDistroName })),
          h("div", { key: "hint", className: "wslb-loading-status" }, [
            h(SpinnerSvg, { key: "sp", size: 14 }),
            h("span", { key: "tx" }, pendingPhase === "updating" ? t("wbUpdatingHint", { distro: activeDistroName }) : pendingPhase === "deploying" ? t("wbDeployingHint", { distro: activeDistroName }) : t("wbStartingHint", { distro: activeDistroName }))
          ])
        ])
      ]);
    }
    return h("div", { className: "wslb-wb" }, [
      h("style", { key: "s" }, wsl_bridge_default),
      h("div", { className: "wslb-wb-empty", key: "e" }, [
        h("div", { key: "m", className: "wslb-desc" }, t("wbNoDistros")),
        h("button", { key: "r", type: "button", className: "wslb-btn", onClick: () => void refreshState({ deep: true }) }, t("refresh"))
      ])
    ]);
  }
  const host = selected.host ?? { status: "stopped", url: null, logs: [] };
  const probe = selected.probe ?? null;
  const isConnecting = hostStatus === "deploying" || hostStatus === "updating" || hostStatus === "starting";
  const connectError = store.connectErrorByDistro?.[selected.name] ?? null;
  if (host.status === "running" && host.url) {
    return h("div", { className: "wslb-wb" }, [
      h("style", { key: "s" }, wsl_bridge_default),
      h("div", {
        key: "stage",
        className: "wslb-stage",
        "data-wslb-stage": "true",
        "data-distro": selected.name
      }, [
        h("div", { key: "loading-bg", className: "wslb-wb-empty", "data-state": "connecting" }, [
          h(WslLoader, { key: "ld", size: 56, iconSize: 24 }),
          h("h2", { key: "h", className: "wslb-title" }, t("wbConnectingTitle", { distro: selected.name })),
          h("div", { key: "tx", className: "wslb-loading-status" }, [
            h(SpinnerSvg, { key: "sp", size: 14 }),
            h("span", { key: "st" }, t("wbConnectingHint", { distro: selected.name }))
          ]),
          h("div", { key: "acts", className: "wslb-row-right" }, [
            h("button", {
              key: "reload",
              type: "button",
              className: "wslb-btn",
              onClick: () => bumpFrameTick(selected.name)
            }, t("wbReloadFrame")),
            h("button", {
              key: "tab",
              type: "button",
              className: "wslb-btn",
              onClick: () => window.open(host.authUrl || host.url, "_blank", "noopener")
            }, t("btnOpenTab"))
          ])
        ])
      ])
    ]);
  }
  const displayError = isConnecting ? null : actionError || connectError || host.lastError;
  return h("div", { className: "wslb-wb" }, [
    h("style", { key: "s" }, wsl_bridge_default),
    h("div", { className: "wslb-wb-empty", key: "setup", "data-state": hostStatus }, [
      isConnecting ? h(WslLoader, { key: "ld", size: 56, iconSize: 24 }) : h(WslIcon, { key: "ic", size: 36 }),
      h("h2", { key: "h", className: "wslb-title" }, isConnecting ? hostStatus === "updating" ? t("wbUpdatingTitle", { distro: selected.name }) : hostStatus === "deploying" ? t("wbDeployingTitle", { distro: selected.name }) : t("wbConnectingTitle", { distro: selected.name }) : t("wbSetupTitle", { distro: selected.name })),
      isConnecting ? h("div", { key: "hint", className: "wslb-loading-status" }, [
        h(SpinnerSvg, { key: "sp", size: 14 }),
        h("span", { key: "tx" }, hostStatus === "updating" ? t("wbUpdatingHint", { distro: selected.name }) : hostStatus === "deploying" ? t("wbDeployingHint", { distro: selected.name }) : t("wbStartingHint", { distro: selected.name }))
      ]) : h("p", { key: "d", className: "wslb-desc" }, t("wbSetupDesc", { distro: selected.name })),
      displayError ? h("div", { key: "err", className: "wslb-error", style: { width: "100%", textAlign: "left" } }, displayError) : null,
      probe ? h("div", { key: "meta", className: "wslb-meta-grid", style: { width: "100%", textAlign: "left" } }, [
        h("div", { key: "n", className: "wslb-meta-item" }, [
          h("span", { key: "k", className: "wslb-meta-k" }, t("envNode")),
          h("span", { key: "v", className: "wslb-meta-v" }, probe.nodeVersion || t("envMissing"))
        ]),
        h("div", { key: "dsh", className: "wslb-meta-item" }, [
          h("span", { key: "k", className: "wslb-meta-k" }, t("envDsh")),
          h("span", { key: "v", className: "wslb-meta-v" }, probe.dshReady ? probe.dshVersion || t("envInstalled") : t("envMissing"))
        ]),
        h("div", { key: "cb", className: "wslb-meta-item" }, [
          h("span", { key: "k", className: "wslb-meta-k" }, t("envCliBridge")),
          h("span", { key: "v", className: "wslb-meta-v" }, probe.hasCliBridge ? t("envInstalled") : t("envMissing"))
        ]),
        h("div", { key: "clis", className: "wslb-meta-item" }, [
          h("span", { key: "k", className: "wslb-meta-k" }, t("envClis")),
          h("span", { key: "v", className: "wslb-meta-v" }, probe.clis?.length ? probe.clis.map((c) => c.id).join(", ") : t("envNone"))
        ])
      ]) : null,
      isConnecting ? null : h("button", {
        key: "go",
        type: "button",
        className: "wslb-btn",
        "data-primary": "true",
        disabled: actionBusy,
        onClick: () => void runHostAction("start-host", selected.name)
      }, probe?.dshReady ? t("btnStart") : t("wbDeployAndStart")),
      host.logs?.length > 0 ? h("pre", { key: "inline-logs", className: "wslb-logs", style: { width: "100%", textAlign: "left" } }, host.logs.join("\n")) : null
    ])
  ]);
}

// plugins/wsl-bridge/src/client/features/guest-embed.js
var EMBED_CSS = `
html[data-wslb-embedded="1"] [class*="sidebarCol"],
html[data-wslb-embedded="1"] [class*="handle"][data-side="sidebar"],
html[data-wslb-embedded="1"] [data-shell-leading],
html[data-wslb-embedded="1"] [data-sidebar-mask],
html[data-wslb-embedded="1"] [data-windows-menu] {
  display: none !important;
}
html[data-wslb-embedded="1"] {
  --dsh-windows-titlebar-height: 0px !important;
  --dsh-frame-top-clearance: 0px !important;
  --dsh-frame-chrome-top: 0px !important;
}
html[data-wslb-embedded="1"] [class*="frame"] > [class*="centerCol"] {
  grid-column: 1 / 3 !important;
  border-radius: 0 !important;
  border-left: none !important;
}
html[data-wslb-embedded="1"] [class*="frame"] {
  padding-top: 0 !important;
  --dsh-frame-leading-clearance: 0px !important;
}
html[data-wslb-embedded="1"] [class*="frame"]::before {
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
    if (search.includes("wslb_embed=1") || hash.includes("wslb_embed=1")) return true;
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
      parentOrigin: getParam("wslb_parent_origin"),
      workspaceId: getParam("wslb_workspace"),
      path: getParam("wslb_path"),
      sessionId: getParam("wslb_session"),
      theme: getParam("wslb_theme")
    };
  } catch {
    return { parentOrigin: null, workspaceId: null, path: null, sessionId: null, theme: null };
  }
}
function installGuestEmbedBridge(context) {
  if (!isEmbeddedContext()) return () => {
  };
  const guestDistro = globalThis.__DSH_WORKBENCH_WSL_BRIDGE__?.guestDistro ?? "WSL";
  const query = readBootQuery();
  let targetParentOrigin = isTrustedEmbedOrigin(query.parentOrigin) ? query.parentOrigin : "*";
  const rootEl = document.documentElement;
  if (rootEl?.dataset) rootEl.dataset.wslbEmbedded = "1";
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
        window.parent.postMessage({ source: MSG_SOURCE_GUEST, distro: guestDistro, ...payload }, targetParentOrigin);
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
    if (rootEl?.dataset) delete rootEl.dataset.wslbEmbedded;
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

// plugins/wsl-bridge/src/client/i18n/en.js
var EN = {
  sectionTitle: "WSL connections",
  sectionDesc: "Run native Linux DSH Hosts inside WSL and open WSL workspaces seamlessly in one unified sidebar with frameless keep-alive views (no 9P file IO or per-command wsl.exe).",
  refresh: "Refresh",
  refreshing: "Checking\u2026",
  distrosHeading: "WSL Distributions & Linux DSH Hosts",
  distrosEmpty: "No WSL distributions detected on this machine.",
  guestTitle: "Running inside WSL ({distro})",
  guestDesc: "This DeepSeek Harness Host is running natively inside WSL. Workspace icons use your WSL accent style, and CLI connections manage the CLIs installed inside this distro.",
  statusRunning: "WSL Running",
  statusStopped: "WSL Stopped",
  hostRunning: "Host Running",
  hostStarting: "Starting\u2026",
  hostDeploying: "Deploying\u2026",
  hostUpdating: "Updating\u2026",
  hostStopped: "Host Stopped",
  hostError: "Host Error",
  hostNotDeployed: "Not Deployed",
  defaultBadge: "Default",
  btnDeploy: "Deploy Linux Host",
  btnRedeploy: "Redeploy",
  btnSyncDsh: "Sync DSH",
  btnStart: "Start Host",
  btnStop: "Stop",
  btnRestart: "Restart",
  btnOpenEmbedded: "Open Workbench",
  btnOpenTab: "Open in Tab",
  btnLogs: "Logs",
  btnHideLogs: "Hide Logs",
  btnInspect: "Inspect",
  expandDetails: "Expand environment details",
  collapseDetails: "Collapse environment details",
  envNode: "Linux Node",
  envDsh: "Linux DSH",
  envDshOutdated: "{current} (Windows: {target})",
  dshOutdatedPill: "Sync {version}",
  envCliBridge: "CLI Bridge",
  envClis: "WSL CLIs",
  envMissing: "Not installed",
  envInstalled: "Installed",
  envNone: "None detected",
  appearanceHeading: "Workspace Icon Colors",
  appearanceDesc: "Give WSL workspaces a distinct folder icon color in the sidebar and workspace picker.",
  colorModeLabel: "Color strategy",
  colorModePerDistro: "Per distribution",
  colorModeUnified: "Unified WSL color",
  unifiedColorLabel: "WSL icon color",
  showBadgeLabel: "Show distribution badge next to WSL workspace titles",
  pickerHeading: "Add Workspace & Sync Options",
  defaultTabLabel: "Default Add Workspace tab",
  tabRemember: "Remember last choice",
  tabWsl: "WSL directory",
  tabWindows: "Windows local folder",
  syncDshVersionLabel: "Auto-update Linux DSH inside WSL when Windows DSH updates to keep versions aligned",
  syncDshSettingsLabel: "Sync Windows DSH settings to WSL automatically (theme, fonts, language, chat view, permission presets, default model, etc.)",
  syncCliBridgeLabel: "Auto-install CLI Connections (@dsh-workbench/cli-bridge) into WSL Hosts so each distro uses its own CLIs",
  idleSleepLabel: "Idle WSL Host auto-sleep",
  idleSleepOff: "Off",
  idleSleep15m: "15m",
  idleSleep30m: "30m",
  idleSleep60m: "60m",
  syncCredsLabel: "Copy Windows DeepSeek credentials to WSL on first deploy (when missing)",
  hiddenDistrosLabel: "Hidden system distributions (comma-separated)",
  saveHidden: "Save",
  // Directory flow modal
  addTitle: "Add Workspace",
  modeWindows: "Windows Local",
  modeWsl: "WSL Linux",
  winPromptTitle: "Choose a local Windows folder",
  winPromptDesc: "Opens the native Windows directory chooser dialog.",
  winPickBtn: "Choose Windows Folder\u2026",
  winPicking: "Waiting for folder selection\u2026",
  wslDistroLabel: "Distribution",
  wslPathPlaceholder: "/home/user/project",
  wslGo: "Go",
  wslHome: "Home (~)",
  wslRoot: "Root (/)",
  wslUp: "Up",
  wslNewFolder: "New folder",
  wslFolderNamePlaceholder: "Folder name",
  wslCreate: "Create",
  wslCancel: "Cancel",
  wslShowHidden: "Show hidden",
  wslLoadingDir: "Loading directories\u2026",
  wslEmptyDir: "No subdirectories in this folder.",
  wslAddBtn: "Add WSL Workspace",
  wslAdding: "Adding\u2026",
  wslNativeRunHint: "Runs natively in {distro}:{path}",
  wslChecking: "Checking the WSL environment\u2026",
  wslNotReadyTitle: "Linux DSH Host is not deployed in {distro}",
  wslNotReadyDesc: "Add WSL workspaces only after the Linux DSH Host is installed in this distribution. Deployment installs a portable Linux Node.js and the DSH Host automatically, without sudo.",
  wslNotReadyHint: "Finish the install below, then you can browse and pick a Linux directory.",
  wslDeployBtn: "Deploy & Start Linux Host",
  wslDeployingHint: "Deploying the Linux DSH Host in {distro}\u2026",
  wslHostRunningPill: "Host running",
  wslHostDeployedPill: "Host deployed",
  wslHostMissingPill: "Not deployed",
  wslUnavailableHint: "Manage distributions in Settings \u2192 WSL connections.",
  // Workbench panel
  wbTitle: "WSL Remote Workbench",
  wbNoDistros: "No WSL distributions were found. Ensure WSL is installed on Windows.",
  wbSetupTitle: "Linux DSH Host is not running for {distro}",
  wbSetupDesc: "A native Linux DeepSeek Harness Host runs inside WSL \u2014 with Linux bash, the Landlock sandbox, a Linux PTY terminal, fast Git diff, and the AI CLIs installed specifically inside {distro}.",
  wbConnectingTitle: "Connecting to {distro} Linux DSH Host",
  wbDeployingTitle: "Deploying Linux DSH Host in {distro}",
  wbUpdatingTitle: "Updating Linux DSH Host in {distro}",
  wbDeployAndStart: "Deploy & Start Linux Host",
  wbStartingHint: "Starting Linux DSH Host inside {distro}\u2026",
  wbDeployingHint: "Deploying Linux Node / @deepseek-ai/dsh / plugins inside {distro}\u2026",
  wbUpdatingHint: "Updating Linux DSH Host and plugins inside {distro}\u2026",
  wbReloadFrame: "Reload View",
  wbConnectingHint: "Connecting to native Linux DSH Host ({distro})\u2026",
  // Unified sidebar
  sbHeading: "WSL Workspaces",
  sbConnecting: "Connecting\u2026",
  sbNewSession: "New session in WSL",
  sbUntitledSession: "New session",
  heroDefaultWorkspace: "Default Workspace",
  heroAddWorkspace: "Add workspace\u2026",
  // Context menu
  ctxOpenEmbedded: "Open in WSL Linux Host",
  ctxOpenTab: "Open WSL Host in New Tab",
  ctxDeleteWorkspace: "Delete workspace",
  loadFailed: "Could not reach the WSL bridge host.",
  retry: "Retry",
  readingHost: "Reading WSL state\u2026",
  unsupportedHost: "WSL connections require Windows (or a WSL Linux Guest Host)."
};

// plugins/wsl-bridge/src/client/i18n/zh.js
var ZH = {
  sectionTitle: "WSL \u8FDE\u63A5",
  sectionDesc: "\u5728 WSL \u5185\u8FD0\u884C\u539F\u751F Linux DSH Host\uFF0C\u5728 Windows \u7EDF\u4E00\u4FA7\u8FB9\u680F\u4E2D\u76F4\u63A5\u6253\u5F00\u5E76\u65E0\u58F3\u5D4C\u5165\u8FD0\u884C\uFF0C\u96F6\u8DE8\u7CFB\u7EDF 9P \u6587\u4EF6 IO \u4E0E\u9010\u6761 wsl.exe \u8F6C\u53D1\u3002",
  refresh: "\u5237\u65B0\u68C0\u6D4B",
  refreshing: "\u68C0\u6D4B\u4E2D\u2026",
  distrosHeading: "WSL \u53D1\u884C\u7248\u4E0E Linux DSH Host",
  distrosEmpty: "\u5F53\u524D\u672A\u68C0\u6D4B\u5230\u5DF2\u5B89\u88C5\u7684 WSL \u53D1\u884C\u7248\u3002",
  guestTitle: "\u5F53\u524D\u8FD0\u884C\u4E8E WSL\uFF08{distro}\uFF09",
  guestDesc: "\u6B64 DeepSeek Harness Host \u6B63\u539F\u751F\u8FD0\u884C\u5728 WSL Linux \u73AF\u5883\u5185\u3002\u5DE5\u4F5C\u533A\u56FE\u6807\u5DF2\u5E94\u7528 WSL \u4E13\u5C5E\u914D\u8272\uFF0C\u4E14\u300CCLI \u8FDE\u63A5\u300D\u4EC5\u7BA1\u7406\u6B64 WSL \u53D1\u884C\u7248\u5185\u5B89\u88C5\u7684 CLI\u3002",
  statusRunning: "WSL \u8FD0\u884C\u4E2D",
  statusStopped: "WSL \u5DF2\u505C\u6B62",
  hostRunning: "Host \u8FD0\u884C\u4E2D",
  hostStarting: "\u542F\u52A8\u4E2D\u2026",
  hostDeploying: "\u90E8\u7F72\u4E2D\u2026",
  hostUpdating: "\u66F4\u65B0\u4E2D\u2026",
  hostStopped: "Host \u672A\u542F\u52A8",
  hostError: "Host \u5F02\u5E38",
  hostNotDeployed: "\u672A\u90E8\u7F72",
  defaultBadge: "\u9ED8\u8BA4",
  btnDeploy: "\u4E00\u952E\u90E8\u7F72 Linux Host",
  btnRedeploy: "\u91CD\u65B0\u90E8\u7F72",
  btnSyncDsh: "\u540C\u6B65\u7248\u672C",
  btnStart: "\u542F\u52A8 Host",
  btnStop: "\u505C\u6B62",
  btnRestart: "\u91CD\u542F",
  btnOpenEmbedded: "\u8FDB\u5165\u5DE5\u4F5C\u53F0",
  btnOpenTab: "\u65B0\u6807\u7B7E\u9875\u6253\u5F00",
  btnLogs: "\u65E5\u5FD7",
  btnHideLogs: "\u6536\u8D77\u65E5\u5FD7",
  btnInspect: "\u68C0\u6D4B\u73AF\u5883",
  expandDetails: "\u5C55\u5F00\u73AF\u5883\u8BE6\u60C5",
  collapseDetails: "\u6536\u8D77\u73AF\u5883\u8BE6\u60C5",
  envNode: "Linux Node",
  envDsh: "Linux DSH",
  envDshOutdated: "{current}\uFF08Windows\uFF1A{target}\uFF09",
  dshOutdatedPill: "\u5F85\u5BF9\u9F50 {version}",
  envCliBridge: "CLI \u8FDE\u63A5\u63D2\u4EF6",
  envClis: "WSL \u5185 CLI",
  envMissing: "\u672A\u5B89\u88C5",
  envInstalled: "\u5DF2\u5B89\u88C5",
  envNone: "\u672A\u68C0\u6D4B\u5230",
  appearanceHeading: "\u5DE5\u4F5C\u533A\u56FE\u6807\u914D\u8272",
  appearanceDesc: "\u8BA9\u4FA7\u8FB9\u680F\u4E0E\u5DE5\u4F5C\u533A\u9009\u62E9\u5668\u91CC\u7684 WSL \u5DE5\u4F5C\u533A\u6587\u4EF6\u5939\u56FE\u6807\u5448\u73B0\u4E0E Windows \u4E0D\u540C\u7684\u989C\u8272\u3002",
  colorModeLabel: "\u7740\u8272\u6A21\u5F0F",
  colorModePerDistro: "\u6309\u53D1\u884C\u7248\u533A\u5206\u989C\u8272",
  colorModeUnified: "\u7EDF\u4E00 WSL \u989C\u8272",
  unifiedColorLabel: "WSL \u7EDF\u4E00\u56FE\u6807\u8272",
  showBadgeLabel: "\u5728\u4FA7\u8FB9\u680F WSL \u5DE5\u4F5C\u533A\u540D\u79F0\u65C1\u663E\u793A\u53D1\u884C\u7248\u5FBD\u7AE0",
  pickerHeading: "\u65B0\u52A0\u5DE5\u4F5C\u533A\u4E0E\u540C\u6B65\u7B56\u7565",
  defaultTabLabel: "\u70B9\u51FB\u300C\u65B0\u52A0\u5DE5\u4F5C\u533A\u300D\u9ED8\u8BA4\u6A21\u5F0F",
  tabRemember: "\u8BB0\u4F4F\u4E0A\u6B21\u9009\u62E9",
  tabWsl: "WSL Linux \u76EE\u5F55",
  tabWindows: "Windows \u672C\u5730\u76EE\u5F55",
  syncDshVersionLabel: "Windows \u7AEF DSH \u66F4\u65B0\u540E\uFF0C\u81EA\u52A8\u5347\u7EA7 WSL \u5185\u7684 Linux DSH \u4EE5\u4FDD\u6301\u7248\u672C\u5BF9\u9F50",
  syncDshSettingsLabel: "\u81EA\u52A8\u5C06 Windows \u7684 DSH \u8BBE\u7F6E\u540C\u6B65\u5230 WSL\uFF08\u4E3B\u9898\u3001\u5B57\u4F53\u3001\u8BED\u8A00\u3001\u5BF9\u8BDD\u663E\u793A\u3001\u6743\u9650\u9884\u8BBE\u3001\u9ED8\u8BA4\u6A21\u578B\u7B49\uFF09",
  syncCliBridgeLabel: "\u90E8\u7F72 WSL Host \u65F6\u81EA\u52A8\u5B89\u88C5\u300CCLI \u8FDE\u63A5\uFF08@dsh-workbench/cli-bridge\uFF09\u300D\uFF0C\u72EC\u7ACB\u8C03\u7528\u8BE5\u53D1\u884C\u7248\u5185\u7684 CLI",
  idleSleepLabel: "WSL Host \u7A7A\u95F2\u81EA\u52A8\u4F11\u7720",
  idleSleepOff: "\u4E0D\u81EA\u52A8\u4F11\u7720",
  idleSleep15m: "15 \u5206\u949F",
  idleSleep30m: "30 \u5206\u949F",
  idleSleep60m: "60 \u5206\u949F",
  syncCredsLabel: "\u9996\u6B21\u90E8\u7F72\u65F6\u82E5 WSL \u65E0\u51ED\u636E\uFF0C\u81EA\u52A8\u590D\u5236 Windows \u7684 DeepSeek \u51ED\u636E",
  hiddenDistrosLabel: "\u9ED8\u8BA4\u9690\u85CF\u7684\u7CFB\u7EDF\u53D1\u884C\u7248\uFF08\u82F1\u6587\u9017\u53F7\u5206\u9694\uFF09",
  saveHidden: "\u4FDD\u5B58",
  // Directory flow modal
  addTitle: "\u6DFB\u52A0\u5DE5\u4F5C\u533A",
  modeWindows: "Windows \u672C\u5730\u76EE\u5F55",
  modeWsl: "WSL Linux \u76EE\u5F55",
  winPromptTitle: "\u9009\u62E9\u672C\u673A Windows \u76EE\u5F55",
  winPromptDesc: "\u8C03\u7528\u7CFB\u7EDF\u539F\u751F\u7684 Windows \u6587\u4EF6\u5939\u9009\u62E9\u5BF9\u8BDD\u6846\u3002",
  winPickBtn: "\u9009\u62E9 Windows \u6587\u4EF6\u5939\u2026",
  winPicking: "\u7B49\u5F85\u9009\u62E9\u76EE\u5F55\u2026",
  wslDistroLabel: "\u53D1\u884C\u7248",
  wslPathPlaceholder: "/home/user/project",
  wslGo: "\u524D\u5F80",
  wslHome: "\u4E3B\u76EE\u5F55 (~)",
  wslRoot: "\u6839\u76EE\u5F55 (/)",
  wslUp: "\u4E0A\u7EA7",
  wslNewFolder: "\u65B0\u5EFA\u76EE\u5F55",
  wslFolderNamePlaceholder: "\u8F93\u5165\u76EE\u5F55\u540D\u79F0",
  wslCreate: "\u521B\u5EFA",
  wslCancel: "\u53D6\u6D88",
  wslShowHidden: "\u663E\u793A\u9690\u85CF\u76EE\u5F55",
  wslLoadingDir: "\u6B63\u5728\u8BFB\u53D6\u76EE\u5F55\u2026",
  wslEmptyDir: "\u5F53\u524D\u76EE\u5F55\u4E0B\u6CA1\u6709\u5B50\u6587\u4EF6\u5939\u3002",
  wslAddBtn: "\u6DFB\u52A0 WSL \u5DE5\u4F5C\u533A",
  wslAdding: "\u6B63\u5728\u6DFB\u52A0\u2026",
  wslNativeRunHint: "\u539F\u751F\u8FD0\u884C\u4E8E {distro}:{path}",
  wslChecking: "\u6B63\u5728\u68C0\u6D4B WSL \u73AF\u5883\u2026",
  wslNotReadyTitle: "{distro} \u5C1A\u672A\u90E8\u7F72 Linux Host",
  wslNotReadyDesc: "\u6DFB\u52A0 WSL \u5DE5\u4F5C\u533A\u524D\uFF0C\u9700\u8981\u5148\u5728\u8FD9\u4E2A\u53D1\u884C\u7248\u5185\u5B89\u88C5 Linux DSH Host\u3002\u5B89\u88C5\u4F1A\u81EA\u52A8\u51C6\u5907\u4FBF\u643A\u7248 Linux Node.js \u4E0E DSH Host\uFF0C\u65E0\u9700 sudo\u3002",
  wslNotReadyHint: "\u5B8C\u6210\u4E0B\u65B9\u5B89\u88C5\u540E\uFF0C\u5373\u53EF\u6D4F\u89C8\u5E76\u9009\u62E9 Linux \u76EE\u5F55\u3002",
  wslDeployBtn: "\u90E8\u7F72\u5E76\u542F\u52A8 Linux Host",
  wslDeployingHint: "\u6B63\u5728 {distro} \u5185\u90E8\u7F72 Linux DSH Host\u2026",
  wslHostRunningPill: "Host \u8FD0\u884C\u4E2D",
  wslHostDeployedPill: "\u5DF2\u90E8\u7F72",
  wslHostMissingPill: "\u672A\u90E8\u7F72",
  wslUnavailableHint: "\u53EF\u5728\u300C\u8BBE\u7F6E \u2192 WSL \u8FDE\u63A5\u300D\u4E2D\u96C6\u4E2D\u7BA1\u7406\u5404\u53D1\u884C\u7248\u3002",
  // Workbench panel
  wbTitle: "WSL \u8FDC\u7A0B\u5DE5\u4F5C\u53F0",
  wbNoDistros: "\u672A\u68C0\u6D4B\u5230\u4EFB\u4F55 WSL \u53D1\u884C\u7248\uFF0C\u8BF7\u786E\u8BA4 Windows \u5DF2\u542F\u7528 WSL\u3002",
  wbSetupTitle: "{distro} \u7684 Linux DSH Host \u5C1A\u672A\u8FD0\u884C",
  wbSetupDesc: "\u5728 {distro} \u5185\u8FD0\u884C\u5B8C\u6574\u7684\u539F\u751F Linux DeepSeek Harness Host\uFF1A\u539F\u751F Linux bash\u3001Landlock \u6C99\u7BB1\u3001Linux PTY \u7EC8\u7AEF\u3001\u9AD8\u6027\u80FD Git Diff\uFF0C\u5E76\u4F7F\u7528\u8BE5\u53D1\u884C\u7248\u5185\u72EC\u7ACB\u5B89\u88C5\u7684 AI CLI\u3002",
  wbConnectingTitle: "\u6B63\u5728\u8FDE\u63A5 {distro} \u7684 Linux DSH Host",
  wbDeployingTitle: "\u6B63\u5728\u90E8\u7F72 {distro} \u7684 Linux DSH Host",
  wbUpdatingTitle: "\u6B63\u5728\u66F4\u65B0 {distro} \u7684 Linux DSH Host",
  wbDeployAndStart: "\u90E8\u7F72\u5E76\u542F\u52A8 Linux Host",
  wbStartingHint: "\u6B63\u5728 {distro} \u5185\u542F\u52A8 Linux DSH Host\u2026",
  wbDeployingHint: "\u6B63\u5728 {distro} \u5185\u81EA\u52A8\u90E8\u7F72 Node / @deepseek-ai/dsh / \u63D2\u4EF6\u2026",
  wbUpdatingHint: "\u6B63\u5728 {distro} \u5185\u66F4\u65B0 Linux DSH Host \u4E0E\u63D2\u4EF6\u2026",
  wbReloadFrame: "\u5237\u65B0\u89C6\u56FE",
  wbConnectingHint: "\u6B63\u5728\u8FDE\u63A5 {distro} \u7684\u539F\u751F Linux DSH Host\u2026",
  // Unified sidebar
  sbHeading: "WSL \u5DE5\u4F5C\u533A",
  sbConnecting: "\u8FDE\u63A5\u4E2D\u2026",
  sbNewSession: "\u5728 WSL \u4E2D\u65B0\u5EFA\u4F1A\u8BDD",
  sbUntitledSession: "\u65B0\u4F1A\u8BDD",
  heroDefaultWorkspace: "\u9ED8\u8BA4\u5DE5\u4F5C\u533A",
  heroAddWorkspace: "\u6DFB\u52A0\u5DE5\u4F5C\u533A...",
  // Context menu
  ctxOpenEmbedded: "\u5728 WSL Linux Host \u4E2D\u6253\u5F00",
  ctxOpenTab: "\u5728\u65B0\u6807\u7B7E\u9875\u6253\u5F00 WSL Host",
  ctxDeleteWorkspace: "\u5220\u9664\u5DE5\u4F5C\u533A",
  loadFailed: "\u65E0\u6CD5\u8BFB\u53D6 WSL \u8FDE\u63A5\u72B6\u6001\u3002",
  retry: "\u91CD\u8BD5",
  readingHost: "\u6B63\u5728\u8BFB\u53D6 WSL \u72B6\u6001\u2026",
  unsupportedHost: "WSL \u8FDE\u63A5\u4EC5\u5728 Windows Host \u6216 WSL Linux Guest \u73AF\u5883\u4E0B\u53EF\u7528\u3002"
};

// plugins/wsl-bridge/src/client/i18n/index.js
var { dictFor, makeTranslate, withTranslate } = createI18n({ en: EN, zh: ZH });

// plugins/wsl-bridge/src/client/index.js
var index_default = {
  inject: ["slots", "locale", "workspaces", "uiWorkspace", "layout", "contextMenus"],
  apply(context) {
    const isGuest = bootInfo.mode === "guest";
    const isController = bootInfo.mode === "controller" || !isGuest && /win/i.test(navigator?.platform ?? "");
    context.effect(() => installWorkspaceIconStyler(context), "dsh-workbench-wsl-bridge: icon styler");
    if (isGuest) {
      context.effect(() => installGuestEmbedBridge(context), "dsh-workbench-wsl-bridge: guest embed bridge");
    }
    const startInFlightByDistro = /* @__PURE__ */ new Map();
    const pendingNavByDistro = /* @__PURE__ */ new Map();
    const autoConnectedDistros = /* @__PURE__ */ new Set();
    const bootPollTimers = /* @__PURE__ */ new Map();
    let pluginDisposed = false;
    context.effect(() => () => {
      pluginDisposed = true;
      for (const id of bootPollTimers.values()) clearInterval(id);
      bootPollTimers.clear();
    }, "dsh-workbench-wsl-bridge: boot poll cleanup");
    const dispatchNav = (distro, nav) => {
      ensureDistroMounted(distro);
      if (!nav) return;
      const { workspaceId, path, sessionId, commandType } = nav;
      if (commandType === "select-session" && sessionId) {
        sendFrameCommand(distro, { type: "select-session", sessionId, workspaceId, path });
      } else if (commandType === "new-session" && (workspaceId || path)) {
        sendFrameCommand(distro, { type: "new-session", workspaceId, path });
      } else if (workspaceId || path) {
        sendFrameCommand(distro, { type: "select-workspace", workspaceId, path });
      }
    };
    const startDistroHost = (distro, { nav = null, warmFrame = true } = {}) => {
      if (!distro) return;
      if (nav !== null) pendingNavByDistro.set(distro, nav);
      const sharedData = getSharedState().data;
      const distroInfo = (sharedData?.distros ?? []).find((d) => d.name === distro);
      setDistroConnecting(distro, inferStartPhase(distroInfo, sharedData));
      if (startInFlightByDistro.has(distro)) return;
      const job = (async () => {
        try {
          const res = await api("POST", { action: "start-host", distro });
          const latestNav = pendingNavByDistro.get(distro) ?? null;
          pendingNavByDistro.delete(distro);
          if (res.ok) {
            const nextState = res.state ?? getSharedState().data;
            const nextInfo = (nextState?.distros ?? []).find((d) => d.name === distro);
            const isNowRunning = nextInfo?.host?.status === "running" && Boolean(nextInfo?.host?.url);
            const shouldMount = isNowRunning && (warmFrame || latestNav !== null);
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByDistro };
              delete nextConnecting[distro];
              const nextErrors = { ...prev.connectErrorByDistro };
              delete nextErrors[distro];
              const nextWarming = { ...prev.warmingFrameByDistro };
              const nextMounted = shouldMount && !prev.mountedDistros.includes(distro) ? [...prev.mountedDistros, distro] : prev.mountedDistros;
              if (shouldMount) {
                const key = expectedFrameKey(prev, nextInfo, distro);
                if (key !== null && prev.readyFrameKeyByDistro?.[distro] !== key) {
                  nextWarming[distro] = true;
                }
              } else {
                delete nextWarming[distro];
              }
              return {
                ...res.state ? { data: res.state } : {},
                connectingByDistro: nextConnecting,
                connectErrorByDistro: nextErrors,
                warmingFrameByDistro: nextWarming,
                mountedDistros: nextMounted
              };
            });
            if (latestNav !== null) {
              if (typeof latestNav.path === "string" && latestNav.path !== "" && latestNav.workspaceId === null) {
                const synced = await api("POST", { action: "sync-workspace", distro, linuxPath: latestNav.path }).catch(() => null);
                if (synced?.state) setSharedState({ data: synced.state });
              }
              dispatchNav(distro, latestNav);
            }
          } else {
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByDistro };
              delete nextConnecting[distro];
              const nextWarming = { ...prev.warmingFrameByDistro };
              delete nextWarming[distro];
              const nextErrors = { ...prev.connectErrorByDistro };
              if (res.error) nextErrors[distro] = String(res.error);
              return {
                ...res.state ? { data: res.state } : {},
                connectingByDistro: nextConnecting,
                warmingFrameByDistro: nextWarming,
                connectErrorByDistro: nextErrors
              };
            });
          }
        } catch (error) {
          pendingNavByDistro.delete(distro);
          const message = error instanceof Error ? error.message : String(error);
          setSharedState((prev) => {
            const nextConnecting = { ...prev.connectingByDistro };
            delete nextConnecting[distro];
            const nextWarming = { ...prev.warmingFrameByDistro };
            delete nextWarming[distro];
            return {
              connectingByDistro: nextConnecting,
              warmingFrameByDistro: nextWarming,
              connectErrorByDistro: { ...prev.connectErrorByDistro, [distro]: message }
            };
          });
          await refreshState();
        } finally {
          startInFlightByDistro.delete(distro);
        }
      })();
      startInFlightByDistro.set(distro, job);
    };
    const watchDeployingDistro = (distro) => {
      if (bootPollTimers.has(distro) || pluginDisposed) return;
      const id = setInterval(() => {
        if (pluginDisposed) {
          clearInterval(id);
          bootPollTimers.delete(distro);
          return;
        }
        void refreshState().then((fresh) => {
          if (pluginDisposed) return;
          const info = (fresh?.distros ?? []).find((d) => d.name === distro);
          const status = info?.host?.status ?? "stopped";
          if (status === "deploying" || status === "updating" || status === "starting") return;
          clearInterval(id);
          bootPollTimers.delete(distro);
          if (status === "running" && info?.host?.url) {
            setSharedState((prev) => {
              const nextConnecting = { ...prev.connectingByDistro };
              delete nextConnecting[distro];
              const nextWarming = { ...prev.warmingFrameByDistro };
              const key = expectedFrameKey(prev, info, distro);
              if (key !== null && prev.readyFrameKeyByDistro?.[distro] !== key) {
                nextWarming[distro] = true;
              }
              return {
                connectingByDistro: nextConnecting,
                warmingFrameByDistro: nextWarming,
                mountedDistros: prev.mountedDistros.includes(distro) ? prev.mountedDistros : [...prev.mountedDistros, distro]
              };
            });
          } else {
            setDistroConnecting(distro, null);
          }
        });
      }, 1200);
      bootPollTimers.set(distro, id);
    };
    void refreshState({
      onBeforeCommit: isController ? (data, prev) => {
        const targets = distrosWithWorkspaces(data).filter((distro) => !autoConnectedDistros.has(distro));
        if (targets.length === 0) return {};
        const nextConnecting = { ...prev.connectingByDistro };
        const nextWarming = { ...prev.warmingFrameByDistro };
        const nextMounted = [...prev.mountedDistros];
        for (const distro of targets) {
          const info = (data?.distros ?? []).find((d) => d.name === distro);
          const rawStatus = info?.host?.status ?? "stopped";
          if (rawStatus === "running" && info?.host?.url) {
            if (!nextMounted.includes(distro)) nextMounted.push(distro);
            const key = expectedFrameKey(prev, info, distro);
            if (key !== null && prev.readyFrameKeyByDistro?.[distro] !== key) {
              nextWarming[distro] = true;
            }
          } else if (rawStatus === "stopped" || rawStatus === "starting" || rawStatus === "deploying" || rawStatus === "updating") {
            nextConnecting[distro] = inferStartPhase(info, data);
          }
        }
        return {
          connectingByDistro: nextConnecting,
          warmingFrameByDistro: nextWarming,
          mountedDistros: nextMounted
        };
      } : null
    }).then((data) => {
      if (!isController || pluginDisposed || !data) return;
      const targets = distrosWithWorkspaces(data).filter((distro) => !autoConnectedDistros.has(distro));
      for (const distro of targets) {
        autoConnectedDistros.add(distro);
        const info = (data.distros ?? []).find((d) => d.name === distro);
        const rawStatus = info?.host?.status ?? "stopped";
        if (rawStatus === "stopped" || rawStatus === "starting") {
          startDistroHost(distro, { nav: null, warmFrame: true });
        } else if (rawStatus === "deploying" || rawStatus === "updating") {
          watchDeployingDistro(distro);
        }
      }
    });
    const activateDistroTarget = (distro, {
      workspaceId = null,
      path = null,
      sessionId = null,
      commandType = "select-workspace",
      autoStart = true
    } = {}) => {
      if (!distro) return;
      const target = { distro, workspaceId, path, sessionId };
      const nav = { workspaceId, path, sessionId, commandType };
      setSharedState({
        selectedDistro: distro,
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
      const distroInfo = (getSharedState().data?.distros ?? []).find((d) => d.name === distro);
      const isRunning = distroInfo?.host?.status === "running" && Boolean(distroInfo?.host?.url);
      if (isRunning) {
        dispatchNav(distro, nav);
        return;
      }
      if (!autoStart) return;
      startDistroHost(distro, { nav, warmFrame: true });
    };
    const openWslWorkspace = (distro, { workspaceId = null, path = null, autoStart = true } = {}) => {
      activateDistroTarget(distro, { workspaceId, path, sessionId: null, commandType: "select-workspace", autoStart });
    };
    const openWslSession = (distro, { workspaceId = null, path = null, sessionId = null } = {}) => {
      activateDistroTarget(distro, { workspaceId, path, sessionId, commandType: "select-session", autoStart: true });
    };
    const newWslSession = (distro, { workspaceId = null, path = null } = {}) => {
      activateDistroTarget(distro, { workspaceId, path, sessionId: null, commandType: "new-session", autoStart: true });
    };
    const openWorkbenchFor = (distro, { autoStart = false, linuxPath = null } = {}) => {
      activateDistroTarget(distro, { workspaceId: null, path: linuxPath, sessionId: null, commandType: "select-workspace", autoStart });
    };
    const SettingsPage = withTranslate(context, WslSettingsPage, { openWorkbenchFor });
    context.slots.inject("settings.section", () => context.slots.register({
      name: "settings.section",
      id: PANEL_ID,
      order: 26,
      label: () => makeTranslate(context)("sectionTitle")
    }, SettingsPage));
    context.slots.inject("settings.section.icon", () => context.slots.register({
      name: "settings.section.icon",
      id: PANEL_ID,
      order: 26,
      label: () => makeTranslate(context)("sectionTitle")
    }, WslIcon));
    if (!isController) return;
    const WslDirectoryTabBound = withTranslate(context, WslDirectoryTab, { openWslWorkspace });
    context.effect(() => registerRemoteProvider({
      id: "wsl",
      order: 10,
      getTabLabel: () => makeTranslate(context)("modeWsl"),
      getSectionLabel: () => makeTranslate(context)("sbHeading"),
      DirectoryTab: WslDirectoryTabBound,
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
        const showBadge = data?.settings?.showDistroBadge !== false;
        const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden);
        const distroNames = new Set(visibleDistros.map((d) => d.name));
        for (const key of Object.keys(data?.wslWorkspaces ?? {})) distroNames.add(key);
        for (const key of Object.keys(store.guestLiveByDistro ?? {})) distroNames.add(key);
        const out = [];
        for (const distro of distroNames) {
          const distroInfo = (data?.distros ?? []).find((d) => d.name === distro);
          if (distroInfo?.hidden) continue;
          const distroBusy = isDistroConnecting(store, distroInfo, distro);
          const wsList = workspacesForDistro(store, distro);
          for (const ws of wsList) {
            out.push({
              key: workspaceKey(distro, ws.path),
              badge: distro,
              showBadge,
              color: colorForDistro(data, distro),
              title: ws.title || ws.path,
              path: ws.path,
              busy: distroBusy,
              tooltip: distroBusy ? `${distro}:${ws.path} \xB7 ${t("sbConnecting")}` : `${distro}:${ws.path}`,
              onSelect: () => newWslSession(distro, { workspaceId: ws.workspaceId ?? null, path: ws.path })
            });
          }
        }
        return out;
      }
    }), "dsh-workbench-wsl-bridge: remote provider registry");
    const desktopPicker = globalThis.__DSH_DIRECTORY_PICKER__;
    const nativePick = desktopPicker !== void 0 && typeof desktopPicker.pick === "function" ? () => desktopPicker.pick() : () => context.uiWorkspace.pickDirectory();
    const HeroWorkspacePicker = withTranslate(context, WslHeroWorkspacePicker, {
      context,
      nativePick,
      openWslWorkspace,
      newWslSession
    });
    context.slots.inject("conversation.hero.workspace", () => context.slots.register({
      name: "conversation.hero.workspace",
      priority: -100
    }, HeroWorkspacePicker));
    const DirectoryFlow = withTranslate(context, WslDirectoryFlow, { nativePick, openWslWorkspace });
    context.slots.inject("sidebar.workspaces.directoryFlow", () => context.slots.register({
      name: "sidebar.workspaces.directoryFlow",
      priority: -100
    }, DirectoryFlow));
    context.slots.inject("workspace.picker.directoryFlow", () => context.slots.register({
      name: "workspace.picker.directoryFlow",
      priority: -100
    }, DirectoryFlow));
    const Workbench = withTranslate(context, WslWorkbenchPanel, {});
    context.slots.inject("main", () => context.slots.register({
      name: "main",
      key: PANEL_ID
    }, Workbench));
    const removeWslWorkspace = async ({ distro, workspaceId = null, path = null }) => {
      if (!distro) return;
      const res = await api("POST", {
        action: "remove-wsl-workspace",
        distro,
        workspaceId,
        path
      });
      if (res.state) {
        setSharedState((prev) => {
          const nextLive = { ...prev.guestLiveByDistro };
          if (nextLive[distro]?.workspaces) {
            nextLive[distro] = {
              ...nextLive[distro],
              workspaces: nextLive[distro].workspaces.filter(
                (w) => (workspaceId ? w.workspaceId !== workspaceId : true) && w.path !== path
              )
            };
          }
          const isRemovedActive = prev.activeTarget?.distro === distro && (workspaceId !== null && prev.activeTarget?.workspaceId === workspaceId || path !== null && prev.activeTarget?.path === path);
          return {
            data: res.state,
            guestLiveByDistro: nextLive,
            ...isRemovedActive ? { activeTarget: null } : {}
          };
        });
      }
    };
    const openWslHostTab = async (distro, linuxPath = null) => {
      if (!distro) return;
      const distroInfo = (getSharedState().data?.distros ?? []).find((d) => d.name === distro);
      const alreadyRunning = distroInfo?.host?.status === "running" && Boolean(distroInfo?.host?.url);
      if (!alreadyRunning) {
        setDistroConnecting(distro, inferStartPhase(distroInfo, getSharedState().data));
      }
      try {
        const res = await api("POST", { action: "start-host", distro });
        if (res.state) setSharedState({ data: res.state });
        const targetUrl = res.host?.authUrl || res.host?.url;
        if (targetUrl) {
          if (typeof linuxPath === "string" && linuxPath !== "") {
            await api("POST", { action: "sync-workspace", distro, linuxPath }).catch(() => {
            });
          }
          window.open(targetUrl, "_blank", "noopener");
        }
      } catch {
        openWorkbenchFor(distro, { autoStart: false, linuxPath });
      } finally {
        if (!alreadyRunning) setDistroConnecting(distro, null);
      }
    };
    const OverlayLayer = withTranslate(context, ({ t }) => h(React.Fragment, null, [
      h(WslFramePool, { key: "pool", context }),
      h(WslSidebarPortal, {
        key: "sidebar",
        openWslWorkspace,
        openWslSession,
        newWslSession,
        onWorkspaceContextMenu: (item, point) => {
          context.contextMenus?.open?.({
            kind: "wsl-workspace",
            value: {
              distro: item.distro,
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
      id: "dsh-workbench-wsl.wsl-workspace",
      target: "wsl-workspace",
      order: 100,
      resolve: (target) => {
        const t = makeTranslate(context);
        return [
          {
            id: "open-wsl-tab",
            label: t("ctxOpenTab"),
            run: () => openWslHostTab(target.distro, target.path)
          },
          {
            id: "delete-wsl-workspace",
            label: t("ctxDeleteWorkspace"),
            icon: { key: "workspace.delete" },
            danger: true,
            separatorBefore: true,
            run: () => removeWslWorkspace(target)
          }
        ];
      }
    }), "dsh-workbench-wsl-bridge: wsl-workspace context menu");
    context.effect(() => context.contextMenus.register({
      id: "dsh-workbench-wsl.open-host",
      target: "workspace",
      order: 150,
      resolve: ({ path }) => {
        const distro = extractWslDistroFromPath(path);
        if (distro === null) return [];
        const match = WSL_PATH_RE.exec(String(path ?? "").trim());
        const rest = match ? String(path ?? "").trim().slice(match[0].length).replace(/\\/g, "/") : "";
        const linuxPath = rest === "" ? "/" : rest.startsWith("/") ? rest : `/${rest}`;
        const t = makeTranslate(context);
        return [
          {
            id: "open-wsl-embedded",
            label: `${t("ctxOpenEmbedded")} (${distro})`,
            separatorBefore: true,
            run: () => {
              openWorkbenchFor(distro, { autoStart: true, linuxPath });
            }
          },
          {
            id: "open-wsl-tab",
            label: t("ctxOpenTab"),
            run: () => openWslHostTab(distro, linuxPath)
          }
        ];
      }
    }), "dsh-workbench-wsl-bridge: workspace context menu");
  }
};
    return module.exports.default ?? module.exports;
  },
});
