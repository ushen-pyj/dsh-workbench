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
  async function send(method, payload, nonce) {
    const headers = { [headerName]: nonce ?? "", accept: "application/json" };
    if (method === "POST") headers["content-type"] = "application/json";
    return fetch(routePath, {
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
  frameTick: 0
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
  sharedState = { ...sharedState, ...patch };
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
async function refreshState({ deep = false } = {}) {
  try {
    const body = deep ? await api("POST", { action: "refresh", deep: true }) : await api("GET");
    const data = body.state ?? null;
    const visible = (data?.distros ?? []).filter((d) => !d.hidden);
    let selected = sharedState.selectedDistro;
    if (!selected || !visible.some((d) => d.name === selected)) {
      selected = data?.settings?.lastDistro && visible.some((d) => d.name === data.settings.lastDistro) ? data.settings.lastDistro : visible.find((d) => d.isDefault)?.name ?? visible[0]?.name ?? null;
    }
    setSharedState({ loaded: true, error: null, data, selectedDistro: selected });
    return data;
  } catch (error) {
    setSharedState({ loaded: true, error: error instanceof Error ? error.message : String(error) });
    return null;
  }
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
var wsl_bridge_default = '.wslb-page { display: flex; flex-direction: column; gap: 16px; max-width: 820px; }\n.wslb-head { display: flex; flex-direction: column; gap: 6px; }\n.wslb-title { margin: 0; font-size: 16px; font-weight: 500; color: var(--dsw-alias-label-primary); }\n.wslb-desc { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }\n.wslb-section { display: flex; flex-direction: column; gap: 10px; }\n.wslb-section-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }\n.wslb-section-title { font-size: 13.5px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.wslb-card {\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n  border-radius: 12px;\n  padding: 12px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.wslb-card[data-running="true"] {\n  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 42%, var(--dsw-alias-border-l2));\n}\n.wslb-card-head { display: flex; align-items: flex-start; gap: 8px; }\n.wslb-card-head[data-expandable="true"] { cursor: pointer; }\n.wslb-card-head .wslb-row { flex: 1; min-width: 0; }\n.wslb-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; }\n.wslb-expand-btn {\n  flex: none; display: inline-flex; align-items: center; justify-content: center;\n  width: 24px; height: 24px; margin-top: -1px; padding: 0; border: none; border-radius: 6px;\n  background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer;\n  user-select: none; transition: background .12s ease, color .12s ease;\n}\n@media (hover: hover) {\n  .wslb-card-head[data-expandable="true"]:hover .wslb-expand-btn,\n  .wslb-expand-btn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n}\n.wslb-expand-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }\n.wslb-expand-caret { width: 12px; height: 12px; transition: transform .15s ease; }\n.wslb-card-body {\n  display: flex; flex-direction: column; gap: 8px;\n  padding-top: 8px; border-top: 1px solid var(--dsw-alias-border-l1);\n}\n.wslb-row-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }\n.wslb-row-right { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.wslb-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-idle-primary); }\n.wslb-dot[data-state="running"] { background: var(--dsw-alias-state-success-primary); }\n.wslb-dot[data-state="starting"], .wslb-dot[data-state="deploying"] { background: var(--dsw-alias-state-warn-primary); }\n.wslb-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }\n.wslb-distro-name { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.wslb-pill {\n  font-size: 11px; line-height: 16px; padding: 1px 8px; border-radius: 999px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  color: var(--dsw-alias-label-secondary);\n  background: var(--dsw-alias-bg-layer-2);\n}\n.wslb-pill[data-tone="ok"] {\n  color: var(--dsw-alias-state-success-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l2));\n}\n.wslb-pill[data-tone="warn"] {\n  color: var(--dsw-alias-state-warn-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2));\n}\n.wslb-pill[data-tone="err"] {\n  color: var(--dsw-alias-state-error-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2));\n}\n.wslb-meta-grid {\n  display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 6px 12px;\n  padding: 8px 10px; border-radius: 8px;\n  background: var(--dsw-alias-bg-layer-2);\n  border: 1px solid var(--dsw-alias-border-l1);\n  font-size: 12px;\n}\n.wslb-meta-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }\n.wslb-meta-k { font-size: 11px; color: var(--dsw-alias-label-tertiary); }\n.wslb-meta-v { color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; overflow-wrap: anywhere; }\n.wslb-btn {\n  font: inherit; font-size: 12.5px; line-height: 1;\n  padding: 6px 11px; border-radius: 8px; cursor: pointer;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  display: inline-flex; align-items: center; gap: 6px;\n}\n@media (hover: hover) { .wslb-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); } }\n.wslb-btn:disabled { opacity: .55; cursor: default; }\n.wslb-btn[data-primary="true"] {\n  background: var(--dsw-alias-brand-primary);\n  border-color: var(--dsw-alias-brand-primary);\n  color: var(--dsw-alias-bg-base);\n}\n.wslb-btn[data-danger="true"] {\n  color: var(--dsw-alias-state-error-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));\n}\n.wslb-logs {\n  max-height: 220px; overflow: auto; margin: 0; padding: 8px 10px; border-radius: 8px;\n  background: #0d1117; color: #c9d1d9;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px; line-height: 1.45; white-space: pre-wrap; word-break: break-word;\n}\n.wslb-swatches { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.wslb-swatch {\n  width: 22px; height: 22px; border-radius: 999px; border: 2px solid transparent; cursor: pointer; padding: 0;\n}\n.wslb-swatch[data-active="true"] {\n  border-color: var(--dsw-alias-label-primary);\n  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1) inset;\n}\n.wslb-color-input {\n  width: 26px; height: 24px; padding: 0; border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 6px; background: transparent; cursor: pointer;\n}\n.wslb-check {\n  display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--dsw-alias-label-primary); cursor: pointer;\n}\n.wslb-input {\n  font: inherit; font-size: 13px; padding: 6px 10px; border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  outline: none;\n}\n.wslb-input:focus { border-color: var(--dsw-alias-brand-primary); }\n.wslb-seg {\n  display: inline-flex; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; overflow: hidden;\n  background: var(--dsw-alias-bg-layer-2);\n}\n.wslb-seg-btn {\n  font: inherit; font-size: 12.5px; padding: 5px 12px; border: none; background: transparent;\n  color: var(--dsw-alias-label-secondary); cursor: pointer;\n}\n.wslb-seg-btn[data-active="true"] {\n  background: var(--dsw-alias-brand-primary);\n  color: var(--dsw-alias-bg-base);\n}\n.wslb-error {\n  font-size: 12.5px; color: var(--dsw-alias-state-error-primary);\n  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));\n  background: var(--dsw-alias-bg-layer-1); border-radius: 10px; padding: 10px 12px;\n}\n\n/* Directory Flow Modal */\n.wslb-backdrop {\n  position: fixed; inset: 0; z-index: 1200;\n  background: rgba(0, 0, 0, 0.48);\n  display: flex; align-items: center; justify-content: center; padding: 16px;\n}\n.wslb-modal {\n  width: min(680px, 100%); max-height: min(600px, calc(100dvh - 32px));\n  background: var(--dsw-alias-bg-layer-1);\n  border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 14px;\n  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);\n  display: flex; flex-direction: column; overflow: hidden;\n  color: var(--dsw-alias-label-primary);\n}\n.wslb-modal-head {\n  display: flex; align-items: center; justify-content: space-between; gap: 12px;\n  padding: 14px 18px; border-bottom: 1px solid var(--dsw-alias-border-l2);\n}\n.wslb-modal-title { font-size: 15px; font-weight: 600; margin: 0; }\n.wslb-modal-body {\n  padding: 14px 18px; display: flex; flex-direction: column; gap: 12px;\n  flex: 1 1 auto; min-height: 0; overflow: hidden;\n}\n.wslb-modal-foot {\n  padding: 12px 18px; border-top: 1px solid var(--dsw-alias-border-l2);\n  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;\n}\n.wslb-distro-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.wslb-distro-chip {\n  display: inline-flex; align-items: center; gap: 6px;\n  font: inherit; font-size: 12.5px; padding: 5px 10px; border-radius: 999px; cursor: pointer;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n}\n.wslb-distro-chip[data-active="true"] {\n  border-color: var(--wslb-accent, var(--dsw-alias-brand-primary));\n  background: color-mix(in srgb, var(--wslb-accent, var(--dsw-alias-brand-primary)) 15%, var(--dsw-alias-bg-layer-2));\n}\n.wslb-path-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.wslb-path-input { flex: 1 1 220px; min-width: 140px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }\n.wslb-dir-list {\n  flex: 1 1 220px; min-height: 180px; max-height: 280px; overflow: auto;\n  border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px;\n  background: var(--dsw-alias-bg-layer-2); padding: 4px;\n  display: flex; flex-direction: column; gap: 2px;\n}\n.wslb-dir-item {\n  display: flex; align-items: center; gap: 8px; width: 100%; text-align: left;\n  font: inherit; font-size: 13px; padding: 6px 10px; border-radius: 7px; border: none;\n  background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer;\n}\n@media (hover: hover) { .wslb-dir-item:hover { background: var(--dsw-alias-interactive-bg-hover); } }\n.wslb-dir-empty { padding: 24px 12px; text-align: center; font-size: 13px; color: var(--dsw-alias-label-secondary); }\n.wslb-unc {\n  font-size: 11.5px; color: var(--dsw-alias-label-secondary);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  overflow-wrap: anywhere;\n}\n.wslb-win-box {\n  padding: 28px 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 12px;\n  background: var(--dsw-alias-bg-layer-2);\n  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px;\n}\n\n/* WSL Embedded Workbench Panel */\n.wslb-wb {\n  display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0;\n  background: var(--dsw-alias-bg-base);\n}\n.wslb-wb-bar {\n  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;\n  padding: 8px 14px; border-bottom: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n}\n.wslb-wb-body {\n  flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; position: relative;\n}\n.wslb-wb-frame {\n  width: 100%; height: 100%; border: none; flex: 1 1 auto; background: var(--dsw-alias-bg-base);\n}\n.wslb-wb-empty {\n  flex: 1 1 auto; display: flex; flex-direction: column; align-items: center; justify-content: center;\n  padding: 28px; gap: 14px; text-align: center; max-width: 580px; margin: 0 auto;\n}\n.wslb-wb-drawer {\n  flex: none; border-top: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1); padding: 8px 14px;\n}\n';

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

// plugins/wsl-bridge/src/client/components/directory-flow.js
function WslDirectoryFlow({ open, busy, onPicked, onCancel, onError, nativePick, openWorkbenchFor, t }) {
  const store = useSharedState();
  const data = store.data;
  const settings = data?.settings ?? {};
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden);
  const [tab, setTab] = React.useState("wsl");
  const [loadingDistros, setLoadingDistros] = React.useState(false);
  const [distro, setDistro] = React.useState(null);
  const [pathInput, setPathInput] = React.useState("~");
  const [curPath, setCurPath] = React.useState("~");
  const [parentPath, setParentPath] = React.useState(null);
  const [homePath, setHomePath] = React.useState("~");
  const [uncPreview, setUncPreview] = React.useState("");
  const [entries, setEntries] = React.useState([]);
  const [showHidden, setShowHidden] = React.useState(false);
  const [loadingDir, setLoadingDir] = React.useState(false);
  const [dirError, setDirError] = React.useState(null);
  const [creatingFolder, setCreatingFolder] = React.useState(false);
  const [newFolderName, setNewFolderName] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [pickingNative, setPickingNative] = React.useState(false);
  const [openHostAfter, setOpenHostAfter] = React.useState(false);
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
      setCurPath(res.path);
      setPathInput(res.path);
      setParentPath(res.parent ?? null);
      setHomePath(res.home ?? "~");
      setUncPreview(res.uncPath ?? "");
      setEntries(Array.isArray(res.entries) ? res.entries : []);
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
    if (!open) return;
    let alive = true;
    setSubmitting(false);
    setPickingNative(false);
    setCreatingFolder(false);
    setNewFolderName("");
    setDirError(null);
    setLoadingDistros(true);
    setOpenHostAfter(settings.autoOpenHostOnAdd === true);
    void (async () => {
      const fresh = await refreshState();
      if (!alive) return;
      setLoadingDistros(false);
      const freshSettings = fresh?.settings ?? settings;
      const nextTab = freshSettings.defaultPickerTab === "windows" ? "windows" : freshSettings.defaultPickerTab === "wsl" ? "wsl" : freshSettings.lastPickerTab === "windows" ? "windows" : "wsl";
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
  }, [open]);
  React.useEffect(() => {
    if (!open) return;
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
      const prepared = await api("POST", {
        action: "prepare-workspace",
        distro,
        linuxPath: targetPath
      });
      if (prepared.state) setSharedState({ data: prepared.state });
      setSubmitting(false);
      onPicked(prepared.uncPath);
      if (openHostAfter && typeof openWorkbenchFor === "function") {
        openWorkbenchFor(distro, { autoStart: true });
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
        h("label", { key: "openhost", className: "wslb-check", style: { fontSize: "12px" } }, [
          h("input", {
            key: "cb",
            type: "checkbox",
            checked: openHostAfter,
            onChange: (e) => setOpenHostAfter(e.target.checked)
          }),
          h("span", { key: "lb" }, t("wslOpenHostAfter"))
        ])
      ]),
      uncPreview ? h("div", { key: "unc", className: "wslb-unc" }, t("wslUncPreview", { path: uncPreview })) : null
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
        h("div", { className: "wslb-seg", key: "seg" }, [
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
          }, t("modeWsl"))
        ])
      ]),
      tab === "windows" ? h("div", { className: "wslb-modal-body", key: "body-win" }, [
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
      ]) : h("div", { className: "wslb-modal-body", key: "body-wsl" }, wslPane),
      h("div", { className: "wslb-modal-foot", key: "foot" }, [
        h("button", {
          key: "cancel",
          type: "button",
          className: "wslb-btn",
          disabled: busy || submitting,
          onClick: () => onCancel()
        }, t("wslCancel")),
        tab === "wsl" ? h("button", {
          key: "confirm",
          type: "button",
          className: "wslb-btn",
          "data-primary": "true",
          disabled: !distro || !distroReady || busy || submitting || loadingDir || deploying,
          onClick: () => void handleAddWsl()
        }, submitting ? t("wslAdding") : t("wslAddBtn")) : null
      ])
    ])
  ]);
  return ReactDOM.createPortal(modal, document.body);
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
  const anyBusy = (data?.distros ?? []).some((d) => d.host?.status === "deploying" || d.host?.status === "starting");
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
    try {
      const res = await api("POST", { action, distro });
      if (res.state) setSharedState({ data: res.state });
      else await refreshState();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
      await refreshState();
    } finally {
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
        const probe = item.probe ?? null;
        const accent = colorForDistro(data, item.name);
        const hasDetails = probe !== null;
        const isExpanded = openDistros[item.name] === true;
        const detailsId = `wslb-details-${item.name}`;
        const logsVisible = openLogs[item.name] === true;
        const isBusy = busyDistro?.startsWith(`${item.name}:`) || host.status === "deploying" || host.status === "starting";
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
          stopped: probe?.dshReady ? t("hostStopped") : t("hostNotDeployed"),
          error: t("hostError")
        }[host.status] ?? t("hostStopped");
        const hostTone = host.status === "running" ? "ok" : host.status === "error" ? "err" : host.status === "starting" || host.status === "deploying" ? "warn" : void 0;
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
                h("span", { key: "hst", className: "wslb-pill", "data-tone": hostTone }, hostLabel)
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
                    onClick: () => window.open(host.url, "_blank", "noopener")
                  }, t("btnOpenTab")),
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
                h("span", { key: "v", className: "wslb-meta-v" }, probe.dshReady ? probe.dshVersion || t("envInstalled") : t("envMissing"))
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

// plugins/wsl-bridge/src/client/components/workbench-panel.js
function WslWorkbenchPanel({ t }) {
  const store = useSharedState();
  const data = store.data;
  const visibleDistros = (data?.distros ?? []).filter((d) => !d.hidden);
  const selectedName = store.selectedDistro ?? visibleDistros[0]?.name ?? null;
  const selected = visibleDistros.find((d) => d.name === selectedName) ?? visibleDistros[0] ?? null;
  const [showLogs, setShowLogs] = React.useState(false);
  const [actionBusy, setActionBusy] = React.useState(false);
  const [actionError, setActionError] = React.useState(null);
  React.useEffect(() => {
    void refreshState({ deep: true });
  }, []);
  const hostStatus = selected?.host?.status ?? "stopped";
  React.useEffect(() => {
    if (hostStatus !== "deploying" && hostStatus !== "starting") return;
    const id = setInterval(() => {
      void refreshState();
    }, 1200);
    return () => clearInterval(id);
  }, [hostStatus]);
  const runHostAction = async (action, targetDistro) => {
    if (!targetDistro || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await api("POST", { action, distro: targetDistro });
      if (res.state) setSharedState({ data: res.state });
      else await refreshState();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
      await refreshState();
    } finally {
      setActionBusy(false);
    }
  };
  if (!store.loaded) {
    return h("div", { className: "wslb-wb" }, [
      h("style", { key: "s" }, wsl_bridge_default),
      h("div", { className: "wslb-wb-empty", key: "l" }, t("readingHost"))
    ]);
  }
  if (visibleDistros.length === 0) {
    return h("div", { className: "wslb-wb" }, [
      h("style", { key: "s" }, wsl_bridge_default),
      h("div", { className: "wslb-wb-empty", key: "e" }, [
        h("div", { key: "m", className: "wslb-desc" }, t("wbNoDistros")),
        h("button", { key: "r", type: "button", className: "wslb-btn", onClick: () => void refreshState({ deep: true }) }, t("refresh"))
      ])
    ]);
  }
  const host = selected?.host ?? { status: "stopped", url: null, logs: [] };
  const probe = selected?.probe ?? null;
  const statusLabel = {
    running: t("hostRunning"),
    starting: t("hostStarting"),
    deploying: t("hostDeploying"),
    stopped: probe?.dshReady ? t("hostStopped") : t("hostNotDeployed"),
    error: t("hostError")
  }[host.status] ?? t("hostStopped");
  const statusTone = host.status === "running" ? "ok" : host.status === "error" ? "err" : host.status === "starting" || host.status === "deploying" ? "warn" : void 0;
  return h("div", { className: "wslb-wb" }, [
    h("style", { key: "s" }, wsl_bridge_default),
    h("div", { className: "wslb-wb-bar", key: "bar" }, [
      h("div", { className: "wslb-row-left", key: "left" }, [
        h("div", { className: "wslb-distro-bar", key: "tabs" }, visibleDistros.map((item) => {
          const accent = colorForDistro(data, item.name);
          const active = item.name === selected?.name;
          return h("button", {
            key: item.name,
            type: "button",
            className: "wslb-distro-chip",
            "data-active": String(active),
            style: { "--wslb-accent": accent },
            onClick: () => {
              setActionError(null);
              setSharedState({ selectedDistro: item.name });
            }
          }, [
            h("span", { key: "d", className: "wslb-dot", style: { background: accent } }),
            h("span", { key: "n" }, item.name),
            item.host?.status === "running" ? h("span", { key: "p", className: "wslb-dot", "data-state": "running" }) : null
          ]);
        })),
        h("span", { key: "st", className: "wslb-pill", "data-tone": statusTone }, statusLabel),
        host.url ? h("span", { key: "url", className: "wslb-unc" }, host.url) : null
      ]),
      h("div", { className: "wslb-row-right", key: "right" }, [
        host.status === "running" ? [
          h("button", {
            key: "reload",
            type: "button",
            className: "wslb-btn",
            onClick: () => setSharedState({ frameTick: store.frameTick + 1 })
          }, t("wbReloadFrame")),
          h("button", {
            key: "tab",
            type: "button",
            className: "wslb-btn",
            onClick: () => window.open(host.url, "_blank", "noopener")
          }, t("btnOpenTab")),
          h("button", {
            key: "restart",
            type: "button",
            className: "wslb-btn",
            disabled: actionBusy,
            onClick: () => void runHostAction("restart-host", selected.name)
          }, t("btnRestart")),
          h("button", {
            key: "stop",
            type: "button",
            className: "wslb-btn",
            "data-danger": "true",
            disabled: actionBusy,
            onClick: () => void runHostAction("stop-host", selected.name)
          }, t("btnStop"))
        ] : [
          h("button", {
            key: "start",
            type: "button",
            className: "wslb-btn",
            "data-primary": "true",
            disabled: actionBusy || host.status === "deploying" || host.status === "starting",
            onClick: () => void runHostAction("start-host", selected.name)
          }, probe?.dshReady ? t("btnStart") : t("wbDeployAndStart"))
        ],
        h("button", {
          key: "logs",
          type: "button",
          className: "wslb-btn",
          onClick: () => setShowLogs((v) => !v)
        }, showLogs ? t("btnHideLogs") : t("btnLogs"))
      ])
    ]),
    h("div", { className: "wslb-wb-body", key: "body" }, [
      host.status === "running" && host.url ? h("iframe", {
        key: `${selected.name}:${host.port}:${store.frameTick}`,
        className: "wslb-wb-frame",
        src: host.url,
        title: `WSL DSH Host (${selected.name})`
      }) : h("div", { className: "wslb-wb-empty", key: "setup" }, [
        h(WslIcon, { key: "ic", size: 36 }),
        h("h2", { key: "h", className: "wslb-title" }, t("wbSetupTitle", { distro: selected.name })),
        h("p", { key: "d", className: "wslb-desc" }, t("wbSetupDesc", { distro: selected.name })),
        actionError || host.lastError ? h("div", { key: "err", className: "wslb-error", style: { width: "100%", textAlign: "left" } }, actionError || host.lastError) : null,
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
        host.status === "deploying" || host.status === "starting" ? h("div", { key: "hint", className: "wslb-desc" }, host.status === "deploying" ? t("wbDeployingHint", { distro: selected.name }) : t("wbStartingHint", { distro: selected.name })) : h("button", {
          key: "go",
          type: "button",
          className: "wslb-btn",
          "data-primary": "true",
          disabled: actionBusy,
          onClick: () => void runHostAction("start-host", selected.name)
        }, probe?.dshReady ? t("btnStart") : t("wbDeployAndStart")),
        host.logs?.length > 0 ? h("pre", { key: "inline-logs", className: "wslb-logs", style: { width: "100%", textAlign: "left" } }, host.logs.join("\n")) : null
      ])
    ]),
    showLogs && host.status === "running" ? h("div", { className: "wslb-wb-drawer", key: "drawer" }, [
      h("pre", { className: "wslb-logs" }, host.logs?.length ? host.logs.join("\n") : "(no logs yet)")
    ]) : null
  ]);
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
  sectionDesc: "Run native Linux DSH Hosts inside WSL, add WSL workspaces directly, and distinguish WSL workspace icons from Windows.",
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
  hostStopped: "Host Stopped",
  hostError: "Host Error",
  hostNotDeployed: "Not Deployed",
  defaultBadge: "Default",
  btnDeploy: "Deploy Linux Host",
  btnRedeploy: "Redeploy",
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
  syncCliBridgeLabel: "Auto-install CLI Connections (@dsh-workbench/cli-bridge) into WSL Hosts so each distro uses its own CLIs",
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
  wslOpenHostAfter: "Also open in WSL Linux Host",
  wslUncPreview: "Windows path: {path}",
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
  wbDeployAndStart: "Deploy & Start Linux Host",
  wbStartingHint: "Starting Linux DSH Host inside {distro}\u2026",
  wbDeployingHint: "Deploying Linux Node / @deepseek-ai/dsh / plugins inside {distro}\u2026",
  wbReloadFrame: "Reload View",
  // Context menu
  ctxOpenEmbedded: "Open in WSL Linux Host",
  ctxOpenTab: "Open WSL Host in New Tab",
  loadFailed: "Could not reach the WSL bridge host.",
  retry: "Retry",
  readingHost: "Reading WSL state\u2026",
  unsupportedHost: "WSL connections require Windows (or a WSL Linux Guest Host)."
};

// plugins/wsl-bridge/src/client/i18n/zh.js
var ZH = {
  sectionTitle: "WSL \u8FDE\u63A5",
  sectionDesc: "\u5728 WSL \u5185\u8FD0\u884C\u539F\u751F Linux DSH Host\uFF0C\u652F\u6301\u65B0\u52A0\u5DE5\u4F5C\u533A\u76F4\u9009 WSL \u76EE\u5F55\uFF0C\u5E76\u7528\u4E0D\u540C\u56FE\u6807\u989C\u8272\u533A\u5206 WSL \u4E0E Windows \u5DE5\u4F5C\u533A\u3002",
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
  hostStopped: "Host \u672A\u542F\u52A8",
  hostError: "Host \u5F02\u5E38",
  hostNotDeployed: "\u672A\u90E8\u7F72",
  defaultBadge: "\u9ED8\u8BA4",
  btnDeploy: "\u4E00\u952E\u90E8\u7F72 Linux Host",
  btnRedeploy: "\u91CD\u65B0\u90E8\u7F72",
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
  syncCliBridgeLabel: "\u90E8\u7F72 WSL Host \u65F6\u81EA\u52A8\u5B89\u88C5\u300CCLI \u8FDE\u63A5\uFF08@dsh-workbench/cli-bridge\uFF09\u300D\uFF0C\u72EC\u7ACB\u8C03\u7528\u8BE5\u53D1\u884C\u7248\u5185\u7684 CLI",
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
  wslOpenHostAfter: "\u6DFB\u52A0\u540E\u5728 WSL Linux Host \u4E2D\u6253\u5F00",
  wslUncPreview: "Windows \u6620\u5C04\u8DEF\u5F84\uFF1A{path}",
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
  wbDeployAndStart: "\u90E8\u7F72\u5E76\u542F\u52A8 Linux Host",
  wbStartingHint: "\u6B63\u5728 {distro} \u5185\u542F\u52A8 Linux DSH Host\u2026",
  wbDeployingHint: "\u6B63\u5728 {distro} \u5185\u81EA\u52A8\u90E8\u7F72 Node / @deepseek-ai/dsh / \u63D2\u4EF6\u2026",
  wbReloadFrame: "\u5237\u65B0\u89C6\u56FE",
  // Context menu
  ctxOpenEmbedded: "\u5728 WSL Linux Host \u4E2D\u6253\u5F00",
  ctxOpenTab: "\u5728\u65B0\u6807\u7B7E\u9875\u6253\u5F00 WSL Host",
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
    void refreshState();
    context.effect(() => installWorkspaceIconStyler(context), "dsh-workbench-wsl-bridge: icon styler");
    const openWorkbenchFor = (distro, { autoStart = false, linuxPath = null } = {}) => {
      setSharedState({ selectedDistro: distro });
      try {
        context.layout?.selectPanel?.(PANEL_ID);
      } catch {
      }
      if (autoStart) {
        void (async () => {
          try {
            const res = await api("POST", { action: "start-host", distro });
            if (res.state) setSharedState({ data: res.state });
            if (typeof linuxPath === "string" && linuxPath !== "") {
              await api("POST", { action: "sync-workspace", distro, linuxPath }).catch(() => {
              });
            }
          } catch {
            await refreshState();
          }
        })();
      } else if (typeof linuxPath === "string" && linuxPath !== "") {
        void api("POST", { action: "sync-workspace", distro, linuxPath }).catch(() => {
        });
      }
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
    const desktopPicker = globalThis.__DSH_DIRECTORY_PICKER__;
    const nativePick = desktopPicker !== void 0 && typeof desktopPicker.pick === "function" ? () => desktopPicker.pick() : () => context.uiWorkspace.pickDirectory();
    const DirectoryFlow = withTranslate(context, WslDirectoryFlow, { nativePick, openWorkbenchFor });
    context.slots.inject(
      "conversation.hero.workspace.directoryFlow",
      () => context.slots.inject(
        "sidebar.workspaces.directoryFlow",
        () => context.slots.inject("workspace.picker.directoryFlow", function* () {
          yield context.slots.register({ name: "conversation.hero.workspace.directoryFlow", priority: -100 }, DirectoryFlow);
          yield context.slots.register({ name: "sidebar.workspaces.directoryFlow", priority: -100 }, DirectoryFlow);
          yield context.slots.register({ name: "workspace.picker.directoryFlow", priority: -100 }, DirectoryFlow);
        })
      )
    );
    const Workbench = withTranslate(context, WslWorkbenchPanel, {});
    context.slots.inject("main", () => context.slots.register({
      name: "main",
      key: PANEL_ID
    }, Workbench));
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
            run: () => {
              void (async () => {
                try {
                  const res = await api("POST", { action: "start-host", distro });
                  if (res.state) setSharedState({ data: res.state });
                  if (res.host?.url) {
                    await api("POST", { action: "sync-workspace", distro, linuxPath }).catch(() => {
                    });
                    window.open(res.host.url, "_blank", "noopener");
                  }
                } catch {
                  openWorkbenchFor(distro, { autoStart: false, linuxPath });
                }
              })();
            }
          }
        ];
      }
    }), "dsh-workbench-wsl-bridge: workspace context menu");
  }
};
    return module.exports.default ?? module.exports;
  },
});
