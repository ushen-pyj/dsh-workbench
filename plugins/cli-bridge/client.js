// Auto-generated from plugins/cli-bridge/src/client/ — run `pnpm build` after editing src/.
window.__ModuleLoader__.load({
  id: "@dsh-workbench/cli-bridge",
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

// plugins/cli-bridge/src/client/index.js
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);

// plugins/cli-bridge/src/client/features/xterm-env-guard.js
if (typeof globalThis !== "undefined") {
  if (typeof globalThis.navigator === "undefined") {
    try {
      globalThis.navigator = { userAgent: "", platform: "", language: "en" };
    } catch {
    }
  } else {
    if (typeof globalThis.navigator.userAgent !== "string") {
      try {
        globalThis.navigator.userAgent = "";
      } catch {
      }
    }
    if (typeof globalThis.navigator.platform !== "string") {
      try {
        globalThis.navigator.platform = "";
      } catch {
      }
    }
    if (typeof globalThis.navigator.language !== "string") {
      try {
        globalThis.navigator.language = "en";
      } catch {
      }
    }
  }
  if (typeof globalThis.queueMicrotask !== "function") {
    try {
      globalThis.queueMicrotask = (fn2) => {
        Promise.resolve().then(fn2);
      };
    } catch {
    }
  }
}

// node_modules/.pnpm/@xterm+xterm@6.0.0/node_modules/@xterm/xterm/css/xterm.css
var xterm_default = `/**
 * Copyright (c) 2014 The xterm.js authors. All rights reserved.
 * Copyright (c) 2012-2013, Christopher Jeffrey (MIT License)
 * https://github.com/chjj/term.js
 * @license MIT
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 *
 * Originally forked from (with the author's permission):
 *   Fabrice Bellard's javascript vt100 for jslinux:
 *   http://bellard.org/jslinux/
 *   Copyright (c) 2011 Fabrice Bellard
 *   The original design remains. The terminal itself
 *   has been extended to include xterm CSI codes, among
 *   other features.
 */

/**
 *  Default styles for xterm.js
 */

.xterm {
    cursor: text;
    position: relative;
    user-select: none;
    -ms-user-select: none;
    -webkit-user-select: none;
}

.xterm.focus,
.xterm:focus {
    outline: none;
}

.xterm .xterm-helpers {
    position: absolute;
    top: 0;
    /**
     * The z-index of the helpers must be higher than the canvases in order for
     * IMEs to appear on top.
     */
    z-index: 5;
}

.xterm .xterm-helper-textarea {
    padding: 0;
    border: 0;
    margin: 0;
    /* Move textarea out of the screen to the far left, so that the cursor is not visible */
    position: absolute;
    opacity: 0;
    left: -9999em;
    top: 0;
    width: 0;
    height: 0;
    z-index: -5;
    /** Prevent wrapping so the IME appears against the textarea at the correct position */
    white-space: nowrap;
    overflow: hidden;
    resize: none;
}

.xterm .composition-view {
    /* TODO: Composition position got messed up somewhere */
    background: #000;
    color: #FFF;
    display: none;
    position: absolute;
    white-space: nowrap;
    z-index: 1;
}

.xterm .composition-view.active {
    display: block;
}

.xterm .xterm-viewport {
    /* On OS X this is required in order for the scroll bar to appear fully opaque */
    background-color: #000;
    overflow-y: scroll;
    cursor: default;
    position: absolute;
    right: 0;
    left: 0;
    top: 0;
    bottom: 0;
}

.xterm .xterm-screen {
    position: relative;
}

.xterm .xterm-screen canvas {
    position: absolute;
    left: 0;
    top: 0;
}

.xterm-char-measure-element {
    display: inline-block;
    visibility: hidden;
    position: absolute;
    top: 0;
    left: -9999em;
    line-height: normal;
}

.xterm.enable-mouse-events {
    /* When mouse events are enabled (eg. tmux), revert to the standard pointer cursor */
    cursor: default;
}

.xterm.xterm-cursor-pointer,
.xterm .xterm-cursor-pointer {
    cursor: pointer;
}

.xterm.column-select.focus {
    /* Column selection mode */
    cursor: crosshair;
}

.xterm .xterm-accessibility:not(.debug),
.xterm .xterm-message {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    right: 0;
    z-index: 10;
    color: transparent;
    pointer-events: none;
}

.xterm .xterm-accessibility-tree:not(.debug) *::selection {
  color: transparent;
}

.xterm .xterm-accessibility-tree {
  font-family: monospace;
  user-select: text;
  white-space: pre;
}

.xterm .xterm-accessibility-tree > div {
  transform-origin: left;
  width: fit-content;
}

.xterm .live-region {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    overflow: hidden;
}

.xterm-dim {
    /* Dim should not apply to background, so the opacity of the foreground color is applied
     * explicitly in the generated class and reset to 1 here */
    opacity: 1 !important;
}

.xterm-underline-1 { text-decoration: underline; }
.xterm-underline-2 { text-decoration: double underline; }
.xterm-underline-3 { text-decoration: wavy underline; }
.xterm-underline-4 { text-decoration: dotted underline; }
.xterm-underline-5 { text-decoration: dashed underline; }

.xterm-overline {
    text-decoration: overline;
}

.xterm-overline.xterm-underline-1 { text-decoration: overline underline; }
.xterm-overline.xterm-underline-2 { text-decoration: overline double underline; }
.xterm-overline.xterm-underline-3 { text-decoration: overline wavy underline; }
.xterm-overline.xterm-underline-4 { text-decoration: overline dotted underline; }
.xterm-overline.xterm-underline-5 { text-decoration: overline dashed underline; }

.xterm-strikethrough {
    text-decoration: line-through;
}

.xterm-screen .xterm-decoration-container .xterm-decoration {
	z-index: 6;
	position: absolute;
}

.xterm-screen .xterm-decoration-container .xterm-decoration.xterm-decoration-top-layer {
	z-index: 7;
}

.xterm-decoration-overview-ruler {
    z-index: 8;
    position: absolute;
    top: 0;
    right: 0;
    pointer-events: none;
}

.xterm-decoration-top {
    z-index: 2;
    position: relative;
}



/* Derived from vs/base/browser/ui/scrollbar/media/scrollbar.css */

/* xterm.js customization: Override xterm's cursor style */
.xterm .xterm-scrollable-element > .scrollbar {
    cursor: default;
}

/* Arrows */
.xterm .xterm-scrollable-element > .scrollbar > .scra {
	cursor: pointer;
	font-size: 11px !important;
}

.xterm .xterm-scrollable-element > .visible {
	opacity: 1;

	/* Background rule added for IE9 - to allow clicks on dom node */
	background:rgba(0,0,0,0);

	transition: opacity 100ms linear;
	/* In front of peek view */
	z-index: 11;
}
.xterm .xterm-scrollable-element > .invisible {
	opacity: 0;
	pointer-events: none;
}
.xterm .xterm-scrollable-element > .invisible.fade {
	transition: opacity 800ms linear;
}

/* Scrollable Content Inset Shadow */
.xterm .xterm-scrollable-element > .shadow {
	position: absolute;
	display: none;
}
.xterm .xterm-scrollable-element > .shadow.top {
	display: block;
	top: 0;
	left: 3px;
	height: 3px;
	width: 100%;
	box-shadow: var(--vscode-scrollbar-shadow, #000) 0 6px 6px -6px inset;
}
.xterm .xterm-scrollable-element > .shadow.left {
	display: block;
	top: 3px;
	left: 0;
	height: 100%;
	width: 3px;
	box-shadow: var(--vscode-scrollbar-shadow, #000) 6px 0 6px -6px inset;
}
.xterm .xterm-scrollable-element > .shadow.top-left-corner {
	display: block;
	top: 0;
	left: 0;
	height: 3px;
	width: 3px;
}
.xterm .xterm-scrollable-element > .shadow.top.left {
	box-shadow: var(--vscode-scrollbar-shadow, #000) 6px 0 6px -6px inset;
}
`;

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
  function resolveEndpointUrl() {
    if (typeof routePath === "string" && routePath.startsWith("/") && typeof document !== "undefined" && typeof document?.baseURI === "string" && document.baseURI !== "") {
      try {
        return new URL(routePath.replace(/^\/+/, ""), document.baseURI).href;
      } catch {
      }
    }
    return routePath;
  }
  async function send2(method, payload, nonce) {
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
  async function request2(method, payload) {
    let response = await send2(method, payload, requestNonce);
    if (response.status === 403 && method === "POST") {
      const probe = await send2("GET", void 0, requestNonce);
      const probeBody = await probe.json().catch(() => null);
      if (typeof probeBody?.nonce === "string") {
        requestNonce = probeBody.nonce;
        response = await send2(method, payload, requestNonce);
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
  return { bootInfo: bootInfo2, send: send2, request: request2 };
}

// plugins/cli-bridge/src/client/api.js
var ROUTE_PATH = "/plugin/dsh-workbench/cli-bridge";
var stateSyncHooks = /* @__PURE__ */ new Set();
function registerStateSync(hook) {
  stateSyncHooks.add(hook);
  return () => {
    stateSyncHooks.delete(hook);
  };
}
var transport = createNonceTransport({
  routePath: ROUTE_PATH,
  headerName: "x-dsh-workbench-cli-bridge",
  bootGlobal: "__DSH_WORKBENCH_CLI_BRIDGE__",
  strictOk: true,
  onBody: (body) => {
    if (body.state !== void 0 && body.state !== null) {
      for (const hook of stateSyncHooks) {
        try {
          hook(body.state);
        } catch {
        }
      }
    }
  }
});
var bootInfo = transport.bootInfo;
var send = transport.send;
var request = transport.request;
var envFilterEnabled = (() => {
  try {
    if (globalThis.localStorage?.getItem("dsh-workbench-cli-env-filter") === "0") return false;
  } catch {
  }
  const injected = globalThis.__DSH_WORKBENCH_CLI_BRIDGE__;
  return injected === null || typeof injected !== "object" || injected.envFilter !== false;
})();
var bridgeStateLoadPromise = null;
function triggerBridgeStateLoad(alreadyLoaded) {
  if (alreadyLoaded || bridgeStateLoadPromise !== null) return;
  bridgeStateLoadPromise = request("GET").catch(() => null).finally(() => {
    bridgeStateLoadPromise = null;
  });
}

// plugins/cli-bridge/src/client/stores/fast-mode.js
function isCodexFastRoute(route) {
  if (typeof route !== "string" || route === "") return false;
  return route === "dsh-workbench-codex" || route.startsWith("dsh-workbench-wsl-") && route.endsWith("-codex");
}
function formatFastModeDesc(rawDesc, t) {
  if (typeof rawDesc === "string" && rawDesc.trim() !== "") {
    const text = rawDesc.trim();
    const rateMatch = /(\d+(?:\.\d+)?)x\s*speed/i.exec(text);
    const moreUsage = /increased\s+usage|more\s+usage|higher\s+usage/i.test(text);
    if (rateMatch !== null) {
      return moreUsage ? t("fastModeSpeedUsage", { rate: rateMatch[1] }) : t("fastModeSpeed", { rate: rateMatch[1] });
    }
    return text;
  }
  return t("fastModeDesc");
}
var fastModeListeners = /* @__PURE__ */ new Set();
var fastModeSnapshot = (() => {
  const byRoute = {};
  const injected = globalThis.__DSH_WORKBENCH_CLI_BRIDGE__;
  if (injected !== null && typeof injected === "object" && injected.fastMode !== null && typeof injected.fastMode === "object") {
    for (const [route, enabled] of Object.entries(injected.fastMode)) {
      if (typeof enabled === "boolean") {
        byRoute[route] = { enabled, supported: true, models: {} };
      }
    }
  }
  return { byRoute, pending: {}, loaded: false };
})();
function notifyFastMode() {
  for (const listener of fastModeListeners) {
    try {
      listener();
    } catch {
    }
  }
}
function subscribeFastMode(listener) {
  fastModeListeners.add(listener);
  return () => {
    fastModeListeners.delete(listener);
  };
}
function getFastModeSnapshot() {
  return fastModeSnapshot;
}
function syncFastModeFromState(hostState) {
  if (hostState === null || typeof hostState !== "object") return;
  const nextByRoute = { ...fastModeSnapshot.byRoute };
  const ingestList = (list) => {
    if (!Array.isArray(list)) return;
    for (const provider of list) {
      if (provider === null || typeof provider !== "object" || typeof provider.route !== "string") continue;
      if (provider.supportsFastMode !== true) continue;
      const models = {};
      const sourceModels = Array.isArray(provider.availableModels) ? provider.availableModels : [];
      for (const model of sourceModels) {
        if (model !== null && typeof model === "object" && typeof model.id === "string" && model.fastTier !== void 0) {
          models[model.id] = model.fastTier;
        }
      }
      nextByRoute[provider.route] = {
        enabled: provider.fastMode === true,
        supported: true,
        models
      };
    }
  };
  ingestList(hostState.providers);
  if (hostState.wslProviders !== null && typeof hostState.wslProviders === "object") {
    for (const list of Object.values(hostState.wslProviders)) ingestList(list);
  }
  fastModeSnapshot = { ...fastModeSnapshot, byRoute: nextByRoute, loaded: true };
  notifyFastMode();
}
registerStateSync(syncFastModeFromState);
async function setFastModeForRoute(route, nextEnabled, distro = null) {
  if (typeof route !== "string" || route === "") return { ok: false, error: "missing route" };
  const prevEntry = fastModeSnapshot.byRoute[route] ?? { enabled: false, supported: true, models: {} };
  fastModeSnapshot = {
    ...fastModeSnapshot,
    byRoute: { ...fastModeSnapshot.byRoute, [route]: { ...prevEntry, enabled: nextEnabled } },
    pending: { ...fastModeSnapshot.pending, [route]: true }
  };
  notifyFastMode();
  try {
    const payload = distro !== null && distro !== void 0 ? { action: "set-fast-mode", route, enabled: nextEnabled, distro } : { action: "set-fast-mode", route, enabled: nextEnabled };
    const body = await request("POST", payload);
    const nextPending = { ...fastModeSnapshot.pending };
    delete nextPending[route];
    fastModeSnapshot = { ...fastModeSnapshot, pending: nextPending };
    notifyFastMode();
    return { ok: true, body };
  } catch (error) {
    const nextPending = { ...fastModeSnapshot.pending };
    delete nextPending[route];
    fastModeSnapshot = {
      ...fastModeSnapshot,
      byRoute: { ...fastModeSnapshot.byRoute, [route]: prevEntry },
      pending: nextPending
    };
    notifyFastMode();
    return { ok: false, error: error instanceof Error ? error.message : String(error), forbidden: error?.code === "forbidden" };
  }
}
function useFastModeStore() {
  return React.useSyncExternalStore(subscribeFastMode, getFastModeSnapshot, getFastModeSnapshot);
}
function ensureFastModeLoaded() {
  triggerBridgeStateLoad(fastModeSnapshot.loaded);
}

// plugins/cli-bridge/src/client/components/codex-fast.js
function BoltIcon({ active, size = 14 }) {
  return h("svg", {
    className: "clib-bolt",
    "data-active": active ? "true" : "false",
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    "aria-hidden": true,
    focusable: "false"
  }, h("path", {
    d: "M9.2 1.4 3.4 8.8h4.1l-.7 5.8 5.8-7.4H8.5l.7-5.8Z",
    fill: active ? "currentColor" : "none",
    stroke: "currentColor",
    strokeWidth: 1.35,
    strokeLinejoin: "round",
    strokeLinecap: "round"
  }));
}
function FastModeSwitch({ checked, disabled, label, onToggle }) {
  return h("button", {
    type: "button",
    role: "switch",
    className: "clib-switch",
    "aria-checked": checked ? "true" : "false",
    "aria-label": label,
    disabled,
    onClick: () => {
      if (!disabled) onToggle(!checked);
    }
  }, h("span", { className: "clib-switch-thumb", "aria-hidden": true }));
}
function useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection) {
  const dirVersion = React.useSyncExternalStore(
    subscribeModelDir ?? (() => () => {
    }),
    () => typeof getDirectory === "function" && typeof sessionId === "string" && sessionId !== "" ? getDirectory(sessionId)?.store ?? null : null,
    () => null
  );
  const store = dirVersion;
  const subscribe = React.useCallback((listener) => {
    if (store === null || typeof store.subscribe !== "function") return () => {
    };
    return store.subscribe(listener);
  }, [store]);
  const getSnapshot = React.useCallback(() => {
    if (store === null || typeof store.getSnapshot !== "function") return null;
    return store.getSnapshot();
  }, [store]);
  const dirState = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  let projected;
  try {
    projected = typeof useProjection === "function" ? useProjection("modelSelection") : void 0;
  } catch {
    projected = void 0;
  }
  return dirState?.current ?? projected?.next ?? null;
}
function resolveFastInfo(selection, fastState, t) {
  if (selection === null || selection === void 0) return null;
  const route = typeof selection.provider === "string" ? selection.provider : "";
  if (route === "") return null;
  const entry = fastState.byRoute[route];
  const supported = entry?.supported === true || isCodexFastRoute(route);
  if (!supported) return null;
  const modelId = typeof selection.model === "string" ? selection.model : "";
  const tier = entry?.models?.[modelId];
  if (tier === null) return null;
  const fallbackTier = tier ?? Object.values(entry?.models ?? {}).find((v2) => v2 !== null && typeof v2 === "object") ?? null;
  const enabled = entry?.enabled === true;
  const pending = fastState.pending[route] === true;
  const desc = formatFastModeDesc(fallbackTier?.description ?? null, t);
  return { route, enabled, pending, desc };
}
function CodexFastComposerButton({ sessionId, subscribeModelDir, getDirectory, useProjection, useSession, useSessions, t }) {
  const fastState = useFastModeStore();
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection);
  let isSubagent = false;
  try {
    if (typeof useSession === "function" && useSession((s15) => s15?.subagent !== null)) isSubagent = true;
    if (typeof useSessions === "function" && useSessions((s15) => s15?.byId?.[sessionId]?.origin === "subagent")) isSubagent = true;
  } catch {
  }
  const info = isSubagent ? null : resolveFastInfo(selection, fastState, t);
  React.useEffect(() => {
    if (info !== null) ensureFastModeLoaded();
  }, [info !== null]);
  if (info === null) return null;
  const tip = t(info.enabled ? "fastModeOnTip" : "fastModeOffTip", { desc: info.desc });
  return h("button", {
    type: "button",
    className: "clib-fast-chip",
    "data-active": info.enabled ? "true" : "false",
    "aria-pressed": info.enabled ? "true" : "false",
    "aria-label": tip,
    title: tip,
    disabled: info.pending,
    onMouseDown: (event) => {
      event.preventDefault();
    },
    onClick: () => {
      void setFastModeForRoute(info.route, !info.enabled);
    }
  }, [
    h(BoltIcon, { key: "icon", active: info.enabled, size: 13 }),
    h("span", { key: "label" }, t("fastModeShort"))
  ]);
}
function CodexFastMenuOption({ sessionId, subscribeModelDir, getDirectory, useProjection, useSession, useSessions, locked, reportFailure, t }) {
  const fastState = useFastModeStore();
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection);
  let isSubagent = false;
  try {
    if (typeof useSession === "function" && useSession((s15) => s15?.subagent !== null)) isSubagent = true;
    if (typeof useSessions === "function" && useSessions((s15) => s15?.byId?.[sessionId]?.origin === "subagent")) isSubagent = true;
  } catch {
  }
  const info = isSubagent ? null : resolveFastInfo(selection, fastState, t);
  React.useEffect(() => {
    if (info !== null) ensureFastModeLoaded();
  }, [info !== null]);
  if (info === null) return null;
  const disabled = locked === true || info.pending;
  const onToggle = (next) => {
    void setFastModeForRoute(info.route, next).then((res) => {
      if (!res.ok && typeof reportFailure === "function") {
        reportFailure(t("fastModeFailed", { error: res.error || t("saveFailed") }));
      }
    });
  };
  return h("div", { className: "clib-fast-menu-row" }, [
    h("div", { className: "clib-fast-menu-copy", key: "copy" }, [
      h(BoltIcon, { key: "icon", active: info.enabled, size: 14 }),
      h("div", { className: "clib-fast-menu-text", key: "text" }, [
        h("span", { className: "clib-fast-menu-label", key: "l" }, t("fastModeLabel")),
        h("span", { className: "clib-fast-menu-desc", key: "d" }, info.desc)
      ])
    ]),
    h(FastModeSwitch, {
      key: "switch",
      checked: info.enabled,
      disabled,
      label: t("fastModeLabel"),
      onToggle
    })
  ]);
}

// plugins/cli-bridge/src/client/stores/quota.js
var quotaListeners = /* @__PURE__ */ new Set();
var quotaSnapshot = { byRoute: {}, refreshing: {}, loaded: false };
function notifyQuota() {
  for (const listener of quotaListeners) {
    try {
      listener();
    } catch {
    }
  }
}
function subscribeQuota(listener) {
  quotaListeners.add(listener);
  return () => {
    quotaListeners.delete(listener);
  };
}
function getQuotaSnapshot() {
  return quotaSnapshot;
}
function syncQuotaFromState(hostState) {
  if (hostState === null || typeof hostState !== "object") return;
  const nextByRoute = { ...quotaSnapshot.byRoute };
  const ingestList = (list) => {
    if (!Array.isArray(list)) return;
    for (const provider of list) {
      if (provider === null || typeof provider !== "object" || typeof provider.route !== "string") continue;
      const prev = nextByRoute[provider.route];
      const nextRows = Array.isArray(provider.quota) ? provider.quota : Array.isArray(prev?.quota) ? prev.quota : [];
      const supportsQuota = provider.supportsQuota === true || nextRows.length > 0 || provider.id === "codex" || provider.id === "antigravity" || provider.id === "grok";
      nextByRoute[provider.route] = {
        id: provider.id,
        name: provider.name,
        distro: provider.distro ?? null,
        probed: provider.probed !== false,
        supportsQuota,
        quota: nextRows,
        quotaUpdatedAt: typeof provider.quotaUpdatedAt === "number" ? provider.quotaUpdatedAt : nextRows.length > 0 ? prev?.quotaUpdatedAt ?? Date.now() : prev?.quotaUpdatedAt ?? null
      };
    }
  };
  ingestList(hostState.providers);
  if (hostState.wslProviders !== null && typeof hostState.wslProviders === "object") {
    for (const list of Object.values(hostState.wslProviders)) ingestList(list);
  }
  quotaSnapshot = { ...quotaSnapshot, byRoute: nextByRoute, loaded: true };
  notifyQuota();
}
var quotaRefreshPromises = /* @__PURE__ */ new Map();
function refreshQuotaForRoute(route, { force = false } = {}) {
  if (typeof route !== "string" || route === "") return Promise.resolve(null);
  const existing = quotaRefreshPromises.get(route);
  if (existing !== void 0) return existing;
  const entry = quotaSnapshot.byRoute[route];
  const payload = {
    action: "quota",
    route,
    force: force === true,
    ...typeof entry?.distro === "string" && entry.distro !== "" ? { distro: entry.distro } : {}
  };
  quotaSnapshot = {
    ...quotaSnapshot,
    refreshing: { ...quotaSnapshot.refreshing, [route]: true }
  };
  notifyQuota();
  const op = request("POST", payload).catch(() => null).finally(() => {
    quotaRefreshPromises.delete(route);
    if (route in quotaSnapshot.refreshing) {
      const nextRefreshing = { ...quotaSnapshot.refreshing };
      delete nextRefreshing[route];
      quotaSnapshot = { ...quotaSnapshot, refreshing: nextRefreshing };
      notifyQuota();
    }
  });
  quotaRefreshPromises.set(route, op);
  return op;
}
function useQuotaStore() {
  return React.useSyncExternalStore(subscribeQuota, getQuotaSnapshot, getQuotaSnapshot);
}
registerStateSync(syncQuotaFromState);
function ensureBridgeStateLoaded() {
  triggerBridgeStateLoad(getFastModeSnapshot().loaded && quotaSnapshot.loaded);
}

// plugins/cli-bridge/src/client/components/composer-quota.js
var QUOTA_SCOPES = {
  "Gemini Models": "scopeGemini",
  "Claude and GPT models": "scopeClaude"
};
function scopeLabel(scope, t) {
  const key = QUOTA_SCOPES[scope];
  if (key !== void 0) return t(key);
  if (/gemini/i.test(scope)) return t("scopeGemini");
  if (/claude/i.test(scope)) return t("scopeClaude");
  return scope;
}
function quotaKind(label) {
  if (/five|5[\s-]*hour/i.test(label)) return "fiveHour";
  if (/daily|24[\s-]*hour|\b1[\s-]*day\b/i.test(label)) return "daily";
  if (/week|7[\s-]*day/i.test(label)) return "weekly";
  if (/month|(?:28|29|30|31)[\s-]*day/i.test(label)) return "monthly";
  return "generic";
}
var QUOTA_KIND_ORDER = { fiveHour: 1, daily: 2, weekly: 3, monthly: 4, generic: 5 };
function sortQuotaRows(rows) {
  return [...rows].sort((a, b2) => {
    const oa2 = QUOTA_KIND_ORDER[quotaKind(a.label)] ?? 9;
    const ob = QUOTA_KIND_ORDER[quotaKind(b2.label)] ?? 9;
    return oa2 - ob;
  });
}
function quotaLabel(row, t) {
  if (typeof row.label !== "string" || row.label.trim() === "") return t("limitGeneric");
  const kind = quotaKind(row.label);
  if (kind === "fiveHour") return t("limitFiveHour");
  if (kind === "daily") return t("limitDaily");
  if (kind === "weekly") return t("limitWeekly");
  if (kind === "monthly") return t("limitMonthly");
  return row.label;
}
function quotaShortTag(row, t) {
  const kind = quotaKind(row.label ?? "");
  if (kind === "fiveHour") return t("quotaShortFiveHour");
  if (kind === "daily") return t("quotaShortDaily");
  if (kind === "weekly") return t("quotaShortWeekly");
  if (kind === "monthly") return t("quotaShortMonthly");
  const raw = typeof row.label === "string" ? row.label.trim() : "";
  const hourMatch = /^(\d+)[\s-]*hour/i.exec(raw);
  if (hourMatch !== null) return `${hourMatch[1]}h`;
  const dayMatch = /^(\d+)[\s-]*day/i.exec(raw);
  if (dayMatch !== null) return `${dayMatch[1]}d`;
  return t("quotaShortGeneric");
}
function quotaTone(percent) {
  if (percent <= 10) return "error";
  if (percent <= 25) return "warn";
  return "ok";
}
function quotaStrokeColor(percent) {
  const tone = quotaTone(percent);
  if (tone === "error") return "var(--dsw-alias-state-error-primary)";
  if (tone === "warn") return "var(--dsw-alias-state-warn-primary)";
  return "var(--dsw-alias-state-success-primary)";
}
function selectQuotaScopeForModel(quota, modelId) {
  if (!Array.isArray(quota) || quota.length === 0) {
    return { scope: null, rows: [], multiScope: false };
  }
  const groups = quotaGroups(quota);
  if (groups.length === 0) return { scope: null, rows: [], multiScope: false };
  if (groups.length === 1) {
    return { scope: groups[0].scope, rows: sortQuotaRows(groups[0].rows), multiScope: false };
  }
  const id = String(modelId ?? "").trim().toLowerCase();
  let matched = null;
  if (id !== "") {
    matched = groups.find((g) => {
      const s15 = String(g.scope ?? "").trim().toLowerCase();
      return s15 !== "" && (s15 === id || id.includes(s15) || s15.includes(id));
    }) ?? null;
    if (matched === null && /gemini|orchestrator/i.test(id)) {
      matched = groups.find((g) => /gemini/i.test(String(g.scope ?? ""))) ?? null;
    }
    if (matched === null && /claude/i.test(id)) {
      matched = groups.find((g) => /claude/i.test(String(g.scope ?? ""))) ?? null;
    }
    if (matched === null && /(?:^|[-_\s])gpt(?:[-_\s\d]|$)|openai/i.test(id)) {
      matched = groups.find((g) => /\bgpt\b/i.test(String(g.scope ?? ""))) ?? null;
    }
  }
  if (matched === null) {
    matched = groups.find((g) => String(g.scope ?? "").trim().toLowerCase() === "codex") ?? groups[0];
  }
  return { scope: matched.scope, rows: sortQuotaRows(matched.rows), multiScope: true };
}
function formatResetClock(resetAtIso, now, t) {
  if (typeof resetAtIso !== "string" || resetAtIso === "") return null;
  const ts2 = Date.parse(resetAtIso);
  if (!Number.isFinite(ts2)) return null;
  const date = new Date(ts2);
  const nowDate = new Date(now);
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const hm = `${hh}:${mm}`;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = Math.round((startOfDay(date) - startOfDay(nowDate)) / 864e5);
  if (dayDiff === 0) return t("quotaToday", { time: hm });
  if (dayDiff === 1) return t("quotaTomorrow", { time: hm });
  try {
    const isZh = t("quotaShortWeekly") === "\u5468";
    const opts = date.getFullYear() === nowDate.getFullYear() ? { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false } : { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false };
    return new Intl.DateTimeFormat(isZh ? "zh-CN" : "en-US", opts).format(date);
  } catch {
    return `${date.getMonth() + 1}/${date.getDate()} ${hm}`;
  }
}
function formatRemaining(milliseconds, t) {
  const totalMinutes = Math.max(0, Math.round(milliseconds / 6e4));
  if (totalMinutes < 1) return t("lessThanMinute");
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor(totalMinutes % 1440 / 60);
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days > 0) parts.push(t("unitDay", { n: days }));
  if (hours > 0) parts.push(t("unitHour", { n: hours }));
  if (days === 0 && minutes > 0) parts.push(t("unitMinute", { n: minutes }));
  return parts.join(t("unitSeparator"));
}
function quotaDetail(row, t, now) {
  if (row.resetAt === null) return t("quotaUnlimited");
  const resetAt = Date.parse(row.resetAt);
  if (!Number.isFinite(resetAt)) return t("quotaUnknown");
  if (resetAt <= now - 6e4) return t("quotaResetSoon");
  const time = formatRemaining(resetAt - now, t);
  if (row.percent >= 100) return t("quotaUnusedReset", { time });
  if (row.percent <= 0) return t("quotaExhausted", { time });
  const kind = quotaKind(row.label);
  const key = kind === "fiveHour" ? "usedFiveHour" : kind === "daily" ? "usedDaily" : kind === "weekly" ? "usedWeekly" : kind === "monthly" ? "usedMonthly" : "usedGeneric";
  return t(key, { time });
}
function modelName(model) {
  return typeof model.name === "string" && model.name !== "" ? model.name : model.id;
}
function QuotaRing({ percent }) {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const filled = Math.max(0, Math.min(100, percent)) / 100 * circumference;
  const tone = quotaStrokeColor(percent);
  return h("svg", { className: "clib-ring", width: 36, height: 36, viewBox: "0 0 36 36", "aria-hidden": true }, [
    h("circle", {
      key: "track",
      cx: 18,
      cy: 18,
      r: radius,
      fill: "none",
      stroke: "var(--dsw-alias-border-l2)",
      strokeWidth: 3.5
    }),
    h("circle", {
      key: "value",
      cx: 18,
      cy: 18,
      r: radius,
      fill: "none",
      stroke: tone,
      strokeWidth: 3.5,
      strokeLinecap: "round",
      strokeDasharray: `${filled} ${circumference}`,
      transform: "rotate(-90 18 18)"
    })
  ]);
}
function MiniQuotaRing({ percent, size = 16 }) {
  const center = size / 2;
  const strokeWidth = 2.1;
  const radius = center - strokeWidth / 2 - 0.5;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const filled = clamped / 100 * circumference;
  const tone = quotaStrokeColor(clamped);
  return h("svg", {
    className: "clib-quota-mini-ring",
    width: size,
    height: size,
    viewBox: `0 0 ${size} ${size}`,
    "aria-hidden": true,
    focusable: "false"
  }, [
    h("circle", {
      key: "track",
      cx: center,
      cy: center,
      r: radius,
      fill: "none",
      stroke: "var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.3))",
      strokeWidth
    }),
    clamped > 0 ? h("circle", {
      key: "value",
      className: "clib-quota-mini-arc",
      cx: center,
      cy: center,
      r: radius,
      fill: "none",
      stroke: tone,
      strokeWidth,
      strokeLinecap: "round",
      strokeDasharray: `${filled} ${circumference}`,
      transform: `rotate(-90 ${center} ${center})`
    }) : null
  ]);
}
function QuotaTooltipPortal({ anchorRect, row, scope, multiScope, refreshing, now, t }) {
  const tipRef = React.useRef(null);
  const [pos, setPos] = React.useState(null);
  React.useLayoutEffect(() => {
    if (anchorRect === null || tipRef.current === null) return;
    const tipRect = tipRef.current.getBoundingClientRect();
    const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
    const vh = typeof window !== "undefined" ? window.innerHeight : 768;
    const pad = 10;
    const gap = 8;
    const idealLeft = anchorRect.left + anchorRect.width / 2 - tipRect.width / 2;
    const left = Math.max(pad, Math.min(vw - tipRect.width - pad, idealLeft));
    const aboveTop = anchorRect.top - tipRect.height - gap;
    const top = aboveTop >= pad ? aboveTop : Math.min(vh - tipRect.height - pad, anchorRect.bottom + gap);
    setPos({ left: Math.round(left), top: Math.round(top) });
  }, [anchorRect, row, refreshing, now]);
  if (anchorRect === null || ReactDOM === null || typeof ReactDOM.createPortal !== "function" || typeof document === "undefined" || !document.body) {
    return null;
  }
  const pct = Math.round(row.percent);
  const tone = quotaTone(row.percent);
  const clock = formatResetClock(row.resetAt, now, t);
  const detail = quotaDetail(row, t, now);
  const style = pos !== null ? { left: `${pos.left}px`, top: `${pos.top}px`, opacity: 1 } : { left: `${Math.round(anchorRect.left)}px`, top: `${Math.max(10, Math.round(anchorRect.top - 80))}px`, opacity: 0 };
  return ReactDOM.createPortal(
    h("div", {
      ref: tipRef,
      role: "tooltip",
      className: "clib-quota-tip",
      style
    }, [
      h("div", { className: "clib-quota-tip-head", key: "head" }, [
        h("span", { className: "clib-quota-tip-title", key: "title" }, quotaLabel(row, t)),
        h("span", { className: "clib-quota-tip-pct", "data-tone": tone, key: "pct" }, `${pct}%`)
      ]),
      multiScope && typeof scope === "string" && scope !== "" ? h("div", { className: "clib-quota-tip-scope", key: "scope" }, scopeLabel(scope, t)) : null,
      h("div", { className: "clib-quota-tip-detail", key: "detail" }, detail),
      clock !== null ? h("div", { className: "clib-quota-tip-next", key: "next" }, t("quotaNextRefresh", { time: clock })) : null,
      h("div", { className: "clib-quota-tip-foot", key: "foot" }, refreshing ? t("quotaRefreshing") : t("quotaClickToRefresh"))
    ]),
    document.body
  );
}
function ComposerQuotaButton({ sessionId, subscribeModelDir, getDirectory, useProjection, useSession, useSessions, t }) {
  const quotaState = useQuotaStore();
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection);
  const [hoveredKey, setHoveredKey] = React.useState(null);
  const [anchorRect, setAnchorRect] = React.useState(null);
  const [now, setNow] = React.useState(() => Date.now());
  const prevRunningRef = React.useRef(false);
  const autoRequestedRef = React.useRef({});
  let isSubagent = false;
  let isRunning = false;
  if (typeof useSession === "function") {
    try {
      if (useSession((s15) => s15?.subagent !== null)) isSubagent = true;
    } catch {
    }
    try {
      if (useSession((s15) => s15?.running === true)) isRunning = true;
    } catch {
    }
  }
  if (typeof useSessions === "function") {
    try {
      if (useSessions((s15) => s15?.byId?.[sessionId]?.origin === "subagent")) isSubagent = true;
    } catch {
    }
  }
  const route = !isSubagent && typeof selection?.provider === "string" && selection.provider.startsWith("dsh-workbench-") ? selection.provider : null;
  const modelId = typeof selection?.model === "string" ? selection.model : "";
  const entry = route !== null ? quotaState.byRoute[route] ?? null : null;
  const refreshing = route !== null && quotaState.refreshing[route] === true;
  const { scope, rows, multiScope } = React.useMemo(
    () => selectQuotaScopeForModel(entry?.quota ?? [], modelId),
    [entry?.quota, modelId]
  );
  React.useEffect(() => {
    if (route !== null) ensureBridgeStateLoaded();
  }, [route]);
  React.useEffect(() => {
    if (route === null || !quotaState.loaded) return;
    if (entry === null || entry.supportsQuota !== true) return;
    if (rows.length > 0) return;
    const lastAttempt = autoRequestedRef.current[route] ?? 0;
    if (Date.now() - lastAttempt < 6e4) return;
    autoRequestedRef.current[route] = Date.now();
    void refreshQuotaForRoute(route, { force: false });
  }, [route, quotaState.loaded, entry?.supportsQuota, rows.length]);
  React.useEffect(() => {
    const wasRunning = prevRunningRef.current;
    prevRunningRef.current = isRunning;
    if (!wasRunning || isRunning) return void 0;
    if (route === null || entry?.supportsQuota !== true) return void 0;
    const timer = setTimeout(() => {
      void refreshQuotaForRoute(route, { force: true });
    }, 1200);
    return () => clearTimeout(timer);
  }, [isRunning, route, entry?.supportsQuota]);
  React.useEffect(() => {
    if (route === null || rows.length === 0) return void 0;
    const tick = setInterval(() => setNow(Date.now()), 3e4);
    const poll = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      void refreshQuotaForRoute(route, { force: false });
    }, 12e4);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  }, [route, rows.length]);
  React.useEffect(() => {
    if (route === null || rows.length === 0 || entry === null) return;
    const staleReset = rows.some((row) => {
      if (typeof row.resetAt !== "string" || row.resetAt === "") return false;
      const ts2 = Date.parse(row.resetAt);
      return Number.isFinite(ts2) && ts2 <= now;
    });
    if (!staleReset) return;
    if (typeof entry.quotaUpdatedAt === "number" && now - entry.quotaUpdatedAt < 6e4) return;
    void refreshQuotaForRoute(route, { force: false });
  }, [route, rows, now, entry?.quotaUpdatedAt]);
  React.useEffect(() => {
    setHoveredKey(null);
    setAnchorRect(null);
  }, [route, modelId, rows.length]);
  if (route === null || rows.length === 0) return null;
  const canPortal = ReactDOM !== null && typeof ReactDOM.createPortal === "function";
  const activeRow = hoveredKey !== null ? rows.find((row) => `${row.scope}:${row.label}` === hoveredKey) ?? null : null;
  const openTip = (rowKey, target) => {
    setNow(Date.now());
    setHoveredKey(rowKey);
    if (target && typeof target.getBoundingClientRect === "function") {
      setAnchorRect(target.getBoundingClientRect());
    }
  };
  const closeTip = (rowKey) => {
    setHoveredKey((current) => {
      if (current !== rowKey) return current;
      setAnchorRect(null);
      return null;
    });
  };
  return h("div", {
    className: "clib-quota-bar",
    role: "group",
    "aria-label": t("capQuota")
  }, [
    ...rows.map((row) => {
      const rowKey = `${row.scope}:${row.label}`;
      const pct = Math.round(row.percent);
      const tone = quotaTone(row.percent);
      const tag = quotaShortTag(row, t);
      const clock = formatResetClock(row.resetAt, now, t);
      const plainTip = [
        `${quotaLabel(row, t)}: ${pct}%`,
        quotaDetail(row, t, now),
        clock !== null ? t("quotaNextRefresh", { time: clock }) : null
      ].filter(Boolean).join("\n");
      return h("button", {
        key: rowKey,
        type: "button",
        className: "clib-quota-chip",
        "data-refreshing": refreshing ? "true" : "false",
        "aria-label": plainTip,
        title: canPortal ? void 0 : plainTip,
        onMouseDown: (event) => {
          event.preventDefault();
        },
        onMouseEnter: (event) => {
          openTip(rowKey, event.currentTarget);
        },
        onMouseLeave: () => {
          closeTip(rowKey);
        },
        onFocus: (event) => {
          openTip(rowKey, event.currentTarget);
        },
        onBlur: () => {
          closeTip(rowKey);
        },
        onClick: () => {
          void refreshQuotaForRoute(route, { force: true });
        }
      }, [
        h(MiniQuotaRing, { key: "ring", percent: row.percent, size: 16 }),
        h("span", { key: "tag", className: "clib-quota-chip-tag" }, tag),
        h("span", { key: "pct", className: "clib-quota-chip-pct", "data-tone": tone }, `${pct}%`)
      ]);
    }),
    activeRow !== null && anchorRect !== null ? h(QuotaTooltipPortal, {
      key: "tooltip",
      anchorRect,
      row: activeRow,
      scope,
      multiScope,
      refreshing,
      now,
      t
    }) : null
  ]);
}
function quotaGroups(quota) {
  const groups = [];
  const index = /* @__PURE__ */ new Map();
  for (const row of quota) {
    if (!index.has(row.scope)) {
      index.set(row.scope, groups.length);
      groups.push({ scope: row.scope, rows: [] });
    }
    groups[index.get(row.scope)].rows.push(row);
  }
  return groups;
}
function QuotaBlock({ quota, t, now }) {
  const groups = quotaGroups(quota);
  const showScope = groups.length > 1;
  return h("div", { className: "clib-quota" }, groups.map((group) => h(
    "div",
    { key: group.scope },
    showScope ? h("div", { className: "clib-quota-scope" }, scopeLabel(group.scope, t)) : null,
    group.rows.map((row) => h("div", { className: "clib-quota-row", key: `${group.scope}:${row.label}` }, [
      h("div", { className: "clib-quota-text", key: "text" }, [
        h("div", { className: "clib-quota-label", key: "label" }, quotaLabel(row, t)),
        h("div", { className: "clib-quota-detail", key: "detail" }, quotaDetail(row, t, now))
      ]),
      h("div", { className: "clib-quota-meter", key: "meter" }, [
        h("span", { className: "clib-quota-percent", key: "p" }, `${Math.round(row.percent)}%`),
        h(QuotaRing, { key: "r", percent: row.percent })
      ])
    ]))
  )));
}

// plugins/cli-bridge/src/client/styles/settings.css
var settings_default = '.clib-page { display: flex; flex-direction: column; gap: 14px; max-width: 760px; }\n.clib-head { display: flex; flex-direction: column; gap: 6px; }\n.clib-title { margin: 0; font-size: 16px; font-weight: 500; color: var(--dsw-alias-label-primary); }\n.clib-desc { margin: 0; font-size: 14px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }\n.clib-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }\n.clib-count { font-size: 12px; color: var(--dsw-alias-label-secondary); }\n.clib-list { display: flex; flex-direction: column; gap: 10px; }\n.clib-card {\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n  border-radius: 12px;\n  padding: 12px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.clib-card[data-connected="true"] { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, var(--dsw-alias-border-l2)); }\n.clib-card-head { display: flex; align-items: flex-start; gap: 8px; }\n.clib-card-head[data-expandable="true"] { cursor: pointer; }\n.clib-card-head .clib-card-top { flex: 1; min-width: 0; }\n.clib-card-top { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px 12px; }\n.clib-expand-btn {\n  flex: none; display: inline-flex; align-items: center; justify-content: center;\n  width: 24px; height: 24px; margin-top: -1px; padding: 0; border: none; border-radius: 6px;\n  background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer;\n  user-select: none; transition: background .12s ease, color .12s ease;\n}\n@media (hover: hover) {\n  .clib-card-head[data-expandable="true"]:hover .clib-expand-btn,\n  .clib-expand-btn:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n}\n.clib-expand-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }\n.clib-expand-caret { width: 12px; height: 12px; transition: transform .15s ease; }\n.clib-card-body {\n  display: flex; flex-direction: column; gap: 10px;\n  padding-top: 10px; border-top: 1px solid var(--dsw-alias-border-l1);\n}\n.clib-id { display: flex; align-items: center; gap: 8px; min-width: 0; }\n.clib-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-idle-primary); }\n.clib-dot[data-status="found"] { background: var(--dsw-alias-state-warn-primary); }\n.clib-dot[data-status="ready"] { background: var(--dsw-alias-state-success-primary); }\n.clib-name { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.clib-vendor-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 8px; margin-top: 1px; }\n.clib-vendor { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }\n.clib-version {\n  font-size: 11.5px; color: var(--dsw-alias-label-secondary); opacity: .85;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  overflow-wrap: anywhere;\n}\n.clib-side { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; flex: none; }\n.clib-notice {\n  display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;\n  font-size: 12.5px; line-height: 1.45;\n  padding: 8px 10px; border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  overflow-wrap: anywhere;\n}\n.clib-notice[data-tone="success"] {\n  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l2));\n  color: var(--dsw-alias-state-success-primary);\n}\n.clib-notice[data-tone="warn"] {\n  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2));\n  color: var(--dsw-alias-state-warn-primary);\n}\n.clib-notice[data-tone="error"] {\n  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2));\n  color: var(--dsw-alias-state-error-primary);\n}\n.clib-notice-close {\n  flex: none; border: none; background: transparent; color: inherit; opacity: .7;\n  cursor: pointer; font: inherit; font-size: 14px; line-height: 1; padding: 0 2px;\n}\n@media (hover: hover) { .clib-notice-close:hover { opacity: 1; } }\n.clib-notice-close:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }\n.clib-notice-body { display: flex; flex-direction: column; gap: 6px; min-width: 0; flex: 1; }\n.clib-login-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }\n.clib-login-cmd {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px; line-height: 1.35;\n  padding: 4px 8px; border-radius: 6px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n  color: var(--dsw-alias-label-primary);\n  user-select: all; overflow-wrap: anywhere;\n}\n.clib-login-wait { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }\n.clib-pill {\n  font-size: 11.5px; padding: 2px 9px; border-radius: 999px;\n  border: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary);\n}\n.clib-pill[data-on="true"] {\n  color: var(--dsw-alias-state-success-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l1));\n}\n.clib-pill[data-tone="warn"] {\n  color: var(--dsw-alias-state-warn-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l2));\n}\n.clib-btn {\n  font: inherit; font-size: 12.5px; line-height: 1;\n  padding: 6px 11px; border-radius: 8px; cursor: pointer;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n}\n@media (hover: hover) { .clib-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); } }\n.clib-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }\n.clib-btn:disabled { opacity: .55; cursor: default; }\n.clib-btn[data-primary="true"] {\n  background: var(--dsw-alias-brand-primary);\n  border-color: var(--dsw-alias-brand-primary);\n  color: var(--dsw-alias-bg-base);\n}\n.clib-select {\n  display: flex; align-items: center; gap: 8px; width: 100%;\n  font: inherit; font-size: 12.5px; text-align: left;\n  padding: 7px 10px; border-radius: 8px; cursor: pointer;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n}\n@media (hover: hover) { .clib-select:hover { border-color: var(--dsw-alias-brand-primary); } }\n.clib-select:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }\n.clib-select-label { color: var(--dsw-alias-label-secondary); }\n.clib-select-count {\n  font-size: 11.5px; padding: 1px 7px; border-radius: 999px;\n  background: var(--dsw-alias-bg-layer-1);\n  border: 1px solid var(--dsw-alias-border-l2);\n  color: var(--dsw-alias-label-secondary);\n}\n.clib-select-caret { margin-left: auto; width: 10px; height: 10px; color: var(--dsw-alias-label-secondary); }\n.clib-picker { display: flex; flex-direction: column; gap: 8px; }\n.clib-models {\n  display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));\n  gap: 4px; padding: 2px;\n}\n.clib-model { display: flex; flex-direction: column; gap: 1px; padding: 3px 6px; border-radius: 6px; }\n.clib-model-name { font-size: 12.5px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }\n.clib-model-id { font-size: 11px; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; overflow-wrap: anywhere; }\n.clib-hint { font-size: 12px; color: var(--dsw-alias-label-secondary); }\n.clib-quota {\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  border-radius: 10px;\n  padding: 2px 12px;\n}\n.clib-quota-scope { font-size: 11px; letter-spacing: .04em; color: var(--dsw-alias-label-secondary); padding-top: 8px; }\n.clib-quota-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 9px 0; }\n.clib-quota-row + .clib-quota-row { border-top: 1px solid var(--dsw-alias-border-l1); }\n.clib-quota-text { min-width: 0; display: flex; flex-direction: column; gap: 2px; }\n.clib-quota-label { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.clib-quota-detail { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }\n.clib-quota-meter { display: flex; align-items: center; gap: 10px; flex: none; }\n.clib-quota-percent { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }\n.clib-ring { display: block; }\n.clib-error {\n  font-size: 12.5px; color: var(--dsw-alias-state-error-primary);\n  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2));\n  background: var(--dsw-alias-bg-layer-1);\n  border-radius: 10px; padding: 10px 12px;\n  display: flex; flex-direction: column; gap: 8px; align-items: flex-start;\n}\n.clib-loading { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }\n.clib-detail {\n  font-size: 11.5px; color: var(--dsw-alias-label-secondary);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  overflow-wrap: anywhere;\n}\n.clib-caps { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; margin-top: 3px; }\n.clib-cap {\n  font-size: 10.5px; line-height: 15px; padding: 0 6px; border-radius: 999px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  color: var(--dsw-alias-label-secondary);\n  background: var(--dsw-alias-bg-layer-2);\n}\n.clib-cap[data-accent="true"] {\n  color: var(--dsw-alias-brand-primary);\n  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, var(--dsw-alias-border-l2));\n}\n.clib-hint { font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary); }\n.clib-ext {\n  display: flex; flex-direction: column; gap: 8px;\n  border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; padding: 8px 10px;\n}\n.clib-ext-group { display: flex; flex-direction: column; gap: 3px; margin-top: 8px; }\n.clib-ext-title { font-size: 11.5px; font-weight: 600; color: var(--dsw-alias-label-primary); }\n.clib-ext-list { display: flex; flex-direction: column; gap: 2px; }\n.clib-ext-row { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 8px; font-size: 12px; }\n.clib-ext-name { color: var(--dsw-alias-label-primary); }\n.clib-ext-desc { font-size: 11.5px; line-height: 1.45; color: var(--dsw-alias-label-secondary); }\n.clib-footer-card {\n  margin-top: 14px; border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1); border-radius: 12px; padding: 12px 14px;\n  display: flex; flex-direction: column; gap: 10px; max-width: 760px;\n}\n.clib-footer-head-row {\n  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;\n}\n.clib-footer-head-actions {\n  display: inline-flex; align-items: center; gap: 6px; flex: none;\n}\n.clib-footer-list { display: flex; flex-direction: column; gap: 8px; }\n.clib-footer-group {\n  border: 1px solid var(--dsw-alias-border-l1);\n  background: var(--dsw-alias-bg-layer-2);\n  border-radius: 10px;\n  overflow: hidden;\n}\n.clib-footer-group-head {\n  display: flex; align-items: center; gap: 4px;\n}\n.clib-footer-trigger {\n  flex: 1; min-width: 0; width: 100%;\n  display: flex; align-items: center; justify-content: space-between; gap: 10px;\n  padding: 9px 12px; border: none; background: transparent; cursor: pointer;\n  font: inherit; font-size: 13px; text-align: left; color: var(--dsw-alias-label-primary);\n  transition: background .12s ease;\n}\n@media (hover: hover) {\n  .clib-footer-trigger:hover { background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent)); }\n}\n.clib-footer-trigger:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }\n.clib-footer-group-actions {\n  display: inline-flex; align-items: center; gap: 5px; flex: none; padding-right: 10px;\n}\n.clib-footer-action {\n  flex: none; font: inherit; font-size: 11.5px; line-height: 1;\n  padding: 5px 8px; border-radius: 6px; cursor: pointer; white-space: nowrap;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-1);\n  color: var(--dsw-alias-label-secondary);\n  transition: border-color .12s ease, color .12s ease, background .12s ease;\n}\n.clib-footer-head-actions .clib-footer-action {\n  background: var(--dsw-alias-bg-layer-2);\n}\n@media (hover: hover) {\n  .clib-footer-action:hover:not(:disabled) {\n    border-color: var(--dsw-alias-brand-primary);\n    color: var(--dsw-alias-label-primary);\n  }\n}\n.clib-footer-action:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }\n.clib-footer-action:disabled { opacity: .5; cursor: default; }\n.clib-footer-trigger-meta { display: inline-flex; align-items: center; gap: 8px; flex: none; }\n.clib-footer-caret { width: 12px; height: 12px; color: var(--dsw-alias-label-secondary); transition: transform .15s ease; }\n.clib-footer-provider { font-weight: 600; color: var(--dsw-alias-label-primary); }\n.clib-footer-model { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }\n.clib-footer-panel {\n  border-top: 1px solid var(--dsw-alias-border-l1);\n  background: var(--dsw-alias-bg-layer-1);\n  padding: 4px 12px 6px;\n}\n.clib-footer-models { display: flex; flex-direction: column; }\n.clib-footer-model-row {\n  display: flex; align-items: center; justify-content: space-between; gap: 12px;\n  padding: 7px 0;\n}\n.clib-footer-model-row + .clib-footer-model-row { border-top: 1px solid var(--dsw-alias-border-l1); }\n.clib-footer-model-info {\n  display: flex; flex-direction: column; gap: 1px; min-width: 0;\n  transition: opacity .14s ease;\n}\n.clib-footer-model-row[data-visible="false"] .clib-footer-model-info { opacity: .52; }\n.clib-footer-model-name { font-size: 13px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }\n.clib-footer-model-id {\n  font-size: 11px; color: var(--dsw-alias-label-secondary);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  overflow-wrap: anywhere;\n}\n.clib-model-switch {\n  position: relative;\n  flex: none;\n  box-sizing: border-box;\n  display: inline-flex;\n  align-items: center;\n  width: 32px;\n  height: 18px;\n  padding: 2px;\n  border: none;\n  border-radius: 999px;\n  background: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.35));\n  cursor: pointer;\n  outline: none;\n  transition: background 140ms ease;\n}\n.clib-model-switch[aria-checked="true"] { background: var(--dsw-alias-brand-primary); }\n.clib-model-switch:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }\n.clib-model-switch:disabled { opacity: .55; cursor: default; }\n.clib-model-switch-thumb {\n  display: block;\n  width: 14px;\n  height: 14px;\n  border-radius: 50%;\n  background: #fff;\n  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);\n  transform: translateX(0);\n  transition: transform 140ms ease;\n}\n.clib-model-switch[aria-checked="true"] .clib-model-switch-thumb { transform: translateX(14px); }\n.clib-env-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n.clib-env-tab {\n  display: inline-flex; align-items: center; gap: 6px;\n  font: inherit; font-size: 12.5px; line-height: 1;\n  padding: 6px 11px; border-radius: 999px; cursor: pointer;\n  border: 1px solid var(--dsw-alias-border-l2);\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-secondary);\n}\n@media (hover: hover) { .clib-env-tab:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); } }\n.clib-env-tab[data-active="true"] {\n  border-color: var(--dsw-alias-brand-primary);\n  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, var(--dsw-alias-bg-layer-2));\n  color: var(--dsw-alias-label-primary);\n  font-weight: 500;\n}\n.clib-env-badge {\n  font-size: 11px; padding: 1px 7px; border-radius: 999px;\n  color: #10B981;\n  background: color-mix(in srgb, #10B981 14%, transparent);\n  border: 1px solid color-mix(in srgb, #10B981 36%, transparent);\n}\n.clib-env-note {\n  font-size: 12.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary);\n  padding: 8px 11px; border-radius: 9px;\n  background: var(--dsw-alias-bg-layer-2);\n  border: 1px solid var(--dsw-alias-border-l1);\n}\n';

// plugins/cli-bridge/src/client/components/settings-page.js
function StatusDot({ status, t }) {
  const label = t(status);
  return h("span", {
    className: "clib-dot",
    "data-status": status,
    role: "img",
    "aria-label": label,
    title: label
  });
}
function ModelPicker({ provider, models, t, defaultOpen = false }) {
  const [open, setOpen] = React.useState(defaultOpen);
  const panelId = `clib-models-${provider.id}`;
  const count = models.length;
  const probed = provider.probed !== false;
  if (!probed) {
    return h("div", { className: "clib-picker" }, [
      h("div", { className: "clib-hint", key: "reading", role: "status" }, t("modelsReading"))
    ]);
  }
  if (provider.signedIn === false) {
    return h("div", { className: "clib-picker" }, [
      h("div", { className: "clib-hint", key: "signin" }, t("modelsNeedSignIn", { cmd: provider.loginHint ?? provider.name }))
    ]);
  }
  return h("div", { className: "clib-picker" }, [
    h("button", {
      key: "toggle",
      type: "button",
      className: "clib-select",
      "aria-expanded": open ? "true" : "false",
      "aria-controls": panelId,
      onClick: () => setOpen((current) => !current)
    }, [
      h("span", { className: "clib-select-label", key: "l" }, t(open ? "modelsCollapse" : "modelsExpand")),
      h("span", { className: "clib-select-count", key: "c" }, String(count)),
      h("svg", {
        key: "caret",
        className: "clib-select-caret",
        viewBox: "0 0 10 10",
        "aria-hidden": true,
        style: { transform: open ? "rotate(180deg)" : "none", transition: "transform .12s ease" }
      }, h("path", {
        d: "M2 4l3 3 3-3",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.4,
        strokeLinecap: "round",
        strokeLinejoin: "round"
      }))
    ]),
    open ? count === 0 ? h("div", { className: "clib-hint", id: panelId, key: "empty" }, t("noModels")) : h("div", { id: panelId, key: "list", role: "region", "aria-label": t("modelsExpand") }, [
      h("div", { className: "clib-models", key: "grid" }, models.map((model) => h("div", {
        className: "clib-model",
        key: model.id
      }, [
        h("span", { className: "clib-model-name", key: "n" }, modelName(model)),
        model.name === model.id ? null : h("span", { className: "clib-model-id", key: "i" }, model.id)
      ]))),
      provider.connected ? null : h("div", { className: "clib-hint", key: "hint", style: { paddingTop: 6 } }, t("modelsNotConnected"))
    ]) : null
  ]);
}
function describeNotice(notice, provider, t) {
  if (notice === null || notice === void 0) return null;
  if (notice.action === "install") {
    if (notice.status === "installed") {
      const version = notice.afterVersion || provider?.version || null;
      const needsLogin = provider?.status !== "ready" && typeof notice.loginHint === "string" && notice.loginHint !== "";
      if (needsLogin) {
        return {
          tone: "success",
          text: version ? t("installedVersionSignIn", { version, cmd: notice.loginHint }) : t("installedSignIn", { cmd: notice.loginHint })
        };
      }
      return {
        tone: "success",
        text: version ? t("installedVersion", { version }) : t("installed")
      };
    }
    if (notice.status === "already-installed") return { tone: "info", text: t("alreadyInstalled") };
    if (notice.status === "installed-restart-needed") return { tone: "warn", text: t("installedRestartNeeded") };
    return { tone: "error", text: t("installFailed", { error: notice.error || t("saveFailed") }) };
  }
  if (notice.action === "update") {
    if (notice.status === "updated-restart-needed") return { tone: "info", text: t("codexDesktopUpdateRestart") };
    if (notice.status === "update-terminal-opened") return { tone: "info", text: t("updateTerminalOpened") };
    if (notice.status === "update-in-progress") return { tone: "info", text: t("updateInProgress") };
    if (notice.status === "up-to-date") {
      const version = notice.afterVersion || notice.beforeVersion || notice.latestVersion || provider?.version || null;
      return {
        tone: "info",
        text: version ? t("upToDateVersion", { version }) : t("upToDate")
      };
    }
    if (notice.status === "updated") {
      const before = notice.beforeVersion || null;
      const after = notice.afterVersion || provider?.version || null;
      const text = before && after && before !== after ? t("updatedFromTo", { before, after }) : after ? t("updatedTo", { after }) : t("updatedGeneric");
      return { tone: "success", text };
    }
    if (notice.status === "not-installed") return { tone: "warn", text: t("updateNotInstalled") };
    return { tone: "error", text: t("updateFailed", { error: notice.error || t("saveFailed") }) };
  }
  if (notice.action === "login") {
    const name = provider?.name || "";
    if (notice.status === "launched") {
      return {
        tone: "info",
        text: t("loginLaunched", { name }),
        loginHelper: true,
        command: notice.command || provider?.loginHint || null,
        stillSignedOut: notice.stillSignedOut === true
      };
    }
    if (notice.status === "manual") {
      return {
        tone: "warn",
        text: t("loginManual", { name }),
        loginHelper: true,
        command: notice.command || provider?.loginHint || null,
        stillSignedOut: notice.stillSignedOut === true
      };
    }
    if (notice.status === "signed-in") {
      return { tone: "success", text: t("loginSignedIn", { name }) };
    }
    if (notice.status === "not-installed") {
      return { tone: "warn", text: t("loginNotInstalled") };
    }
    return {
      tone: "error",
      text: t("loginFailed", { error: notice.error || t("saveFailed") }),
      loginHelper: Boolean(notice.command || provider?.loginHint),
      command: notice.command || provider?.loginHint || null,
      stillSignedOut: false
    };
  }
  return null;
}
async function copyToClipboard(text) {
  if (typeof text !== "string" || text === "") return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
  }
  try {
    const el2 = document.createElement("textarea");
    el2.value = text;
    el2.setAttribute("readonly", "");
    el2.style.position = "fixed";
    el2.style.opacity = "0";
    document.body.appendChild(el2);
    el2.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el2);
    return ok;
  } catch {
    return false;
  }
}
function ExtensionsBlock({ provider, t }) {
  const [open, setOpen] = React.useState(false);
  const [state, setState] = React.useState({ phase: "idle", data: null, error: null, showBuiltin: false });
  const load = React.useCallback(async () => {
    setState((current) => ({ ...current, phase: "loading", error: null }));
    try {
      const body = await request("POST", {
        action: "extensions",
        route: provider.route,
        ...provider.distro === void 0 || provider.distro === null ? {} : { distro: provider.distro }
      });
      setState({ phase: "ready", data: body.extensions ?? null, error: null, showBuiltin: false });
    } catch (error) {
      setState({
        phase: "error",
        data: null,
        error: error instanceof Error ? error.message : String(error),
        showBuiltin: false
      });
    }
  }, [provider.route, provider.distro]);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && state.phase === "idle") void load();
  };
  const data = state.data;
  const plugins = Array.isArray(data?.plugins) ? data.plugins : [];
  const servers = Array.isArray(data?.mcp) ? data.mcp : [];
  const skills = Array.isArray(data?.skills) ? data.skills : [];
  const customSkills = skills.filter((skill) => skill.builtin !== true);
  const builtinSkills = skills.filter((skill) => skill.builtin === true);
  const total = plugins.length + servers.length + customSkills.length;
  const summary = state.phase === "ready" ? String(total) : null;
  const group = (key, title, rows, emptyText) => h("div", { className: "clib-ext-group", key }, [
    h("div", { className: "clib-ext-title", key: "t" }, `${title} (${rows.length})`),
    rows.length === 0 ? h("div", { className: "clib-ext-desc", key: "empty" }, emptyText) : h("div", { className: "clib-ext-list", key: "list" }, rows)
  ]);
  return h("div", { className: "clib-ext" }, [
    h("button", {
      key: "toggle",
      type: "button",
      className: "clib-select",
      "aria-expanded": open ? "true" : "false",
      onClick: toggle
    }, [
      h("span", { className: "clib-select-label", key: "l" }, t("extToggle")),
      summary === null ? null : h("span", { className: "clib-select-count", key: "c" }, summary),
      h("svg", {
        key: "caret",
        className: "clib-select-caret",
        viewBox: "0 0 10 10",
        "aria-hidden": true,
        style: { transform: open ? "rotate(180deg)" : "none", transition: "transform .12s ease" }
      }, h("path", {
        d: "M2 4l3 3 3-3",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.4,
        strokeLinecap: "round",
        strokeLinejoin: "round"
      }))
    ]),
    open ? state.phase === "loading" ? h("div", { className: "clib-hint", key: "loading", role: "status" }, t("extLoading")) : state.phase === "error" ? h("div", { className: "clib-hint", key: "error", role: "alert" }, [
      h("span", { key: "m" }, t("extFailed", { error: state.error })),
      h("button", { key: "r", type: "button", className: "clib-btn", onClick: () => void load() }, t("retry"))
    ]) : data?.missing === true ? h("div", { className: "clib-hint", key: "missing" }, t("extMissing")) : h("div", { key: "body" }, [
      group("plugins", t("extPlugins"), plugins.map((plugin) => h("div", { className: "clib-ext-row", key: `p:${plugin.name}` }, [
        h("span", { key: "n", className: "clib-ext-name" }, plugin.name),
        plugin.version === null ? null : h("span", { key: "v", className: "clib-pill" }, plugin.version),
        plugin.enabled === false ? h("span", { key: "d", className: "clib-pill" }, t("extDisabled")) : null
      ])), t("extNoPlugins")),
      group("mcp", t("extMcp"), servers.map((server) => h("div", { className: "clib-ext-row", key: `m:${server.name}` }, [
        h("span", { key: "n", className: "clib-ext-name" }, server.name),
        server.transport ? h("span", { key: "tr", className: "clib-pill" }, server.transport) : null,
        server.enabled === false ? h("span", { key: "d", className: "clib-pill" }, t("extDisabled")) : null
      ])), t("extNoMcp")),
      group("skills", t("extSkills"), customSkills.map((skill) => h("div", { className: "clib-ext-row", key: `s:${skill.id}` }, [
        h("span", { key: "n", className: "clib-ext-name" }, skill.name),
        skill.description === null ? null : h("span", { key: "d", className: "clib-ext-desc" }, skill.description)
      ])), t("extNoSkills")),
      builtinSkills.length === 0 ? null : h("div", { className: "clib-ext-group", key: "builtin" }, [
        h("button", {
          key: "b",
          type: "button",
          className: "clib-btn",
          onClick: () => setState((current) => ({ ...current, showBuiltin: !current.showBuiltin }))
        }, state.showBuiltin ? t("extBuiltinHide") : t("extBuiltinToggle", { count: builtinSkills.length })),
        state.showBuiltin ? h("div", { className: "clib-ext-list", key: "list" }, builtinSkills.map((skill) => h("div", { className: "clib-ext-row", key: `b:${skill.id}` }, [
          h("span", { key: "n", className: "clib-ext-name" }, skill.name),
          h("span", { key: "p", className: "clib-pill" }, t("extBuiltin"))
        ]))) : null
      ])
    ]) : null
  ]);
}
function ProviderCard({ provider, connected, pendingAction, busy, notice, checkingLogin, watchingLogin, t, now, onToggle, onInstall, onUpdate, onLogin, onCheckLogin, onDismissNotice }) {
  const [copied, setCopied] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const fastState = useFastModeStore();
  const models = provider.availableModels ?? provider.models ?? [];
  const missing = provider.status === "missing";
  const detecting = provider.probed === false;
  const signedOut = provider.signedIn === false;
  const needsLogin = !missing && !detecting && (signedOut || provider.status === "found");
  const pillText = detecting ? t("detecting") : connected ? t("connected") : missing ? t("missing") : t("notConnected");
  const showToggle = !missing || connected;
  const activeAction = pendingAction ?? provider.busyAction ?? null;
  const disabled = activeAction !== null || busy;
  const formattedNotice = describeNotice(notice, provider, t);
  const supportsFast = provider.supportsFastMode === true;
  const fastEnabled = fastState.byRoute[provider.route]?.enabled ?? provider.fastMode === true;
  const hasQuota = Array.isArray(provider.quota) && provider.quota.length > 0;
  const hasDetails = !missing || hasQuota;
  const detailsId = `clib-details-${provider.route ?? provider.id}`;
  const toggleExpanded = () => {
    if (!hasDetails) return;
    setExpanded((current) => !current);
  };
  const onHeaderClick = (event) => {
    if (!hasDetails) return;
    if (event.target?.closest?.("button, input, a, label")) return;
    if (typeof window !== "undefined" && window.getSelection?.()?.toString()) return;
    toggleExpanded();
  };
  const handleCopy = async (cmd) => {
    const ok = await copyToClipboard(cmd);
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return h("div", {
    className: "clib-card",
    "data-status": provider.status,
    "data-connected": connected ? "true" : "false",
    "data-expanded": hasDetails && expanded ? "true" : "false"
  }, [
    h("div", {
      className: "clib-card-head",
      key: "head",
      "data-expandable": hasDetails ? "true" : "false",
      onClick: onHeaderClick
    }, [
      h("div", { className: "clib-card-top", key: "top" }, [
        h("div", { className: "clib-id", key: "id" }, [
          h(StatusDot, { status: provider.status, t, key: "dot" }),
          h("div", { key: "text" }, [
            h("div", { className: "clib-name", key: "n" }, provider.name),
            h("div", { className: "clib-vendor-row", key: "vr" }, [
              h("span", { className: "clib-vendor", key: "v" }, provider.vendor),
              !missing && typeof provider.version === "string" && provider.version !== "" ? h("span", { className: "clib-version", key: "ver" }, provider.version) : null
            ]),
            !missing ? h("div", { className: "clib-caps", key: "caps" }, [
              provider.images ? h("span", { className: "clib-cap", key: "img" }, t("capImages")) : null,
              supportsFast ? h("span", { className: "clib-cap", key: "fast", "data-accent": fastEnabled ? "true" : "false" }, t("capFastMode")) : null,
              provider.acp ? h("span", { className: "clib-cap", key: "acp" }, t("capAcp")) : null,
              provider.streamJson ? h("span", { className: "clib-cap", key: "stream" }, t("capStream")) : null,
              hasQuota ? h("span", { className: "clib-cap", key: "quota" }, t("capQuota")) : null,
              provider.permissionAware ? h("span", { className: "clib-cap", key: "perm", "data-accent": "true" }, t("capPermission")) : null
            ]) : null
          ])
        ]),
        h("div", { className: "clib-side", key: "side" }, [
          h("span", { className: "clib-pill", "data-on": connected ? "true" : "false", key: "pill" }, pillText),
          needsLogin ? h("span", {
            className: "clib-pill",
            "data-tone": "warn",
            key: "signin",
            title: provider.loginHint || void 0
          }, t("signedOut")) : null,
          needsLogin ? h("button", {
            key: "login",
            type: "button",
            className: "clib-btn",
            "data-primary": "true",
            disabled,
            title: provider.loginHint || void 0,
            onClick: () => onLogin(provider.route)
          }, activeAction === "login" ? t("loggingIn") : t("login")) : null,
          missing ? h("button", {
            key: "install",
            type: "button",
            className: "clib-btn",
            "data-primary": connected ? "false" : "true",
            disabled,
            onClick: () => onInstall(provider.route)
          }, activeAction === "install" ? t("installing") : t("install")) : h("button", {
            key: "update",
            type: "button",
            className: "clib-btn",
            "data-primary": "false",
            disabled,
            onClick: () => onUpdate(provider.route)
          }, activeAction === "update" ? t("updating") : t("update")),
          showToggle ? h("button", {
            key: "toggle",
            type: "button",
            className: "clib-btn",
            "data-primary": connected || needsLogin ? "false" : "true",
            disabled,
            onClick: () => onToggle(provider.route, !connected)
          }, activeAction === "connect" ? t("connecting") : activeAction === "disconnect" ? t("disconnecting") : connected ? t("disconnect") : t("connect")) : null
        ])
      ]),
      hasDetails ? h("button", {
        key: "expand",
        type: "button",
        className: "clib-expand-btn",
        "aria-expanded": expanded ? "true" : "false",
        "aria-controls": detailsId,
        "aria-label": expanded ? t("collapseDetails") : t("expandDetails"),
        title: expanded ? t("collapseDetails") : t("expandDetails"),
        onClick: (event) => {
          event.stopPropagation();
          toggleExpanded();
        }
      }, h("svg", {
        className: "clib-expand-caret",
        viewBox: "0 0 12 12",
        "aria-hidden": true,
        style: { transform: expanded ? "rotate(180deg)" : "none" }
      }, h("path", {
        d: "M2.5 4.5L6 8l3.5-3.5",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.5,
        strokeLinecap: "round",
        strokeLinejoin: "round"
      }))) : null
    ]),
    formattedNotice !== null ? h("div", {
      className: "clib-notice",
      key: "notice",
      "data-tone": formattedNotice.tone,
      role: formattedNotice.tone === "error" ? "alert" : "status"
    }, [
      h("div", { className: "clib-notice-body", key: "body" }, [
        h("span", { key: "msg" }, formattedNotice.text),
        formattedNotice.loginHelper ? h("div", { className: "clib-login-bar", key: "bar" }, [
          formattedNotice.command ? h("code", { className: "clib-login-cmd", key: "cmd" }, formattedNotice.command) : null,
          formattedNotice.command ? h("button", {
            key: "copy",
            type: "button",
            className: "clib-btn",
            onClick: () => void handleCopy(formattedNotice.command)
          }, copied ? t("loginCopied") : t("loginCopyCmd")) : null,
          h("button", {
            key: "check",
            type: "button",
            className: "clib-btn",
            disabled: checkingLogin || busy,
            onClick: () => onCheckLogin(provider.route)
          }, checkingLogin ? t("loginChecking") : t("loginCheckNow"))
        ]) : null,
        formattedNotice.loginHelper && formattedNotice.stillSignedOut ? h("div", { className: "clib-login-wait", key: "still" }, t("loginStillSignedOut")) : formattedNotice.loginHelper && watchingLogin ? h("div", { className: "clib-login-wait", key: "wait" }, t("loginWaiting")) : null
      ]),
      h("button", {
        key: "close",
        type: "button",
        className: "clib-notice-close",
        "aria-label": t("dismiss"),
        onClick: () => onDismissNotice(provider.route)
      }, "\xD7")
    ]) : null,
    hasDetails && expanded ? h("div", { className: "clib-card-body", id: detailsId, key: "body" }, [
      missing ? null : h(ModelPicker, { key: "picker", provider, models, t, defaultOpen: true }),
      provider.extensions === true && !missing ? h(ExtensionsBlock, { key: "ext", provider, t }) : null,
      hasQuota ? h(QuotaBlock, { key: "quota", quota: provider.quota, t, now }) : null
    ]) : null
  ]);
}
function BridgePage({ t: tProp }) {
  const t = tProp;
  const [view, setView] = React.useState({
    phase: "loading",
    env: null,
    providers: [],
    wslDistros: [],
    wslProviders: {},
    error: null,
    errorKind: "load",
    forbidden: false
  });
  const [selectedDistro, setSelectedDistro] = React.useState(null);
  const [probingDistro, setProbingDistro] = React.useState(null);
  const [pendingByRoute, setPendingByRoute] = React.useState({});
  const [noticesByRoute, setNoticesByRoute] = React.useState({});
  const [checkingLoginByRoute, setCheckingLoginByRoute] = React.useState({});
  const [watchingLoginByRoute, setWatchingLoginByRoute] = React.useState({});
  const [busy, setBusy] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());
  const mountedRef = React.useRef(true);
  const loginCheckMetaRef = React.useRef({});
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 3e4);
    return () => clearInterval(timer);
  }, []);
  const applyStatePayload = (body, errorKind = "load") => {
    const st2 = body?.state ?? {};
    setView({
      phase: "ready",
      env: st2.env ?? null,
      providers: st2.providers ?? [],
      wslDistros: st2.wslDistros ?? [],
      wslProviders: st2.wslProviders ?? {},
      error: null,
      errorKind,
      forbidden: false
    });
  };
  const load = React.useCallback(async () => {
    setView((current) => ({ ...current, phase: "loading", error: null }));
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const body = await request("GET");
        applyStatePayload(body, "load");
        return;
      } catch (error) {
        const forbidden = error?.code === "forbidden";
        if (forbidden || attempt === 2) {
          setView({
            phase: "error",
            env: null,
            providers: [],
            wslDistros: [],
            wslProviders: {},
            error: error instanceof Error ? error.message : String(error),
            errorKind: "load",
            forbidden
          });
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
  }, []);
  React.useEffect(() => {
    void load();
  }, [load]);
  const setRoutePending = (route, action) => {
    setPendingByRoute((current) => {
      const next = { ...current };
      if (action === null) delete next[route];
      else next[route] = action;
      return next;
    });
  };
  const setRouteNotice = (route, notice) => {
    setNoticesByRoute((current) => {
      const next = { ...current };
      if (notice === null) delete next[route];
      else next[route] = notice;
      return next;
    });
  };
  const stopWatchingLogin = React.useCallback((route) => {
    setWatchingLoginByRoute((current) => {
      if (!(route in current)) return current;
      const next = { ...current };
      delete next[route];
      return next;
    });
  }, []);
  const dismissNotice = (route) => {
    setRouteNotice(route, null);
    stopWatchingLogin(route);
  };
  const checkLoginNow = React.useCallback(async (route, distro, { manual = false } = {}) => {
    const meta = loginCheckMetaRef.current[route] ?? { inFlight: false, lastAt: 0 };
    if (meta.inFlight) return;
    meta.inFlight = true;
    meta.lastAt = Date.now();
    loginCheckMetaRef.current[route] = meta;
    if (manual && mountedRef.current) {
      setCheckingLoginByRoute((current) => ({ ...current, [route]: true }));
    }
    try {
      const payload = distro !== null ? { action: "check-login", route, distro } : { action: "check-login", route };
      const body = await request("POST", payload);
      if (!mountedRef.current) return;
      applyStatePayload(body, "refresh");
      setNow(Date.now());
      if (body.signedIn === true) {
        stopWatchingLogin(route);
        setRouteNotice(route, { action: "login", status: "signed-in" });
      } else if (manual) {
        setNoticesByRoute((current) => {
          const prev = current[route];
          if (!prev || prev.action !== "login") return current;
          return { ...current, [route]: { ...prev, stillSignedOut: true } };
        });
      }
    } catch {
    } finally {
      meta.inFlight = false;
      if (manual && mountedRef.current) {
        setCheckingLoginByRoute((current) => {
          if (!(route in current)) return current;
          const next = { ...current };
          delete next[route];
          return next;
        });
      }
    }
  }, [stopWatchingLogin]);
  React.useEffect(() => {
    const entries = Object.entries(watchingLoginByRoute);
    if (entries.length === 0) return void 0;
    const LOGIN_WATCH_TTL_MS = 5 * 6e4;
    const runPoll = (forceImmediate) => {
      const ts2 = Date.now();
      for (const [route, info] of entries) {
        if (ts2 - info.startedAt > LOGIN_WATCH_TTL_MS) {
          stopWatchingLogin(route);
          continue;
        }
        const meta = loginCheckMetaRef.current[route];
        if (meta?.inFlight) continue;
        if (forceImmediate && meta !== void 0 && ts2 - meta.lastAt < 1500) continue;
        void checkLoginNow(route, info.distro, { manual: false });
      }
    };
    const timer = setInterval(() => runPoll(false), 4e3);
    const onFocus = () => runPoll(true);
    globalThis.addEventListener?.("focus", onFocus);
    return () => {
      clearInterval(timer);
      globalThis.removeEventListener?.("focus", onFocus);
    };
  }, [watchingLoginByRoute, checkLoginNow, stopWatchingLogin]);
  const selectDistro = async (distro) => {
    setSelectedDistro(distro);
    if (distro === null) return;
    const info = view.wslDistros.find((d) => d.name === distro);
    if (info && !info.probed) {
      setProbingDistro(distro);
      try {
        const body = await request("POST", { action: "refresh", distro });
        applyStatePayload(body, "refresh");
        setNow(Date.now());
      } catch (error) {
        setView((current) => ({
          ...current,
          error: error instanceof Error ? error.message : String(error),
          errorKind: "refresh",
          forbidden: error?.code === "forbidden"
        }));
      } finally {
        setProbingDistro(null);
      }
    }
  };
  const refresh = async () => {
    setBusy(true);
    try {
      const payload = selectedDistro !== null ? { action: "refresh", distro: selectedDistro } : { action: "refresh" };
      const body = await request("POST", payload);
      applyStatePayload(body, "refresh");
      setNow(Date.now());
    } catch (error) {
      setView((current) => ({
        ...current,
        phase: current.providers.length > 0 ? "ready" : "error",
        error: error instanceof Error ? error.message : String(error),
        errorKind: "refresh",
        forbidden: error?.code === "forbidden"
      }));
    } finally {
      setBusy(false);
    }
  };
  const autoProbed = React.useRef(false);
  React.useEffect(() => {
    if (autoProbed.current || view.phase !== "ready") return;
    autoProbed.current = true;
    if (view.providers.some((provider) => provider.probed === false)) void refresh();
  }, [view.phase, view.providers]);
  const toggle = async (route, nextConnected) => {
    const action = nextConnected ? "connect" : "disconnect";
    setRoutePending(route, action);
    try {
      const payload = selectedDistro !== null ? { action, route, distro: selectedDistro } : { action, route };
      const body = await request("POST", payload);
      applyStatePayload(body, "save");
    } catch (error) {
      setView((current) => ({
        ...current,
        error: error instanceof Error ? error.message : String(error),
        errorKind: "save",
        forbidden: error?.code === "forbidden"
      }));
    } finally {
      setRoutePending(route, null);
    }
  };
  const runPackageAction = async (route, action) => {
    setRoutePending(route, action);
    setRouteNotice(route, null);
    if (action === "login") stopWatchingLogin(route);
    const distro = selectedDistro;
    try {
      const payload = distro !== null ? { action, route, distro } : { action, route };
      const body = await request("POST", payload);
      applyStatePayload(body, "save");
      setNow(Date.now());
      if (body.result !== void 0 && body.result !== null) {
        setRouteNotice(route, body.result);
        if (action === "login" && (body.result.status === "launched" || body.result.status === "manual")) {
          setWatchingLoginByRoute((current) => ({
            ...current,
            [route]: { distro, startedAt: Date.now() }
          }));
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (error?.code === "forbidden") {
        setView((current) => ({
          ...current,
          error: message,
          errorKind: "save",
          forbidden: true
        }));
      } else {
        setRouteNotice(route, { action, status: "failed", error: message });
      }
    } finally {
      setRoutePending(route, null);
    }
  };
  const style = h("style", { key: "style" }, settings_default);
  const guestDistro = view.env?.wslDistro ?? null;
  const header = h("div", { className: "clib-head", key: "head" }, [
    h("div", { key: "trow", style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } }, [
      h("h2", { className: "clib-title", key: "t" }, t("sectionTitle")),
      guestDistro !== null ? h("span", { className: "clib-env-badge", key: "gb" }, t("envWslTag", { distro: guestDistro })) : null
    ]),
    h("p", { className: "clib-desc", key: "d" }, guestDistro !== null ? t("envGuestDesc", { distro: guestDistro }) : t("sectionDesc")),
    h("p", { className: "clib-hint", key: "hint" }, t("capabilitiesHint"))
  ]);
  if (view.phase === "loading") {
    return h("div", { className: "clib-page" }, [
      style,
      header,
      h("div", { className: "clib-loading", key: "loading", role: "status" }, t("readingHost"))
    ]);
  }
  if (view.phase === "error" && view.providers.length === 0 && !view.forbidden) {
    return h("div", { className: "clib-page" }, [
      style,
      header,
      h("div", { className: "clib-error", key: "err", role: "alert" }, [
        h("div", { key: "msg" }, t("loadFailed")),
        view.error === null || view.error === "" ? null : h("div", { className: "clib-detail", key: "detail", title: view.error }, view.error),
        h("div", { className: "clib-loading", key: "hint" }, t("reloadHint")),
        h("button", { type: "button", className: "clib-btn", key: "retry", onClick: () => void load() }, t("retry"))
      ])
    ]);
  }
  const activeProviders = selectedDistro !== null ? view.wslProviders[selectedDistro] ?? [] : view.providers;
  if (view.phase === "ready" && view.providers.length === 0) {
    return h("div", { className: "clib-page" }, [
      style,
      header,
      h("div", { className: "clib-loading", key: "empty" }, t("emptyHost"))
    ]);
  }
  const localConnectedCount = view.providers.filter((provider) => provider.connected).length;
  const connectedCount = activeProviders.filter((provider) => provider.connected).length;
  const hasPendingAction = Object.keys(pendingByRoute).length > 0;
  const hasWslTabs = view.wslDistros.length > 0 && guestDistro === null;
  return h("div", { className: "clib-page" }, [
    style,
    header,
    hasWslTabs ? h("div", { className: "clib-env-bar", key: "envs", role: "tablist" }, [
      h("button", {
        key: "local",
        type: "button",
        role: "tab",
        "aria-selected": selectedDistro === null,
        className: "clib-env-tab",
        "data-active": String(selectedDistro === null),
        onClick: () => void selectDistro(null)
      }, [
        h("span", { key: "l" }, view.env?.platform === "win32" ? t("envLocalWin") : t("envLocal")),
        localConnectedCount > 0 ? h("span", { key: "c", className: "clib-select-count" }, String(localConnectedCount)) : null
      ]),
      ...view.wslDistros.map((item) => {
        const distroProviders = view.wslProviders[item.name] ?? [];
        const distroConn = distroProviders.filter((p) => p.connected).length;
        const distroInstalled = distroProviders.filter((p) => p.status !== "missing").length;
        return h("button", {
          key: `wsl:${item.name}`,
          type: "button",
          role: "tab",
          "aria-selected": selectedDistro === item.name,
          className: "clib-env-tab",
          "data-active": String(selectedDistro === item.name),
          onClick: () => void selectDistro(item.name)
        }, [
          h("span", { key: "d", className: "clib-dot", "data-status": item.running ? "ready" : "missing" }),
          h("span", { key: "n" }, t("envWslTag", { distro: item.name })),
          distroConn > 0 ? h("span", { key: "c", className: "clib-select-count" }, String(distroConn)) : distroInstalled > 0 ? h("span", { key: "i", className: "clib-select-count", style: { opacity: 0.7 } }, String(distroInstalled)) : null
        ]);
      })
    ]) : null,
    selectedDistro !== null ? h("div", { className: "clib-env-note", key: "wslnote" }, t("envWslDesc", { distro: selectedDistro })) : null,
    h("div", { className: "clib-toolbar", key: "toolbar" }, [
      h(
        "span",
        { className: "clib-count", key: "count", role: "status" },
        t("connectedCount", { connected: connectedCount, total: activeProviders.length })
      ),
      h("button", {
        type: "button",
        className: "clib-btn",
        key: "refresh",
        disabled: busy || probingDistro !== null || hasPendingAction,
        onClick: () => void refresh()
      }, busy || probingDistro !== null ? t("refreshing") : t("refresh"))
    ]),
    view.forbidden ? h("div", { className: "clib-error", key: "forbidden", role: "alert" }, [
      h("div", { key: "m" }, t("needReload")),
      h("button", { type: "button", className: "clib-btn", key: "r", onClick: () => void load() }, t("retry"))
    ]) : null,
    view.error !== null && !view.forbidden ? h("div", {
      className: "clib-error",
      key: "actionerr",
      role: "alert",
      title: view.error
    }, [
      h("div", { key: "m" }, t(view.errorKind === "refresh" ? "refreshFailed" : "saveFailed"))
    ]) : null,
    probingDistro === selectedDistro && selectedDistro !== null ? h("div", { className: "clib-loading", key: "probing", role: "status" }, t("probingWsl", { distro: selectedDistro })) : h("div", { className: "clib-list", key: "list" }, activeProviders.map((provider) => h(ProviderCard, {
      key: `${selectedDistro ?? "local"}:${provider.id}`,
      provider,
      connected: provider.connected,
      pendingAction: pendingByRoute[provider.route] ?? null,
      busy,
      notice: noticesByRoute[provider.route] ?? null,
      checkingLogin: checkingLoginByRoute[provider.route] === true,
      watchingLogin: provider.route in watchingLoginByRoute,
      t,
      now,
      onToggle: (route, next) => void toggle(route, next),
      onInstall: (route) => void runPackageAction(route, "install"),
      onUpdate: (route) => void runPackageAction(route, "update"),
      onLogin: (route) => void runPackageAction(route, "login"),
      onCheckLogin: (route) => void checkLoginNow(route, selectedDistro, { manual: true }),
      onDismissNotice: (route) => dismissNotice(route)
    })))
  ]);
}
function patchProviderHiddenModels(state, route, distro, modelId, visible) {
  const updateList = (list) => (list ?? []).map((provider) => {
    if (provider.route !== route) return provider;
    const next = new Set(Array.isArray(provider.hiddenModels) ? provider.hiddenModels : []);
    if (visible) next.delete(modelId);
    else next.add(modelId);
    return { ...provider, hiddenModels: [...next] };
  });
  if (distro !== null && distro !== void 0) {
    return {
      ...state,
      wslProviders: {
        ...state.wslProviders,
        [distro]: updateList(state.wslProviders?.[distro])
      }
    };
  }
  return { ...state, providers: updateList(state.providers) };
}
function replaceProvidersHiddenModels(state, hiddenByRoute) {
  const updateList = (list) => (list ?? []).map((provider) => {
    if (!hiddenByRoute.has(provider.route)) return provider;
    return { ...provider, hiddenModels: [...hiddenByRoute.get(provider.route)] };
  });
  const nextWsl = {};
  for (const [distro, list] of Object.entries(state.wslProviders ?? {})) {
    nextWsl[distro] = updateList(list);
  }
  return {
    ...state,
    providers: updateList(state.providers),
    wslProviders: nextWsl
  };
}
function BridgeFooter({ t }) {
  const [state, setState] = React.useState({ phase: "loading", providers: [], wslProviders: {} });
  const [expandedByRoute, setExpandedByRoute] = React.useState({});
  const [pendingByKey, setPendingByKey] = React.useState({});
  const [pendingByRoute, setPendingByRoute] = React.useState({});
  const [bulkPending, setBulkPending] = React.useState(false);
  const [actionError, setActionError] = React.useState(null);
  const mountedRef = React.useRef(true);
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  React.useEffect(() => {
    let disposed = false;
    void (async () => {
      try {
        const body2 = await request("GET");
        if (!disposed) {
          setState({
            phase: "ready",
            providers: body2.state?.providers ?? [],
            wslProviders: body2.state?.wslProviders ?? {}
          });
        }
      } catch {
        if (!disposed) setState({ phase: "error", providers: [], wslProviders: {} });
      }
    })();
    return () => {
      disposed = true;
    };
  }, []);
  const connected = [
    ...state.providers.filter((provider) => provider.connected).map((p) => ({ ...p, label: p.name, distro: null })),
    ...Object.entries(state.wslProviders ?? {}).flatMap(([distro, list]) => (list ?? []).filter((p) => p.connected).map((p) => ({ ...p, label: `${p.name} (WSL: ${distro})`, distro })))
  ];
  const connectedEntries = connected.map((provider) => {
    const models = provider.availableModels ?? provider.models ?? [];
    const hiddenSet = new Set(Array.isArray(provider.hiddenModels) ? provider.hiddenModels : []);
    const totalCount = models.length;
    const visibleCount = models.filter((model) => !hiddenSet.has(model.id)).length;
    const toggleable = totalCount > 0 && provider.signedIn !== false;
    return { provider, models, hiddenSet, totalCount, visibleCount, toggleable };
  });
  const toggleableEntries = connectedEntries.filter((entry) => entry.toggleable);
  const totalModelsAll = toggleableEntries.reduce((sum, entry) => sum + entry.totalCount, 0);
  const visibleModelsAll = toggleableEntries.reduce((sum, entry) => sum + entry.visibleCount, 0);
  const anySinglePending = Object.keys(pendingByKey).length > 0;
  const anyRoutePending = Object.keys(pendingByRoute).length > 0;
  const globalBusy = bulkPending || anyRoutePending || anySinglePending;
  const toggleExpand = (route) => {
    setExpandedByRoute((current) => ({ ...current, [route]: current[route] !== true }));
  };
  const toggleModel = async (provider, modelId, nextVisible) => {
    const key = `${provider.route}\0${modelId}`;
    if (bulkPending || pendingByRoute[provider.route] === true || pendingByKey[key] === true) return;
    setPendingByKey((current) => ({ ...current, [key]: true }));
    setActionError(null);
    setState((current) => patchProviderHiddenModels(current, provider.route, provider.distro, modelId, nextVisible));
    try {
      const payload = {
        action: "set-model-visibility",
        route: provider.route,
        modelId,
        visible: nextVisible,
        ...provider.distro !== null && provider.distro !== void 0 ? { distro: provider.distro } : {}
      };
      const body2 = await request("POST", payload);
      if (!mountedRef.current) return;
      if (body2?.state !== void 0 && body2.state !== null) {
        setState({
          phase: "ready",
          providers: body2.state.providers ?? [],
          wslProviders: body2.state.wslProviders ?? {}
        });
      }
    } catch (error) {
      if (!mountedRef.current) return;
      setState((current) => patchProviderHiddenModels(current, provider.route, provider.distro, modelId, !nextVisible));
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      if (mountedRef.current) {
        setPendingByKey((current) => {
          if (!(key in current)) return current;
          const next = { ...current };
          delete next[key];
          return next;
        });
      }
    }
  };
  const toggleProviderModels = async (provider, models, nextVisible) => {
    const routePrefix = `${provider.route}\0`;
    const hasPendingModel = Object.keys(pendingByKey).some((key) => key.startsWith(routePrefix));
    if (bulkPending || pendingByRoute[provider.route] === true || hasPendingModel || models.length === 0) return;
    const prevHidden = Array.isArray(provider.hiddenModels) ? [...provider.hiddenModels] : [];
    const modelIds = models.map((model) => model.id);
    const nextHidden = nextVisible ? [] : [.../* @__PURE__ */ new Set([...prevHidden, ...modelIds])];
    setPendingByRoute((current) => ({ ...current, [provider.route]: true }));
    setActionError(null);
    setState((current) => replaceProvidersHiddenModels(current, /* @__PURE__ */ new Map([[provider.route, nextHidden]])));
    try {
      const payload = {
        action: "set-models-visibility",
        route: provider.route,
        visible: nextVisible,
        ...nextVisible ? {} : { modelIds },
        ...provider.distro !== null && provider.distro !== void 0 ? { distro: provider.distro } : {}
      };
      const body2 = await request("POST", payload);
      if (!mountedRef.current) return;
      if (body2?.state !== void 0 && body2.state !== null) {
        setState({
          phase: "ready",
          providers: body2.state.providers ?? [],
          wslProviders: body2.state.wslProviders ?? {}
        });
      }
    } catch (error) {
      if (!mountedRef.current) return;
      setState((current) => replaceProvidersHiddenModels(current, /* @__PURE__ */ new Map([[provider.route, prevHidden]])));
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      if (mountedRef.current) {
        setPendingByRoute((current) => {
          if (!(provider.route in current)) return current;
          const next = { ...current };
          delete next[provider.route];
          return next;
        });
      }
    }
  };
  const toggleAllProvidersModels = async (entries, nextVisible) => {
    if (globalBusy || entries.length === 0) return;
    const prevMap = /* @__PURE__ */ new Map();
    const nextMap = /* @__PURE__ */ new Map();
    const targets = [];
    for (const { provider, models } of entries) {
      const prevHidden = Array.isArray(provider.hiddenModels) ? [...provider.hiddenModels] : [];
      const modelIds = models.map((model) => model.id);
      prevMap.set(provider.route, prevHidden);
      nextMap.set(provider.route, nextVisible ? [] : [.../* @__PURE__ */ new Set([...prevHidden, ...modelIds])]);
      targets.push({
        route: provider.route,
        ...provider.distro !== null && provider.distro !== void 0 ? { distro: provider.distro } : {},
        ...nextVisible ? {} : { modelIds }
      });
    }
    setBulkPending(true);
    setActionError(null);
    setState((current) => replaceProvidersHiddenModels(current, nextMap));
    try {
      const body2 = await request("POST", {
        action: "set-models-visibility",
        visible: nextVisible,
        targets
      });
      if (!mountedRef.current) return;
      if (body2?.state !== void 0 && body2.state !== null) {
        setState({
          phase: "ready",
          providers: body2.state.providers ?? [],
          wslProviders: body2.state.wslProviders ?? {}
        });
      }
    } catch (error) {
      if (!mountedRef.current) return;
      setState((current) => replaceProvidersHiddenModels(current, prevMap));
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      if (mountedRef.current) setBulkPending(false);
    }
  };
  const body = state.phase === "loading" ? h("div", { className: "clib-loading", key: "loading", role: "status" }, t("readingHost")) : state.phase === "error" ? h("div", { className: "clib-loading", key: "error", role: "alert" }, t("loadFailed")) : connectedEntries.length === 0 ? h("div", { className: "clib-loading", key: "empty" }, t("modelsEmpty")) : h("div", { className: "clib-footer-list", key: "list" }, connectedEntries.map(({ provider, models, hiddenSet, totalCount, visibleCount, toggleable }) => {
    const expanded = expandedByRoute[provider.route] === true;
    const panelId = `clib-footer-models-${provider.route}`;
    const routePrefix = `${provider.route}\0`;
    const hasPendingModel = Object.keys(pendingByKey).some((key) => key.startsWith(routePrefix));
    const providerBulkBusy = bulkPending || pendingByRoute[provider.route] === true;
    const providerActionBusy = providerBulkBusy || hasPendingModel;
    const countLabel = totalCount === 0 && provider.probed === false ? t("modelsReading") : hiddenSet.size > 0 && visibleCount < totalCount ? t("modelsVisibleCount", { visible: visibleCount, total: totalCount }) : t("modelsCount", { count: totalCount });
    const panelBody = totalCount === 0 && provider.probed === false ? h("div", { className: "clib-hint", key: "reading", role: "status", style: { padding: "6px 0" } }, t("modelsReading")) : provider.signedIn === false ? h("div", { className: "clib-hint", key: "signin", style: { padding: "6px 0" } }, t("modelsNeedSignIn", { cmd: provider.loginHint ?? provider.name })) : totalCount === 0 ? h("div", { className: "clib-hint", key: "empty", style: { padding: "6px 0" } }, t("noModels")) : h("div", { className: "clib-footer-models", key: "models" }, models.map((model) => {
      const visible = !hiddenSet.has(model.id);
      const key = `${provider.route}\0${model.id}`;
      const pending = providerBulkBusy || pendingByKey[key] === true;
      const display = modelName(model);
      const toggleLabel = t(visible ? "modelToggleHide" : "modelToggleShow", { name: display });
      return h("div", {
        className: "clib-footer-model-row",
        key: model.id,
        "data-visible": visible ? "true" : "false"
      }, [
        h("div", { className: "clib-footer-model-info", key: "info" }, [
          h("span", { className: "clib-footer-model-name", key: "n" }, display),
          display === model.id ? null : h("span", { className: "clib-footer-model-id", key: "i" }, model.id)
        ]),
        h("button", {
          key: "switch",
          type: "button",
          role: "switch",
          className: "clib-model-switch",
          "aria-checked": visible ? "true" : "false",
          "aria-label": toggleLabel,
          title: toggleLabel,
          disabled: pending,
          onClick: () => void toggleModel(provider, model.id, !visible)
        }, h("span", { className: "clib-model-switch-thumb", "aria-hidden": true }))
      ]);
    }));
    return h("div", {
      className: "clib-footer-group",
      key: provider.route,
      "data-expanded": expanded ? "true" : "false"
    }, [
      h("div", { className: "clib-footer-group-head", key: "head" }, [
        h("button", {
          key: "trigger",
          type: "button",
          className: "clib-footer-trigger",
          "aria-expanded": expanded ? "true" : "false",
          "aria-controls": panelId,
          onClick: () => toggleExpand(provider.route)
        }, [
          h("span", { className: "clib-footer-provider", key: "p" }, provider.label),
          h("span", { className: "clib-footer-trigger-meta", key: "meta" }, [
            h("span", { className: "clib-footer-model", key: "m" }, countLabel),
            h("svg", {
              key: "caret",
              className: "clib-footer-caret",
              viewBox: "0 0 12 12",
              "aria-hidden": true,
              style: { transform: expanded ? "rotate(180deg)" : "none" }
            }, h("path", {
              d: "M2.5 4.5L6 8l3.5-3.5",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: 1.5,
              strokeLinecap: "round",
              strokeLinejoin: "round"
            }))
          ])
        ]),
        toggleable ? h("div", { className: "clib-footer-group-actions", key: "actions" }, [
          visibleCount < totalCount ? h("button", {
            key: "show-all",
            type: "button",
            className: "clib-footer-action",
            "data-action": "provider-show-all",
            "aria-label": t("providerModelsShowAll", { name: provider.label }),
            title: t("providerModelsShowAll", { name: provider.label }),
            disabled: providerActionBusy,
            onClick: () => void toggleProviderModels(provider, models, true)
          }, t("modelsShowAll")) : null,
          visibleCount > 0 ? h("button", {
            key: "hide-all",
            type: "button",
            className: "clib-footer-action",
            "data-action": "provider-hide-all",
            "aria-label": t("providerModelsHideAll", { name: provider.label }),
            title: t("providerModelsHideAll", { name: provider.label }),
            disabled: providerActionBusy,
            onClick: () => void toggleProviderModels(provider, models, false)
          }, t("modelsHideAll")) : null
        ]) : null
      ]),
      expanded ? h("div", {
        key: "panel",
        id: panelId,
        className: "clib-footer-panel",
        role: "region",
        "aria-label": provider.label
      }, panelBody) : null
    ]);
  }));
  return h("div", { className: "clib-footer-card" }, [
    h("style", { key: "style" }, settings_default),
    h("div", { className: "clib-head", key: "head" }, [
      h("div", { className: "clib-footer-head-row", key: "row" }, [
        h("div", { className: "clib-title", key: "t" }, t("modelsTitle")),
        state.phase === "ready" && toggleableEntries.length > 1 && totalModelsAll > 0 ? h("div", { className: "clib-footer-head-actions", key: "actions" }, [
          visibleModelsAll < totalModelsAll ? h("button", {
            key: "show-all",
            type: "button",
            className: "clib-footer-action",
            "data-action": "all-show-all",
            "aria-label": t("allCliModelsShowAll"),
            title: t("allCliModelsShowAll"),
            disabled: globalBusy,
            onClick: () => void toggleAllProvidersModels(toggleableEntries, true)
          }, t("modelsShowAll")) : null,
          visibleModelsAll > 0 ? h("button", {
            key: "hide-all",
            type: "button",
            className: "clib-footer-action",
            "data-action": "all-hide-all",
            "aria-label": t("allCliModelsHideAll"),
            title: t("allCliModelsHideAll"),
            disabled: globalBusy,
            onClick: () => void toggleAllProvidersModels(toggleableEntries, false)
          }, t("modelsHideAll")) : null
        ]) : null
      ]),
      h("div", { className: "clib-desc", key: "d" }, t("modelsDesc"))
    ]),
    actionError !== null ? h("div", { className: "clib-error", key: "actionerr", role: "alert", title: actionError }, [
      h("div", { key: "m" }, t("saveFailed"))
    ]) : null,
    body
  ]);
}
function BridgeIcon({ size }) {
  const edge = Number.isFinite(size) && size > 0 ? size : 16;
  return h("svg", {
    viewBox: "0 0 16 16",
    width: edge,
    height: edge,
    "aria-hidden": true,
    focusable: "false",
    style: { display: "block" }
  }, [
    h("path", {
      key: "a",
      d: "M5.2 1.8v3.1M10.8 1.8v3.1",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.4,
      strokeLinecap: "round"
    }),
    h("rect", {
      key: "b",
      x: 1.9,
      y: 4.9,
      width: 12.2,
      height: 9.3,
      rx: 2.6,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.4
    }),
    h("path", {
      key: "c",
      d: "M4.6 9.4h2.2M9.2 9.4h2.2M6.1 12.2h3.8",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.2,
      strokeLinecap: "round"
    })
  ]);
}

// plugins/cli-bridge/src/client/components/steering-status.js
function SteeringStatus({ useProjection, useSession, t }) {
  const inbox = useProjection("inbox");
  const running = useSession((session) => session.running);
  const pending = inbox?.["next-step"]?.some((message) => message.source.kind === "user");
  return h(
    "div",
    { className: "clib-steering-status", role: "status" },
    pending ? t(running ? "steeringWaitingForStep" : "steeringWaitingForSession") : null
  );
}

// plugins/cli-bridge/src/client/features/cli-commands.js
function vendorOf(route) {
  return /^dsh-workbench-(?:wsl-.+-)?(codex|claude|grok|antigravity)$/.exec(route)?.[1];
}
function commandRows(vendor, data, catalog, t) {
  const rows = [];
  const native = (name, description, hint) => rows.push({ name: "cli-" + name, description, hint });
  if (vendor === "codex") {
    native("review", t("cliReview"), "base main | commit SHA");
    if (data?.nativeId) native("fork", t("cliFork"));
  }
  if (vendor === "antigravity") native("model", t("cliModel"), "MODEL PROMPT");
  for (const c of data?.commands ?? []) {
    if (!rows.some((row) => row.name === "cli-" + c.name)) native(c.name, c.description || vendor, c.hint);
  }
  const local = {
    claude: ["!git status", "/rewind", "/tasks", "/diff", "/remote-control", "Ctrl+B", "Ctrl+T", "Esc Esc"],
    antigravity: ["/swarm", "/swarm board", "/teamwork", "/plan", "/tasks", "/voice", "/rewind", "/model", "Ctrl+R", "Alt+S", "Alt+J", "Ctrl+K"],
    grok: ["/workflow runs", "&", ...(catalog?.workflows ?? []).map((name) => "/" + name)],
    codex: ["/review", "/fork", "/resume", "/diff"]
  };
  for (const token of local[vendor] ?? []) {
    rows.push({ name: "terminal-" + token.replace(/^\//, "").replaceAll(" ", "-"), description: t("cliTerminal"), value: token });
  }
  return [...new Map(rows.map((c) => [c.name, c])).values()];
}
function cliSource(menus) {
  return {
    trigger: "/",
    name: "CLI",
    order: 25,
    async candidates({ sessionId }, req) {
      const menu = menus.get(sessionId);
      if (!menu || req.position !== "leading") return [];
      const q2 = req.query.toLowerCase();
      return menu.rows.filter((c) => c.name.toLowerCase().includes(q2));
    },
    onPick({ session, candidate }) {
      const menu = menus.get(session.sessionId);
      if (!menu?.rows.some((c) => c.name === candidate.name && c.value === candidate.value)) return;
      if (candidate.value) {
        menu.view(candidate.value);
        return { text: "" };
      }
      return { text: "/" + candidate.name + " " };
    }
  };
}

// plugins/cli-bridge/src/client/stores/native-terminal.js
var PREFS_KEY = "dsh-workbench.cli-bridge.native-terminal.prefs.v1";
var TABS_KEY = "dsh-workbench.cli-bridge.native-terminal.tabs.v1";
var MAX_SESSION_PREFS = 64;
var MAX_SESSION_TABS = 32;
var VALID_NATIVE_ID = /^[a-zA-Z0-9_][a-zA-Z0-9._-]{0,127}$/;
var VALID_TERMINAL_ID = /^[\w-]{1,128}$/;
var VENDOR_BINS = {
  codex: "codex",
  claude: "claude",
  grok: "grok",
  antigravity: "agy"
};
function parseRouteTarget(route) {
  if (typeof route !== "string") return null;
  const match = /^dsh-workbench-(?:wsl-(.+)-)?(codex|claude|grok|antigravity)$/.exec(route);
  if (match === null) return null;
  return {
    vendor: match[2],
    wslSlug: match[1] ?? null
  };
}
function parseWslCwd(rawCwd) {
  if (typeof rawCwd !== "string" || rawCwd.trim() === "") return null;
  const normalized = rawCwd.trim().replace(/\//g, "\\");
  const match = /^\\\\wsl(?:\.localhost|\$)\\([^\\]+)(?:\\(.*))?$/i.exec(normalized);
  if (match === null) return null;
  const distro = match[1];
  const rest = (match[2] ?? "").replace(/\\+/g, "/").replace(/^\/+|\/+$/g, "");
  return { distro, linuxPath: rest === "" ? "/" : `/${rest}` };
}
function isPosixShellPath(shellPath) {
  if (typeof shellPath !== "string" || shellPath.trim() === "") return false;
  const s15 = shellPath.trim();
  return s15.startsWith("/");
}
function quoteWinArg(value) {
  const s15 = String(value ?? "");
  if (/^[A-Za-z0-9._:/~-]+$/.test(s15)) return s15;
  return '"' + s15 + '"';
}
function executable(path, shellPath, wsl) {
  if (/[\x00-\x1f\x7f]/.test(path)) return null;
  if (isPosixShellPath(shellPath)) return "'" + path.replaceAll("'", "'\\''") + "'";
  if (wsl || /(?:^|[\\/])cmd(?:\.exe)?$/i.test(shellPath)) {
    return /["%!$`]/.test(path) ? null : quoteWinArg(path);
  }
  return "& '" + path.replaceAll("'", "''") + "'";
}
function buildCliLaunchCommand({ vendor, route, nativeId, cwd, shellPath, binPath } = {}) {
  const parsed = parseRouteTarget(route);
  const resolvedVendor = vendor || parsed?.vendor || null;
  const bin = resolvedVendor ? VENDOR_BINS[resolvedVendor] : null;
  if (!bin) return null;
  const validId = typeof nativeId === "string" && VALID_NATIVE_ID.test(nativeId) ? nativeId : null;
  if (nativeId != null && !validId) return null;
  const wslCwd = parseWslCwd(cwd);
  const wslSlug = parsed?.wslSlug ?? null;
  const needsWslWrapper = !isPosixShellPath(shellPath) && (wslCwd !== null || wslSlug !== null);
  const launch = binPath ? executable(binPath, shellPath, needsWslWrapper) : bin;
  if (!launch) return null;
  const desktopCodex = resolvedVendor === "codex" && !needsWslWrapper && /[\\/]WindowsApps[\\/]OpenAI\.Codex_[^\\/]+[\\/]app[\\/]resources[\\/]codex\.exe$/i.test(binPath);
  const args = (desktopCodex ? " --no-daemon" : "") + (validId ? (resolvedVendor === "codex" ? " resume " : " --resume ") + validId : "");
  const baseCmd = launch + args;
  if (needsWslWrapper) {
    const distro = wslCwd?.distro ?? wslSlug;
    const safeDistro = typeof distro === "string" && /^[A-Za-z0-9._-]+$/.test(distro) ? distro : null;
    if (!safeDistro || /[\x00-\x1f\x7f"%!$`]/.test(wslCwd?.linuxPath ?? "")) return null;
    const cdPart = wslCwd?.linuxPath ? ` --cd ${quoteWinArg(wslCwd.linuxPath)}` : "";
    return {
      command: `wsl.exe -d ${safeDistro}${cdPart} -- ${baseCmd}`,
      display: `${bin}${args} (${safeDistro})`,
      resumed: validId !== null,
      wslDistro: safeDistro
    };
  }
  return {
    command: baseCmd,
    display: bin + args,
    resumed: validId !== null,
    wslDistro: wslCwd?.distro ?? null
  };
}
function defaultPrefs() {
  return { defaultOn: false, sessions: {} };
}
function readStorageJson(key) {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === "") return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function writeStorageJson(key, value) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
  }
}
function sanitizePrefs(raw) {
  if (raw === null || typeof raw !== "object") return defaultPrefs();
  const defaultOn = raw.defaultOn === true;
  const sessions = {};
  if (raw.sessions !== null && typeof raw.sessions === "object") {
    const entries = Object.entries(raw.sessions);
    const slice = entries.slice(-MAX_SESSION_PREFS);
    for (const [sid, val] of slice) {
      if (typeof sid === "string" && sid !== "" && typeof val === "boolean") {
        sessions[sid] = val;
      }
    }
  }
  return { defaultOn, sessions };
}
function sanitizeTab(raw) {
  if (raw === null || typeof raw !== "object") return null;
  const id = typeof raw.id === "string" && raw.id !== "" ? raw.id : null;
  const terminalId = typeof raw.terminalId === "string" && VALID_TERMINAL_ID.test(raw.terminalId) ? raw.terminalId : null;
  if (id === null || terminalId === null) return null;
  const kind = raw.kind === "shell" ? "shell" : "cli";
  return {
    id,
    terminalId,
    kind,
    nativeId: typeof raw.nativeId === "string" && VALID_NATIVE_ID.test(raw.nativeId) ? raw.nativeId : null,
    messageId: typeof raw.messageId === "string" ? raw.messageId : null,
    vendor: typeof raw.vendor === "string" ? raw.vendor : null,
    route: typeof raw.route === "string" ? raw.route : null,
    label: typeof raw.label === "string" && raw.label.trim() !== "" ? raw.label.trim() : kind === "shell" ? "Shell" : raw.vendor || "CLI"
  };
}
function sanitizeTabsMap(raw) {
  const result = {};
  if (raw === null || typeof raw !== "object") return result;
  const entries = Object.entries(raw).slice(-MAX_SESSION_TABS);
  for (const [sid, rec] of entries) {
    if (typeof sid !== "string" || sid === "" || rec === null || typeof rec !== "object") continue;
    const tabs = Array.isArray(rec.tabs) ? rec.tabs.map(sanitizeTab).filter(Boolean).slice(0, 8) : [];
    if (tabs.length === 0) continue;
    const activeId = typeof rec.activeId === "string" && tabs.some((t) => t.id === rec.activeId) ? rec.activeId : tabs[0].id;
    result[sid] = { activeId, tabs };
  }
  return result;
}
function createNativeTerminalStore({ read = readStorageJson, write = writeStorageJson } = {}) {
  let state = {
    prefs: sanitizePrefs(read(PREFS_KEY)),
    tabsBySession: sanitizeTabsMap(read(TABS_KEY))
  };
  const listeners = /* @__PURE__ */ new Set();
  const emit = () => {
    for (const listener of listeners) {
      try {
        listener();
      } catch {
      }
    }
  };
  const getSnapshot = () => state;
  const subscribe = (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const persistPrefs = (prefs) => {
    const entries = Object.entries(prefs.sessions);
    const trimmed = entries.length > MAX_SESSION_PREFS ? Object.fromEntries(entries.slice(-MAX_SESSION_PREFS)) : prefs.sessions;
    const nextPrefs = { defaultOn: prefs.defaultOn === true, sessions: trimmed };
    state = { ...state, prefs: nextPrefs };
    write(PREFS_KEY, nextPrefs);
    emit();
  };
  const persistTabs = (tabsBySession) => {
    const entries = Object.entries(tabsBySession);
    const trimmed = entries.length > MAX_SESSION_TABS ? Object.fromEntries(entries.slice(-MAX_SESSION_TABS)) : tabsBySession;
    state = { ...state, tabsBySession: trimmed };
    write(TABS_KEY, trimmed);
    emit();
  };
  const isActive = (sessionId) => {
    if (typeof sessionId !== "string" || sessionId === "") return state.prefs.defaultOn;
    if (Object.prototype.hasOwnProperty.call(state.prefs.sessions, sessionId)) {
      return state.prefs.sessions[sessionId] === true;
    }
    return state.prefs.defaultOn;
  };
  const setActive = (sessionId, enabled, { updateDefault = true } = {}) => {
    const next = Boolean(enabled);
    const nextSessions = { ...state.prefs.sessions };
    if (typeof sessionId === "string" && sessionId !== "") {
      delete nextSessions[sessionId];
      nextSessions[sessionId] = next;
    }
    persistPrefs({
      defaultOn: updateDefault ? next : state.prefs.defaultOn,
      sessions: nextSessions
    });
  };
  const toggle = (sessionId) => {
    const next = !isActive(sessionId);
    setActive(sessionId, next, { updateDefault: true });
    return next;
  };
  const getTabs = (sessionId) => {
    if (typeof sessionId !== "string" || sessionId === "") return null;
    return state.tabsBySession[sessionId] ?? null;
  };
  const setTabs = (sessionId, record) => {
    if (typeof sessionId !== "string" || sessionId === "") return;
    const nextMap = { ...state.tabsBySession };
    delete nextMap[sessionId];
    if (record !== null && record !== void 0 && Array.isArray(record.tabs) && record.tabs.length > 0) {
      const tabs = record.tabs.map(sanitizeTab).filter(Boolean).slice(0, 8);
      if (tabs.length > 0) {
        const activeId = tabs.some((t) => t.id === record.activeId) ? record.activeId : tabs[0].id;
        nextMap[sessionId] = { activeId, tabs };
      }
    }
    persistTabs(nextMap);
  };
  return {
    getSnapshot,
    subscribe,
    isActive,
    setActive,
    toggle,
    getTabs,
    setTabs
  };
}
var nativeTerminalStore = createNativeTerminalStore();

// plugins/cli-bridge/src/client/components/cli-activity.js
var { useState, useEffect } = React;
function Question({ item, submit, busy, t }) {
  const [values, set] = useState(() => item.questions.map(() => []));
  const [custom, write] = useState({});
  const answers = values.map((v2, i) => custom[i]?.trim() ? [...v2, custom[i]] : v2);
  return /* @__PURE__ */ React.createElement("div", { className: "clib-questions" }, item.questions.map((q2, i) => /* @__PURE__ */ React.createElement("fieldset", { key: i }, /* @__PURE__ */ React.createElement("legend", null, String(q2.header ?? ""), " \xB7 ", q2.question), q2.options?.map((o2, k) => /* @__PURE__ */ React.createElement("label", { key: k }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: q2.multiSelect ? "checkbox" : "radio",
      name: item.id + i,
      checked: values[i].includes(o2.label),
      onChange: () => {
        if (!q2.multiSelect) write({ ...custom, [i]: "" });
        set(values.map((v2, j2) => i !== j2 ? v2 : !q2.multiSelect ? [o2.label] : v2.includes(o2.label) ? v2.filter((x) => x !== o2.label) : [...v2, o2.label]));
      }
    }
  ), /* @__PURE__ */ React.createElement("b", null, o2.label), " ", String(o2.description ?? ""))), (!q2.options?.length || q2.isOther !== false) && /* @__PURE__ */ React.createElement(
    "input",
    {
      type: q2.isSecret ? "password" : "text",
      autoComplete: "off",
      placeholder: t("cliOther"),
      value: custom[i] ?? "",
      onChange: (e) => {
        if (!q2.multiSelect) set(values.map((v2, j2) => i === j2 ? [] : v2));
        write({ ...custom, [i]: e.target.value });
      }
    }
  ))), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: busy || answers.some((v2) => !v2.length), onClick: () => submit(item.id, answers) }, t("cliReply")), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: busy, onClick: () => submit(item.id, null) }, t("cliCancel")));
}
function Resource({ block }) {
  if (block?.type === "diff") return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, String(block.path ?? "")), block.oldText != null && /* @__PURE__ */ React.createElement("pre", { className: "clib-before" }, String(block.oldText)), /* @__PURE__ */ React.createElement("pre", { className: "clib-after" }, String(block.newText ?? "")));
  const value = block?.content ?? block;
  const item = value?.resource ?? value;
  if (item?.type === "image" && /^image\/(png|jpeg|gif|webp)$/.test(item.mimeType)) {
    return /* @__PURE__ */ React.createElement("img", { alt: item.mimeType, src: "data:" + item.mimeType + ";base64," + item.data });
  }
  return /* @__PURE__ */ React.createElement("pre", null, String(item?.text ?? item?.uri ?? JSON.stringify(item, null, 2)));
}
function Output({ row }) {
  if (row.id === "turn:diff") return /* @__PURE__ */ React.createElement("pre", null, row.text.split("\n").map((line, i) => /* @__PURE__ */ React.createElement("span", { key: i, className: line.startsWith("+") ? "clib-after" : line.startsWith("-") ? "clib-before" : "" }, line + "\n")));
  if (!row.text.startsWith("{") && !row.text.startsWith("[")) return /* @__PURE__ */ React.createElement("pre", null, row.text);
  return row.text.trimEnd().split("\n").map((line, i) => {
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      return /* @__PURE__ */ React.createElement("pre", { key: i }, line);
    }
    if (value?.type === "image") return /* @__PURE__ */ React.createElement(Resource, { key: i, block: value });
    const content = Array.isArray(value) ? value : value?.content;
    if (!Array.isArray(content)) return /* @__PURE__ */ React.createElement("pre", { key: i }, JSON.stringify(value, null, 2));
    const rest = Array.isArray(value) ? {} : { ...value, content: void 0 };
    return /* @__PURE__ */ React.createElement("div", { key: i }, JSON.stringify(rest) !== "{}" && /* @__PURE__ */ React.createElement("pre", null, JSON.stringify(rest, null, 2)), content.map((b2, j2) => /* @__PURE__ */ React.createElement(Resource, { key: j2, block: b2 })));
  });
}
function Log({ row, cancel, t }) {
  const [open, set] = useState(false);
  let child;
  if (cancel && row.id.startsWith("agent:") && ["running", "requires_action"].includes(row.status)) {
    try {
      child = JSON.parse(row.text);
    } catch {
    }
  }
  return /* @__PURE__ */ React.createElement("details", { onToggle: (e) => set(e.currentTarget.open) }, /* @__PURE__ */ React.createElement("summary", null, row.status, " \xB7 ", row.title), child?.capabilities?.cancel && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => cancel(child.sessionId) }, t("cliStopAgent")), open && /* @__PURE__ */ React.createElement(Output, { row }));
}
function Panel({ sessionId, route, running, vendor, menus, t }) {
  const [data, set] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [tab, show] = useState("");
  const [input, type] = useState("");
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const [legacy, setLegacy] = useState(false);
  const [revision, refresh] = useState(0);
  const details = tab === "log";
  const send2 = (action, fields) => request("POST", { sessionId, route, action, ...fields });
  useEffect(() => {
    let stopped = false, timer, cursor;
    async function poll() {
      try {
        const { activity } = await send2("cli-activity", { ...cursor, details });
        if (stopped) return;
        setLegacy(false);
        if (!activity?.unchanged) {
          set(activity);
          cursor = { id: activity?.id, version: activity?.version, running: activity?.running };
        }
      } catch (e) {
        if (stopped) return;
        if (/unknown action.*cli-activity/.test(e.message)) {
          setLegacy(true);
          return;
        }
        if (!stopped) report(e.message);
      }
      if (!stopped && (running || cursor?.running || details)) timer = setTimeout(poll, running ? 850 : 2400);
    }
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [running, details, revision]);
  useEffect(() => {
    if (vendor !== "grok" || legacy) return;
    let stopped = false;
    send2("cli-catalog").then((r) => {
      if (!stopped) setCatalog(r.catalog);
    }).catch(() => {
    });
    return () => {
      stopped = true;
    };
  }, [vendor, legacy]);
  const rows = commandRows(vendor, data, catalog, t).filter((c) => !legacy || c.value);
  useEffect(() => {
    const menu = {
      rows,
      view(value) {
        if (typeof value === "string" && value !== "") {
          try {
            void navigator.clipboard?.writeText?.(value);
          } catch {
          }
        }
        nativeTerminalStore.setActive(sessionId, true, { updateDefault: false });
      }
    };
    menus.set(sessionId, menu);
    return () => {
      if (menus.get(sessionId) === menu) menus.delete(sessionId);
    };
  }, [data, catalog, t, legacy, sessionId]);
  const run = async (fn2) => {
    wait(true);
    report("");
    try {
      await fn2();
      refresh((v2) => v2 + 1);
    } catch (e) {
      report(e.message);
    } finally {
      wait(false);
    }
  };
  const reply = (requestId, answers) => run(() => send2("cli-answer", { id: data.id, requestId, answers }));
  const plan = Array.isArray(data?.plan) ? data.plan : [];
  const current = plan.find((x) => /in.progress/i.test(x?.status));
  return /* @__PURE__ */ React.createElement("div", { className: "clib-activity", onKeyDown: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { className: "clib-tabs" }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-expanded": details, onClick: () => show(details ? "" : "log") }, vendor, " \xB7 ", t("cliLog"), " ", data?.count || ""), /* @__PURE__ */ React.createElement("span", null, String(current?.step ?? current?.content ?? ""))), error && /* @__PURE__ */ React.createElement("div", { role: "alert" }, error, " ", /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => report("") }, "\xD7")), data?.questions?.map((item) => /* @__PURE__ */ React.createElement(Question, { key: item.id, ...{ item, submit: reply, busy, t } })), details && /* @__PURE__ */ React.createElement("section", null, data?.canSteer && /* @__PURE__ */ React.createElement("div", { className: "clib-tabs" }, /* @__PURE__ */ React.createElement("input", { value: input, onChange: (e) => type(e.target.value), placeholder: t("cliSteerHint") }), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: busy || !input.trim(), onClick: () => run(async () => {
    await send2("cli-steer", { id: data.id, text: input });
    type("");
  }) }, t("cliSteer"))), data?.explanation && /* @__PURE__ */ React.createElement("p", null, String(data.explanation)), plan.map((p, i) => /* @__PURE__ */ React.createElement("div", { key: i }, p?.completed || p?.status === "completed" ? "\u2713" : p === current ? "\u25C9" : "\u25CB", " ", String(p?.content ?? p?.step ?? p?.text ?? ""))), data?.truncated && /* @__PURE__ */ React.createElement("p", null, t("cliLimit")), legacy ? /* @__PURE__ */ React.createElement("p", null, t("cliRestart")) : !data?.rows?.length && !plan.length && /* @__PURE__ */ React.createElement("p", null, t("cliEmpty")), data?.rows?.map((row) => /* @__PURE__ */ React.createElement(
    Log,
    {
      key: data.id + row.id,
      row,
      t,
      cancel: data.canCancel && !busy ? (childId) => run(() => send2("cli-cancel-child", { id: data.id, childId })) : null
    }
  )), rows.filter((c) => !c.value).map((c) => /* @__PURE__ */ React.createElement("div", { key: c.name }, /* @__PURE__ */ React.createElement("code", null, "/", c.name), " ", c.hint, " ", c.description))));
}
function CliActivity(props) {
  const { sessionId, subscribeModelDir, getDirectory, useProjection, useSession } = props;
  const route = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection)?.provider;
  const running = useSession((s15) => s15.running);
  const vendor = vendorOf(route);
  return vendor && sessionId ? /* @__PURE__ */ React.createElement(Panel, { key: sessionId + ":" + route, ...props, ...{ running, route, vendor } }) : null;
}

// node_modules/.pnpm/@xterm+xterm@6.0.0/node_modules/@xterm/xterm/lib/xterm.mjs
var zs = Object.defineProperty;
var Rl = Object.getOwnPropertyDescriptor;
var Ll = (s15, t) => {
  for (var e in t) zs(s15, e, { get: t[e], enumerable: true });
};
var M = (s15, t, e, i) => {
  for (var r = i > 1 ? void 0 : i ? Rl(t, e) : t, n = s15.length - 1, o2; n >= 0; n--) (o2 = s15[n]) && (r = (i ? o2(t, e, r) : o2(r)) || r);
  return i && r && zs(t, e, r), r;
};
var S = (s15, t) => (e, i) => t(e, i, s15);
var Gs = "Terminal input";
var mi = { get: () => Gs, set: (s15) => Gs = s15 };
var $s = "Too much output to announce, navigate to rows manually to read";
var _i = { get: () => $s, set: (s15) => $s = s15 };
function Al(s15) {
  return s15.replace(/\r?\n/g, "\r");
}
function kl(s15, t) {
  return t ? "\x1B[200~" + s15 + "\x1B[201~" : s15;
}
function Vs(s15, t) {
  s15.clipboardData && s15.clipboardData.setData("text/plain", t.selectionText), s15.preventDefault();
}
function qs(s15, t, e, i) {
  if (s15.stopPropagation(), s15.clipboardData) {
    let r = s15.clipboardData.getData("text/plain");
    Cn(r, t, e, i);
  }
}
function Cn(s15, t, e, i) {
  s15 = Al(s15), s15 = kl(s15, e.decPrivateModes.bracketedPasteMode && i.rawOptions.ignoreBracketedPasteMode !== true), e.triggerDataEvent(s15, true), t.value = "";
}
function Mn(s15, t, e) {
  let i = e.getBoundingClientRect(), r = s15.clientX - i.left - 10, n = s15.clientY - i.top - 10;
  t.style.width = "20px", t.style.height = "20px", t.style.left = `${r}px`, t.style.top = `${n}px`, t.style.zIndex = "1000", t.focus();
}
function Pn(s15, t, e, i, r) {
  Mn(s15, t, e), r && i.rightClickSelect(s15), t.value = i.selectionText, t.select();
}
function Ce(s15) {
  return s15 > 65535 ? (s15 -= 65536, String.fromCharCode((s15 >> 10) + 55296) + String.fromCharCode(s15 % 1024 + 56320)) : String.fromCharCode(s15);
}
function It(s15, t = 0, e = s15.length) {
  let i = "";
  for (let r = t; r < e; ++r) {
    let n = s15[r];
    n > 65535 ? (n -= 65536, i += String.fromCharCode((n >> 10) + 55296) + String.fromCharCode(n % 1024 + 56320)) : i += String.fromCharCode(n);
  }
  return i;
}
var er = class {
  constructor() {
    this._interim = 0;
  }
  clear() {
    this._interim = 0;
  }
  decode(t, e) {
    let i = t.length;
    if (!i) return 0;
    let r = 0, n = 0;
    if (this._interim) {
      let o2 = t.charCodeAt(n++);
      56320 <= o2 && o2 <= 57343 ? e[r++] = (this._interim - 55296) * 1024 + o2 - 56320 + 65536 : (e[r++] = this._interim, e[r++] = o2), this._interim = 0;
    }
    for (let o2 = n; o2 < i; ++o2) {
      let l = t.charCodeAt(o2);
      if (55296 <= l && l <= 56319) {
        if (++o2 >= i) return this._interim = l, r;
        let a = t.charCodeAt(o2);
        56320 <= a && a <= 57343 ? e[r++] = (l - 55296) * 1024 + a - 56320 + 65536 : (e[r++] = l, e[r++] = a);
        continue;
      }
      l !== 65279 && (e[r++] = l);
    }
    return r;
  }
};
var tr = class {
  constructor() {
    this.interim = new Uint8Array(3);
  }
  clear() {
    this.interim.fill(0);
  }
  decode(t, e) {
    let i = t.length;
    if (!i) return 0;
    let r = 0, n, o2, l, a, u = 0, h3 = 0;
    if (this.interim[0]) {
      let _2 = false, p = this.interim[0];
      p &= (p & 224) === 192 ? 31 : (p & 240) === 224 ? 15 : 7;
      let m = 0, f;
      for (; (f = this.interim[++m] & 63) && m < 4; ) p <<= 6, p |= f;
      let A = (this.interim[0] & 224) === 192 ? 2 : (this.interim[0] & 240) === 224 ? 3 : 4, R = A - m;
      for (; h3 < R; ) {
        if (h3 >= i) return 0;
        if (f = t[h3++], (f & 192) !== 128) {
          h3--, _2 = true;
          break;
        } else this.interim[m++] = f, p <<= 6, p |= f & 63;
      }
      _2 || (A === 2 ? p < 128 ? h3-- : e[r++] = p : A === 3 ? p < 2048 || p >= 55296 && p <= 57343 || p === 65279 || (e[r++] = p) : p < 65536 || p > 1114111 || (e[r++] = p)), this.interim.fill(0);
    }
    let c = i - 4, d = h3;
    for (; d < i; ) {
      for (; d < c && !((n = t[d]) & 128) && !((o2 = t[d + 1]) & 128) && !((l = t[d + 2]) & 128) && !((a = t[d + 3]) & 128); ) e[r++] = n, e[r++] = o2, e[r++] = l, e[r++] = a, d += 4;
      if (n = t[d++], n < 128) e[r++] = n;
      else if ((n & 224) === 192) {
        if (d >= i) return this.interim[0] = n, r;
        if (o2 = t[d++], (o2 & 192) !== 128) {
          d--;
          continue;
        }
        if (u = (n & 31) << 6 | o2 & 63, u < 128) {
          d--;
          continue;
        }
        e[r++] = u;
      } else if ((n & 240) === 224) {
        if (d >= i) return this.interim[0] = n, r;
        if (o2 = t[d++], (o2 & 192) !== 128) {
          d--;
          continue;
        }
        if (d >= i) return this.interim[0] = n, this.interim[1] = o2, r;
        if (l = t[d++], (l & 192) !== 128) {
          d--;
          continue;
        }
        if (u = (n & 15) << 12 | (o2 & 63) << 6 | l & 63, u < 2048 || u >= 55296 && u <= 57343 || u === 65279) continue;
        e[r++] = u;
      } else if ((n & 248) === 240) {
        if (d >= i) return this.interim[0] = n, r;
        if (o2 = t[d++], (o2 & 192) !== 128) {
          d--;
          continue;
        }
        if (d >= i) return this.interim[0] = n, this.interim[1] = o2, r;
        if (l = t[d++], (l & 192) !== 128) {
          d--;
          continue;
        }
        if (d >= i) return this.interim[0] = n, this.interim[1] = o2, this.interim[2] = l, r;
        if (a = t[d++], (a & 192) !== 128) {
          d--;
          continue;
        }
        if (u = (n & 7) << 18 | (o2 & 63) << 12 | (l & 63) << 6 | a & 63, u < 65536 || u > 1114111) continue;
        e[r++] = u;
      }
    }
    return r;
  }
};
var ir = "";
var we = " ";
var De = class s {
  constructor() {
    this.fg = 0;
    this.bg = 0;
    this.extended = new rt();
  }
  static toColorRGB(t) {
    return [t >>> 16 & 255, t >>> 8 & 255, t & 255];
  }
  static fromColorRGB(t) {
    return (t[0] & 255) << 16 | (t[1] & 255) << 8 | t[2] & 255;
  }
  clone() {
    let t = new s();
    return t.fg = this.fg, t.bg = this.bg, t.extended = this.extended.clone(), t;
  }
  isInverse() {
    return this.fg & 67108864;
  }
  isBold() {
    return this.fg & 134217728;
  }
  isUnderline() {
    return this.hasExtendedAttrs() && this.extended.underlineStyle !== 0 ? 1 : this.fg & 268435456;
  }
  isBlink() {
    return this.fg & 536870912;
  }
  isInvisible() {
    return this.fg & 1073741824;
  }
  isItalic() {
    return this.bg & 67108864;
  }
  isDim() {
    return this.bg & 134217728;
  }
  isStrikethrough() {
    return this.fg & 2147483648;
  }
  isProtected() {
    return this.bg & 536870912;
  }
  isOverline() {
    return this.bg & 1073741824;
  }
  getFgColorMode() {
    return this.fg & 50331648;
  }
  getBgColorMode() {
    return this.bg & 50331648;
  }
  isFgRGB() {
    return (this.fg & 50331648) === 50331648;
  }
  isBgRGB() {
    return (this.bg & 50331648) === 50331648;
  }
  isFgPalette() {
    return (this.fg & 50331648) === 16777216 || (this.fg & 50331648) === 33554432;
  }
  isBgPalette() {
    return (this.bg & 50331648) === 16777216 || (this.bg & 50331648) === 33554432;
  }
  isFgDefault() {
    return (this.fg & 50331648) === 0;
  }
  isBgDefault() {
    return (this.bg & 50331648) === 0;
  }
  isAttributeDefault() {
    return this.fg === 0 && this.bg === 0;
  }
  getFgColor() {
    switch (this.fg & 50331648) {
      case 16777216:
      case 33554432:
        return this.fg & 255;
      case 50331648:
        return this.fg & 16777215;
      default:
        return -1;
    }
  }
  getBgColor() {
    switch (this.bg & 50331648) {
      case 16777216:
      case 33554432:
        return this.bg & 255;
      case 50331648:
        return this.bg & 16777215;
      default:
        return -1;
    }
  }
  hasExtendedAttrs() {
    return this.bg & 268435456;
  }
  updateExtended() {
    this.extended.isEmpty() ? this.bg &= -268435457 : this.bg |= 268435456;
  }
  getUnderlineColor() {
    if (this.bg & 268435456 && ~this.extended.underlineColor) switch (this.extended.underlineColor & 50331648) {
      case 16777216:
      case 33554432:
        return this.extended.underlineColor & 255;
      case 50331648:
        return this.extended.underlineColor & 16777215;
      default:
        return this.getFgColor();
    }
    return this.getFgColor();
  }
  getUnderlineColorMode() {
    return this.bg & 268435456 && ~this.extended.underlineColor ? this.extended.underlineColor & 50331648 : this.getFgColorMode();
  }
  isUnderlineColorRGB() {
    return this.bg & 268435456 && ~this.extended.underlineColor ? (this.extended.underlineColor & 50331648) === 50331648 : this.isFgRGB();
  }
  isUnderlineColorPalette() {
    return this.bg & 268435456 && ~this.extended.underlineColor ? (this.extended.underlineColor & 50331648) === 16777216 || (this.extended.underlineColor & 50331648) === 33554432 : this.isFgPalette();
  }
  isUnderlineColorDefault() {
    return this.bg & 268435456 && ~this.extended.underlineColor ? (this.extended.underlineColor & 50331648) === 0 : this.isFgDefault();
  }
  getUnderlineStyle() {
    return this.fg & 268435456 ? this.bg & 268435456 ? this.extended.underlineStyle : 1 : 0;
  }
  getUnderlineVariantOffset() {
    return this.extended.underlineVariantOffset;
  }
};
var rt = class s2 {
  constructor(t = 0, e = 0) {
    this._ext = 0;
    this._urlId = 0;
    this._ext = t, this._urlId = e;
  }
  get ext() {
    return this._urlId ? this._ext & -469762049 | this.underlineStyle << 26 : this._ext;
  }
  set ext(t) {
    this._ext = t;
  }
  get underlineStyle() {
    return this._urlId ? 5 : (this._ext & 469762048) >> 26;
  }
  set underlineStyle(t) {
    this._ext &= -469762049, this._ext |= t << 26 & 469762048;
  }
  get underlineColor() {
    return this._ext & 67108863;
  }
  set underlineColor(t) {
    this._ext &= -67108864, this._ext |= t & 67108863;
  }
  get urlId() {
    return this._urlId;
  }
  set urlId(t) {
    this._urlId = t;
  }
  get underlineVariantOffset() {
    let t = (this._ext & 3758096384) >> 29;
    return t < 0 ? t ^ 4294967288 : t;
  }
  set underlineVariantOffset(t) {
    this._ext &= 536870911, this._ext |= t << 29 & 3758096384;
  }
  clone() {
    return new s2(this._ext, this._urlId);
  }
  isEmpty() {
    return this.underlineStyle === 0 && this._urlId === 0;
  }
};
var q = class s3 extends De {
  constructor() {
    super(...arguments);
    this.content = 0;
    this.fg = 0;
    this.bg = 0;
    this.extended = new rt();
    this.combinedData = "";
  }
  static fromCharData(e) {
    let i = new s3();
    return i.setFromCharData(e), i;
  }
  isCombined() {
    return this.content & 2097152;
  }
  getWidth() {
    return this.content >> 22;
  }
  getChars() {
    return this.content & 2097152 ? this.combinedData : this.content & 2097151 ? Ce(this.content & 2097151) : "";
  }
  getCode() {
    return this.isCombined() ? this.combinedData.charCodeAt(this.combinedData.length - 1) : this.content & 2097151;
  }
  setFromCharData(e) {
    this.fg = e[0], this.bg = 0;
    let i = false;
    if (e[1].length > 2) i = true;
    else if (e[1].length === 2) {
      let r = e[1].charCodeAt(0);
      if (55296 <= r && r <= 56319) {
        let n = e[1].charCodeAt(1);
        56320 <= n && n <= 57343 ? this.content = (r - 55296) * 1024 + n - 56320 + 65536 | e[2] << 22 : i = true;
      } else i = true;
    } else this.content = e[1].charCodeAt(0) | e[2] << 22;
    i && (this.combinedData = e[1], this.content = 2097152 | e[2] << 22);
  }
  getAsCharData() {
    return [this.fg, this.getChars(), this.getWidth(), this.getCode()];
  }
};
var js = "di$target";
var Hn = "di$dependencies";
var Fn = /* @__PURE__ */ new Map();
function Xs(s15) {
  return s15[Hn] || [];
}
function ie(s15) {
  if (Fn.has(s15)) return Fn.get(s15);
  let t = function(e, i, r) {
    if (arguments.length !== 3) throw new Error("@IServiceName-decorator can only be used to decorate a parameter");
    Pl(t, e, r);
  };
  return t._id = s15, Fn.set(s15, t), t;
}
function Pl(s15, t, e) {
  t[js] === t ? t[Hn].push({ id: s15, index: e }) : (t[Hn] = [{ id: s15, index: e }], t[js] = t);
}
var F = ie("BufferService");
var rr = ie("CoreMouseService");
var ge = ie("CoreService");
var Zs = ie("CharsetService");
var xt = ie("InstantiationService");
var nr = ie("LogService");
var H = ie("OptionsService");
var sr = ie("OscLinkService");
var Js = ie("UnicodeService");
var Be = ie("DecorationService");
var wt = class {
  constructor(t, e, i) {
    this._bufferService = t;
    this._optionsService = e;
    this._oscLinkService = i;
  }
  provideLinks(t, e) {
    let i = this._bufferService.buffer.lines.get(t - 1);
    if (!i) {
      e(void 0);
      return;
    }
    let r = [], n = this._optionsService.rawOptions.linkHandler, o2 = new q(), l = i.getTrimmedLength(), a = -1, u = -1, h3 = false;
    for (let c = 0; c < l; c++) if (!(u === -1 && !i.hasContent(c))) {
      if (i.loadCell(c, o2), o2.hasExtendedAttrs() && o2.extended.urlId) if (u === -1) {
        u = c, a = o2.extended.urlId;
        continue;
      } else h3 = o2.extended.urlId !== a;
      else u !== -1 && (h3 = true);
      if (h3 || u !== -1 && c === l - 1) {
        let d = this._oscLinkService.getLinkData(a)?.uri;
        if (d) {
          let _2 = { start: { x: u + 1, y: t }, end: { x: c + (!h3 && c === l - 1 ? 1 : 0), y: t } }, p = false;
          if (!n?.allowNonHttpProtocols) try {
            let m = new URL(d);
            ["http:", "https:"].includes(m.protocol) || (p = true);
          } catch {
            p = true;
          }
          p || r.push({ text: d, range: _2, activate: (m, f) => n ? n.activate(m, f, _2) : Ol(m, f), hover: (m, f) => n?.hover?.(m, f, _2), leave: (m, f) => n?.leave?.(m, f, _2) });
        }
        h3 = false, o2.hasExtendedAttrs() && o2.extended.urlId ? (u = c, a = o2.extended.urlId) : (u = -1, a = -1);
      }
    }
    e(r);
  }
};
wt = M([S(0, F), S(1, H), S(2, sr)], wt);
function Ol(s15, t) {
  if (confirm(`Do you want to navigate to ${t}?

WARNING: This link could potentially be dangerous`)) {
    let i = window.open();
    if (i) {
      try {
        i.opener = null;
      } catch {
      }
      i.location.href = t;
    } else console.warn("Opening link blocked as opener could not be cleared");
  }
}
var nt = ie("CharSizeService");
var ae = ie("CoreBrowserService");
var Dt = ie("MouseService");
var ce = ie("RenderService");
var Qs = ie("SelectionService");
var or = ie("CharacterJoinerService");
var Re = ie("ThemeService");
var lr = ie("LinkProviderService");
var Wn = class {
  constructor() {
    this.listeners = [], this.unexpectedErrorHandler = function(t) {
      setTimeout(() => {
        throw t.stack ? ar.isErrorNoTelemetry(t) ? new ar(t.message + `

` + t.stack) : new Error(t.message + `

` + t.stack) : t;
      }, 0);
    };
  }
  addListener(t) {
    return this.listeners.push(t), () => {
      this._removeListener(t);
    };
  }
  emit(t) {
    this.listeners.forEach((e) => {
      e(t);
    });
  }
  _removeListener(t) {
    this.listeners.splice(this.listeners.indexOf(t), 1);
  }
  setUnexpectedErrorHandler(t) {
    this.unexpectedErrorHandler = t;
  }
  getUnexpectedErrorHandler() {
    return this.unexpectedErrorHandler;
  }
  onUnexpectedError(t) {
    this.unexpectedErrorHandler(t), this.emit(t);
  }
  onUnexpectedExternalError(t) {
    this.unexpectedErrorHandler(t);
  }
};
var Bl = new Wn();
function Lt(s15) {
  Nl(s15) || Bl.onUnexpectedError(s15);
}
var Un = "Canceled";
function Nl(s15) {
  return s15 instanceof bi ? true : s15 instanceof Error && s15.name === Un && s15.message === Un;
}
var bi = class extends Error {
  constructor() {
    super(Un), this.name = this.message;
  }
};
function eo(s15) {
  return s15 ? new Error(`Illegal argument: ${s15}`) : new Error("Illegal argument");
}
var ar = class s4 extends Error {
  constructor(t) {
    super(t), this.name = "CodeExpectedError";
  }
  static fromError(t) {
    if (t instanceof s4) return t;
    let e = new s4();
    return e.message = t.message, e.stack = t.stack, e;
  }
  static isErrorNoTelemetry(t) {
    return t.name === "CodeExpectedError";
  }
};
var Rt = class s5 extends Error {
  constructor(t) {
    super(t || "An unexpected bug occurred."), Object.setPrototypeOf(this, s5.prototype);
  }
};
function Fl(s15, t, e = 0, i = s15.length) {
  let r = e, n = i;
  for (; r < n; ) {
    let o2 = Math.floor((r + n) / 2);
    t(s15[o2]) ? r = o2 + 1 : n = o2;
  }
  return r - 1;
}
var cr = class cr2 {
  constructor(t) {
    this._array = t;
    this._findLastMonotonousLastIdx = 0;
  }
  findLastMonotonous(t) {
    if (cr2.assertInvariants) {
      if (this._prevFindLastPredicate) {
        for (let i of this._array) if (this._prevFindLastPredicate(i) && !t(i)) throw new Error("MonotonousArray: current predicate must be weaker than (or equal to) the previous predicate.");
      }
      this._prevFindLastPredicate = t;
    }
    let e = Fl(this._array, t, this._findLastMonotonousLastIdx);
    return this._findLastMonotonousLastIdx = e + 1, e === -1 ? void 0 : this._array[e];
  }
};
cr.assertInvariants = false;
function Se(s15, t = 0) {
  return s15[s15.length - (1 + t)];
}
var ro;
((l) => {
  function s15(a) {
    return a < 0;
  }
  l.isLessThan = s15;
  function t(a) {
    return a <= 0;
  }
  l.isLessThanOrEqual = t;
  function e(a) {
    return a > 0;
  }
  l.isGreaterThan = e;
  function i(a) {
    return a === 0;
  }
  l.isNeitherLessOrGreaterThan = i, l.greaterThan = 1, l.lessThan = -1, l.neitherLessOrGreaterThan = 0;
})(ro ||= {});
function no(s15, t) {
  return (e, i) => t(s15(e), s15(i));
}
var so = (s15, t) => s15 - t;
var At = class At2 {
  constructor(t) {
    this.iterate = t;
  }
  forEach(t) {
    this.iterate((e) => (t(e), true));
  }
  toArray() {
    let t = [];
    return this.iterate((e) => (t.push(e), true)), t;
  }
  filter(t) {
    return new At2((e) => this.iterate((i) => t(i) ? e(i) : true));
  }
  map(t) {
    return new At2((e) => this.iterate((i) => e(t(i))));
  }
  some(t) {
    let e = false;
    return this.iterate((i) => (e = t(i), !e)), e;
  }
  findFirst(t) {
    let e;
    return this.iterate((i) => t(i) ? (e = i, false) : true), e;
  }
  findLast(t) {
    let e;
    return this.iterate((i) => (t(i) && (e = i), true)), e;
  }
  findLastMaxBy(t) {
    let e, i = true;
    return this.iterate((r) => ((i || ro.isGreaterThan(t(r, e))) && (i = false, e = r), true)), e;
  }
};
At.empty = new At((t) => {
});
function co(s15, t) {
  let e = /* @__PURE__ */ Object.create(null);
  for (let i of s15) {
    let r = t(i), n = e[r];
    n || (n = e[r] = []), n.push(i);
  }
  return e;
}
var lo;
var ao;
var oo = class {
  constructor(t, e) {
    this.toKey = e;
    this._map = /* @__PURE__ */ new Map();
    this[lo] = "SetWithKey";
    for (let i of t) this.add(i);
  }
  get size() {
    return this._map.size;
  }
  add(t) {
    let e = this.toKey(t);
    return this._map.set(e, t), this;
  }
  delete(t) {
    return this._map.delete(this.toKey(t));
  }
  has(t) {
    return this._map.has(this.toKey(t));
  }
  *entries() {
    for (let t of this._map.values()) yield [t, t];
  }
  keys() {
    return this.values();
  }
  *values() {
    for (let t of this._map.values()) yield t;
  }
  clear() {
    this._map.clear();
  }
  forEach(t, e) {
    this._map.forEach((i) => t.call(e, i, i, this));
  }
  [(ao = Symbol.iterator, lo = Symbol.toStringTag, ao)]() {
    return this.values();
  }
};
var ur = class {
  constructor() {
    this.map = /* @__PURE__ */ new Map();
  }
  add(t, e) {
    let i = this.map.get(t);
    i || (i = /* @__PURE__ */ new Set(), this.map.set(t, i)), i.add(e);
  }
  delete(t, e) {
    let i = this.map.get(t);
    i && (i.delete(e), i.size === 0 && this.map.delete(t));
  }
  forEach(t, e) {
    let i = this.map.get(t);
    i && i.forEach(e);
  }
  get(t) {
    let e = this.map.get(t);
    return e || /* @__PURE__ */ new Set();
  }
};
function Kn(s15, t) {
  let e = this, i = false, r;
  return function() {
    if (i) return r;
    if (i = true, t) try {
      r = s15.apply(e, arguments);
    } finally {
      t();
    }
    else r = s15.apply(e, arguments);
    return r;
  };
}
var zn;
((O) => {
  function s15(I) {
    return I && typeof I == "object" && typeof I[Symbol.iterator] == "function";
  }
  O.is = s15;
  let t = Object.freeze([]);
  function e() {
    return t;
  }
  O.empty = e;
  function* i(I) {
    yield I;
  }
  O.single = i;
  function r(I) {
    return s15(I) ? I : i(I);
  }
  O.wrap = r;
  function n(I) {
    return I || t;
  }
  O.from = n;
  function* o2(I) {
    for (let k = I.length - 1; k >= 0; k--) yield I[k];
  }
  O.reverse = o2;
  function l(I) {
    return !I || I[Symbol.iterator]().next().done === true;
  }
  O.isEmpty = l;
  function a(I) {
    return I[Symbol.iterator]().next().value;
  }
  O.first = a;
  function u(I, k) {
    let P = 0;
    for (let oe of I) if (k(oe, P++)) return true;
    return false;
  }
  O.some = u;
  function h3(I, k) {
    for (let P of I) if (k(P)) return P;
  }
  O.find = h3;
  function* c(I, k) {
    for (let P of I) k(P) && (yield P);
  }
  O.filter = c;
  function* d(I, k) {
    let P = 0;
    for (let oe of I) yield k(oe, P++);
  }
  O.map = d;
  function* _2(I, k) {
    let P = 0;
    for (let oe of I) yield* k(oe, P++);
  }
  O.flatMap = _2;
  function* p(...I) {
    for (let k of I) yield* k;
  }
  O.concat = p;
  function m(I, k, P) {
    let oe = P;
    for (let Me of I) oe = k(oe, Me);
    return oe;
  }
  O.reduce = m;
  function* f(I, k, P = I.length) {
    for (k < 0 && (k += I.length), P < 0 ? P += I.length : P > I.length && (P = I.length); k < P; k++) yield I[k];
  }
  O.slice = f;
  function A(I, k = Number.POSITIVE_INFINITY) {
    let P = [];
    if (k === 0) return [P, I];
    let oe = I[Symbol.iterator]();
    for (let Me = 0; Me < k; Me++) {
      let Pe = oe.next();
      if (Pe.done) return [P, O.empty()];
      P.push(Pe.value);
    }
    return [P, { [Symbol.iterator]() {
      return oe;
    } }];
  }
  O.consume = A;
  async function R(I) {
    let k = [];
    for await (let P of I) k.push(P);
    return Promise.resolve(k);
  }
  O.asyncToArray = R;
})(zn ||= {});
var Wl = false;
var dt = null;
var hr = class hr2 {
  constructor() {
    this.livingDisposables = /* @__PURE__ */ new Map();
  }
  getDisposableData(t) {
    let e = this.livingDisposables.get(t);
    return e || (e = { parent: null, source: null, isSingleton: false, value: t, idx: hr2.idx++ }, this.livingDisposables.set(t, e)), e;
  }
  trackDisposable(t) {
    let e = this.getDisposableData(t);
    e.source || (e.source = new Error().stack);
  }
  setParent(t, e) {
    let i = this.getDisposableData(t);
    i.parent = e;
  }
  markAsDisposed(t) {
    this.livingDisposables.delete(t);
  }
  markAsSingleton(t) {
    this.getDisposableData(t).isSingleton = true;
  }
  getRootParent(t, e) {
    let i = e.get(t);
    if (i) return i;
    let r = t.parent ? this.getRootParent(this.getDisposableData(t.parent), e) : t;
    return e.set(t, r), r;
  }
  getTrackedDisposables() {
    let t = /* @__PURE__ */ new Map();
    return [...this.livingDisposables.entries()].filter(([, i]) => i.source !== null && !this.getRootParent(i, t).isSingleton).flatMap(([i]) => i);
  }
  computeLeakingDisposables(t = 10, e) {
    let i;
    if (e) i = e;
    else {
      let a = /* @__PURE__ */ new Map(), u = [...this.livingDisposables.values()].filter((c) => c.source !== null && !this.getRootParent(c, a).isSingleton);
      if (u.length === 0) return;
      let h3 = new Set(u.map((c) => c.value));
      if (i = u.filter((c) => !(c.parent && h3.has(c.parent))), i.length === 0) throw new Error("There are cyclic diposable chains!");
    }
    if (!i) return;
    function r(a) {
      function u(c, d) {
        for (; c.length > 0 && d.some((_2) => typeof _2 == "string" ? _2 === c[0] : c[0].match(_2)); ) c.shift();
      }
      let h3 = a.source.split(`
`).map((c) => c.trim().replace("at ", "")).filter((c) => c !== "");
      return u(h3, ["Error", /^trackDisposable \(.*\)$/, /^DisposableTracker.trackDisposable \(.*\)$/]), h3.reverse();
    }
    let n = new ur();
    for (let a of i) {
      let u = r(a);
      for (let h3 = 0; h3 <= u.length; h3++) n.add(u.slice(0, h3).join(`
`), a);
    }
    i.sort(no((a) => a.idx, so));
    let o2 = "", l = 0;
    for (let a of i.slice(0, t)) {
      l++;
      let u = r(a), h3 = [];
      for (let c = 0; c < u.length; c++) {
        let d = u[c];
        d = `(shared with ${n.get(u.slice(0, c + 1).join(`
`)).size}/${i.length} leaks) at ${d}`;
        let p = n.get(u.slice(0, c).join(`
`)), m = co([...p].map((f) => r(f)[c]), (f) => f);
        delete m[u[c]];
        for (let [f, A] of Object.entries(m)) h3.unshift(`    - stacktraces of ${A.length} other leaks continue with ${f}`);
        h3.unshift(d);
      }
      o2 += `


==================== Leaking disposable ${l}/${i.length}: ${a.value.constructor.name} ====================
${h3.join(`
`)}
============================================================

`;
    }
    return i.length > t && (o2 += `


... and ${i.length - t} more leaking disposables

`), { leaks: i, details: o2 };
  }
};
hr.idx = 0;
function Ul(s15) {
  dt = s15;
}
if (Wl) {
  let s15 = "__is_disposable_tracked__";
  Ul(new class {
    trackDisposable(t) {
      let e = new Error("Potentially leaked disposable").stack;
      setTimeout(() => {
        t[s15] || console.log(e);
      }, 3e3);
    }
    setParent(t, e) {
      if (t && t !== D.None) try {
        t[s15] = true;
      } catch {
      }
    }
    markAsDisposed(t) {
      if (t && t !== D.None) try {
        t[s15] = true;
      } catch {
      }
    }
    markAsSingleton(t) {
    }
  }());
}
function fr(s15) {
  return dt?.trackDisposable(s15), s15;
}
function pr(s15) {
  dt?.markAsDisposed(s15);
}
function vi(s15, t) {
  dt?.setParent(s15, t);
}
function Kl(s15, t) {
  if (dt) for (let e of s15) dt.setParent(e, t);
}
function Gn(s15) {
  return dt?.markAsSingleton(s15), s15;
}
function Ne(s15) {
  if (zn.is(s15)) {
    let t = [];
    for (let e of s15) if (e) try {
      e.dispose();
    } catch (i) {
      t.push(i);
    }
    if (t.length === 1) throw t[0];
    if (t.length > 1) throw new AggregateError(t, "Encountered errors while disposing of store");
    return Array.isArray(s15) ? [] : s15;
  } else if (s15) return s15.dispose(), s15;
}
function ho(...s15) {
  let t = C(() => Ne(s15));
  return Kl(s15, t), t;
}
function C(s15) {
  let t = fr({ dispose: Kn(() => {
    pr(t), s15();
  }) });
  return t;
}
var dr = class dr2 {
  constructor() {
    this._toDispose = /* @__PURE__ */ new Set();
    this._isDisposed = false;
    fr(this);
  }
  dispose() {
    this._isDisposed || (pr(this), this._isDisposed = true, this.clear());
  }
  get isDisposed() {
    return this._isDisposed;
  }
  clear() {
    if (this._toDispose.size !== 0) try {
      Ne(this._toDispose);
    } finally {
      this._toDispose.clear();
    }
  }
  add(t) {
    if (!t) return t;
    if (t === this) throw new Error("Cannot register a disposable on itself!");
    return vi(t, this), this._isDisposed ? dr2.DISABLE_DISPOSED_WARNING || console.warn(new Error("Trying to add a disposable to a DisposableStore that has already been disposed of. The added object will be leaked!").stack) : this._toDispose.add(t), t;
  }
  delete(t) {
    if (t) {
      if (t === this) throw new Error("Cannot dispose a disposable on itself!");
      this._toDispose.delete(t), t.dispose();
    }
  }
  deleteAndLeak(t) {
    t && this._toDispose.has(t) && (this._toDispose.delete(t), vi(t, null));
  }
};
dr.DISABLE_DISPOSED_WARNING = false;
var Ee = dr;
var D = class {
  constructor() {
    this._store = new Ee();
    fr(this), vi(this._store, this);
  }
  dispose() {
    pr(this), this._store.dispose();
  }
  _register(t) {
    if (t === this) throw new Error("Cannot register a disposable on itself!");
    return this._store.add(t);
  }
};
D.None = Object.freeze({ dispose() {
} });
var ye = class {
  constructor() {
    this._isDisposed = false;
    fr(this);
  }
  get value() {
    return this._isDisposed ? void 0 : this._value;
  }
  set value(t) {
    this._isDisposed || t === this._value || (this._value?.dispose(), t && vi(t, this), this._value = t);
  }
  clear() {
    this.value = void 0;
  }
  dispose() {
    this._isDisposed = true, pr(this), this._value?.dispose(), this._value = void 0;
  }
  clearAndLeak() {
    let t = this._value;
    return this._value = void 0, t && vi(t, null), t;
  }
};
var fe = typeof window == "object" ? window : globalThis;
var kt = class kt2 {
  constructor(t) {
    this.element = t, this.next = kt2.Undefined, this.prev = kt2.Undefined;
  }
};
kt.Undefined = new kt(void 0);
var G = kt;
var Ct = class {
  constructor() {
    this._first = G.Undefined;
    this._last = G.Undefined;
    this._size = 0;
  }
  get size() {
    return this._size;
  }
  isEmpty() {
    return this._first === G.Undefined;
  }
  clear() {
    let t = this._first;
    for (; t !== G.Undefined; ) {
      let e = t.next;
      t.prev = G.Undefined, t.next = G.Undefined, t = e;
    }
    this._first = G.Undefined, this._last = G.Undefined, this._size = 0;
  }
  unshift(t) {
    return this._insert(t, false);
  }
  push(t) {
    return this._insert(t, true);
  }
  _insert(t, e) {
    let i = new G(t);
    if (this._first === G.Undefined) this._first = i, this._last = i;
    else if (e) {
      let n = this._last;
      this._last = i, i.prev = n, n.next = i;
    } else {
      let n = this._first;
      this._first = i, i.next = n, n.prev = i;
    }
    this._size += 1;
    let r = false;
    return () => {
      r || (r = true, this._remove(i));
    };
  }
  shift() {
    if (this._first !== G.Undefined) {
      let t = this._first.element;
      return this._remove(this._first), t;
    }
  }
  pop() {
    if (this._last !== G.Undefined) {
      let t = this._last.element;
      return this._remove(this._last), t;
    }
  }
  _remove(t) {
    if (t.prev !== G.Undefined && t.next !== G.Undefined) {
      let e = t.prev;
      e.next = t.next, t.next.prev = e;
    } else t.prev === G.Undefined && t.next === G.Undefined ? (this._first = G.Undefined, this._last = G.Undefined) : t.next === G.Undefined ? (this._last = this._last.prev, this._last.next = G.Undefined) : t.prev === G.Undefined && (this._first = this._first.next, this._first.prev = G.Undefined);
    this._size -= 1;
  }
  *[Symbol.iterator]() {
    let t = this._first;
    for (; t !== G.Undefined; ) yield t.element, t = t.next;
  }
};
var zl = globalThis.performance && typeof globalThis.performance.now == "function";
var mr = class s6 {
  static create(t) {
    return new s6(t);
  }
  constructor(t) {
    this._now = zl && t === false ? Date.now : globalThis.performance.now.bind(globalThis.performance), this._startTime = this._now(), this._stopTime = -1;
  }
  stop() {
    this._stopTime = this._now();
  }
  reset() {
    this._startTime = this._now(), this._stopTime = -1;
  }
  elapsed() {
    return this._stopTime !== -1 ? this._stopTime - this._startTime : this._now() - this._startTime;
  }
};
var Gl = false;
var fo = false;
var $l = false;
var $;
((Qe) => {
  Qe.None = () => D.None;
  function t(y) {
    if ($l) {
      let { onDidAddListener: T } = y, g = gi.create(), w = 0;
      y.onDidAddListener = () => {
        ++w === 2 && (console.warn("snapshotted emitter LIKELY used public and SHOULD HAVE BEEN created with DisposableStore. snapshotted here"), g.print()), T?.();
      };
    }
  }
  function e(y, T) {
    return d(y, () => {
    }, 0, void 0, true, void 0, T);
  }
  Qe.defer = e;
  function i(y) {
    return (T, g = null, w) => {
      let E = false, x;
      return x = y((N) => {
        if (!E) return x ? x.dispose() : E = true, T.call(g, N);
      }, null, w), E && x.dispose(), x;
    };
  }
  Qe.once = i;
  function r(y, T, g) {
    return h3((w, E = null, x) => y((N) => w.call(E, T(N)), null, x), g);
  }
  Qe.map = r;
  function n(y, T, g) {
    return h3((w, E = null, x) => y((N) => {
      T(N), w.call(E, N);
    }, null, x), g);
  }
  Qe.forEach = n;
  function o2(y, T, g) {
    return h3((w, E = null, x) => y((N) => T(N) && w.call(E, N), null, x), g);
  }
  Qe.filter = o2;
  function l(y) {
    return y;
  }
  Qe.signal = l;
  function a(...y) {
    return (T, g = null, w) => {
      let E = ho(...y.map((x) => x((N) => T.call(g, N))));
      return c(E, w);
    };
  }
  Qe.any = a;
  function u(y, T, g, w) {
    let E = g;
    return r(y, (x) => (E = T(E, x), E), w);
  }
  Qe.reduce = u;
  function h3(y, T) {
    let g, w = { onWillAddFirstListener() {
      g = y(E.fire, E);
    }, onDidRemoveLastListener() {
      g?.dispose();
    } };
    T || t(w);
    let E = new v(w);
    return T?.add(E), E.event;
  }
  function c(y, T) {
    return T instanceof Array ? T.push(y) : T && T.add(y), y;
  }
  function d(y, T, g = 100, w = false, E = false, x, N) {
    let Z, te, Oe, ze = 0, le, et = { leakWarningThreshold: x, onWillAddFirstListener() {
      Z = y((ht) => {
        ze++, te = T(te, ht), w && !Oe && (me.fire(te), te = void 0), le = () => {
          let fi = te;
          te = void 0, Oe = void 0, (!w || ze > 1) && me.fire(fi), ze = 0;
        }, typeof g == "number" ? (clearTimeout(Oe), Oe = setTimeout(le, g)) : Oe === void 0 && (Oe = 0, queueMicrotask(le));
      });
    }, onWillRemoveListener() {
      E && ze > 0 && le?.();
    }, onDidRemoveLastListener() {
      le = void 0, Z.dispose();
    } };
    N || t(et);
    let me = new v(et);
    return N?.add(me), me.event;
  }
  Qe.debounce = d;
  function _2(y, T = 0, g) {
    return Qe.debounce(y, (w, E) => w ? (w.push(E), w) : [E], T, void 0, true, void 0, g);
  }
  Qe.accumulate = _2;
  function p(y, T = (w, E) => w === E, g) {
    let w = true, E;
    return o2(y, (x) => {
      let N = w || !T(x, E);
      return w = false, E = x, N;
    }, g);
  }
  Qe.latch = p;
  function m(y, T, g) {
    return [Qe.filter(y, T, g), Qe.filter(y, (w) => !T(w), g)];
  }
  Qe.split = m;
  function f(y, T = false, g = [], w) {
    let E = g.slice(), x = y((te) => {
      E ? E.push(te) : Z.fire(te);
    });
    w && w.add(x);
    let N = () => {
      E?.forEach((te) => Z.fire(te)), E = null;
    }, Z = new v({ onWillAddFirstListener() {
      x || (x = y((te) => Z.fire(te)), w && w.add(x));
    }, onDidAddFirstListener() {
      E && (T ? setTimeout(N) : N());
    }, onDidRemoveLastListener() {
      x && x.dispose(), x = null;
    } });
    return w && w.add(Z), Z.event;
  }
  Qe.buffer = f;
  function A(y, T) {
    return (w, E, x) => {
      let N = T(new O());
      return y(function(Z) {
        let te = N.evaluate(Z);
        te !== R && w.call(E, te);
      }, void 0, x);
    };
  }
  Qe.chain = A;
  let R = Symbol("HaltChainable");
  class O {
    constructor() {
      this.steps = [];
    }
    map(T) {
      return this.steps.push(T), this;
    }
    forEach(T) {
      return this.steps.push((g) => (T(g), g)), this;
    }
    filter(T) {
      return this.steps.push((g) => T(g) ? g : R), this;
    }
    reduce(T, g) {
      let w = g;
      return this.steps.push((E) => (w = T(w, E), w)), this;
    }
    latch(T = (g, w) => g === w) {
      let g = true, w;
      return this.steps.push((E) => {
        let x = g || !T(E, w);
        return g = false, w = E, x ? E : R;
      }), this;
    }
    evaluate(T) {
      for (let g of this.steps) if (T = g(T), T === R) break;
      return T;
    }
  }
  function I(y, T, g = (w) => w) {
    let w = (...Z) => N.fire(g(...Z)), E = () => y.on(T, w), x = () => y.removeListener(T, w), N = new v({ onWillAddFirstListener: E, onDidRemoveLastListener: x });
    return N.event;
  }
  Qe.fromNodeEventEmitter = I;
  function k(y, T, g = (w) => w) {
    let w = (...Z) => N.fire(g(...Z)), E = () => y.addEventListener(T, w), x = () => y.removeEventListener(T, w), N = new v({ onWillAddFirstListener: E, onDidRemoveLastListener: x });
    return N.event;
  }
  Qe.fromDOMEventEmitter = k;
  function P(y) {
    return new Promise((T) => i(y)(T));
  }
  Qe.toPromise = P;
  function oe(y) {
    let T = new v();
    return y.then((g) => {
      T.fire(g);
    }, () => {
      T.fire(void 0);
    }).finally(() => {
      T.dispose();
    }), T.event;
  }
  Qe.fromPromise = oe;
  function Me(y, T) {
    return y((g) => T.fire(g));
  }
  Qe.forward = Me;
  function Pe(y, T, g) {
    return T(g), y((w) => T(w));
  }
  Qe.runAndSubscribe = Pe;
  class Ke {
    constructor(T, g) {
      this._observable = T;
      this._counter = 0;
      this._hasChanged = false;
      let w = { onWillAddFirstListener: () => {
        T.addObserver(this);
      }, onDidRemoveLastListener: () => {
        T.removeObserver(this);
      } };
      g || t(w), this.emitter = new v(w), g && g.add(this.emitter);
    }
    beginUpdate(T) {
      this._counter++;
    }
    handlePossibleChange(T) {
    }
    handleChange(T, g) {
      this._hasChanged = true;
    }
    endUpdate(T) {
      this._counter--, this._counter === 0 && (this._observable.reportChanges(), this._hasChanged && (this._hasChanged = false, this.emitter.fire(this._observable.get())));
    }
  }
  function di(y, T) {
    return new Ke(y, T).emitter.event;
  }
  Qe.fromObservable = di;
  function V(y) {
    return (T, g, w) => {
      let E = 0, x = false, N = { beginUpdate() {
        E++;
      }, endUpdate() {
        E--, E === 0 && (y.reportChanges(), x && (x = false, T.call(g)));
      }, handlePossibleChange() {
      }, handleChange() {
        x = true;
      } };
      y.addObserver(N), y.reportChanges();
      let Z = { dispose() {
        y.removeObserver(N);
      } };
      return w instanceof Ee ? w.add(Z) : Array.isArray(w) && w.push(Z), Z;
    };
  }
  Qe.fromObservableLight = V;
})($ ||= {});
var Mt = class Mt2 {
  constructor(t) {
    this.listenerCount = 0;
    this.invocationCount = 0;
    this.elapsedOverall = 0;
    this.durations = [];
    this.name = `${t}_${Mt2._idPool++}`, Mt2.all.add(this);
  }
  start(t) {
    this._stopWatch = new mr(), this.listenerCount = t;
  }
  stop() {
    if (this._stopWatch) {
      let t = this._stopWatch.elapsed();
      this.durations.push(t), this.elapsedOverall += t, this.invocationCount += 1, this._stopWatch = void 0;
    }
  }
};
Mt.all = /* @__PURE__ */ new Set(), Mt._idPool = 0;
var $n = Mt;
var po = -1;
var br = class br2 {
  constructor(t, e, i = (br2._idPool++).toString(16).padStart(3, "0")) {
    this._errorHandler = t;
    this.threshold = e;
    this.name = i;
    this._warnCountdown = 0;
  }
  dispose() {
    this._stacks?.clear();
  }
  check(t, e) {
    let i = this.threshold;
    if (i <= 0 || e < i) return;
    this._stacks || (this._stacks = /* @__PURE__ */ new Map());
    let r = this._stacks.get(t.value) || 0;
    if (this._stacks.set(t.value, r + 1), this._warnCountdown -= 1, this._warnCountdown <= 0) {
      this._warnCountdown = i * 0.5;
      let [n, o2] = this.getMostFrequentStack(), l = `[${this.name}] potential listener LEAK detected, having ${e} listeners already. MOST frequent listener (${o2}):`;
      console.warn(l), console.warn(n);
      let a = new qn(l, n);
      this._errorHandler(a);
    }
    return () => {
      let n = this._stacks.get(t.value) || 0;
      this._stacks.set(t.value, n - 1);
    };
  }
  getMostFrequentStack() {
    if (!this._stacks) return;
    let t, e = 0;
    for (let [i, r] of this._stacks) (!t || e < r) && (t = [i, r], e = r);
    return t;
  }
};
br._idPool = 1;
var Vn = br;
var gi = class s7 {
  constructor(t) {
    this.value = t;
  }
  static create() {
    let t = new Error();
    return new s7(t.stack ?? "");
  }
  print() {
    console.warn(this.value.split(`
`).slice(2).join(`
`));
  }
};
var qn = class extends Error {
  constructor(t, e) {
    super(t), this.name = "ListenerLeakError", this.stack = e;
  }
};
var Yn = class extends Error {
  constructor(t, e) {
    super(t), this.name = "ListenerRefusalError", this.stack = e;
  }
};
var Vl = 0;
var Pt = class {
  constructor(t) {
    this.value = t;
    this.id = Vl++;
  }
};
var ql = 2;
var Yl = (s15, t) => {
  if (s15 instanceof Pt) t(s15);
  else for (let e = 0; e < s15.length; e++) {
    let i = s15[e];
    i && t(i);
  }
};
var _r;
if (Gl) {
  let s15 = [];
  setInterval(() => {
    s15.length !== 0 && (console.warn("[LEAKING LISTENERS] GC'ed these listeners that were NOT yet disposed:"), console.warn(s15.join(`
`)), s15.length = 0);
  }, 3e3), _r = new FinalizationRegistry((t) => {
    typeof t == "string" && s15.push(t);
  });
}
var v = class {
  constructor(t) {
    this._size = 0;
    this._options = t, this._leakageMon = po > 0 || this._options?.leakWarningThreshold ? new Vn(t?.onListenerError ?? Lt, this._options?.leakWarningThreshold ?? po) : void 0, this._perfMon = this._options?._profName ? new $n(this._options._profName) : void 0, this._deliveryQueue = this._options?.deliveryQueue;
  }
  dispose() {
    if (!this._disposed) {
      if (this._disposed = true, this._deliveryQueue?.current === this && this._deliveryQueue.reset(), this._listeners) {
        if (fo) {
          let t = this._listeners;
          queueMicrotask(() => {
            Yl(t, (e) => e.stack?.print());
          });
        }
        this._listeners = void 0, this._size = 0;
      }
      this._options?.onDidRemoveLastListener?.(), this._leakageMon?.dispose();
    }
  }
  get event() {
    return this._event ??= (t, e, i) => {
      if (this._leakageMon && this._size > this._leakageMon.threshold ** 2) {
        let a = `[${this._leakageMon.name}] REFUSES to accept new listeners because it exceeded its threshold by far (${this._size} vs ${this._leakageMon.threshold})`;
        console.warn(a);
        let u = this._leakageMon.getMostFrequentStack() ?? ["UNKNOWN stack", -1], h3 = new Yn(`${a}. HINT: Stack shows most frequent listener (${u[1]}-times)`, u[0]);
        return (this._options?.onListenerError || Lt)(h3), D.None;
      }
      if (this._disposed) return D.None;
      e && (t = t.bind(e));
      let r = new Pt(t), n, o2;
      this._leakageMon && this._size >= Math.ceil(this._leakageMon.threshold * 0.2) && (r.stack = gi.create(), n = this._leakageMon.check(r.stack, this._size + 1)), fo && (r.stack = o2 ?? gi.create()), this._listeners ? this._listeners instanceof Pt ? (this._deliveryQueue ??= new jn(), this._listeners = [this._listeners, r]) : this._listeners.push(r) : (this._options?.onWillAddFirstListener?.(this), this._listeners = r, this._options?.onDidAddFirstListener?.(this)), this._size++;
      let l = C(() => {
        _r?.unregister(l), n?.(), this._removeListener(r);
      });
      if (i instanceof Ee ? i.add(l) : Array.isArray(i) && i.push(l), _r) {
        let a = new Error().stack.split(`
`).slice(2, 3).join(`
`).trim(), u = /(file:|vscode-file:\/\/vscode-app)?(\/[^:]*:\d+:\d+)/.exec(a);
        _r.register(l, u?.[2] ?? a, l);
      }
      return l;
    }, this._event;
  }
  _removeListener(t) {
    if (this._options?.onWillRemoveListener?.(this), !this._listeners) return;
    if (this._size === 1) {
      this._listeners = void 0, this._options?.onDidRemoveLastListener?.(this), this._size = 0;
      return;
    }
    let e = this._listeners, i = e.indexOf(t);
    if (i === -1) throw console.log("disposed?", this._disposed), console.log("size?", this._size), console.log("arr?", JSON.stringify(this._listeners)), new Error("Attempted to dispose unknown listener");
    this._size--, e[i] = void 0;
    let r = this._deliveryQueue.current === this;
    if (this._size * ql <= e.length) {
      let n = 0;
      for (let o2 = 0; o2 < e.length; o2++) e[o2] ? e[n++] = e[o2] : r && (this._deliveryQueue.end--, n < this._deliveryQueue.i && this._deliveryQueue.i--);
      e.length = n;
    }
  }
  _deliver(t, e) {
    if (!t) return;
    let i = this._options?.onListenerError || Lt;
    if (!i) {
      t.value(e);
      return;
    }
    try {
      t.value(e);
    } catch (r) {
      i(r);
    }
  }
  _deliverQueue(t) {
    let e = t.current._listeners;
    for (; t.i < t.end; ) this._deliver(e[t.i++], t.value);
    t.reset();
  }
  fire(t) {
    if (this._deliveryQueue?.current && (this._deliverQueue(this._deliveryQueue), this._perfMon?.stop()), this._perfMon?.start(this._size), this._listeners) if (this._listeners instanceof Pt) this._deliver(this._listeners, t);
    else {
      let e = this._deliveryQueue;
      e.enqueue(this, t, this._listeners.length), this._deliverQueue(e);
    }
    this._perfMon?.stop();
  }
  hasListeners() {
    return this._size > 0;
  }
};
var jn = class {
  constructor() {
    this.i = -1;
    this.end = 0;
  }
  enqueue(t, e, i) {
    this.i = 0, this.end = i, this.current = t, this.value = e;
  }
  reset() {
    this.i = this.end, this.current = void 0, this.value = void 0;
  }
};
var gr = class gr2 {
  constructor() {
    this.mapWindowIdToZoomLevel = /* @__PURE__ */ new Map();
    this._onDidChangeZoomLevel = new v();
    this.onDidChangeZoomLevel = this._onDidChangeZoomLevel.event;
    this.mapWindowIdToZoomFactor = /* @__PURE__ */ new Map();
    this._onDidChangeFullscreen = new v();
    this.onDidChangeFullscreen = this._onDidChangeFullscreen.event;
    this.mapWindowIdToFullScreen = /* @__PURE__ */ new Map();
  }
  getZoomLevel(t) {
    return this.mapWindowIdToZoomLevel.get(this.getWindowId(t)) ?? 0;
  }
  setZoomLevel(t, e) {
    if (this.getZoomLevel(e) === t) return;
    let i = this.getWindowId(e);
    this.mapWindowIdToZoomLevel.set(i, t), this._onDidChangeZoomLevel.fire(i);
  }
  getZoomFactor(t) {
    return this.mapWindowIdToZoomFactor.get(this.getWindowId(t)) ?? 1;
  }
  setZoomFactor(t, e) {
    this.mapWindowIdToZoomFactor.set(this.getWindowId(e), t);
  }
  setFullscreen(t, e) {
    if (this.isFullscreen(e) === t) return;
    let i = this.getWindowId(e);
    this.mapWindowIdToFullScreen.set(i, t), this._onDidChangeFullscreen.fire(i);
  }
  isFullscreen(t) {
    return !!this.mapWindowIdToFullScreen.get(this.getWindowId(t));
  }
  getWindowId(t) {
    return t.vscodeWindowId;
  }
};
gr.INSTANCE = new gr();
var Si = gr;
function Xl(s15, t, e) {
  typeof t == "string" && (t = s15.matchMedia(t)), t.addEventListener("change", e);
}
var Eu = Si.INSTANCE.onDidChangeZoomLevel;
function mo(s15) {
  return Si.INSTANCE.getZoomFactor(s15);
}
var Tu = Si.INSTANCE.onDidChangeFullscreen;
var Ot = typeof navigator == "object" ? navigator.userAgent : "";
var Ei = Ot.indexOf("Firefox") >= 0;
var Bt = Ot.indexOf("AppleWebKit") >= 0;
var Ti = Ot.indexOf("Chrome") >= 0;
var Sr = !Ti && Ot.indexOf("Safari") >= 0;
var Iu = Ot.indexOf("Electron/") >= 0;
var yu = Ot.indexOf("Android") >= 0;
var vr = false;
if (typeof fe.matchMedia == "function") {
  let s15 = fe.matchMedia("(display-mode: standalone) or (display-mode: window-controls-overlay)"), t = fe.matchMedia("(display-mode: fullscreen)");
  vr = s15.matches, Xl(fe, s15, ({ matches: e }) => {
    vr && t.matches || (vr = e);
  });
}
function _o() {
  return vr;
}
var Nt = "en";
var yr = false;
var xr = false;
var Ii = false;
var Zl = false;
var vo = false;
var go = false;
var Jl = false;
var Ql = false;
var ea = false;
var ta = false;
var Tr;
var Ir = Nt;
var bo = Nt;
var ia;
var $e;
var Ve = globalThis;
var xe;
typeof Ve.vscode < "u" && typeof Ve.vscode.process < "u" ? xe = Ve.vscode.process : typeof process < "u" && typeof process?.versions?.node == "string" && (xe = process);
var So = typeof xe?.versions?.electron == "string";
var ra = So && xe?.type === "renderer";
if (typeof xe == "object") {
  yr = xe.platform === "win32", xr = xe.platform === "darwin", Ii = xe.platform === "linux", Zl = Ii && !!xe.env.SNAP && !!xe.env.SNAP_REVISION, Jl = So, ea = !!xe.env.CI || !!xe.env.BUILD_ARTIFACTSTAGINGDIRECTORY, Tr = Nt, Ir = Nt;
  let s15 = xe.env.VSCODE_NLS_CONFIG;
  if (s15) try {
    let t = JSON.parse(s15);
    Tr = t.userLocale, bo = t.osLocale, Ir = t.resolvedLanguage || Nt, ia = t.languagePack?.translationsConfigFile;
  } catch {
  }
  vo = true;
} else typeof navigator == "object" && !ra ? ($e = navigator.userAgent, yr = $e.indexOf("Windows") >= 0, xr = $e.indexOf("Macintosh") >= 0, Ql = ($e.indexOf("Macintosh") >= 0 || $e.indexOf("iPad") >= 0 || $e.indexOf("iPhone") >= 0) && !!navigator.maxTouchPoints && navigator.maxTouchPoints > 0, Ii = $e.indexOf("Linux") >= 0, ta = $e?.indexOf("Mobi") >= 0, go = true, Ir = globalThis._VSCODE_NLS_LANGUAGE || Nt, Tr = navigator.language.toLowerCase(), bo = Tr) : console.error("Unable to resolve platform.");
var Xn = 0;
xr ? Xn = 1 : yr ? Xn = 3 : Ii && (Xn = 2);
var wr = yr;
var Te = xr;
var Zn = Ii;
var Dr = vo;
var na = go && typeof Ve.importScripts == "function";
var xu = na ? Ve.origin : void 0;
var Fe = $e;
var st = Ir;
var sa;
((i) => {
  function s15() {
    return st;
  }
  i.value = s15;
  function t() {
    return st.length === 2 ? st === "en" : st.length >= 3 ? st[0] === "e" && st[1] === "n" && st[2] === "-" : false;
  }
  i.isDefaultVariant = t;
  function e() {
    return st === "en";
  }
  i.isDefault = e;
})(sa ||= {});
var oa = typeof Ve.postMessage == "function" && !Ve.importScripts;
var Eo = (() => {
  if (oa) {
    let s15 = [];
    Ve.addEventListener("message", (e) => {
      if (e.data && e.data.vscodeScheduleAsyncWork) for (let i = 0, r = s15.length; i < r; i++) {
        let n = s15[i];
        if (n.id === e.data.vscodeScheduleAsyncWork) {
          s15.splice(i, 1), n.callback();
          return;
        }
      }
    });
    let t = 0;
    return (e) => {
      let i = ++t;
      s15.push({ id: i, callback: e }), Ve.postMessage({ vscodeScheduleAsyncWork: i }, "*");
    };
  }
  return (s15) => setTimeout(s15);
})();
var la = !!(Fe && Fe.indexOf("Chrome") >= 0);
var wu = !!(Fe && Fe.indexOf("Firefox") >= 0);
var Du = !!(!la && Fe && Fe.indexOf("Safari") >= 0);
var Ru = !!(Fe && Fe.indexOf("Edg/") >= 0);
var Lu = !!(Fe && Fe.indexOf("Android") >= 0);
var ot = typeof navigator == "object" ? navigator : {};
var aa = { clipboard: { writeText: Dr || document.queryCommandSupported && document.queryCommandSupported("copy") || !!(ot && ot.clipboard && ot.clipboard.writeText), readText: Dr || !!(ot && ot.clipboard && ot.clipboard.readText) }, keyboard: Dr || _o() ? 0 : ot.keyboard || Sr ? 1 : 2, touch: "ontouchstart" in fe || ot.maxTouchPoints > 0, pointerEvents: fe.PointerEvent && ("ontouchstart" in fe || navigator.maxTouchPoints > 0) };
var yi = class {
  constructor() {
    this._keyCodeToStr = [], this._strToKeyCode = /* @__PURE__ */ Object.create(null);
  }
  define(t, e) {
    this._keyCodeToStr[t] = e, this._strToKeyCode[e.toLowerCase()] = t;
  }
  keyCodeToStr(t) {
    return this._keyCodeToStr[t];
  }
  strToKeyCode(t) {
    return this._strToKeyCode[t.toLowerCase()] || 0;
  }
};
var Jn = new yi();
var To = new yi();
var Io = new yi();
var yo = new Array(230);
var Qn;
((o2) => {
  function s15(l) {
    return Jn.keyCodeToStr(l);
  }
  o2.toString = s15;
  function t(l) {
    return Jn.strToKeyCode(l);
  }
  o2.fromString = t;
  function e(l) {
    return To.keyCodeToStr(l);
  }
  o2.toUserSettingsUS = e;
  function i(l) {
    return Io.keyCodeToStr(l);
  }
  o2.toUserSettingsGeneral = i;
  function r(l) {
    return To.strToKeyCode(l) || Io.strToKeyCode(l);
  }
  o2.fromUserSettings = r;
  function n(l) {
    if (l >= 98 && l <= 113) return null;
    switch (l) {
      case 16:
        return "Up";
      case 18:
        return "Down";
      case 15:
        return "Left";
      case 17:
        return "Right";
    }
    return Jn.keyCodeToStr(l);
  }
  o2.toElectronAccelerator = n;
})(Qn ||= {});
var Rr = class s8 {
  constructor(t, e, i, r, n) {
    this.ctrlKey = t;
    this.shiftKey = e;
    this.altKey = i;
    this.metaKey = r;
    this.keyCode = n;
  }
  equals(t) {
    return t instanceof s8 && this.ctrlKey === t.ctrlKey && this.shiftKey === t.shiftKey && this.altKey === t.altKey && this.metaKey === t.metaKey && this.keyCode === t.keyCode;
  }
  getHashCode() {
    let t = this.ctrlKey ? "1" : "0", e = this.shiftKey ? "1" : "0", i = this.altKey ? "1" : "0", r = this.metaKey ? "1" : "0";
    return `K${t}${e}${i}${r}${this.keyCode}`;
  }
  isModifierKey() {
    return this.keyCode === 0 || this.keyCode === 5 || this.keyCode === 57 || this.keyCode === 6 || this.keyCode === 4;
  }
  toKeybinding() {
    return new es([this]);
  }
  isDuplicateModifierCase() {
    return this.ctrlKey && this.keyCode === 5 || this.shiftKey && this.keyCode === 4 || this.altKey && this.keyCode === 6 || this.metaKey && this.keyCode === 57;
  }
};
var es = class {
  constructor(t) {
    if (t.length === 0) throw eo("chords");
    this.chords = t;
  }
  getHashCode() {
    let t = "";
    for (let e = 0, i = this.chords.length; e < i; e++) e !== 0 && (t += ";"), t += this.chords[e].getHashCode();
    return t;
  }
  equals(t) {
    if (t === null || this.chords.length !== t.chords.length) return false;
    for (let e = 0; e < this.chords.length; e++) if (!this.chords[e].equals(t.chords[e])) return false;
    return true;
  }
};
function ca(s15) {
  if (s15.charCode) {
    let e = String.fromCharCode(s15.charCode).toUpperCase();
    return Qn.fromString(e);
  }
  let t = s15.keyCode;
  if (t === 3) return 7;
  if (Ei) switch (t) {
    case 59:
      return 85;
    case 60:
      if (Zn) return 97;
      break;
    case 61:
      return 86;
    case 107:
      return 109;
    case 109:
      return 111;
    case 173:
      return 88;
    case 224:
      if (Te) return 57;
      break;
  }
  else if (Bt) {
    if (Te && t === 93) return 57;
    if (!Te && t === 92) return 57;
  }
  return yo[t] || 0;
}
var ua = Te ? 256 : 2048;
var ha = 512;
var da = 1024;
var fa = Te ? 2048 : 256;
var ft = class {
  constructor(t) {
    this._standardKeyboardEventBrand = true;
    let e = t;
    this.browserEvent = e, this.target = e.target, this.ctrlKey = e.ctrlKey, this.shiftKey = e.shiftKey, this.altKey = e.altKey, this.metaKey = e.metaKey, this.altGraphKey = e.getModifierState?.("AltGraph"), this.keyCode = ca(e), this.code = e.code, this.ctrlKey = this.ctrlKey || this.keyCode === 5, this.altKey = this.altKey || this.keyCode === 6, this.shiftKey = this.shiftKey || this.keyCode === 4, this.metaKey = this.metaKey || this.keyCode === 57, this._asKeybinding = this._computeKeybinding(), this._asKeyCodeChord = this._computeKeyCodeChord();
  }
  preventDefault() {
    this.browserEvent && this.browserEvent.preventDefault && this.browserEvent.preventDefault();
  }
  stopPropagation() {
    this.browserEvent && this.browserEvent.stopPropagation && this.browserEvent.stopPropagation();
  }
  toKeyCodeChord() {
    return this._asKeyCodeChord;
  }
  equals(t) {
    return this._asKeybinding === t;
  }
  _computeKeybinding() {
    let t = 0;
    this.keyCode !== 5 && this.keyCode !== 4 && this.keyCode !== 6 && this.keyCode !== 57 && (t = this.keyCode);
    let e = 0;
    return this.ctrlKey && (e |= ua), this.altKey && (e |= ha), this.shiftKey && (e |= da), this.metaKey && (e |= fa), e |= t, e;
  }
  _computeKeyCodeChord() {
    let t = 0;
    return this.keyCode !== 5 && this.keyCode !== 4 && this.keyCode !== 6 && this.keyCode !== 57 && (t = this.keyCode), new Rr(this.ctrlKey, this.shiftKey, this.altKey, this.metaKey, t);
  }
};
var wo = /* @__PURE__ */ new WeakMap();
function pa(s15) {
  if (!s15.parent || s15.parent === s15) return null;
  try {
    let t = s15.location, e = s15.parent.location;
    if (t.origin !== "null" && e.origin !== "null" && t.origin !== e.origin) return null;
  } catch {
    return null;
  }
  return s15.parent;
}
var Lr = class {
  static getSameOriginWindowChain(t) {
    let e = wo.get(t);
    if (!e) {
      e = [], wo.set(t, e);
      let i = t, r;
      do
        r = pa(i), r ? e.push({ window: new WeakRef(i), iframeElement: i.frameElement || null }) : e.push({ window: new WeakRef(i), iframeElement: null }), i = r;
      while (i);
    }
    return e.slice(0);
  }
  static getPositionOfChildWindowRelativeToAncestorWindow(t, e) {
    if (!e || t === e) return { top: 0, left: 0 };
    let i = 0, r = 0, n = this.getSameOriginWindowChain(t);
    for (let o2 of n) {
      let l = o2.window.deref();
      if (i += l?.scrollY ?? 0, r += l?.scrollX ?? 0, l === e || !o2.iframeElement) break;
      let a = o2.iframeElement.getBoundingClientRect();
      i += a.top, r += a.left;
    }
    return { top: i, left: r };
  }
};
var qe = class {
  constructor(t, e) {
    this.timestamp = Date.now(), this.browserEvent = e, this.leftButton = e.button === 0, this.middleButton = e.button === 1, this.rightButton = e.button === 2, this.buttons = e.buttons, this.target = e.target, this.detail = e.detail || 1, e.type === "dblclick" && (this.detail = 2), this.ctrlKey = e.ctrlKey, this.shiftKey = e.shiftKey, this.altKey = e.altKey, this.metaKey = e.metaKey, typeof e.pageX == "number" ? (this.posx = e.pageX, this.posy = e.pageY) : (this.posx = e.clientX + this.target.ownerDocument.body.scrollLeft + this.target.ownerDocument.documentElement.scrollLeft, this.posy = e.clientY + this.target.ownerDocument.body.scrollTop + this.target.ownerDocument.documentElement.scrollTop);
    let i = Lr.getPositionOfChildWindowRelativeToAncestorWindow(t, e.view);
    this.posx -= i.left, this.posy -= i.top;
  }
  preventDefault() {
    this.browserEvent.preventDefault();
  }
  stopPropagation() {
    this.browserEvent.stopPropagation();
  }
};
var xi = class {
  constructor(t, e = 0, i = 0) {
    this.browserEvent = t || null, this.target = t ? t.target || t.targetNode || t.srcElement : null, this.deltaY = i, this.deltaX = e;
    let r = false;
    if (Ti) {
      let n = navigator.userAgent.match(/Chrome\/(\d+)/);
      r = (n ? parseInt(n[1]) : 123) <= 122;
    }
    if (t) {
      let n = t, o2 = t, l = t.view?.devicePixelRatio || 1;
      if (typeof n.wheelDeltaY < "u") r ? this.deltaY = n.wheelDeltaY / (120 * l) : this.deltaY = n.wheelDeltaY / 120;
      else if (typeof o2.VERTICAL_AXIS < "u" && o2.axis === o2.VERTICAL_AXIS) this.deltaY = -o2.detail / 3;
      else if (t.type === "wheel") {
        let a = t;
        a.deltaMode === a.DOM_DELTA_LINE ? Ei && !Te ? this.deltaY = -t.deltaY / 3 : this.deltaY = -t.deltaY : this.deltaY = -t.deltaY / 40;
      }
      if (typeof n.wheelDeltaX < "u") Sr && wr ? this.deltaX = -(n.wheelDeltaX / 120) : r ? this.deltaX = n.wheelDeltaX / (120 * l) : this.deltaX = n.wheelDeltaX / 120;
      else if (typeof o2.HORIZONTAL_AXIS < "u" && o2.axis === o2.HORIZONTAL_AXIS) this.deltaX = -t.detail / 3;
      else if (t.type === "wheel") {
        let a = t;
        a.deltaMode === a.DOM_DELTA_LINE ? Ei && !Te ? this.deltaX = -t.deltaX / 3 : this.deltaX = -t.deltaX : this.deltaX = -t.deltaX / 40;
      }
      this.deltaY === 0 && this.deltaX === 0 && t.wheelDelta && (r ? this.deltaY = t.wheelDelta / (120 * l) : this.deltaY = t.wheelDelta / 120);
    }
  }
  preventDefault() {
    this.browserEvent?.preventDefault();
  }
  stopPropagation() {
    this.browserEvent?.stopPropagation();
  }
};
var Do = Object.freeze(function(s15, t) {
  let e = setTimeout(s15.bind(t), 0);
  return { dispose() {
    clearTimeout(e);
  } };
});
var ma;
((i) => {
  function s15(r) {
    return r === i.None || r === i.Cancelled || r instanceof ts ? true : !r || typeof r != "object" ? false : typeof r.isCancellationRequested == "boolean" && typeof r.onCancellationRequested == "function";
  }
  i.isCancellationToken = s15, i.None = Object.freeze({ isCancellationRequested: false, onCancellationRequested: $.None }), i.Cancelled = Object.freeze({ isCancellationRequested: true, onCancellationRequested: Do });
})(ma ||= {});
var ts = class {
  constructor() {
    this._isCancelled = false;
    this._emitter = null;
  }
  cancel() {
    this._isCancelled || (this._isCancelled = true, this._emitter && (this._emitter.fire(void 0), this.dispose()));
  }
  get isCancellationRequested() {
    return this._isCancelled;
  }
  get onCancellationRequested() {
    return this._isCancelled ? Do : (this._emitter || (this._emitter = new v()), this._emitter.event);
  }
  dispose() {
    this._emitter && (this._emitter.dispose(), this._emitter = null);
  }
};
var _a = Symbol("MicrotaskDelay");
var Ye = class {
  constructor(t, e) {
    this._isDisposed = false;
    this._token = -1, typeof t == "function" && typeof e == "number" && this.setIfNotSet(t, e);
  }
  dispose() {
    this.cancel(), this._isDisposed = true;
  }
  cancel() {
    this._token !== -1 && (clearTimeout(this._token), this._token = -1);
  }
  cancelAndSet(t, e) {
    if (this._isDisposed) throw new Rt("Calling 'cancelAndSet' on a disposed TimeoutTimer");
    this.cancel(), this._token = setTimeout(() => {
      this._token = -1, t();
    }, e);
  }
  setIfNotSet(t, e) {
    if (this._isDisposed) throw new Rt("Calling 'setIfNotSet' on a disposed TimeoutTimer");
    this._token === -1 && (this._token = setTimeout(() => {
      this._token = -1, t();
    }, e));
  }
};
var kr = class {
  constructor() {
    this.disposable = void 0;
    this.isDisposed = false;
  }
  cancel() {
    this.disposable?.dispose(), this.disposable = void 0;
  }
  cancelAndSet(t, e, i = globalThis) {
    if (this.isDisposed) throw new Rt("Calling 'cancelAndSet' on a disposed IntervalTimer");
    this.cancel();
    let r = i.setInterval(() => {
      t();
    }, e);
    this.disposable = C(() => {
      i.clearInterval(r), this.disposable = void 0;
    });
  }
  dispose() {
    this.cancel(), this.isDisposed = true;
  }
};
var ba;
var Ar;
(function() {
  typeof globalThis.requestIdleCallback != "function" || typeof globalThis.cancelIdleCallback != "function" ? Ar = (s15, t) => {
    Eo(() => {
      if (e) return;
      let i = Date.now() + 15;
      t(Object.freeze({ didTimeout: true, timeRemaining() {
        return Math.max(0, i - Date.now());
      } }));
    });
    let e = false;
    return { dispose() {
      e || (e = true);
    } };
  } : Ar = (s15, t, e) => {
    let i = s15.requestIdleCallback(t, typeof e == "number" ? { timeout: e } : void 0), r = false;
    return { dispose() {
      r || (r = true, s15.cancelIdleCallback(i));
    } };
  }, ba = (s15) => Ar(globalThis, s15);
})();
var va;
((e) => {
  async function s15(i) {
    let r, n = await Promise.all(i.map((o2) => o2.then((l) => l, (l) => {
      r || (r = l);
    })));
    if (typeof r < "u") throw r;
    return n;
  }
  e.settled = s15;
  function t(i) {
    return new Promise(async (r, n) => {
      try {
        await i(r, n);
      } catch (o2) {
        n(o2);
      }
    });
  }
  e.withAsyncBody = t;
})(va ||= {});
var _e = class _e2 {
  static fromArray(t) {
    return new _e2((e) => {
      e.emitMany(t);
    });
  }
  static fromPromise(t) {
    return new _e2(async (e) => {
      e.emitMany(await t);
    });
  }
  static fromPromises(t) {
    return new _e2(async (e) => {
      await Promise.all(t.map(async (i) => e.emitOne(await i)));
    });
  }
  static merge(t) {
    return new _e2(async (e) => {
      await Promise.all(t.map(async (i) => {
        for await (let r of i) e.emitOne(r);
      }));
    });
  }
  constructor(t, e) {
    this._state = 0, this._results = [], this._error = null, this._onReturn = e, this._onStateChanged = new v(), queueMicrotask(async () => {
      let i = { emitOne: (r) => this.emitOne(r), emitMany: (r) => this.emitMany(r), reject: (r) => this.reject(r) };
      try {
        await Promise.resolve(t(i)), this.resolve();
      } catch (r) {
        this.reject(r);
      } finally {
        i.emitOne = void 0, i.emitMany = void 0, i.reject = void 0;
      }
    });
  }
  [Symbol.asyncIterator]() {
    let t = 0;
    return { next: async () => {
      do {
        if (this._state === 2) throw this._error;
        if (t < this._results.length) return { done: false, value: this._results[t++] };
        if (this._state === 1) return { done: true, value: void 0 };
        await $.toPromise(this._onStateChanged.event);
      } while (true);
    }, return: async () => (this._onReturn?.(), { done: true, value: void 0 }) };
  }
  static map(t, e) {
    return new _e2(async (i) => {
      for await (let r of t) i.emitOne(e(r));
    });
  }
  map(t) {
    return _e2.map(this, t);
  }
  static filter(t, e) {
    return new _e2(async (i) => {
      for await (let r of t) e(r) && i.emitOne(r);
    });
  }
  filter(t) {
    return _e2.filter(this, t);
  }
  static coalesce(t) {
    return _e2.filter(t, (e) => !!e);
  }
  coalesce() {
    return _e2.coalesce(this);
  }
  static async toPromise(t) {
    let e = [];
    for await (let i of t) e.push(i);
    return e;
  }
  toPromise() {
    return _e2.toPromise(this);
  }
  emitOne(t) {
    this._state === 0 && (this._results.push(t), this._onStateChanged.fire());
  }
  emitMany(t) {
    this._state === 0 && (this._results = this._results.concat(t), this._onStateChanged.fire());
  }
  resolve() {
    this._state === 0 && (this._state = 1, this._onStateChanged.fire());
  }
  reject(t) {
    this._state === 0 && (this._state = 2, this._error = t, this._onStateChanged.fire());
  }
};
_e.EMPTY = _e.fromArray([]);
function Lo(s15) {
  return 55296 <= s15 && s15 <= 56319;
}
function is(s15) {
  return 56320 <= s15 && s15 <= 57343;
}
function Ao(s15, t) {
  return (s15 - 55296 << 10) + (t - 56320) + 65536;
}
function Mo(s15) {
  return ns(s15, 0);
}
function ns(s15, t) {
  switch (typeof s15) {
    case "object":
      return s15 === null ? je(349, t) : Array.isArray(s15) ? Ea(s15, t) : Ta(s15, t);
    case "string":
      return Po(s15, t);
    case "boolean":
      return Sa(s15, t);
    case "number":
      return je(s15, t);
    case "undefined":
      return je(937, t);
    default:
      return je(617, t);
  }
}
function je(s15, t) {
  return (t << 5) - t + s15 | 0;
}
function Sa(s15, t) {
  return je(s15 ? 433 : 863, t);
}
function Po(s15, t) {
  t = je(149417, t);
  for (let e = 0, i = s15.length; e < i; e++) t = je(s15.charCodeAt(e), t);
  return t;
}
function Ea(s15, t) {
  return t = je(104579, t), s15.reduce((e, i) => ns(i, e), t);
}
function Ta(s15, t) {
  return t = je(181387, t), Object.keys(s15).sort().reduce((e, i) => (e = Po(i, e), ns(s15[i], e)), t);
}
function rs(s15, t, e = 32) {
  let i = e - t, r = ~((1 << i) - 1);
  return (s15 << t | (r & s15) >>> i) >>> 0;
}
function ko(s15, t = 0, e = s15.byteLength, i = 0) {
  for (let r = 0; r < e; r++) s15[t + r] = i;
}
function Ia(s15, t, e = "0") {
  for (; s15.length < t; ) s15 = e + s15;
  return s15;
}
function wi(s15, t = 32) {
  return s15 instanceof ArrayBuffer ? Array.from(new Uint8Array(s15)).map((e) => e.toString(16).padStart(2, "0")).join("") : Ia((s15 >>> 0).toString(16), t / 4);
}
var Cr = class Cr2 {
  constructor() {
    this._h0 = 1732584193;
    this._h1 = 4023233417;
    this._h2 = 2562383102;
    this._h3 = 271733878;
    this._h4 = 3285377520;
    this._buff = new Uint8Array(67), this._buffDV = new DataView(this._buff.buffer), this._buffLen = 0, this._totalLen = 0, this._leftoverHighSurrogate = 0, this._finished = false;
  }
  update(t) {
    let e = t.length;
    if (e === 0) return;
    let i = this._buff, r = this._buffLen, n = this._leftoverHighSurrogate, o2, l;
    for (n !== 0 ? (o2 = n, l = -1, n = 0) : (o2 = t.charCodeAt(0), l = 0); ; ) {
      let a = o2;
      if (Lo(o2)) if (l + 1 < e) {
        let u = t.charCodeAt(l + 1);
        is(u) ? (l++, a = Ao(o2, u)) : a = 65533;
      } else {
        n = o2;
        break;
      }
      else is(o2) && (a = 65533);
      if (r = this._push(i, r, a), l++, l < e) o2 = t.charCodeAt(l);
      else break;
    }
    this._buffLen = r, this._leftoverHighSurrogate = n;
  }
  _push(t, e, i) {
    return i < 128 ? t[e++] = i : i < 2048 ? (t[e++] = 192 | (i & 1984) >>> 6, t[e++] = 128 | (i & 63) >>> 0) : i < 65536 ? (t[e++] = 224 | (i & 61440) >>> 12, t[e++] = 128 | (i & 4032) >>> 6, t[e++] = 128 | (i & 63) >>> 0) : (t[e++] = 240 | (i & 1835008) >>> 18, t[e++] = 128 | (i & 258048) >>> 12, t[e++] = 128 | (i & 4032) >>> 6, t[e++] = 128 | (i & 63) >>> 0), e >= 64 && (this._step(), e -= 64, this._totalLen += 64, t[0] = t[64], t[1] = t[65], t[2] = t[66]), e;
  }
  digest() {
    return this._finished || (this._finished = true, this._leftoverHighSurrogate && (this._leftoverHighSurrogate = 0, this._buffLen = this._push(this._buff, this._buffLen, 65533)), this._totalLen += this._buffLen, this._wrapUp()), wi(this._h0) + wi(this._h1) + wi(this._h2) + wi(this._h3) + wi(this._h4);
  }
  _wrapUp() {
    this._buff[this._buffLen++] = 128, ko(this._buff, this._buffLen), this._buffLen > 56 && (this._step(), ko(this._buff));
    let t = 8 * this._totalLen;
    this._buffDV.setUint32(56, Math.floor(t / 4294967296), false), this._buffDV.setUint32(60, t % 4294967296, false), this._step();
  }
  _step() {
    let t = Cr2._bigBlock32, e = this._buffDV;
    for (let c = 0; c < 64; c += 4) t.setUint32(c, e.getUint32(c, false), false);
    for (let c = 64; c < 320; c += 4) t.setUint32(c, rs(t.getUint32(c - 12, false) ^ t.getUint32(c - 32, false) ^ t.getUint32(c - 56, false) ^ t.getUint32(c - 64, false), 1), false);
    let i = this._h0, r = this._h1, n = this._h2, o2 = this._h3, l = this._h4, a, u, h3;
    for (let c = 0; c < 80; c++) c < 20 ? (a = r & n | ~r & o2, u = 1518500249) : c < 40 ? (a = r ^ n ^ o2, u = 1859775393) : c < 60 ? (a = r & n | r & o2 | n & o2, u = 2400959708) : (a = r ^ n ^ o2, u = 3395469782), h3 = rs(i, 5) + a + l + u + t.getUint32(c * 4, false) & 4294967295, l = o2, o2 = n, n = rs(r, 30), r = i, i = h3;
    this._h0 = this._h0 + i & 4294967295, this._h1 = this._h1 + r & 4294967295, this._h2 = this._h2 + n & 4294967295, this._h3 = this._h3 + o2 & 4294967295, this._h4 = this._h4 + l & 4294967295;
  }
};
Cr._bigBlock32 = new DataView(new ArrayBuffer(320));
var { registerWindow: Bh, getWindow: be, getDocument: Nh, getWindows: Fh, getWindowsCount: Hh, getWindowId: Oo, getWindowById: Wh, hasWindow: Uh, onDidRegisterWindow: No, onWillUnregisterWindow: Kh, onDidUnregisterWindow: zh } = (function() {
  let s15 = /* @__PURE__ */ new Map();
  fe;
  let t = { window: fe, disposables: new Ee() };
  s15.set(fe.vscodeWindowId, t);
  let e = new v(), i = new v(), r = new v();
  function n(o2, l) {
    return (typeof o2 == "number" ? s15.get(o2) : void 0) ?? (l ? t : void 0);
  }
  return { onDidRegisterWindow: e.event, onWillUnregisterWindow: r.event, onDidUnregisterWindow: i.event, registerWindow(o2) {
    if (s15.has(o2.vscodeWindowId)) return D.None;
    let l = new Ee(), a = { window: o2, disposables: l.add(new Ee()) };
    return s15.set(o2.vscodeWindowId, a), l.add(C(() => {
      s15.delete(o2.vscodeWindowId), i.fire(o2);
    })), l.add(L(o2, Y.BEFORE_UNLOAD, () => {
      r.fire(o2);
    })), e.fire(a), l;
  }, getWindows() {
    return s15.values();
  }, getWindowsCount() {
    return s15.size;
  }, getWindowId(o2) {
    return o2.vscodeWindowId;
  }, hasWindow(o2) {
    return s15.has(o2);
  }, getWindowById: n, getWindow(o2) {
    let l = o2;
    if (l?.ownerDocument?.defaultView) return l.ownerDocument.defaultView.window;
    let a = o2;
    return a?.view ? a.view.window : fe;
  }, getDocument(o2) {
    return be(o2).document;
  } };
})();
var ss = class {
  constructor(t, e, i, r) {
    this._node = t, this._type = e, this._handler = i, this._options = r || false, this._node.addEventListener(this._type, this._handler, this._options);
  }
  dispose() {
    this._handler && (this._node.removeEventListener(this._type, this._handler, this._options), this._node = null, this._handler = null);
  }
};
function L(s15, t, e, i) {
  return new ss(s15, t, e, i);
}
function ya(s15, t) {
  return function(e) {
    return t(new qe(s15, e));
  };
}
function xa(s15) {
  return function(t) {
    return s15(new ft(t));
  };
}
var os = function(t, e, i, r) {
  let n = i;
  return e === "click" || e === "mousedown" || e === "contextmenu" ? n = ya(be(t), i) : (e === "keydown" || e === "keypress" || e === "keyup") && (n = xa(i)), L(t, e, n, r);
};
var wa;
var mt;
var Mr = class extends kr {
  constructor(t) {
    super(), this.defaultTarget = t && be(t);
  }
  cancelAndSet(t, e, i) {
    return super.cancelAndSet(t, e, i ?? this.defaultTarget);
  }
};
var Di = class {
  constructor(t, e = 0) {
    this._runner = t, this.priority = e, this._canceled = false;
  }
  dispose() {
    this._canceled = true;
  }
  execute() {
    if (!this._canceled) try {
      this._runner();
    } catch (t) {
      Lt(t);
    }
  }
  static sort(t, e) {
    return e.priority - t.priority;
  }
};
(function() {
  let s15 = /* @__PURE__ */ new Map(), t = /* @__PURE__ */ new Map(), e = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), r = (n) => {
    e.set(n, false);
    let o2 = s15.get(n) ?? [];
    for (t.set(n, o2), s15.set(n, []), i.set(n, true); o2.length > 0; ) o2.sort(Di.sort), o2.shift().execute();
    i.set(n, false);
  };
  mt = (n, o2, l = 0) => {
    let a = Oo(n), u = new Di(o2, l), h3 = s15.get(a);
    return h3 || (h3 = [], s15.set(a, h3)), h3.push(u), e.get(a) || (e.set(a, true), n.requestAnimationFrame(() => r(a))), u;
  }, wa = (n, o2, l) => {
    let a = Oo(n);
    if (i.get(a)) {
      let u = new Di(o2, l), h3 = t.get(a);
      return h3 || (h3 = [], t.set(a, h3)), h3.push(u), u;
    } else return mt(n, o2, l);
  };
})();
var pt = class pt2 {
  constructor(t, e) {
    this.width = t;
    this.height = e;
  }
  with(t = this.width, e = this.height) {
    return t !== this.width || e !== this.height ? new pt2(t, e) : this;
  }
  static is(t) {
    return typeof t == "object" && typeof t.height == "number" && typeof t.width == "number";
  }
  static lift(t) {
    return t instanceof pt2 ? t : new pt2(t.width, t.height);
  }
  static equals(t, e) {
    return t === e ? true : !t || !e ? false : t.width === e.width && t.height === e.height;
  }
};
pt.None = new pt(0, 0);
function Fo(s15) {
  let t = s15.getBoundingClientRect(), e = be(s15);
  return { left: t.left + e.scrollX, top: t.top + e.scrollY, width: t.width, height: t.height };
}
var Gh = new class {
  constructor() {
    this.mutationObservers = /* @__PURE__ */ new Map();
  }
  observe(s15, t, e) {
    let i = this.mutationObservers.get(s15);
    i || (i = /* @__PURE__ */ new Map(), this.mutationObservers.set(s15, i));
    let r = Mo(e), n = i.get(r);
    if (n) n.users += 1;
    else {
      let o2 = new v(), l = new MutationObserver((u) => o2.fire(u));
      l.observe(s15, e);
      let a = n = { users: 1, observer: l, onDidMutate: o2.event };
      t.add(C(() => {
        a.users -= 1, a.users === 0 && (o2.dispose(), l.disconnect(), i?.delete(r), i?.size === 0 && this.mutationObservers.delete(s15));
      })), i.set(r, n);
    }
    return n.onDidMutate;
  }
}();
var Y = { CLICK: "click", AUXCLICK: "auxclick", DBLCLICK: "dblclick", MOUSE_UP: "mouseup", MOUSE_DOWN: "mousedown", MOUSE_OVER: "mouseover", MOUSE_MOVE: "mousemove", MOUSE_OUT: "mouseout", MOUSE_ENTER: "mouseenter", MOUSE_LEAVE: "mouseleave", MOUSE_WHEEL: "wheel", POINTER_UP: "pointerup", POINTER_DOWN: "pointerdown", POINTER_MOVE: "pointermove", POINTER_LEAVE: "pointerleave", CONTEXT_MENU: "contextmenu", WHEEL: "wheel", KEY_DOWN: "keydown", KEY_PRESS: "keypress", KEY_UP: "keyup", LOAD: "load", BEFORE_UNLOAD: "beforeunload", UNLOAD: "unload", PAGE_SHOW: "pageshow", PAGE_HIDE: "pagehide", PASTE: "paste", ABORT: "abort", ERROR: "error", RESIZE: "resize", SCROLL: "scroll", FULLSCREEN_CHANGE: "fullscreenchange", WK_FULLSCREEN_CHANGE: "webkitfullscreenchange", SELECT: "select", CHANGE: "change", SUBMIT: "submit", RESET: "reset", FOCUS: "focus", FOCUS_IN: "focusin", FOCUS_OUT: "focusout", BLUR: "blur", INPUT: "input", STORAGE: "storage", DRAG_START: "dragstart", DRAG: "drag", DRAG_ENTER: "dragenter", DRAG_LEAVE: "dragleave", DRAG_OVER: "dragover", DROP: "drop", DRAG_END: "dragend", ANIMATION_START: Bt ? "webkitAnimationStart" : "animationstart", ANIMATION_END: Bt ? "webkitAnimationEnd" : "animationend", ANIMATION_ITERATION: Bt ? "webkitAnimationIteration" : "animationiteration" };
var Da = /([\w\-]+)?(#([\w\-]+))?((\.([\w\-]+))*)/;
function Ho(s15, t, e, ...i) {
  let r = Da.exec(t);
  if (!r) throw new Error("Bad use of emmet");
  let n = r[1] || "div", o2;
  return s15 !== "http://www.w3.org/1999/xhtml" ? o2 = document.createElementNS(s15, n) : o2 = document.createElement(n), r[3] && (o2.id = r[3]), r[4] && (o2.className = r[4].replace(/\./g, " ").trim()), e && Object.entries(e).forEach(([l, a]) => {
    typeof a > "u" || (/^on\w+$/.test(l) ? o2[l] = a : l === "selected" ? a && o2.setAttribute(l, "true") : o2.setAttribute(l, a));
  }), o2.append(...i), o2;
}
function Ra(s15, t, ...e) {
  return Ho("http://www.w3.org/1999/xhtml", s15, t, ...e);
}
Ra.SVG = function(s15, t, ...e) {
  return Ho("http://www.w3.org/2000/svg", s15, t, ...e);
};
var ls = class {
  constructor(t) {
    this.domNode = t;
    this._maxWidth = "";
    this._width = "";
    this._height = "";
    this._top = "";
    this._left = "";
    this._bottom = "";
    this._right = "";
    this._paddingTop = "";
    this._paddingLeft = "";
    this._paddingBottom = "";
    this._paddingRight = "";
    this._fontFamily = "";
    this._fontWeight = "";
    this._fontSize = "";
    this._fontStyle = "";
    this._fontFeatureSettings = "";
    this._fontVariationSettings = "";
    this._textDecoration = "";
    this._lineHeight = "";
    this._letterSpacing = "";
    this._className = "";
    this._display = "";
    this._position = "";
    this._visibility = "";
    this._color = "";
    this._backgroundColor = "";
    this._layerHint = false;
    this._contain = "none";
    this._boxShadow = "";
  }
  setMaxWidth(t) {
    let e = Ie(t);
    this._maxWidth !== e && (this._maxWidth = e, this.domNode.style.maxWidth = this._maxWidth);
  }
  setWidth(t) {
    let e = Ie(t);
    this._width !== e && (this._width = e, this.domNode.style.width = this._width);
  }
  setHeight(t) {
    let e = Ie(t);
    this._height !== e && (this._height = e, this.domNode.style.height = this._height);
  }
  setTop(t) {
    let e = Ie(t);
    this._top !== e && (this._top = e, this.domNode.style.top = this._top);
  }
  setLeft(t) {
    let e = Ie(t);
    this._left !== e && (this._left = e, this.domNode.style.left = this._left);
  }
  setBottom(t) {
    let e = Ie(t);
    this._bottom !== e && (this._bottom = e, this.domNode.style.bottom = this._bottom);
  }
  setRight(t) {
    let e = Ie(t);
    this._right !== e && (this._right = e, this.domNode.style.right = this._right);
  }
  setPaddingTop(t) {
    let e = Ie(t);
    this._paddingTop !== e && (this._paddingTop = e, this.domNode.style.paddingTop = this._paddingTop);
  }
  setPaddingLeft(t) {
    let e = Ie(t);
    this._paddingLeft !== e && (this._paddingLeft = e, this.domNode.style.paddingLeft = this._paddingLeft);
  }
  setPaddingBottom(t) {
    let e = Ie(t);
    this._paddingBottom !== e && (this._paddingBottom = e, this.domNode.style.paddingBottom = this._paddingBottom);
  }
  setPaddingRight(t) {
    let e = Ie(t);
    this._paddingRight !== e && (this._paddingRight = e, this.domNode.style.paddingRight = this._paddingRight);
  }
  setFontFamily(t) {
    this._fontFamily !== t && (this._fontFamily = t, this.domNode.style.fontFamily = this._fontFamily);
  }
  setFontWeight(t) {
    this._fontWeight !== t && (this._fontWeight = t, this.domNode.style.fontWeight = this._fontWeight);
  }
  setFontSize(t) {
    let e = Ie(t);
    this._fontSize !== e && (this._fontSize = e, this.domNode.style.fontSize = this._fontSize);
  }
  setFontStyle(t) {
    this._fontStyle !== t && (this._fontStyle = t, this.domNode.style.fontStyle = this._fontStyle);
  }
  setFontFeatureSettings(t) {
    this._fontFeatureSettings !== t && (this._fontFeatureSettings = t, this.domNode.style.fontFeatureSettings = this._fontFeatureSettings);
  }
  setFontVariationSettings(t) {
    this._fontVariationSettings !== t && (this._fontVariationSettings = t, this.domNode.style.fontVariationSettings = this._fontVariationSettings);
  }
  setTextDecoration(t) {
    this._textDecoration !== t && (this._textDecoration = t, this.domNode.style.textDecoration = this._textDecoration);
  }
  setLineHeight(t) {
    let e = Ie(t);
    this._lineHeight !== e && (this._lineHeight = e, this.domNode.style.lineHeight = this._lineHeight);
  }
  setLetterSpacing(t) {
    let e = Ie(t);
    this._letterSpacing !== e && (this._letterSpacing = e, this.domNode.style.letterSpacing = this._letterSpacing);
  }
  setClassName(t) {
    this._className !== t && (this._className = t, this.domNode.className = this._className);
  }
  toggleClassName(t, e) {
    this.domNode.classList.toggle(t, e), this._className = this.domNode.className;
  }
  setDisplay(t) {
    this._display !== t && (this._display = t, this.domNode.style.display = this._display);
  }
  setPosition(t) {
    this._position !== t && (this._position = t, this.domNode.style.position = this._position);
  }
  setVisibility(t) {
    this._visibility !== t && (this._visibility = t, this.domNode.style.visibility = this._visibility);
  }
  setColor(t) {
    this._color !== t && (this._color = t, this.domNode.style.color = this._color);
  }
  setBackgroundColor(t) {
    this._backgroundColor !== t && (this._backgroundColor = t, this.domNode.style.backgroundColor = this._backgroundColor);
  }
  setLayerHinting(t) {
    this._layerHint !== t && (this._layerHint = t, this.domNode.style.transform = this._layerHint ? "translate3d(0px, 0px, 0px)" : "");
  }
  setBoxShadow(t) {
    this._boxShadow !== t && (this._boxShadow = t, this.domNode.style.boxShadow = t);
  }
  setContain(t) {
    this._contain !== t && (this._contain = t, this.domNode.style.contain = this._contain);
  }
  setAttribute(t, e) {
    this.domNode.setAttribute(t, e);
  }
  removeAttribute(t) {
    this.domNode.removeAttribute(t);
  }
  appendChild(t) {
    this.domNode.appendChild(t.domNode);
  }
  removeChild(t) {
    this.domNode.removeChild(t.domNode);
  }
};
function Ie(s15) {
  return typeof s15 == "number" ? `${s15}px` : s15;
}
function _t(s15) {
  return new ls(s15);
}
var Wt = class {
  constructor() {
    this._hooks = new Ee();
    this._pointerMoveCallback = null;
    this._onStopCallback = null;
  }
  dispose() {
    this.stopMonitoring(false), this._hooks.dispose();
  }
  stopMonitoring(t, e) {
    if (!this.isMonitoring()) return;
    this._hooks.clear(), this._pointerMoveCallback = null;
    let i = this._onStopCallback;
    this._onStopCallback = null, t && i && i(e);
  }
  isMonitoring() {
    return !!this._pointerMoveCallback;
  }
  startMonitoring(t, e, i, r, n) {
    this.isMonitoring() && this.stopMonitoring(false), this._pointerMoveCallback = r, this._onStopCallback = n;
    let o2 = t;
    try {
      t.setPointerCapture(e), this._hooks.add(C(() => {
        try {
          t.releasePointerCapture(e);
        } catch {
        }
      }));
    } catch {
      o2 = be(t);
    }
    this._hooks.add(L(o2, Y.POINTER_MOVE, (l) => {
      if (l.buttons !== i) {
        this.stopMonitoring(true);
        return;
      }
      l.preventDefault(), this._pointerMoveCallback(l);
    })), this._hooks.add(L(o2, Y.POINTER_UP, (l) => this.stopMonitoring(true)));
  }
};
function Wo(s15, t, e) {
  let i = null, r = null;
  if (typeof e.value == "function" ? (i = "value", r = e.value, r.length !== 0 && console.warn("Memoize should only be used in functions with zero parameters")) : typeof e.get == "function" && (i = "get", r = e.get), !r) throw new Error("not supported");
  let n = `$memoize$${t}`;
  e[i] = function(...o2) {
    return this.hasOwnProperty(n) || Object.defineProperty(this, n, { configurable: false, enumerable: false, writable: false, value: r.apply(this, o2) }), this[n];
  };
}
var He;
((n) => (n.Tap = "-xterm-gesturetap", n.Change = "-xterm-gesturechange", n.Start = "-xterm-gesturestart", n.End = "-xterm-gesturesend", n.Contextmenu = "-xterm-gesturecontextmenu"))(He ||= {});
var Q = class Q2 extends D {
  constructor() {
    super();
    this.dispatched = false;
    this.targets = new Ct();
    this.ignoreTargets = new Ct();
    this.activeTouches = {}, this.handle = null, this._lastSetTapCountTime = 0, this._register($.runAndSubscribe(No, ({ window: e, disposables: i }) => {
      i.add(L(e.document, "touchstart", (r) => this.onTouchStart(r), { passive: false })), i.add(L(e.document, "touchend", (r) => this.onTouchEnd(e, r))), i.add(L(e.document, "touchmove", (r) => this.onTouchMove(r), { passive: false }));
    }, { window: fe, disposables: this._store }));
  }
  static addTarget(e) {
    if (!Q2.isTouchDevice()) return D.None;
    Q2.INSTANCE || (Q2.INSTANCE = Gn(new Q2()));
    let i = Q2.INSTANCE.targets.push(e);
    return C(i);
  }
  static ignoreTarget(e) {
    if (!Q2.isTouchDevice()) return D.None;
    Q2.INSTANCE || (Q2.INSTANCE = Gn(new Q2()));
    let i = Q2.INSTANCE.ignoreTargets.push(e);
    return C(i);
  }
  static isTouchDevice() {
    return "ontouchstart" in fe || navigator.maxTouchPoints > 0;
  }
  dispose() {
    this.handle && (this.handle.dispose(), this.handle = null), super.dispose();
  }
  onTouchStart(e) {
    let i = Date.now();
    this.handle && (this.handle.dispose(), this.handle = null);
    for (let r = 0, n = e.targetTouches.length; r < n; r++) {
      let o2 = e.targetTouches.item(r);
      this.activeTouches[o2.identifier] = { id: o2.identifier, initialTarget: o2.target, initialTimeStamp: i, initialPageX: o2.pageX, initialPageY: o2.pageY, rollingTimestamps: [i], rollingPageX: [o2.pageX], rollingPageY: [o2.pageY] };
      let l = this.newGestureEvent(He.Start, o2.target);
      l.pageX = o2.pageX, l.pageY = o2.pageY, this.dispatchEvent(l);
    }
    this.dispatched && (e.preventDefault(), e.stopPropagation(), this.dispatched = false);
  }
  onTouchEnd(e, i) {
    let r = Date.now(), n = Object.keys(this.activeTouches).length;
    for (let o2 = 0, l = i.changedTouches.length; o2 < l; o2++) {
      let a = i.changedTouches.item(o2);
      if (!this.activeTouches.hasOwnProperty(String(a.identifier))) {
        console.warn("move of an UNKNOWN touch", a);
        continue;
      }
      let u = this.activeTouches[a.identifier], h3 = Date.now() - u.initialTimeStamp;
      if (h3 < Q2.HOLD_DELAY && Math.abs(u.initialPageX - Se(u.rollingPageX)) < 30 && Math.abs(u.initialPageY - Se(u.rollingPageY)) < 30) {
        let c = this.newGestureEvent(He.Tap, u.initialTarget);
        c.pageX = Se(u.rollingPageX), c.pageY = Se(u.rollingPageY), this.dispatchEvent(c);
      } else if (h3 >= Q2.HOLD_DELAY && Math.abs(u.initialPageX - Se(u.rollingPageX)) < 30 && Math.abs(u.initialPageY - Se(u.rollingPageY)) < 30) {
        let c = this.newGestureEvent(He.Contextmenu, u.initialTarget);
        c.pageX = Se(u.rollingPageX), c.pageY = Se(u.rollingPageY), this.dispatchEvent(c);
      } else if (n === 1) {
        let c = Se(u.rollingPageX), d = Se(u.rollingPageY), _2 = Se(u.rollingTimestamps) - u.rollingTimestamps[0], p = c - u.rollingPageX[0], m = d - u.rollingPageY[0], f = [...this.targets].filter((A) => u.initialTarget instanceof Node && A.contains(u.initialTarget));
        this.inertia(e, f, r, Math.abs(p) / _2, p > 0 ? 1 : -1, c, Math.abs(m) / _2, m > 0 ? 1 : -1, d);
      }
      this.dispatchEvent(this.newGestureEvent(He.End, u.initialTarget)), delete this.activeTouches[a.identifier];
    }
    this.dispatched && (i.preventDefault(), i.stopPropagation(), this.dispatched = false);
  }
  newGestureEvent(e, i) {
    let r = document.createEvent("CustomEvent");
    return r.initEvent(e, false, true), r.initialTarget = i, r.tapCount = 0, r;
  }
  dispatchEvent(e) {
    if (e.type === He.Tap) {
      let i = (/* @__PURE__ */ new Date()).getTime(), r = 0;
      i - this._lastSetTapCountTime > Q2.CLEAR_TAP_COUNT_TIME ? r = 1 : r = 2, this._lastSetTapCountTime = i, e.tapCount = r;
    } else (e.type === He.Change || e.type === He.Contextmenu) && (this._lastSetTapCountTime = 0);
    if (e.initialTarget instanceof Node) {
      for (let r of this.ignoreTargets) if (r.contains(e.initialTarget)) return;
      let i = [];
      for (let r of this.targets) if (r.contains(e.initialTarget)) {
        let n = 0, o2 = e.initialTarget;
        for (; o2 && o2 !== r; ) n++, o2 = o2.parentElement;
        i.push([n, r]);
      }
      i.sort((r, n) => r[0] - n[0]);
      for (let [r, n] of i) n.dispatchEvent(e), this.dispatched = true;
    }
  }
  inertia(e, i, r, n, o2, l, a, u, h3) {
    this.handle = mt(e, () => {
      let c = Date.now(), d = c - r, _2 = 0, p = 0, m = true;
      n += Q2.SCROLL_FRICTION * d, a += Q2.SCROLL_FRICTION * d, n > 0 && (m = false, _2 = o2 * n * d), a > 0 && (m = false, p = u * a * d);
      let f = this.newGestureEvent(He.Change);
      f.translationX = _2, f.translationY = p, i.forEach((A) => A.dispatchEvent(f)), m || this.inertia(e, i, c, n, o2, l + _2, a, u, h3 + p);
    });
  }
  onTouchMove(e) {
    let i = Date.now();
    for (let r = 0, n = e.changedTouches.length; r < n; r++) {
      let o2 = e.changedTouches.item(r);
      if (!this.activeTouches.hasOwnProperty(String(o2.identifier))) {
        console.warn("end of an UNKNOWN touch", o2);
        continue;
      }
      let l = this.activeTouches[o2.identifier], a = this.newGestureEvent(He.Change, l.initialTarget);
      a.translationX = o2.pageX - Se(l.rollingPageX), a.translationY = o2.pageY - Se(l.rollingPageY), a.pageX = o2.pageX, a.pageY = o2.pageY, this.dispatchEvent(a), l.rollingPageX.length > 3 && (l.rollingPageX.shift(), l.rollingPageY.shift(), l.rollingTimestamps.shift()), l.rollingPageX.push(o2.pageX), l.rollingPageY.push(o2.pageY), l.rollingTimestamps.push(i);
    }
    this.dispatched && (e.preventDefault(), e.stopPropagation(), this.dispatched = false);
  }
};
Q.SCROLL_FRICTION = -5e-3, Q.HOLD_DELAY = 700, Q.CLEAR_TAP_COUNT_TIME = 400, M([Wo], Q, "isTouchDevice", 1);
var Pr = Q;
var lt = class extends D {
  onclick(t, e) {
    this._register(L(t, Y.CLICK, (i) => e(new qe(be(t), i))));
  }
  onmousedown(t, e) {
    this._register(L(t, Y.MOUSE_DOWN, (i) => e(new qe(be(t), i))));
  }
  onmouseover(t, e) {
    this._register(L(t, Y.MOUSE_OVER, (i) => e(new qe(be(t), i))));
  }
  onmouseleave(t, e) {
    this._register(L(t, Y.MOUSE_LEAVE, (i) => e(new qe(be(t), i))));
  }
  onkeydown(t, e) {
    this._register(L(t, Y.KEY_DOWN, (i) => e(new ft(i))));
  }
  onkeyup(t, e) {
    this._register(L(t, Y.KEY_UP, (i) => e(new ft(i))));
  }
  oninput(t, e) {
    this._register(L(t, Y.INPUT, e));
  }
  onblur(t, e) {
    this._register(L(t, Y.BLUR, e));
  }
  onfocus(t, e) {
    this._register(L(t, Y.FOCUS, e));
  }
  onchange(t, e) {
    this._register(L(t, Y.CHANGE, e));
  }
  ignoreGesture(t) {
    return Pr.ignoreTarget(t);
  }
};
var Uo = 11;
var Or = class extends lt {
  constructor(t) {
    super(), this._onActivate = t.onActivate, this.bgDomNode = document.createElement("div"), this.bgDomNode.className = "arrow-background", this.bgDomNode.style.position = "absolute", this.bgDomNode.style.width = t.bgWidth + "px", this.bgDomNode.style.height = t.bgHeight + "px", typeof t.top < "u" && (this.bgDomNode.style.top = "0px"), typeof t.left < "u" && (this.bgDomNode.style.left = "0px"), typeof t.bottom < "u" && (this.bgDomNode.style.bottom = "0px"), typeof t.right < "u" && (this.bgDomNode.style.right = "0px"), this.domNode = document.createElement("div"), this.domNode.className = t.className, this.domNode.style.position = "absolute", this.domNode.style.width = Uo + "px", this.domNode.style.height = Uo + "px", typeof t.top < "u" && (this.domNode.style.top = t.top + "px"), typeof t.left < "u" && (this.domNode.style.left = t.left + "px"), typeof t.bottom < "u" && (this.domNode.style.bottom = t.bottom + "px"), typeof t.right < "u" && (this.domNode.style.right = t.right + "px"), this._pointerMoveMonitor = this._register(new Wt()), this._register(os(this.bgDomNode, Y.POINTER_DOWN, (e) => this._arrowPointerDown(e))), this._register(os(this.domNode, Y.POINTER_DOWN, (e) => this._arrowPointerDown(e))), this._pointerdownRepeatTimer = this._register(new Mr()), this._pointerdownScheduleRepeatTimer = this._register(new Ye());
  }
  _arrowPointerDown(t) {
    if (!t.target || !(t.target instanceof Element)) return;
    let e = () => {
      this._pointerdownRepeatTimer.cancelAndSet(() => this._onActivate(), 1e3 / 24, be(t));
    };
    this._onActivate(), this._pointerdownRepeatTimer.cancel(), this._pointerdownScheduleRepeatTimer.cancelAndSet(e, 200), this._pointerMoveMonitor.startMonitoring(t.target, t.pointerId, t.buttons, (i) => {
    }, () => {
      this._pointerdownRepeatTimer.cancel(), this._pointerdownScheduleRepeatTimer.cancel();
    }), t.preventDefault();
  }
};
var cs = class s9 {
  constructor(t, e, i, r, n, o2, l) {
    this._forceIntegerValues = t;
    this._scrollStateBrand = void 0;
    this._forceIntegerValues && (e = e | 0, i = i | 0, r = r | 0, n = n | 0, o2 = o2 | 0, l = l | 0), this.rawScrollLeft = r, this.rawScrollTop = l, e < 0 && (e = 0), r + e > i && (r = i - e), r < 0 && (r = 0), n < 0 && (n = 0), l + n > o2 && (l = o2 - n), l < 0 && (l = 0), this.width = e, this.scrollWidth = i, this.scrollLeft = r, this.height = n, this.scrollHeight = o2, this.scrollTop = l;
  }
  equals(t) {
    return this.rawScrollLeft === t.rawScrollLeft && this.rawScrollTop === t.rawScrollTop && this.width === t.width && this.scrollWidth === t.scrollWidth && this.scrollLeft === t.scrollLeft && this.height === t.height && this.scrollHeight === t.scrollHeight && this.scrollTop === t.scrollTop;
  }
  withScrollDimensions(t, e) {
    return new s9(this._forceIntegerValues, typeof t.width < "u" ? t.width : this.width, typeof t.scrollWidth < "u" ? t.scrollWidth : this.scrollWidth, e ? this.rawScrollLeft : this.scrollLeft, typeof t.height < "u" ? t.height : this.height, typeof t.scrollHeight < "u" ? t.scrollHeight : this.scrollHeight, e ? this.rawScrollTop : this.scrollTop);
  }
  withScrollPosition(t) {
    return new s9(this._forceIntegerValues, this.width, this.scrollWidth, typeof t.scrollLeft < "u" ? t.scrollLeft : this.rawScrollLeft, this.height, this.scrollHeight, typeof t.scrollTop < "u" ? t.scrollTop : this.rawScrollTop);
  }
  createScrollEvent(t, e) {
    let i = this.width !== t.width, r = this.scrollWidth !== t.scrollWidth, n = this.scrollLeft !== t.scrollLeft, o2 = this.height !== t.height, l = this.scrollHeight !== t.scrollHeight, a = this.scrollTop !== t.scrollTop;
    return { inSmoothScrolling: e, oldWidth: t.width, oldScrollWidth: t.scrollWidth, oldScrollLeft: t.scrollLeft, width: this.width, scrollWidth: this.scrollWidth, scrollLeft: this.scrollLeft, oldHeight: t.height, oldScrollHeight: t.scrollHeight, oldScrollTop: t.scrollTop, height: this.height, scrollHeight: this.scrollHeight, scrollTop: this.scrollTop, widthChanged: i, scrollWidthChanged: r, scrollLeftChanged: n, heightChanged: o2, scrollHeightChanged: l, scrollTopChanged: a };
  }
};
var Ri = class extends D {
  constructor(e) {
    super();
    this._scrollableBrand = void 0;
    this._onScroll = this._register(new v());
    this.onScroll = this._onScroll.event;
    this._smoothScrollDuration = e.smoothScrollDuration, this._scheduleAtNextAnimationFrame = e.scheduleAtNextAnimationFrame, this._state = new cs(e.forceIntegerValues, 0, 0, 0, 0, 0, 0), this._smoothScrolling = null;
  }
  dispose() {
    this._smoothScrolling && (this._smoothScrolling.dispose(), this._smoothScrolling = null), super.dispose();
  }
  setSmoothScrollDuration(e) {
    this._smoothScrollDuration = e;
  }
  validateScrollPosition(e) {
    return this._state.withScrollPosition(e);
  }
  getScrollDimensions() {
    return this._state;
  }
  setScrollDimensions(e, i) {
    let r = this._state.withScrollDimensions(e, i);
    this._setState(r, !!this._smoothScrolling), this._smoothScrolling?.acceptScrollDimensions(this._state);
  }
  getFutureScrollPosition() {
    return this._smoothScrolling ? this._smoothScrolling.to : this._state;
  }
  getCurrentScrollPosition() {
    return this._state;
  }
  setScrollPositionNow(e) {
    let i = this._state.withScrollPosition(e);
    this._smoothScrolling && (this._smoothScrolling.dispose(), this._smoothScrolling = null), this._setState(i, false);
  }
  setScrollPositionSmooth(e, i) {
    if (this._smoothScrollDuration === 0) return this.setScrollPositionNow(e);
    if (this._smoothScrolling) {
      e = { scrollLeft: typeof e.scrollLeft > "u" ? this._smoothScrolling.to.scrollLeft : e.scrollLeft, scrollTop: typeof e.scrollTop > "u" ? this._smoothScrolling.to.scrollTop : e.scrollTop };
      let r = this._state.withScrollPosition(e);
      if (this._smoothScrolling.to.scrollLeft === r.scrollLeft && this._smoothScrolling.to.scrollTop === r.scrollTop) return;
      let n;
      i ? n = new Nr(this._smoothScrolling.from, r, this._smoothScrolling.startTime, this._smoothScrolling.duration) : n = this._smoothScrolling.combine(this._state, r, this._smoothScrollDuration), this._smoothScrolling.dispose(), this._smoothScrolling = n;
    } else {
      let r = this._state.withScrollPosition(e);
      this._smoothScrolling = Nr.start(this._state, r, this._smoothScrollDuration);
    }
    this._smoothScrolling.animationFrameDisposable = this._scheduleAtNextAnimationFrame(() => {
      this._smoothScrolling && (this._smoothScrolling.animationFrameDisposable = null, this._performSmoothScrolling());
    });
  }
  hasPendingScrollAnimation() {
    return !!this._smoothScrolling;
  }
  _performSmoothScrolling() {
    if (!this._smoothScrolling) return;
    let e = this._smoothScrolling.tick(), i = this._state.withScrollPosition(e);
    if (this._setState(i, true), !!this._smoothScrolling) {
      if (e.isDone) {
        this._smoothScrolling.dispose(), this._smoothScrolling = null;
        return;
      }
      this._smoothScrolling.animationFrameDisposable = this._scheduleAtNextAnimationFrame(() => {
        this._smoothScrolling && (this._smoothScrolling.animationFrameDisposable = null, this._performSmoothScrolling());
      });
    }
  }
  _setState(e, i) {
    let r = this._state;
    r.equals(e) || (this._state = e, this._onScroll.fire(this._state.createScrollEvent(r, i)));
  }
};
var Br = class {
  constructor(t, e, i) {
    this.scrollLeft = t, this.scrollTop = e, this.isDone = i;
  }
};
function as(s15, t) {
  let e = t - s15;
  return function(i) {
    return s15 + e * ka(i);
  };
}
function La(s15, t, e) {
  return function(i) {
    return i < e ? s15(i / e) : t((i - e) / (1 - e));
  };
}
var Nr = class s10 {
  constructor(t, e, i, r) {
    this.from = t, this.to = e, this.duration = r, this.startTime = i, this.animationFrameDisposable = null, this._initAnimations();
  }
  _initAnimations() {
    this.scrollLeft = this._initAnimation(this.from.scrollLeft, this.to.scrollLeft, this.to.width), this.scrollTop = this._initAnimation(this.from.scrollTop, this.to.scrollTop, this.to.height);
  }
  _initAnimation(t, e, i) {
    if (Math.abs(t - e) > 2.5 * i) {
      let n, o2;
      return t < e ? (n = t + 0.75 * i, o2 = e - 0.75 * i) : (n = t - 0.75 * i, o2 = e + 0.75 * i), La(as(t, n), as(o2, e), 0.33);
    }
    return as(t, e);
  }
  dispose() {
    this.animationFrameDisposable !== null && (this.animationFrameDisposable.dispose(), this.animationFrameDisposable = null);
  }
  acceptScrollDimensions(t) {
    this.to = t.withScrollPosition(this.to), this._initAnimations();
  }
  tick() {
    return this._tick(Date.now());
  }
  _tick(t) {
    let e = (t - this.startTime) / this.duration;
    if (e < 1) {
      let i = this.scrollLeft(e), r = this.scrollTop(e);
      return new Br(i, r, false);
    }
    return new Br(this.to.scrollLeft, this.to.scrollTop, true);
  }
  combine(t, e, i) {
    return s10.start(t, e, i);
  }
  static start(t, e, i) {
    i = i + 10;
    let r = Date.now() - 10;
    return new s10(t, e, r, i);
  }
};
function Aa(s15) {
  return Math.pow(s15, 3);
}
function ka(s15) {
  return 1 - Aa(1 - s15);
}
var Fr = class extends D {
  constructor(t, e, i) {
    super(), this._visibility = t, this._visibleClassName = e, this._invisibleClassName = i, this._domNode = null, this._isVisible = false, this._isNeeded = false, this._rawShouldBeVisible = false, this._shouldBeVisible = false, this._revealTimer = this._register(new Ye());
  }
  setVisibility(t) {
    this._visibility !== t && (this._visibility = t, this._updateShouldBeVisible());
  }
  setShouldBeVisible(t) {
    this._rawShouldBeVisible = t, this._updateShouldBeVisible();
  }
  _applyVisibilitySetting() {
    return this._visibility === 2 ? false : this._visibility === 3 ? true : this._rawShouldBeVisible;
  }
  _updateShouldBeVisible() {
    let t = this._applyVisibilitySetting();
    this._shouldBeVisible !== t && (this._shouldBeVisible = t, this.ensureVisibility());
  }
  setIsNeeded(t) {
    this._isNeeded !== t && (this._isNeeded = t, this.ensureVisibility());
  }
  setDomNode(t) {
    this._domNode = t, this._domNode.setClassName(this._invisibleClassName), this.setShouldBeVisible(false);
  }
  ensureVisibility() {
    if (!this._isNeeded) {
      this._hide(false);
      return;
    }
    this._shouldBeVisible ? this._reveal() : this._hide(true);
  }
  _reveal() {
    this._isVisible || (this._isVisible = true, this._revealTimer.setIfNotSet(() => {
      this._domNode?.setClassName(this._visibleClassName);
    }, 0));
  }
  _hide(t) {
    this._revealTimer.cancel(), this._isVisible && (this._isVisible = false, this._domNode?.setClassName(this._invisibleClassName + (t ? " fade" : "")));
  }
};
var Ca = 140;
var Ut = class extends lt {
  constructor(t) {
    super(), this._lazyRender = t.lazyRender, this._host = t.host, this._scrollable = t.scrollable, this._scrollByPage = t.scrollByPage, this._scrollbarState = t.scrollbarState, this._visibilityController = this._register(new Fr(t.visibility, "visible scrollbar " + t.extraScrollbarClassName, "invisible scrollbar " + t.extraScrollbarClassName)), this._visibilityController.setIsNeeded(this._scrollbarState.isNeeded()), this._pointerMoveMonitor = this._register(new Wt()), this._shouldRender = true, this.domNode = _t(document.createElement("div")), this.domNode.setAttribute("role", "presentation"), this.domNode.setAttribute("aria-hidden", "true"), this._visibilityController.setDomNode(this.domNode), this.domNode.setPosition("absolute"), this._register(L(this.domNode.domNode, Y.POINTER_DOWN, (e) => this._domNodePointerDown(e)));
  }
  _createArrow(t) {
    let e = this._register(new Or(t));
    this.domNode.domNode.appendChild(e.bgDomNode), this.domNode.domNode.appendChild(e.domNode);
  }
  _createSlider(t, e, i, r) {
    this.slider = _t(document.createElement("div")), this.slider.setClassName("slider"), this.slider.setPosition("absolute"), this.slider.setTop(t), this.slider.setLeft(e), typeof i == "number" && this.slider.setWidth(i), typeof r == "number" && this.slider.setHeight(r), this.slider.setLayerHinting(true), this.slider.setContain("strict"), this.domNode.domNode.appendChild(this.slider.domNode), this._register(L(this.slider.domNode, Y.POINTER_DOWN, (n) => {
      n.button === 0 && (n.preventDefault(), this._sliderPointerDown(n));
    })), this.onclick(this.slider.domNode, (n) => {
      n.leftButton && n.stopPropagation();
    });
  }
  _onElementSize(t) {
    return this._scrollbarState.setVisibleSize(t) && (this._visibilityController.setIsNeeded(this._scrollbarState.isNeeded()), this._shouldRender = true, this._lazyRender || this.render()), this._shouldRender;
  }
  _onElementScrollSize(t) {
    return this._scrollbarState.setScrollSize(t) && (this._visibilityController.setIsNeeded(this._scrollbarState.isNeeded()), this._shouldRender = true, this._lazyRender || this.render()), this._shouldRender;
  }
  _onElementScrollPosition(t) {
    return this._scrollbarState.setScrollPosition(t) && (this._visibilityController.setIsNeeded(this._scrollbarState.isNeeded()), this._shouldRender = true, this._lazyRender || this.render()), this._shouldRender;
  }
  beginReveal() {
    this._visibilityController.setShouldBeVisible(true);
  }
  beginHide() {
    this._visibilityController.setShouldBeVisible(false);
  }
  render() {
    this._shouldRender && (this._shouldRender = false, this._renderDomNode(this._scrollbarState.getRectangleLargeSize(), this._scrollbarState.getRectangleSmallSize()), this._updateSlider(this._scrollbarState.getSliderSize(), this._scrollbarState.getArrowSize() + this._scrollbarState.getSliderPosition()));
  }
  _domNodePointerDown(t) {
    t.target === this.domNode.domNode && this._onPointerDown(t);
  }
  delegatePointerDown(t) {
    let e = this.domNode.domNode.getClientRects()[0].top, i = e + this._scrollbarState.getSliderPosition(), r = e + this._scrollbarState.getSliderPosition() + this._scrollbarState.getSliderSize(), n = this._sliderPointerPosition(t);
    i <= n && n <= r ? t.button === 0 && (t.preventDefault(), this._sliderPointerDown(t)) : this._onPointerDown(t);
  }
  _onPointerDown(t) {
    let e, i;
    if (t.target === this.domNode.domNode && typeof t.offsetX == "number" && typeof t.offsetY == "number") e = t.offsetX, i = t.offsetY;
    else {
      let n = Fo(this.domNode.domNode);
      e = t.pageX - n.left, i = t.pageY - n.top;
    }
    let r = this._pointerDownRelativePosition(e, i);
    this._setDesiredScrollPositionNow(this._scrollByPage ? this._scrollbarState.getDesiredScrollPositionFromOffsetPaged(r) : this._scrollbarState.getDesiredScrollPositionFromOffset(r)), t.button === 0 && (t.preventDefault(), this._sliderPointerDown(t));
  }
  _sliderPointerDown(t) {
    if (!t.target || !(t.target instanceof Element)) return;
    let e = this._sliderPointerPosition(t), i = this._sliderOrthogonalPointerPosition(t), r = this._scrollbarState.clone();
    this.slider.toggleClassName("active", true), this._pointerMoveMonitor.startMonitoring(t.target, t.pointerId, t.buttons, (n) => {
      let o2 = this._sliderOrthogonalPointerPosition(n), l = Math.abs(o2 - i);
      if (wr && l > Ca) {
        this._setDesiredScrollPositionNow(r.getScrollPosition());
        return;
      }
      let u = this._sliderPointerPosition(n) - e;
      this._setDesiredScrollPositionNow(r.getDesiredScrollPositionFromDelta(u));
    }, () => {
      this.slider.toggleClassName("active", false), this._host.onDragEnd();
    }), this._host.onDragStart();
  }
  _setDesiredScrollPositionNow(t) {
    let e = {};
    this.writeScrollPosition(e, t), this._scrollable.setScrollPositionNow(e);
  }
  updateScrollbarSize(t) {
    this._updateScrollbarSize(t), this._scrollbarState.setScrollbarSize(t), this._shouldRender = true, this._lazyRender || this.render();
  }
  isNeeded() {
    return this._scrollbarState.isNeeded();
  }
};
var Kt = class s11 {
  constructor(t, e, i, r, n, o2) {
    this._scrollbarSize = Math.round(e), this._oppositeScrollbarSize = Math.round(i), this._arrowSize = Math.round(t), this._visibleSize = r, this._scrollSize = n, this._scrollPosition = o2, this._computedAvailableSize = 0, this._computedIsNeeded = false, this._computedSliderSize = 0, this._computedSliderRatio = 0, this._computedSliderPosition = 0, this._refreshComputedValues();
  }
  clone() {
    return new s11(this._arrowSize, this._scrollbarSize, this._oppositeScrollbarSize, this._visibleSize, this._scrollSize, this._scrollPosition);
  }
  setVisibleSize(t) {
    let e = Math.round(t);
    return this._visibleSize !== e ? (this._visibleSize = e, this._refreshComputedValues(), true) : false;
  }
  setScrollSize(t) {
    let e = Math.round(t);
    return this._scrollSize !== e ? (this._scrollSize = e, this._refreshComputedValues(), true) : false;
  }
  setScrollPosition(t) {
    let e = Math.round(t);
    return this._scrollPosition !== e ? (this._scrollPosition = e, this._refreshComputedValues(), true) : false;
  }
  setScrollbarSize(t) {
    this._scrollbarSize = Math.round(t);
  }
  setOppositeScrollbarSize(t) {
    this._oppositeScrollbarSize = Math.round(t);
  }
  static _computeValues(t, e, i, r, n) {
    let o2 = Math.max(0, i - t), l = Math.max(0, o2 - 2 * e), a = r > 0 && r > i;
    if (!a) return { computedAvailableSize: Math.round(o2), computedIsNeeded: a, computedSliderSize: Math.round(l), computedSliderRatio: 0, computedSliderPosition: 0 };
    let u = Math.round(Math.max(20, Math.floor(i * l / r))), h3 = (l - u) / (r - i), c = n * h3;
    return { computedAvailableSize: Math.round(o2), computedIsNeeded: a, computedSliderSize: Math.round(u), computedSliderRatio: h3, computedSliderPosition: Math.round(c) };
  }
  _refreshComputedValues() {
    let t = s11._computeValues(this._oppositeScrollbarSize, this._arrowSize, this._visibleSize, this._scrollSize, this._scrollPosition);
    this._computedAvailableSize = t.computedAvailableSize, this._computedIsNeeded = t.computedIsNeeded, this._computedSliderSize = t.computedSliderSize, this._computedSliderRatio = t.computedSliderRatio, this._computedSliderPosition = t.computedSliderPosition;
  }
  getArrowSize() {
    return this._arrowSize;
  }
  getScrollPosition() {
    return this._scrollPosition;
  }
  getRectangleLargeSize() {
    return this._computedAvailableSize;
  }
  getRectangleSmallSize() {
    return this._scrollbarSize;
  }
  isNeeded() {
    return this._computedIsNeeded;
  }
  getSliderSize() {
    return this._computedSliderSize;
  }
  getSliderPosition() {
    return this._computedSliderPosition;
  }
  getDesiredScrollPositionFromOffset(t) {
    if (!this._computedIsNeeded) return 0;
    let e = t - this._arrowSize - this._computedSliderSize / 2;
    return Math.round(e / this._computedSliderRatio);
  }
  getDesiredScrollPositionFromOffsetPaged(t) {
    if (!this._computedIsNeeded) return 0;
    let e = t - this._arrowSize, i = this._scrollPosition;
    return e < this._computedSliderPosition ? i -= this._visibleSize : i += this._visibleSize, i;
  }
  getDesiredScrollPositionFromDelta(t) {
    if (!this._computedIsNeeded) return 0;
    let e = this._computedSliderPosition + t;
    return Math.round(e / this._computedSliderRatio);
  }
};
var Wr = class extends Ut {
  constructor(t, e, i) {
    let r = t.getScrollDimensions(), n = t.getCurrentScrollPosition();
    if (super({ lazyRender: e.lazyRender, host: i, scrollbarState: new Kt(e.horizontalHasArrows ? e.arrowSize : 0, e.horizontal === 2 ? 0 : e.horizontalScrollbarSize, e.vertical === 2 ? 0 : e.verticalScrollbarSize, r.width, r.scrollWidth, n.scrollLeft), visibility: e.horizontal, extraScrollbarClassName: "horizontal", scrollable: t, scrollByPage: e.scrollByPage }), e.horizontalHasArrows) throw new Error("horizontalHasArrows is not supported in xterm.js");
    this._createSlider(Math.floor((e.horizontalScrollbarSize - e.horizontalSliderSize) / 2), 0, void 0, e.horizontalSliderSize);
  }
  _updateSlider(t, e) {
    this.slider.setWidth(t), this.slider.setLeft(e);
  }
  _renderDomNode(t, e) {
    this.domNode.setWidth(t), this.domNode.setHeight(e), this.domNode.setLeft(0), this.domNode.setBottom(0);
  }
  onDidScroll(t) {
    return this._shouldRender = this._onElementScrollSize(t.scrollWidth) || this._shouldRender, this._shouldRender = this._onElementScrollPosition(t.scrollLeft) || this._shouldRender, this._shouldRender = this._onElementSize(t.width) || this._shouldRender, this._shouldRender;
  }
  _pointerDownRelativePosition(t, e) {
    return t;
  }
  _sliderPointerPosition(t) {
    return t.pageX;
  }
  _sliderOrthogonalPointerPosition(t) {
    return t.pageY;
  }
  _updateScrollbarSize(t) {
    this.slider.setHeight(t);
  }
  writeScrollPosition(t, e) {
    t.scrollLeft = e;
  }
  updateOptions(t) {
    this.updateScrollbarSize(t.horizontal === 2 ? 0 : t.horizontalScrollbarSize), this._scrollbarState.setOppositeScrollbarSize(t.vertical === 2 ? 0 : t.verticalScrollbarSize), this._visibilityController.setVisibility(t.horizontal), this._scrollByPage = t.scrollByPage;
  }
};
var Ur = class extends Ut {
  constructor(t, e, i) {
    let r = t.getScrollDimensions(), n = t.getCurrentScrollPosition();
    if (super({ lazyRender: e.lazyRender, host: i, scrollbarState: new Kt(e.verticalHasArrows ? e.arrowSize : 0, e.vertical === 2 ? 0 : e.verticalScrollbarSize, 0, r.height, r.scrollHeight, n.scrollTop), visibility: e.vertical, extraScrollbarClassName: "vertical", scrollable: t, scrollByPage: e.scrollByPage }), e.verticalHasArrows) throw new Error("horizontalHasArrows is not supported in xterm.js");
    this._createSlider(0, Math.floor((e.verticalScrollbarSize - e.verticalSliderSize) / 2), e.verticalSliderSize, void 0);
  }
  _updateSlider(t, e) {
    this.slider.setHeight(t), this.slider.setTop(e);
  }
  _renderDomNode(t, e) {
    this.domNode.setWidth(e), this.domNode.setHeight(t), this.domNode.setRight(0), this.domNode.setTop(0);
  }
  onDidScroll(t) {
    return this._shouldRender = this._onElementScrollSize(t.scrollHeight) || this._shouldRender, this._shouldRender = this._onElementScrollPosition(t.scrollTop) || this._shouldRender, this._shouldRender = this._onElementSize(t.height) || this._shouldRender, this._shouldRender;
  }
  _pointerDownRelativePosition(t, e) {
    return e;
  }
  _sliderPointerPosition(t) {
    return t.pageY;
  }
  _sliderOrthogonalPointerPosition(t) {
    return t.pageX;
  }
  _updateScrollbarSize(t) {
    this.slider.setWidth(t);
  }
  writeScrollPosition(t, e) {
    t.scrollTop = e;
  }
  updateOptions(t) {
    this.updateScrollbarSize(t.vertical === 2 ? 0 : t.verticalScrollbarSize), this._scrollbarState.setOppositeScrollbarSize(0), this._visibilityController.setVisibility(t.vertical), this._scrollByPage = t.scrollByPage;
  }
};
var Ma = 500;
var Ko = 50;
var zo = true;
var us = class {
  constructor(t, e, i) {
    this.timestamp = t, this.deltaX = e, this.deltaY = i, this.score = 0;
  }
};
var zr = class zr2 {
  constructor() {
    this._capacity = 5, this._memory = [], this._front = -1, this._rear = -1;
  }
  isPhysicalMouseWheel() {
    if (this._front === -1 && this._rear === -1) return false;
    let t = 1, e = 0, i = 1, r = this._rear;
    do {
      let n = r === this._front ? t : Math.pow(2, -i);
      if (t -= n, e += this._memory[r].score * n, r === this._front) break;
      r = (this._capacity + r - 1) % this._capacity, i++;
    } while (true);
    return e <= 0.5;
  }
  acceptStandardWheelEvent(t) {
    if (Ti) {
      let e = be(t.browserEvent), i = mo(e);
      this.accept(Date.now(), t.deltaX * i, t.deltaY * i);
    } else this.accept(Date.now(), t.deltaX, t.deltaY);
  }
  accept(t, e, i) {
    let r = null, n = new us(t, e, i);
    this._front === -1 && this._rear === -1 ? (this._memory[0] = n, this._front = 0, this._rear = 0) : (r = this._memory[this._rear], this._rear = (this._rear + 1) % this._capacity, this._rear === this._front && (this._front = (this._front + 1) % this._capacity), this._memory[this._rear] = n), n.score = this._computeScore(n, r);
  }
  _computeScore(t, e) {
    if (Math.abs(t.deltaX) > 0 && Math.abs(t.deltaY) > 0) return 1;
    let i = 0.5;
    if ((!this._isAlmostInt(t.deltaX) || !this._isAlmostInt(t.deltaY)) && (i += 0.25), e) {
      let r = Math.abs(t.deltaX), n = Math.abs(t.deltaY), o2 = Math.abs(e.deltaX), l = Math.abs(e.deltaY), a = Math.max(Math.min(r, o2), 1), u = Math.max(Math.min(n, l), 1), h3 = Math.max(r, o2), c = Math.max(n, l);
      h3 % a === 0 && c % u === 0 && (i -= 0.5);
    }
    return Math.min(Math.max(i, 0), 1);
  }
  _isAlmostInt(t) {
    return Math.abs(Math.round(t) - t) < 0.01;
  }
};
zr.INSTANCE = new zr();
var hs = zr;
var ds = class extends lt {
  constructor(e, i, r) {
    super();
    this._onScroll = this._register(new v());
    this.onScroll = this._onScroll.event;
    this._onWillScroll = this._register(new v());
    this.onWillScroll = this._onWillScroll.event;
    this._options = Pa(i), this._scrollable = r, this._register(this._scrollable.onScroll((o2) => {
      this._onWillScroll.fire(o2), this._onDidScroll(o2), this._onScroll.fire(o2);
    }));
    let n = { onMouseWheel: (o2) => this._onMouseWheel(o2), onDragStart: () => this._onDragStart(), onDragEnd: () => this._onDragEnd() };
    this._verticalScrollbar = this._register(new Ur(this._scrollable, this._options, n)), this._horizontalScrollbar = this._register(new Wr(this._scrollable, this._options, n)), this._domNode = document.createElement("div"), this._domNode.className = "xterm-scrollable-element " + this._options.className, this._domNode.setAttribute("role", "presentation"), this._domNode.style.position = "relative", this._domNode.appendChild(e), this._domNode.appendChild(this._horizontalScrollbar.domNode.domNode), this._domNode.appendChild(this._verticalScrollbar.domNode.domNode), this._options.useShadows ? (this._leftShadowDomNode = _t(document.createElement("div")), this._leftShadowDomNode.setClassName("shadow"), this._domNode.appendChild(this._leftShadowDomNode.domNode), this._topShadowDomNode = _t(document.createElement("div")), this._topShadowDomNode.setClassName("shadow"), this._domNode.appendChild(this._topShadowDomNode.domNode), this._topLeftShadowDomNode = _t(document.createElement("div")), this._topLeftShadowDomNode.setClassName("shadow"), this._domNode.appendChild(this._topLeftShadowDomNode.domNode)) : (this._leftShadowDomNode = null, this._topShadowDomNode = null, this._topLeftShadowDomNode = null), this._listenOnDomNode = this._options.listenOnDomNode || this._domNode, this._mouseWheelToDispose = [], this._setListeningToMouseWheel(this._options.handleMouseWheel), this.onmouseover(this._listenOnDomNode, (o2) => this._onMouseOver(o2)), this.onmouseleave(this._listenOnDomNode, (o2) => this._onMouseLeave(o2)), this._hideTimeout = this._register(new Ye()), this._isDragging = false, this._mouseIsOver = false, this._shouldRender = true, this._revealOnScroll = true;
  }
  get options() {
    return this._options;
  }
  dispose() {
    this._mouseWheelToDispose = Ne(this._mouseWheelToDispose), super.dispose();
  }
  getDomNode() {
    return this._domNode;
  }
  getOverviewRulerLayoutInfo() {
    return { parent: this._domNode, insertBefore: this._verticalScrollbar.domNode.domNode };
  }
  delegateVerticalScrollbarPointerDown(e) {
    this._verticalScrollbar.delegatePointerDown(e);
  }
  getScrollDimensions() {
    return this._scrollable.getScrollDimensions();
  }
  setScrollDimensions(e) {
    this._scrollable.setScrollDimensions(e, false);
  }
  updateClassName(e) {
    this._options.className = e, Te && (this._options.className += " mac"), this._domNode.className = "xterm-scrollable-element " + this._options.className;
  }
  updateOptions(e) {
    typeof e.handleMouseWheel < "u" && (this._options.handleMouseWheel = e.handleMouseWheel, this._setListeningToMouseWheel(this._options.handleMouseWheel)), typeof e.mouseWheelScrollSensitivity < "u" && (this._options.mouseWheelScrollSensitivity = e.mouseWheelScrollSensitivity), typeof e.fastScrollSensitivity < "u" && (this._options.fastScrollSensitivity = e.fastScrollSensitivity), typeof e.scrollPredominantAxis < "u" && (this._options.scrollPredominantAxis = e.scrollPredominantAxis), typeof e.horizontal < "u" && (this._options.horizontal = e.horizontal), typeof e.vertical < "u" && (this._options.vertical = e.vertical), typeof e.horizontalScrollbarSize < "u" && (this._options.horizontalScrollbarSize = e.horizontalScrollbarSize), typeof e.verticalScrollbarSize < "u" && (this._options.verticalScrollbarSize = e.verticalScrollbarSize), typeof e.scrollByPage < "u" && (this._options.scrollByPage = e.scrollByPage), this._horizontalScrollbar.updateOptions(this._options), this._verticalScrollbar.updateOptions(this._options), this._options.lazyRender || this._render();
  }
  setRevealOnScroll(e) {
    this._revealOnScroll = e;
  }
  delegateScrollFromMouseWheelEvent(e) {
    this._onMouseWheel(new xi(e));
  }
  _setListeningToMouseWheel(e) {
    if (this._mouseWheelToDispose.length > 0 !== e && (this._mouseWheelToDispose = Ne(this._mouseWheelToDispose), e)) {
      let r = (n) => {
        this._onMouseWheel(new xi(n));
      };
      this._mouseWheelToDispose.push(L(this._listenOnDomNode, Y.MOUSE_WHEEL, r, { passive: false }));
    }
  }
  _onMouseWheel(e) {
    if (e.browserEvent?.defaultPrevented) return;
    let i = hs.INSTANCE;
    zo && i.acceptStandardWheelEvent(e);
    let r = false;
    if (e.deltaY || e.deltaX) {
      let o2 = e.deltaY * this._options.mouseWheelScrollSensitivity, l = e.deltaX * this._options.mouseWheelScrollSensitivity;
      this._options.scrollPredominantAxis && (this._options.scrollYToX && l + o2 === 0 ? l = o2 = 0 : Math.abs(o2) >= Math.abs(l) ? l = 0 : o2 = 0), this._options.flipAxes && ([o2, l] = [l, o2]);
      let a = !Te && e.browserEvent && e.browserEvent.shiftKey;
      (this._options.scrollYToX || a) && !l && (l = o2, o2 = 0), e.browserEvent && e.browserEvent.altKey && (l = l * this._options.fastScrollSensitivity, o2 = o2 * this._options.fastScrollSensitivity);
      let u = this._scrollable.getFutureScrollPosition(), h3 = {};
      if (o2) {
        let c = Ko * o2, d = u.scrollTop - (c < 0 ? Math.floor(c) : Math.ceil(c));
        this._verticalScrollbar.writeScrollPosition(h3, d);
      }
      if (l) {
        let c = Ko * l, d = u.scrollLeft - (c < 0 ? Math.floor(c) : Math.ceil(c));
        this._horizontalScrollbar.writeScrollPosition(h3, d);
      }
      h3 = this._scrollable.validateScrollPosition(h3), (u.scrollLeft !== h3.scrollLeft || u.scrollTop !== h3.scrollTop) && (zo && this._options.mouseWheelSmoothScroll && i.isPhysicalMouseWheel() ? this._scrollable.setScrollPositionSmooth(h3) : this._scrollable.setScrollPositionNow(h3), r = true);
    }
    let n = r;
    !n && this._options.alwaysConsumeMouseWheel && (n = true), !n && this._options.consumeMouseWheelIfScrollbarIsNeeded && (this._verticalScrollbar.isNeeded() || this._horizontalScrollbar.isNeeded()) && (n = true), n && (e.preventDefault(), e.stopPropagation());
  }
  _onDidScroll(e) {
    this._shouldRender = this._horizontalScrollbar.onDidScroll(e) || this._shouldRender, this._shouldRender = this._verticalScrollbar.onDidScroll(e) || this._shouldRender, this._options.useShadows && (this._shouldRender = true), this._revealOnScroll && this._reveal(), this._options.lazyRender || this._render();
  }
  renderNow() {
    if (!this._options.lazyRender) throw new Error("Please use `lazyRender` together with `renderNow`!");
    this._render();
  }
  _render() {
    if (this._shouldRender && (this._shouldRender = false, this._horizontalScrollbar.render(), this._verticalScrollbar.render(), this._options.useShadows)) {
      let e = this._scrollable.getCurrentScrollPosition(), i = e.scrollTop > 0, r = e.scrollLeft > 0, n = r ? " left" : "", o2 = i ? " top" : "", l = r || i ? " top-left-corner" : "";
      this._leftShadowDomNode.setClassName(`shadow${n}`), this._topShadowDomNode.setClassName(`shadow${o2}`), this._topLeftShadowDomNode.setClassName(`shadow${l}${o2}${n}`);
    }
  }
  _onDragStart() {
    this._isDragging = true, this._reveal();
  }
  _onDragEnd() {
    this._isDragging = false, this._hide();
  }
  _onMouseLeave(e) {
    this._mouseIsOver = false, this._hide();
  }
  _onMouseOver(e) {
    this._mouseIsOver = true, this._reveal();
  }
  _reveal() {
    this._verticalScrollbar.beginReveal(), this._horizontalScrollbar.beginReveal(), this._scheduleHide();
  }
  _hide() {
    !this._mouseIsOver && !this._isDragging && (this._verticalScrollbar.beginHide(), this._horizontalScrollbar.beginHide());
  }
  _scheduleHide() {
    !this._mouseIsOver && !this._isDragging && this._hideTimeout.cancelAndSet(() => this._hide(), Ma);
  }
};
var Kr = class extends ds {
  constructor(t, e, i) {
    super(t, e, i);
  }
  setScrollPosition(t) {
    t.reuseAnimation ? this._scrollable.setScrollPositionSmooth(t, t.reuseAnimation) : this._scrollable.setScrollPositionNow(t);
  }
  getScrollPosition() {
    return this._scrollable.getCurrentScrollPosition();
  }
};
function Pa(s15) {
  let t = { lazyRender: typeof s15.lazyRender < "u" ? s15.lazyRender : false, className: typeof s15.className < "u" ? s15.className : "", useShadows: typeof s15.useShadows < "u" ? s15.useShadows : true, handleMouseWheel: typeof s15.handleMouseWheel < "u" ? s15.handleMouseWheel : true, flipAxes: typeof s15.flipAxes < "u" ? s15.flipAxes : false, consumeMouseWheelIfScrollbarIsNeeded: typeof s15.consumeMouseWheelIfScrollbarIsNeeded < "u" ? s15.consumeMouseWheelIfScrollbarIsNeeded : false, alwaysConsumeMouseWheel: typeof s15.alwaysConsumeMouseWheel < "u" ? s15.alwaysConsumeMouseWheel : false, scrollYToX: typeof s15.scrollYToX < "u" ? s15.scrollYToX : false, mouseWheelScrollSensitivity: typeof s15.mouseWheelScrollSensitivity < "u" ? s15.mouseWheelScrollSensitivity : 1, fastScrollSensitivity: typeof s15.fastScrollSensitivity < "u" ? s15.fastScrollSensitivity : 5, scrollPredominantAxis: typeof s15.scrollPredominantAxis < "u" ? s15.scrollPredominantAxis : true, mouseWheelSmoothScroll: typeof s15.mouseWheelSmoothScroll < "u" ? s15.mouseWheelSmoothScroll : true, arrowSize: typeof s15.arrowSize < "u" ? s15.arrowSize : 11, listenOnDomNode: typeof s15.listenOnDomNode < "u" ? s15.listenOnDomNode : null, horizontal: typeof s15.horizontal < "u" ? s15.horizontal : 1, horizontalScrollbarSize: typeof s15.horizontalScrollbarSize < "u" ? s15.horizontalScrollbarSize : 10, horizontalSliderSize: typeof s15.horizontalSliderSize < "u" ? s15.horizontalSliderSize : 0, horizontalHasArrows: typeof s15.horizontalHasArrows < "u" ? s15.horizontalHasArrows : false, vertical: typeof s15.vertical < "u" ? s15.vertical : 1, verticalScrollbarSize: typeof s15.verticalScrollbarSize < "u" ? s15.verticalScrollbarSize : 10, verticalHasArrows: typeof s15.verticalHasArrows < "u" ? s15.verticalHasArrows : false, verticalSliderSize: typeof s15.verticalSliderSize < "u" ? s15.verticalSliderSize : 0, scrollByPage: typeof s15.scrollByPage < "u" ? s15.scrollByPage : false };
  return t.horizontalSliderSize = typeof s15.horizontalSliderSize < "u" ? s15.horizontalSliderSize : t.horizontalScrollbarSize, t.verticalSliderSize = typeof s15.verticalSliderSize < "u" ? s15.verticalSliderSize : t.verticalScrollbarSize, Te && (t.className += " mac"), t;
}
var zt = class extends D {
  constructor(e, i, r, n, o2, l, a, u) {
    super();
    this._bufferService = r;
    this._optionsService = a;
    this._renderService = u;
    this._onRequestScrollLines = this._register(new v());
    this.onRequestScrollLines = this._onRequestScrollLines.event;
    this._isSyncing = false;
    this._isHandlingScroll = false;
    this._suppressOnScrollHandler = false;
    let h3 = this._register(new Ri({ forceIntegerValues: false, smoothScrollDuration: this._optionsService.rawOptions.smoothScrollDuration, scheduleAtNextAnimationFrame: (c) => mt(n.window, c) }));
    this._register(this._optionsService.onSpecificOptionChange("smoothScrollDuration", () => {
      h3.setSmoothScrollDuration(this._optionsService.rawOptions.smoothScrollDuration);
    })), this._scrollableElement = this._register(new Kr(i, { vertical: 1, horizontal: 2, useShadows: false, mouseWheelSmoothScroll: true, ...this._getChangeOptions() }, h3)), this._register(this._optionsService.onMultipleOptionChange(["scrollSensitivity", "fastScrollSensitivity", "overviewRuler"], () => this._scrollableElement.updateOptions(this._getChangeOptions()))), this._register(o2.onProtocolChange((c) => {
      this._scrollableElement.updateOptions({ handleMouseWheel: !(c & 16) });
    })), this._scrollableElement.setScrollDimensions({ height: 0, scrollHeight: 0 }), this._register($.runAndSubscribe(l.onChangeColors, () => {
      this._scrollableElement.getDomNode().style.backgroundColor = l.colors.background.css;
    })), e.appendChild(this._scrollableElement.getDomNode()), this._register(C(() => this._scrollableElement.getDomNode().remove())), this._styleElement = n.mainDocument.createElement("style"), i.appendChild(this._styleElement), this._register(C(() => this._styleElement.remove())), this._register($.runAndSubscribe(l.onChangeColors, () => {
      this._styleElement.textContent = [".xterm .xterm-scrollable-element > .scrollbar > .slider {", `  background: ${l.colors.scrollbarSliderBackground.css};`, "}", ".xterm .xterm-scrollable-element > .scrollbar > .slider:hover {", `  background: ${l.colors.scrollbarSliderHoverBackground.css};`, "}", ".xterm .xterm-scrollable-element > .scrollbar > .slider.active {", `  background: ${l.colors.scrollbarSliderActiveBackground.css};`, "}"].join(`
`);
    })), this._register(this._bufferService.onResize(() => this.queueSync())), this._register(this._bufferService.buffers.onBufferActivate(() => {
      this._latestYDisp = void 0, this.queueSync();
    })), this._register(this._bufferService.onScroll(() => this._sync())), this._register(this._scrollableElement.onScroll((c) => this._handleScroll(c)));
  }
  scrollLines(e) {
    let i = this._scrollableElement.getScrollPosition();
    this._scrollableElement.setScrollPosition({ reuseAnimation: true, scrollTop: i.scrollTop + e * this._renderService.dimensions.css.cell.height });
  }
  scrollToLine(e, i) {
    i && (this._latestYDisp = e), this._scrollableElement.setScrollPosition({ reuseAnimation: !i, scrollTop: e * this._renderService.dimensions.css.cell.height });
  }
  _getChangeOptions() {
    return { mouseWheelScrollSensitivity: this._optionsService.rawOptions.scrollSensitivity, fastScrollSensitivity: this._optionsService.rawOptions.fastScrollSensitivity, verticalScrollbarSize: this._optionsService.rawOptions.overviewRuler?.width || 14 };
  }
  queueSync(e) {
    e !== void 0 && (this._latestYDisp = e), this._queuedAnimationFrame === void 0 && (this._queuedAnimationFrame = this._renderService.addRefreshCallback(() => {
      this._queuedAnimationFrame = void 0, this._sync(this._latestYDisp);
    }));
  }
  _sync(e = this._bufferService.buffer.ydisp) {
    !this._renderService || this._isSyncing || (this._isSyncing = true, this._suppressOnScrollHandler = true, this._scrollableElement.setScrollDimensions({ height: this._renderService.dimensions.css.canvas.height, scrollHeight: this._renderService.dimensions.css.cell.height * this._bufferService.buffer.lines.length }), this._suppressOnScrollHandler = false, e !== this._latestYDisp && this._scrollableElement.setScrollPosition({ scrollTop: e * this._renderService.dimensions.css.cell.height }), this._isSyncing = false);
  }
  _handleScroll(e) {
    if (!this._renderService || this._isHandlingScroll || this._suppressOnScrollHandler) return;
    this._isHandlingScroll = true;
    let i = Math.round(e.scrollTop / this._renderService.dimensions.css.cell.height), r = i - this._bufferService.buffer.ydisp;
    r !== 0 && (this._latestYDisp = i, this._onRequestScrollLines.fire(r)), this._isHandlingScroll = false;
  }
};
zt = M([S(2, F), S(3, ae), S(4, rr), S(5, Re), S(6, H), S(7, ce)], zt);
var Gt = class extends D {
  constructor(e, i, r, n, o2) {
    super();
    this._screenElement = e;
    this._bufferService = i;
    this._coreBrowserService = r;
    this._decorationService = n;
    this._renderService = o2;
    this._decorationElements = /* @__PURE__ */ new Map();
    this._altBufferIsActive = false;
    this._dimensionsChanged = false;
    this._container = document.createElement("div"), this._container.classList.add("xterm-decoration-container"), this._screenElement.appendChild(this._container), this._register(this._renderService.onRenderedViewportChange(() => this._doRefreshDecorations())), this._register(this._renderService.onDimensionsChange(() => {
      this._dimensionsChanged = true, this._queueRefresh();
    })), this._register(this._coreBrowserService.onDprChange(() => this._queueRefresh())), this._register(this._bufferService.buffers.onBufferActivate(() => {
      this._altBufferIsActive = this._bufferService.buffer === this._bufferService.buffers.alt;
    })), this._register(this._decorationService.onDecorationRegistered(() => this._queueRefresh())), this._register(this._decorationService.onDecorationRemoved((l) => this._removeDecoration(l))), this._register(C(() => {
      this._container.remove(), this._decorationElements.clear();
    }));
  }
  _queueRefresh() {
    this._animationFrame === void 0 && (this._animationFrame = this._renderService.addRefreshCallback(() => {
      this._doRefreshDecorations(), this._animationFrame = void 0;
    }));
  }
  _doRefreshDecorations() {
    for (let e of this._decorationService.decorations) this._renderDecoration(e);
    this._dimensionsChanged = false;
  }
  _renderDecoration(e) {
    this._refreshStyle(e), this._dimensionsChanged && this._refreshXPosition(e);
  }
  _createElement(e) {
    let i = this._coreBrowserService.mainDocument.createElement("div");
    i.classList.add("xterm-decoration"), i.classList.toggle("xterm-decoration-top-layer", e?.options?.layer === "top"), i.style.width = `${Math.round((e.options.width || 1) * this._renderService.dimensions.css.cell.width)}px`, i.style.height = `${(e.options.height || 1) * this._renderService.dimensions.css.cell.height}px`, i.style.top = `${(e.marker.line - this._bufferService.buffers.active.ydisp) * this._renderService.dimensions.css.cell.height}px`, i.style.lineHeight = `${this._renderService.dimensions.css.cell.height}px`;
    let r = e.options.x ?? 0;
    return r && r > this._bufferService.cols && (i.style.display = "none"), this._refreshXPosition(e, i), i;
  }
  _refreshStyle(e) {
    let i = e.marker.line - this._bufferService.buffers.active.ydisp;
    if (i < 0 || i >= this._bufferService.rows) e.element && (e.element.style.display = "none", e.onRenderEmitter.fire(e.element));
    else {
      let r = this._decorationElements.get(e);
      r || (r = this._createElement(e), e.element = r, this._decorationElements.set(e, r), this._container.appendChild(r), e.onDispose(() => {
        this._decorationElements.delete(e), r.remove();
      })), r.style.display = this._altBufferIsActive ? "none" : "block", this._altBufferIsActive || (r.style.width = `${Math.round((e.options.width || 1) * this._renderService.dimensions.css.cell.width)}px`, r.style.height = `${(e.options.height || 1) * this._renderService.dimensions.css.cell.height}px`, r.style.top = `${i * this._renderService.dimensions.css.cell.height}px`, r.style.lineHeight = `${this._renderService.dimensions.css.cell.height}px`), e.onRenderEmitter.fire(r);
    }
  }
  _refreshXPosition(e, i = e.element) {
    if (!i) return;
    let r = e.options.x ?? 0;
    (e.options.anchor || "left") === "right" ? i.style.right = r ? `${r * this._renderService.dimensions.css.cell.width}px` : "" : i.style.left = r ? `${r * this._renderService.dimensions.css.cell.width}px` : "";
  }
  _removeDecoration(e) {
    this._decorationElements.get(e)?.remove(), this._decorationElements.delete(e), e.dispose();
  }
};
Gt = M([S(1, F), S(2, ae), S(3, Be), S(4, ce)], Gt);
var Gr = class {
  constructor() {
    this._zones = [];
    this._zonePool = [];
    this._zonePoolIndex = 0;
    this._linePadding = { full: 0, left: 0, center: 0, right: 0 };
  }
  get zones() {
    return this._zonePool.length = Math.min(this._zonePool.length, this._zones.length), this._zones;
  }
  clear() {
    this._zones.length = 0, this._zonePoolIndex = 0;
  }
  addDecoration(t) {
    if (t.options.overviewRulerOptions) {
      for (let e of this._zones) if (e.color === t.options.overviewRulerOptions.color && e.position === t.options.overviewRulerOptions.position) {
        if (this._lineIntersectsZone(e, t.marker.line)) return;
        if (this._lineAdjacentToZone(e, t.marker.line, t.options.overviewRulerOptions.position)) {
          this._addLineToZone(e, t.marker.line);
          return;
        }
      }
      if (this._zonePoolIndex < this._zonePool.length) {
        this._zonePool[this._zonePoolIndex].color = t.options.overviewRulerOptions.color, this._zonePool[this._zonePoolIndex].position = t.options.overviewRulerOptions.position, this._zonePool[this._zonePoolIndex].startBufferLine = t.marker.line, this._zonePool[this._zonePoolIndex].endBufferLine = t.marker.line, this._zones.push(this._zonePool[this._zonePoolIndex++]);
        return;
      }
      this._zones.push({ color: t.options.overviewRulerOptions.color, position: t.options.overviewRulerOptions.position, startBufferLine: t.marker.line, endBufferLine: t.marker.line }), this._zonePool.push(this._zones[this._zones.length - 1]), this._zonePoolIndex++;
    }
  }
  setPadding(t) {
    this._linePadding = t;
  }
  _lineIntersectsZone(t, e) {
    return e >= t.startBufferLine && e <= t.endBufferLine;
  }
  _lineAdjacentToZone(t, e, i) {
    return e >= t.startBufferLine - this._linePadding[i || "full"] && e <= t.endBufferLine + this._linePadding[i || "full"];
  }
  _addLineToZone(t, e) {
    t.startBufferLine = Math.min(t.startBufferLine, e), t.endBufferLine = Math.max(t.endBufferLine, e);
  }
};
var We = { full: 0, left: 0, center: 0, right: 0 };
var at = { full: 0, left: 0, center: 0, right: 0 };
var Li = { full: 0, left: 0, center: 0, right: 0 };
var bt = class extends D {
  constructor(e, i, r, n, o2, l, a, u) {
    super();
    this._viewportElement = e;
    this._screenElement = i;
    this._bufferService = r;
    this._decorationService = n;
    this._renderService = o2;
    this._optionsService = l;
    this._themeService = a;
    this._coreBrowserService = u;
    this._colorZoneStore = new Gr();
    this._shouldUpdateDimensions = true;
    this._shouldUpdateAnchor = true;
    this._lastKnownBufferLength = 0;
    this._canvas = this._coreBrowserService.mainDocument.createElement("canvas"), this._canvas.classList.add("xterm-decoration-overview-ruler"), this._refreshCanvasDimensions(), this._viewportElement.parentElement?.insertBefore(this._canvas, this._viewportElement), this._register(C(() => this._canvas?.remove()));
    let h3 = this._canvas.getContext("2d");
    if (h3) this._ctx = h3;
    else throw new Error("Ctx cannot be null");
    this._register(this._decorationService.onDecorationRegistered(() => this._queueRefresh(void 0, true))), this._register(this._decorationService.onDecorationRemoved(() => this._queueRefresh(void 0, true))), this._register(this._renderService.onRenderedViewportChange(() => this._queueRefresh())), this._register(this._bufferService.buffers.onBufferActivate(() => {
      this._canvas.style.display = this._bufferService.buffer === this._bufferService.buffers.alt ? "none" : "block";
    })), this._register(this._bufferService.onScroll(() => {
      this._lastKnownBufferLength !== this._bufferService.buffers.normal.lines.length && (this._refreshDrawHeightConstants(), this._refreshColorZonePadding());
    })), this._register(this._renderService.onRender(() => {
      (!this._containerHeight || this._containerHeight !== this._screenElement.clientHeight) && (this._queueRefresh(true), this._containerHeight = this._screenElement.clientHeight);
    })), this._register(this._coreBrowserService.onDprChange(() => this._queueRefresh(true))), this._register(this._optionsService.onSpecificOptionChange("overviewRuler", () => this._queueRefresh(true))), this._register(this._themeService.onChangeColors(() => this._queueRefresh())), this._queueRefresh(true);
  }
  get _width() {
    return this._optionsService.options.overviewRuler?.width || 0;
  }
  _refreshDrawConstants() {
    let e = Math.floor((this._canvas.width - 1) / 3), i = Math.ceil((this._canvas.width - 1) / 3);
    at.full = this._canvas.width, at.left = e, at.center = i, at.right = e, this._refreshDrawHeightConstants(), Li.full = 1, Li.left = 1, Li.center = 1 + at.left, Li.right = 1 + at.left + at.center;
  }
  _refreshDrawHeightConstants() {
    We.full = Math.round(2 * this._coreBrowserService.dpr);
    let e = this._canvas.height / this._bufferService.buffer.lines.length, i = Math.round(Math.max(Math.min(e, 12), 6) * this._coreBrowserService.dpr);
    We.left = i, We.center = i, We.right = i;
  }
  _refreshColorZonePadding() {
    this._colorZoneStore.setPadding({ full: Math.floor(this._bufferService.buffers.active.lines.length / (this._canvas.height - 1) * We.full), left: Math.floor(this._bufferService.buffers.active.lines.length / (this._canvas.height - 1) * We.left), center: Math.floor(this._bufferService.buffers.active.lines.length / (this._canvas.height - 1) * We.center), right: Math.floor(this._bufferService.buffers.active.lines.length / (this._canvas.height - 1) * We.right) }), this._lastKnownBufferLength = this._bufferService.buffers.normal.lines.length;
  }
  _refreshCanvasDimensions() {
    this._canvas.style.width = `${this._width}px`, this._canvas.width = Math.round(this._width * this._coreBrowserService.dpr), this._canvas.style.height = `${this._screenElement.clientHeight}px`, this._canvas.height = Math.round(this._screenElement.clientHeight * this._coreBrowserService.dpr), this._refreshDrawConstants(), this._refreshColorZonePadding();
  }
  _refreshDecorations() {
    this._shouldUpdateDimensions && this._refreshCanvasDimensions(), this._ctx.clearRect(0, 0, this._canvas.width, this._canvas.height), this._colorZoneStore.clear();
    for (let i of this._decorationService.decorations) this._colorZoneStore.addDecoration(i);
    this._ctx.lineWidth = 1, this._renderRulerOutline();
    let e = this._colorZoneStore.zones;
    for (let i of e) i.position !== "full" && this._renderColorZone(i);
    for (let i of e) i.position === "full" && this._renderColorZone(i);
    this._shouldUpdateDimensions = false, this._shouldUpdateAnchor = false;
  }
  _renderRulerOutline() {
    this._ctx.fillStyle = this._themeService.colors.overviewRulerBorder.css, this._ctx.fillRect(0, 0, 1, this._canvas.height), this._optionsService.rawOptions.overviewRuler.showTopBorder && this._ctx.fillRect(1, 0, this._canvas.width - 1, 1), this._optionsService.rawOptions.overviewRuler.showBottomBorder && this._ctx.fillRect(1, this._canvas.height - 1, this._canvas.width - 1, this._canvas.height);
  }
  _renderColorZone(e) {
    this._ctx.fillStyle = e.color, this._ctx.fillRect(Li[e.position || "full"], Math.round((this._canvas.height - 1) * (e.startBufferLine / this._bufferService.buffers.active.lines.length) - We[e.position || "full"] / 2), at[e.position || "full"], Math.round((this._canvas.height - 1) * ((e.endBufferLine - e.startBufferLine) / this._bufferService.buffers.active.lines.length) + We[e.position || "full"]));
  }
  _queueRefresh(e, i) {
    this._shouldUpdateDimensions = e || this._shouldUpdateDimensions, this._shouldUpdateAnchor = i || this._shouldUpdateAnchor, this._animationFrame === void 0 && (this._animationFrame = this._coreBrowserService.window.requestAnimationFrame(() => {
      this._refreshDecorations(), this._animationFrame = void 0;
    }));
  }
};
bt = M([S(2, F), S(3, Be), S(4, ce), S(5, H), S(6, Re), S(7, ae)], bt);
var b;
((E) => (E.NUL = "\0", E.SOH = "", E.STX = "", E.ETX = "", E.EOT = "", E.ENQ = "", E.ACK = "", E.BEL = "\x07", E.BS = "\b", E.HT = "	", E.LF = `
`, E.VT = "\v", E.FF = "\f", E.CR = "\r", E.SO = "", E.SI = "", E.DLE = "", E.DC1 = "", E.DC2 = "", E.DC3 = "", E.DC4 = "", E.NAK = "", E.SYN = "", E.ETB = "", E.CAN = "", E.EM = "", E.SUB = "", E.ESC = "\x1B", E.FS = "", E.GS = "", E.RS = "", E.US = "", E.SP = " ", E.DEL = "\x7F"))(b ||= {});
var Ai;
((g) => (g.PAD = "\x80", g.HOP = "\x81", g.BPH = "\x82", g.NBH = "\x83", g.IND = "\x84", g.NEL = "\x85", g.SSA = "\x86", g.ESA = "\x87", g.HTS = "\x88", g.HTJ = "\x89", g.VTS = "\x8A", g.PLD = "\x8B", g.PLU = "\x8C", g.RI = "\x8D", g.SS2 = "\x8E", g.SS3 = "\x8F", g.DCS = "\x90", g.PU1 = "\x91", g.PU2 = "\x92", g.STS = "\x93", g.CCH = "\x94", g.MW = "\x95", g.SPA = "\x96", g.EPA = "\x97", g.SOS = "\x98", g.SGCI = "\x99", g.SCI = "\x9A", g.CSI = "\x9B", g.ST = "\x9C", g.OSC = "\x9D", g.PM = "\x9E", g.APC = "\x9F"))(Ai ||= {});
var fs;
((t) => t.ST = `${b.ESC}\\`)(fs ||= {});
var $t = class {
  constructor(t, e, i, r, n, o2) {
    this._textarea = t;
    this._compositionView = e;
    this._bufferService = i;
    this._optionsService = r;
    this._coreService = n;
    this._renderService = o2;
    this._isComposing = false, this._isSendingComposition = false, this._compositionPosition = { start: 0, end: 0 }, this._dataAlreadySent = "";
  }
  get isComposing() {
    return this._isComposing;
  }
  compositionstart() {
    this._isComposing = true, this._compositionPosition.start = this._textarea.value.length, this._compositionView.textContent = "", this._dataAlreadySent = "", this._compositionView.classList.add("active");
  }
  compositionupdate(t) {
    this._compositionView.textContent = t.data, this.updateCompositionElements(), setTimeout(() => {
      this._compositionPosition.end = this._textarea.value.length;
    }, 0);
  }
  compositionend() {
    this._finalizeComposition(true);
  }
  keydown(t) {
    if (this._isComposing || this._isSendingComposition) {
      if (t.keyCode === 20 || t.keyCode === 229 || t.keyCode === 16 || t.keyCode === 17 || t.keyCode === 18) return false;
      this._finalizeComposition(false);
    }
    return t.keyCode === 229 ? (this._handleAnyTextareaChanges(), false) : true;
  }
  _finalizeComposition(t) {
    if (this._compositionView.classList.remove("active"), this._isComposing = false, t) {
      let e = { start: this._compositionPosition.start, end: this._compositionPosition.end };
      this._isSendingComposition = true, setTimeout(() => {
        if (this._isSendingComposition) {
          this._isSendingComposition = false;
          let i;
          e.start += this._dataAlreadySent.length, this._isComposing ? i = this._textarea.value.substring(e.start, this._compositionPosition.start) : i = this._textarea.value.substring(e.start), i.length > 0 && this._coreService.triggerDataEvent(i, true);
        }
      }, 0);
    } else {
      this._isSendingComposition = false;
      let e = this._textarea.value.substring(this._compositionPosition.start, this._compositionPosition.end);
      this._coreService.triggerDataEvent(e, true);
    }
  }
  _handleAnyTextareaChanges() {
    let t = this._textarea.value;
    setTimeout(() => {
      if (!this._isComposing) {
        let e = this._textarea.value, i = e.replace(t, "");
        this._dataAlreadySent = i, e.length > t.length ? this._coreService.triggerDataEvent(i, true) : e.length < t.length ? this._coreService.triggerDataEvent(`${b.DEL}`, true) : e.length === t.length && e !== t && this._coreService.triggerDataEvent(e, true);
      }
    }, 0);
  }
  updateCompositionElements(t) {
    if (this._isComposing) {
      if (this._bufferService.buffer.isCursorInViewport) {
        let e = Math.min(this._bufferService.buffer.x, this._bufferService.cols - 1), i = this._renderService.dimensions.css.cell.height, r = this._bufferService.buffer.y * this._renderService.dimensions.css.cell.height, n = e * this._renderService.dimensions.css.cell.width;
        this._compositionView.style.left = n + "px", this._compositionView.style.top = r + "px", this._compositionView.style.height = i + "px", this._compositionView.style.lineHeight = i + "px", this._compositionView.style.fontFamily = this._optionsService.rawOptions.fontFamily, this._compositionView.style.fontSize = this._optionsService.rawOptions.fontSize + "px";
        let o2 = this._compositionView.getBoundingClientRect();
        this._textarea.style.left = n + "px", this._textarea.style.top = r + "px", this._textarea.style.width = Math.max(o2.width, 1) + "px", this._textarea.style.height = Math.max(o2.height, 1) + "px", this._textarea.style.lineHeight = o2.height + "px";
      }
      t || setTimeout(() => this.updateCompositionElements(true), 0);
    }
  }
};
$t = M([S(2, F), S(3, H), S(4, ge), S(5, ce)], $t);
var ue = 0;
var he = 0;
var de = 0;
var J = 0;
var ps = { css: "#00000000", rgba: 0 };
var j;
((i) => {
  function s15(r, n, o2, l) {
    return l !== void 0 ? `#${vt(r)}${vt(n)}${vt(o2)}${vt(l)}` : `#${vt(r)}${vt(n)}${vt(o2)}`;
  }
  i.toCss = s15;
  function t(r, n, o2, l = 255) {
    return (r << 24 | n << 16 | o2 << 8 | l) >>> 0;
  }
  i.toRgba = t;
  function e(r, n, o2, l) {
    return { css: i.toCss(r, n, o2, l), rgba: i.toRgba(r, n, o2, l) };
  }
  i.toColor = e;
})(j ||= {});
var U;
((l) => {
  function s15(a, u) {
    if (J = (u.rgba & 255) / 255, J === 1) return { css: u.css, rgba: u.rgba };
    let h3 = u.rgba >> 24 & 255, c = u.rgba >> 16 & 255, d = u.rgba >> 8 & 255, _2 = a.rgba >> 24 & 255, p = a.rgba >> 16 & 255, m = a.rgba >> 8 & 255;
    ue = _2 + Math.round((h3 - _2) * J), he = p + Math.round((c - p) * J), de = m + Math.round((d - m) * J);
    let f = j.toCss(ue, he, de), A = j.toRgba(ue, he, de);
    return { css: f, rgba: A };
  }
  l.blend = s15;
  function t(a) {
    return (a.rgba & 255) === 255;
  }
  l.isOpaque = t;
  function e(a, u, h3) {
    let c = $r.ensureContrastRatio(a.rgba, u.rgba, h3);
    if (c) return j.toColor(c >> 24 & 255, c >> 16 & 255, c >> 8 & 255);
  }
  l.ensureContrastRatio = e;
  function i(a) {
    let u = (a.rgba | 255) >>> 0;
    return [ue, he, de] = $r.toChannels(u), { css: j.toCss(ue, he, de), rgba: u };
  }
  l.opaque = i;
  function r(a, u) {
    return J = Math.round(u * 255), [ue, he, de] = $r.toChannels(a.rgba), { css: j.toCss(ue, he, de, J), rgba: j.toRgba(ue, he, de, J) };
  }
  l.opacity = r;
  function n(a, u) {
    return J = a.rgba & 255, r(a, J * u / 255);
  }
  l.multiplyOpacity = n;
  function o2(a) {
    return [a.rgba >> 24 & 255, a.rgba >> 16 & 255, a.rgba >> 8 & 255];
  }
  l.toColorRGB = o2;
})(U ||= {});
var z;
((i) => {
  let s15, t;
  try {
    let r = document.createElement("canvas");
    r.width = 1, r.height = 1;
    let n = r.getContext("2d", { willReadFrequently: true });
    n && (s15 = n, s15.globalCompositeOperation = "copy", t = s15.createLinearGradient(0, 0, 1, 1));
  } catch {
  }
  function e(r) {
    if (r.match(/#[\da-f]{3,8}/i)) switch (r.length) {
      case 4:
        return ue = parseInt(r.slice(1, 2).repeat(2), 16), he = parseInt(r.slice(2, 3).repeat(2), 16), de = parseInt(r.slice(3, 4).repeat(2), 16), j.toColor(ue, he, de);
      case 5:
        return ue = parseInt(r.slice(1, 2).repeat(2), 16), he = parseInt(r.slice(2, 3).repeat(2), 16), de = parseInt(r.slice(3, 4).repeat(2), 16), J = parseInt(r.slice(4, 5).repeat(2), 16), j.toColor(ue, he, de, J);
      case 7:
        return { css: r, rgba: (parseInt(r.slice(1), 16) << 8 | 255) >>> 0 };
      case 9:
        return { css: r, rgba: parseInt(r.slice(1), 16) >>> 0 };
    }
    let n = r.match(/rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(,\s*(0|1|\d?\.(\d+))\s*)?\)/);
    if (n) return ue = parseInt(n[1]), he = parseInt(n[2]), de = parseInt(n[3]), J = Math.round((n[5] === void 0 ? 1 : parseFloat(n[5])) * 255), j.toColor(ue, he, de, J);
    if (!s15 || !t) throw new Error("css.toColor: Unsupported css format");
    if (s15.fillStyle = t, s15.fillStyle = r, typeof s15.fillStyle != "string") throw new Error("css.toColor: Unsupported css format");
    if (s15.fillRect(0, 0, 1, 1), [ue, he, de, J] = s15.getImageData(0, 0, 1, 1).data, J !== 255) throw new Error("css.toColor: Unsupported css format");
    return { rgba: j.toRgba(ue, he, de, J), css: r };
  }
  i.toColor = e;
})(z ||= {});
var ve;
((e) => {
  function s15(i) {
    return t(i >> 16 & 255, i >> 8 & 255, i & 255);
  }
  e.relativeLuminance = s15;
  function t(i, r, n) {
    let o2 = i / 255, l = r / 255, a = n / 255, u = o2 <= 0.03928 ? o2 / 12.92 : Math.pow((o2 + 0.055) / 1.055, 2.4), h3 = l <= 0.03928 ? l / 12.92 : Math.pow((l + 0.055) / 1.055, 2.4), c = a <= 0.03928 ? a / 12.92 : Math.pow((a + 0.055) / 1.055, 2.4);
    return u * 0.2126 + h3 * 0.7152 + c * 0.0722;
  }
  e.relativeLuminance2 = t;
})(ve ||= {});
var $r;
((n) => {
  function s15(o2, l) {
    if (J = (l & 255) / 255, J === 1) return l;
    let a = l >> 24 & 255, u = l >> 16 & 255, h3 = l >> 8 & 255, c = o2 >> 24 & 255, d = o2 >> 16 & 255, _2 = o2 >> 8 & 255;
    return ue = c + Math.round((a - c) * J), he = d + Math.round((u - d) * J), de = _2 + Math.round((h3 - _2) * J), j.toRgba(ue, he, de);
  }
  n.blend = s15;
  function t(o2, l, a) {
    let u = ve.relativeLuminance(o2 >> 8), h3 = ve.relativeLuminance(l >> 8);
    if (Xe(u, h3) < a) {
      if (h3 < u) {
        let p = e(o2, l, a), m = Xe(u, ve.relativeLuminance(p >> 8));
        if (m < a) {
          let f = i(o2, l, a), A = Xe(u, ve.relativeLuminance(f >> 8));
          return m > A ? p : f;
        }
        return p;
      }
      let d = i(o2, l, a), _2 = Xe(u, ve.relativeLuminance(d >> 8));
      if (_2 < a) {
        let p = e(o2, l, a), m = Xe(u, ve.relativeLuminance(p >> 8));
        return _2 > m ? d : p;
      }
      return d;
    }
  }
  n.ensureContrastRatio = t;
  function e(o2, l, a) {
    let u = o2 >> 24 & 255, h3 = o2 >> 16 & 255, c = o2 >> 8 & 255, d = l >> 24 & 255, _2 = l >> 16 & 255, p = l >> 8 & 255, m = Xe(ve.relativeLuminance2(d, _2, p), ve.relativeLuminance2(u, h3, c));
    for (; m < a && (d > 0 || _2 > 0 || p > 0); ) d -= Math.max(0, Math.ceil(d * 0.1)), _2 -= Math.max(0, Math.ceil(_2 * 0.1)), p -= Math.max(0, Math.ceil(p * 0.1)), m = Xe(ve.relativeLuminance2(d, _2, p), ve.relativeLuminance2(u, h3, c));
    return (d << 24 | _2 << 16 | p << 8 | 255) >>> 0;
  }
  n.reduceLuminance = e;
  function i(o2, l, a) {
    let u = o2 >> 24 & 255, h3 = o2 >> 16 & 255, c = o2 >> 8 & 255, d = l >> 24 & 255, _2 = l >> 16 & 255, p = l >> 8 & 255, m = Xe(ve.relativeLuminance2(d, _2, p), ve.relativeLuminance2(u, h3, c));
    for (; m < a && (d < 255 || _2 < 255 || p < 255); ) d = Math.min(255, d + Math.ceil((255 - d) * 0.1)), _2 = Math.min(255, _2 + Math.ceil((255 - _2) * 0.1)), p = Math.min(255, p + Math.ceil((255 - p) * 0.1)), m = Xe(ve.relativeLuminance2(d, _2, p), ve.relativeLuminance2(u, h3, c));
    return (d << 24 | _2 << 16 | p << 8 | 255) >>> 0;
  }
  n.increaseLuminance = i;
  function r(o2) {
    return [o2 >> 24 & 255, o2 >> 16 & 255, o2 >> 8 & 255, o2 & 255];
  }
  n.toChannels = r;
})($r ||= {});
function vt(s15) {
  let t = s15.toString(16);
  return t.length < 2 ? "0" + t : t;
}
function Xe(s15, t) {
  return s15 < t ? (t + 0.05) / (s15 + 0.05) : (s15 + 0.05) / (t + 0.05);
}
var Vr = class extends De {
  constructor(e, i, r) {
    super();
    this.content = 0;
    this.combinedData = "";
    this.fg = e.fg, this.bg = e.bg, this.combinedData = i, this._width = r;
  }
  isCombined() {
    return 2097152;
  }
  getWidth() {
    return this._width;
  }
  getChars() {
    return this.combinedData;
  }
  getCode() {
    return 2097151;
  }
  setFromCharData(e) {
    throw new Error("not implemented");
  }
  getAsCharData() {
    return [this.fg, this.getChars(), this.getWidth(), this.getCode()];
  }
};
var ct = class {
  constructor(t) {
    this._bufferService = t;
    this._characterJoiners = [];
    this._nextCharacterJoinerId = 0;
    this._workCell = new q();
  }
  register(t) {
    let e = { id: this._nextCharacterJoinerId++, handler: t };
    return this._characterJoiners.push(e), e.id;
  }
  deregister(t) {
    for (let e = 0; e < this._characterJoiners.length; e++) if (this._characterJoiners[e].id === t) return this._characterJoiners.splice(e, 1), true;
    return false;
  }
  getJoinedCharacters(t) {
    if (this._characterJoiners.length === 0) return [];
    let e = this._bufferService.buffer.lines.get(t);
    if (!e || e.length === 0) return [];
    let i = [], r = e.translateToString(true), n = 0, o2 = 0, l = 0, a = e.getFg(0), u = e.getBg(0);
    for (let h3 = 0; h3 < e.getTrimmedLength(); h3++) if (e.loadCell(h3, this._workCell), this._workCell.getWidth() !== 0) {
      if (this._workCell.fg !== a || this._workCell.bg !== u) {
        if (h3 - n > 1) {
          let c = this._getJoinedRanges(r, l, o2, e, n);
          for (let d = 0; d < c.length; d++) i.push(c[d]);
        }
        n = h3, l = o2, a = this._workCell.fg, u = this._workCell.bg;
      }
      o2 += this._workCell.getChars().length || we.length;
    }
    if (this._bufferService.cols - n > 1) {
      let h3 = this._getJoinedRanges(r, l, o2, e, n);
      for (let c = 0; c < h3.length; c++) i.push(h3[c]);
    }
    return i;
  }
  _getJoinedRanges(t, e, i, r, n) {
    let o2 = t.substring(e, i), l = [];
    try {
      l = this._characterJoiners[0].handler(o2);
    } catch (a) {
      console.error(a);
    }
    for (let a = 1; a < this._characterJoiners.length; a++) try {
      let u = this._characterJoiners[a].handler(o2);
      for (let h3 = 0; h3 < u.length; h3++) ct._mergeRanges(l, u[h3]);
    } catch (u) {
      console.error(u);
    }
    return this._stringRangesToCellRanges(l, r, n), l;
  }
  _stringRangesToCellRanges(t, e, i) {
    let r = 0, n = false, o2 = 0, l = t[r];
    if (l) {
      for (let a = i; a < this._bufferService.cols; a++) {
        let u = e.getWidth(a), h3 = e.getString(a).length || we.length;
        if (u !== 0) {
          if (!n && l[0] <= o2 && (l[0] = a, n = true), l[1] <= o2) {
            if (l[1] = a, l = t[++r], !l) break;
            l[0] <= o2 ? (l[0] = a, n = true) : n = false;
          }
          o2 += h3;
        }
      }
      l && (l[1] = this._bufferService.cols);
    }
  }
  static _mergeRanges(t, e) {
    let i = false;
    for (let r = 0; r < t.length; r++) {
      let n = t[r];
      if (i) {
        if (e[1] <= n[0]) return t[r - 1][1] = e[1], t;
        if (e[1] <= n[1]) return t[r - 1][1] = Math.max(e[1], n[1]), t.splice(r, 1), t;
        t.splice(r, 1), r--;
      } else {
        if (e[1] <= n[0]) return t.splice(r, 0, e), t;
        if (e[1] <= n[1]) return n[0] = Math.min(e[0], n[0]), t;
        e[0] < n[1] && (n[0] = Math.min(e[0], n[0]), i = true);
        continue;
      }
    }
    return i ? t[t.length - 1][1] = e[1] : t.push(e), t;
  }
};
ct = M([S(0, F)], ct);
function Oa(s15) {
  return 57508 <= s15 && s15 <= 57558;
}
function Ba(s15) {
  return 9472 <= s15 && s15 <= 9631;
}
function $o(s15) {
  return Oa(s15) || Ba(s15);
}
function Vo() {
  return { css: { canvas: qr(), cell: qr() }, device: { canvas: qr(), cell: qr(), char: { width: 0, height: 0, left: 0, top: 0 } } };
}
function qr() {
  return { width: 0, height: 0 };
}
var Vt = class {
  constructor(t, e, i, r, n, o2, l) {
    this._document = t;
    this._characterJoinerService = e;
    this._optionsService = i;
    this._coreBrowserService = r;
    this._coreService = n;
    this._decorationService = o2;
    this._themeService = l;
    this._workCell = new q();
    this._columnSelectMode = false;
    this.defaultSpacing = 0;
  }
  handleSelectionChanged(t, e, i) {
    this._selectionStart = t, this._selectionEnd = e, this._columnSelectMode = i;
  }
  createRow(t, e, i, r, n, o2, l, a, u, h3, c) {
    let d = [], _2 = this._characterJoinerService.getJoinedCharacters(e), p = this._themeService.colors, m = t.getNoBgTrimmedLength();
    i && m < o2 + 1 && (m = o2 + 1);
    let f, A = 0, R = "", O = 0, I = 0, k = 0, P = 0, oe = false, Me = 0, Pe = false, Ke = 0, di = 0, V = [], Qe = h3 !== -1 && c !== -1;
    for (let y = 0; y < m; y++) {
      t.loadCell(y, this._workCell);
      let T = this._workCell.getWidth();
      if (T === 0) continue;
      let g = false, w = y >= di, E = y, x = this._workCell;
      if (_2.length > 0 && y === _2[0][0] && w) {
        let W = _2.shift(), An = this._isCellInSelection(W[0], e);
        for (O = W[0] + 1; O < W[1]; O++) w &&= An === this._isCellInSelection(O, e);
        w &&= !i || o2 < W[0] || o2 >= W[1], w ? (g = true, x = new Vr(this._workCell, t.translateToString(true, W[0], W[1]), W[1] - W[0]), E = W[1] - 1, T = x.getWidth()) : di = W[1];
      }
      let N = this._isCellInSelection(y, e), Z = i && y === o2, te = Qe && y >= h3 && y <= c, Oe = false;
      this._decorationService.forEachDecorationAtCell(y, e, void 0, (W) => {
        Oe = true;
      });
      let ze = x.getChars() || we;
      if (ze === " " && (x.isUnderline() || x.isOverline()) && (ze = "\xA0"), Ke = T * a - u.get(ze, x.isBold(), x.isItalic()), !f) f = this._document.createElement("span");
      else if (A && (N && Pe || !N && !Pe && x.bg === I) && (N && Pe && p.selectionForeground || x.fg === k) && x.extended.ext === P && te === oe && Ke === Me && !Z && !g && !Oe && w) {
        x.isInvisible() ? R += we : R += ze, A++;
        continue;
      } else A && (f.textContent = R), f = this._document.createElement("span"), A = 0, R = "";
      if (I = x.bg, k = x.fg, P = x.extended.ext, oe = te, Me = Ke, Pe = N, g && o2 >= y && o2 <= E && (o2 = y), !this._coreService.isCursorHidden && Z && this._coreService.isCursorInitialized) {
        if (V.push("xterm-cursor"), this._coreBrowserService.isFocused) l && V.push("xterm-cursor-blink"), V.push(r === "bar" ? "xterm-cursor-bar" : r === "underline" ? "xterm-cursor-underline" : "xterm-cursor-block");
        else if (n) switch (n) {
          case "outline":
            V.push("xterm-cursor-outline");
            break;
          case "block":
            V.push("xterm-cursor-block");
            break;
          case "bar":
            V.push("xterm-cursor-bar");
            break;
          case "underline":
            V.push("xterm-cursor-underline");
            break;
          default:
            break;
        }
      }
      if (x.isBold() && V.push("xterm-bold"), x.isItalic() && V.push("xterm-italic"), x.isDim() && V.push("xterm-dim"), x.isInvisible() ? R = we : R = x.getChars() || we, x.isUnderline() && (V.push(`xterm-underline-${x.extended.underlineStyle}`), R === " " && (R = "\xA0"), !x.isUnderlineColorDefault())) if (x.isUnderlineColorRGB()) f.style.textDecorationColor = `rgb(${De.toColorRGB(x.getUnderlineColor()).join(",")})`;
      else {
        let W = x.getUnderlineColor();
        this._optionsService.rawOptions.drawBoldTextInBrightColors && x.isBold() && W < 8 && (W += 8), f.style.textDecorationColor = p.ansi[W].css;
      }
      x.isOverline() && (V.push("xterm-overline"), R === " " && (R = "\xA0")), x.isStrikethrough() && V.push("xterm-strikethrough"), te && (f.style.textDecoration = "underline");
      let le = x.getFgColor(), et = x.getFgColorMode(), me = x.getBgColor(), ht = x.getBgColorMode(), fi = !!x.isInverse();
      if (fi) {
        let W = le;
        le = me, me = W;
        let An = et;
        et = ht, ht = An;
      }
      let tt, Qi, pi = false;
      this._decorationService.forEachDecorationAtCell(y, e, void 0, (W) => {
        W.options.layer !== "top" && pi || (W.backgroundColorRGB && (ht = 50331648, me = W.backgroundColorRGB.rgba >> 8 & 16777215, tt = W.backgroundColorRGB), W.foregroundColorRGB && (et = 50331648, le = W.foregroundColorRGB.rgba >> 8 & 16777215, Qi = W.foregroundColorRGB), pi = W.options.layer === "top");
      }), !pi && N && (tt = this._coreBrowserService.isFocused ? p.selectionBackgroundOpaque : p.selectionInactiveBackgroundOpaque, me = tt.rgba >> 8 & 16777215, ht = 50331648, pi = true, p.selectionForeground && (et = 50331648, le = p.selectionForeground.rgba >> 8 & 16777215, Qi = p.selectionForeground)), pi && V.push("xterm-decoration-top");
      let it;
      switch (ht) {
        case 16777216:
        case 33554432:
          it = p.ansi[me], V.push(`xterm-bg-${me}`);
          break;
        case 50331648:
          it = j.toColor(me >> 16, me >> 8 & 255, me & 255), this._addStyle(f, `background-color:#${qo((me >>> 0).toString(16), "0", 6)}`);
          break;
        case 0:
        default:
          fi ? (it = p.foreground, V.push(`xterm-bg-${257}`)) : it = p.background;
      }
      switch (tt || x.isDim() && (tt = U.multiplyOpacity(it, 0.5)), et) {
        case 16777216:
        case 33554432:
          x.isBold() && le < 8 && this._optionsService.rawOptions.drawBoldTextInBrightColors && (le += 8), this._applyMinimumContrast(f, it, p.ansi[le], x, tt, void 0) || V.push(`xterm-fg-${le}`);
          break;
        case 50331648:
          let W = j.toColor(le >> 16 & 255, le >> 8 & 255, le & 255);
          this._applyMinimumContrast(f, it, W, x, tt, Qi) || this._addStyle(f, `color:#${qo(le.toString(16), "0", 6)}`);
          break;
        case 0:
        default:
          this._applyMinimumContrast(f, it, p.foreground, x, tt, Qi) || fi && V.push(`xterm-fg-${257}`);
      }
      V.length && (f.className = V.join(" "), V.length = 0), !Z && !g && !Oe && w ? A++ : f.textContent = R, Ke !== this.defaultSpacing && (f.style.letterSpacing = `${Ke}px`), d.push(f), y = E;
    }
    return f && A && (f.textContent = R), d;
  }
  _applyMinimumContrast(t, e, i, r, n, o2) {
    if (this._optionsService.rawOptions.minimumContrastRatio === 1 || $o(r.getCode())) return false;
    let l = this._getContrastCache(r), a;
    if (!n && !o2 && (a = l.getColor(e.rgba, i.rgba)), a === void 0) {
      let u = this._optionsService.rawOptions.minimumContrastRatio / (r.isDim() ? 2 : 1);
      a = U.ensureContrastRatio(n || e, o2 || i, u), l.setColor((n || e).rgba, (o2 || i).rgba, a ?? null);
    }
    return a ? (this._addStyle(t, `color:${a.css}`), true) : false;
  }
  _getContrastCache(t) {
    return t.isDim() ? this._themeService.colors.halfContrastCache : this._themeService.colors.contrastCache;
  }
  _addStyle(t, e) {
    t.setAttribute("style", `${t.getAttribute("style") || ""}${e};`);
  }
  _isCellInSelection(t, e) {
    let i = this._selectionStart, r = this._selectionEnd;
    return !i || !r ? false : this._columnSelectMode ? i[0] <= r[0] ? t >= i[0] && e >= i[1] && t < r[0] && e <= r[1] : t < i[0] && e >= i[1] && t >= r[0] && e <= r[1] : e > i[1] && e < r[1] || i[1] === r[1] && e === i[1] && t >= i[0] && t < r[0] || i[1] < r[1] && e === r[1] && t < r[0] || i[1] < r[1] && e === i[1] && t >= i[0];
  }
};
Vt = M([S(1, or), S(2, H), S(3, ae), S(4, ge), S(5, Be), S(6, Re)], Vt);
function qo(s15, t, e) {
  for (; s15.length < e; ) s15 = t + s15;
  return s15;
}
var Yr = class {
  constructor(t, e) {
    this._flat = new Float32Array(256);
    this._font = "";
    this._fontSize = 0;
    this._weight = "normal";
    this._weightBold = "bold";
    this._measureElements = [];
    this._container = t.createElement("div"), this._container.classList.add("xterm-width-cache-measure-container"), this._container.setAttribute("aria-hidden", "true"), this._container.style.whiteSpace = "pre", this._container.style.fontKerning = "none";
    let i = t.createElement("span");
    i.classList.add("xterm-char-measure-element");
    let r = t.createElement("span");
    r.classList.add("xterm-char-measure-element"), r.style.fontWeight = "bold";
    let n = t.createElement("span");
    n.classList.add("xterm-char-measure-element"), n.style.fontStyle = "italic";
    let o2 = t.createElement("span");
    o2.classList.add("xterm-char-measure-element"), o2.style.fontWeight = "bold", o2.style.fontStyle = "italic", this._measureElements = [i, r, n, o2], this._container.appendChild(i), this._container.appendChild(r), this._container.appendChild(n), this._container.appendChild(o2), e.appendChild(this._container), this.clear();
  }
  dispose() {
    this._container.remove(), this._measureElements.length = 0, this._holey = void 0;
  }
  clear() {
    this._flat.fill(-9999), this._holey = /* @__PURE__ */ new Map();
  }
  setFont(t, e, i, r) {
    t === this._font && e === this._fontSize && i === this._weight && r === this._weightBold || (this._font = t, this._fontSize = e, this._weight = i, this._weightBold = r, this._container.style.fontFamily = this._font, this._container.style.fontSize = `${this._fontSize}px`, this._measureElements[0].style.fontWeight = `${i}`, this._measureElements[1].style.fontWeight = `${r}`, this._measureElements[2].style.fontWeight = `${i}`, this._measureElements[3].style.fontWeight = `${r}`, this.clear());
  }
  get(t, e, i) {
    let r = 0;
    if (!e && !i && t.length === 1 && (r = t.charCodeAt(0)) < 256) {
      if (this._flat[r] !== -9999) return this._flat[r];
      let l = this._measure(t, 0);
      return l > 0 && (this._flat[r] = l), l;
    }
    let n = t;
    e && (n += "B"), i && (n += "I");
    let o2 = this._holey.get(n);
    if (o2 === void 0) {
      let l = 0;
      e && (l |= 1), i && (l |= 2), o2 = this._measure(t, l), o2 > 0 && this._holey.set(n, o2);
    }
    return o2;
  }
  _measure(t, e) {
    let i = this._measureElements[e];
    return i.textContent = t.repeat(32), i.offsetWidth / 32;
  }
};
var ms = class {
  constructor() {
    this.clear();
  }
  clear() {
    this.hasSelection = false, this.columnSelectMode = false, this.viewportStartRow = 0, this.viewportEndRow = 0, this.viewportCappedStartRow = 0, this.viewportCappedEndRow = 0, this.startCol = 0, this.endCol = 0, this.selectionStart = void 0, this.selectionEnd = void 0;
  }
  update(t, e, i, r = false) {
    if (this.selectionStart = e, this.selectionEnd = i, !e || !i || e[0] === i[0] && e[1] === i[1]) {
      this.clear();
      return;
    }
    let n = t.buffers.active.ydisp, o2 = e[1] - n, l = i[1] - n, a = Math.max(o2, 0), u = Math.min(l, t.rows - 1);
    if (a >= t.rows || u < 0) {
      this.clear();
      return;
    }
    this.hasSelection = true, this.columnSelectMode = r, this.viewportStartRow = o2, this.viewportEndRow = l, this.viewportCappedStartRow = a, this.viewportCappedEndRow = u, this.startCol = e[0], this.endCol = i[0];
  }
  isCellSelected(t, e, i) {
    return this.hasSelection ? (i -= t.buffer.active.viewportY, this.columnSelectMode ? this.startCol <= this.endCol ? e >= this.startCol && i >= this.viewportCappedStartRow && e < this.endCol && i <= this.viewportCappedEndRow : e < this.startCol && i >= this.viewportCappedStartRow && e >= this.endCol && i <= this.viewportCappedEndRow : i > this.viewportStartRow && i < this.viewportEndRow || this.viewportStartRow === this.viewportEndRow && i === this.viewportStartRow && e >= this.startCol && e < this.endCol || this.viewportStartRow < this.viewportEndRow && i === this.viewportEndRow && e < this.endCol || this.viewportStartRow < this.viewportEndRow && i === this.viewportStartRow && e >= this.startCol) : false;
  }
};
function Yo() {
  return new ms();
}
var _s = "xterm-dom-renderer-owner-";
var Le = "xterm-rows";
var jr = "xterm-fg-";
var jo = "xterm-bg-";
var ki = "xterm-focus";
var Xr = "xterm-selection";
var Na = 1;
var Yt = class extends D {
  constructor(e, i, r, n, o2, l, a, u, h3, c, d, _2, p, m) {
    super();
    this._terminal = e;
    this._document = i;
    this._element = r;
    this._screenElement = n;
    this._viewportElement = o2;
    this._helperContainer = l;
    this._linkifier2 = a;
    this._charSizeService = h3;
    this._optionsService = c;
    this._bufferService = d;
    this._coreService = _2;
    this._coreBrowserService = p;
    this._themeService = m;
    this._terminalClass = Na++;
    this._rowElements = [];
    this._selectionRenderModel = Yo();
    this.onRequestRedraw = this._register(new v()).event;
    this._rowContainer = this._document.createElement("div"), this._rowContainer.classList.add(Le), this._rowContainer.style.lineHeight = "normal", this._rowContainer.setAttribute("aria-hidden", "true"), this._refreshRowElements(this._bufferService.cols, this._bufferService.rows), this._selectionContainer = this._document.createElement("div"), this._selectionContainer.classList.add(Xr), this._selectionContainer.setAttribute("aria-hidden", "true"), this.dimensions = Vo(), this._updateDimensions(), this._register(this._optionsService.onOptionChange(() => this._handleOptionsChanged())), this._register(this._themeService.onChangeColors((f) => this._injectCss(f))), this._injectCss(this._themeService.colors), this._rowFactory = u.createInstance(Vt, document), this._element.classList.add(_s + this._terminalClass), this._screenElement.appendChild(this._rowContainer), this._screenElement.appendChild(this._selectionContainer), this._register(this._linkifier2.onShowLinkUnderline((f) => this._handleLinkHover(f))), this._register(this._linkifier2.onHideLinkUnderline((f) => this._handleLinkLeave(f))), this._register(C(() => {
      this._element.classList.remove(_s + this._terminalClass), this._rowContainer.remove(), this._selectionContainer.remove(), this._widthCache.dispose(), this._themeStyleElement.remove(), this._dimensionsStyleElement.remove();
    })), this._widthCache = new Yr(this._document, this._helperContainer), this._widthCache.setFont(this._optionsService.rawOptions.fontFamily, this._optionsService.rawOptions.fontSize, this._optionsService.rawOptions.fontWeight, this._optionsService.rawOptions.fontWeightBold), this._setDefaultSpacing();
  }
  _updateDimensions() {
    let e = this._coreBrowserService.dpr;
    this.dimensions.device.char.width = this._charSizeService.width * e, this.dimensions.device.char.height = Math.ceil(this._charSizeService.height * e), this.dimensions.device.cell.width = this.dimensions.device.char.width + Math.round(this._optionsService.rawOptions.letterSpacing), this.dimensions.device.cell.height = Math.floor(this.dimensions.device.char.height * this._optionsService.rawOptions.lineHeight), this.dimensions.device.char.left = 0, this.dimensions.device.char.top = 0, this.dimensions.device.canvas.width = this.dimensions.device.cell.width * this._bufferService.cols, this.dimensions.device.canvas.height = this.dimensions.device.cell.height * this._bufferService.rows, this.dimensions.css.canvas.width = Math.round(this.dimensions.device.canvas.width / e), this.dimensions.css.canvas.height = Math.round(this.dimensions.device.canvas.height / e), this.dimensions.css.cell.width = this.dimensions.css.canvas.width / this._bufferService.cols, this.dimensions.css.cell.height = this.dimensions.css.canvas.height / this._bufferService.rows;
    for (let r of this._rowElements) r.style.width = `${this.dimensions.css.canvas.width}px`, r.style.height = `${this.dimensions.css.cell.height}px`, r.style.lineHeight = `${this.dimensions.css.cell.height}px`, r.style.overflow = "hidden";
    this._dimensionsStyleElement || (this._dimensionsStyleElement = this._document.createElement("style"), this._screenElement.appendChild(this._dimensionsStyleElement));
    let i = `${this._terminalSelector} .${Le} span { display: inline-block; height: 100%; vertical-align: top;}`;
    this._dimensionsStyleElement.textContent = i, this._selectionContainer.style.height = this._viewportElement.style.height, this._screenElement.style.width = `${this.dimensions.css.canvas.width}px`, this._screenElement.style.height = `${this.dimensions.css.canvas.height}px`;
  }
  _injectCss(e) {
    this._themeStyleElement || (this._themeStyleElement = this._document.createElement("style"), this._screenElement.appendChild(this._themeStyleElement));
    let i = `${this._terminalSelector} .${Le} { pointer-events: none; color: ${e.foreground.css}; font-family: ${this._optionsService.rawOptions.fontFamily}; font-size: ${this._optionsService.rawOptions.fontSize}px; font-kerning: none; white-space: pre}`;
    i += `${this._terminalSelector} .${Le} .xterm-dim { color: ${U.multiplyOpacity(e.foreground, 0.5).css};}`, i += `${this._terminalSelector} span:not(.xterm-bold) { font-weight: ${this._optionsService.rawOptions.fontWeight};}${this._terminalSelector} span.xterm-bold { font-weight: ${this._optionsService.rawOptions.fontWeightBold};}${this._terminalSelector} span.xterm-italic { font-style: italic;}`;
    let r = `blink_underline_${this._terminalClass}`, n = `blink_bar_${this._terminalClass}`, o2 = `blink_block_${this._terminalClass}`;
    i += `@keyframes ${r} { 50% {  border-bottom-style: hidden; }}`, i += `@keyframes ${n} { 50% {  box-shadow: none; }}`, i += `@keyframes ${o2} { 0% {  background-color: ${e.cursor.css};  color: ${e.cursorAccent.css}; } 50% {  background-color: inherit;  color: ${e.cursor.css}; }}`, i += `${this._terminalSelector} .${Le}.${ki} .xterm-cursor.xterm-cursor-blink.xterm-cursor-underline { animation: ${r} 1s step-end infinite;}${this._terminalSelector} .${Le}.${ki} .xterm-cursor.xterm-cursor-blink.xterm-cursor-bar { animation: ${n} 1s step-end infinite;}${this._terminalSelector} .${Le}.${ki} .xterm-cursor.xterm-cursor-blink.xterm-cursor-block { animation: ${o2} 1s step-end infinite;}${this._terminalSelector} .${Le} .xterm-cursor.xterm-cursor-block { background-color: ${e.cursor.css}; color: ${e.cursorAccent.css};}${this._terminalSelector} .${Le} .xterm-cursor.xterm-cursor-block:not(.xterm-cursor-blink) { background-color: ${e.cursor.css} !important; color: ${e.cursorAccent.css} !important;}${this._terminalSelector} .${Le} .xterm-cursor.xterm-cursor-outline { outline: 1px solid ${e.cursor.css}; outline-offset: -1px;}${this._terminalSelector} .${Le} .xterm-cursor.xterm-cursor-bar { box-shadow: ${this._optionsService.rawOptions.cursorWidth}px 0 0 ${e.cursor.css} inset;}${this._terminalSelector} .${Le} .xterm-cursor.xterm-cursor-underline { border-bottom: 1px ${e.cursor.css}; border-bottom-style: solid; height: calc(100% - 1px);}`, i += `${this._terminalSelector} .${Xr} { position: absolute; top: 0; left: 0; z-index: 1; pointer-events: none;}${this._terminalSelector}.focus .${Xr} div { position: absolute; background-color: ${e.selectionBackgroundOpaque.css};}${this._terminalSelector} .${Xr} div { position: absolute; background-color: ${e.selectionInactiveBackgroundOpaque.css};}`;
    for (let [l, a] of e.ansi.entries()) i += `${this._terminalSelector} .${jr}${l} { color: ${a.css}; }${this._terminalSelector} .${jr}${l}.xterm-dim { color: ${U.multiplyOpacity(a, 0.5).css}; }${this._terminalSelector} .${jo}${l} { background-color: ${a.css}; }`;
    i += `${this._terminalSelector} .${jr}${257} { color: ${U.opaque(e.background).css}; }${this._terminalSelector} .${jr}${257}.xterm-dim { color: ${U.multiplyOpacity(U.opaque(e.background), 0.5).css}; }${this._terminalSelector} .${jo}${257} { background-color: ${e.foreground.css}; }`, this._themeStyleElement.textContent = i;
  }
  _setDefaultSpacing() {
    let e = this.dimensions.css.cell.width - this._widthCache.get("W", false, false);
    this._rowContainer.style.letterSpacing = `${e}px`, this._rowFactory.defaultSpacing = e;
  }
  handleDevicePixelRatioChange() {
    this._updateDimensions(), this._widthCache.clear(), this._setDefaultSpacing();
  }
  _refreshRowElements(e, i) {
    for (let r = this._rowElements.length; r <= i; r++) {
      let n = this._document.createElement("div");
      this._rowContainer.appendChild(n), this._rowElements.push(n);
    }
    for (; this._rowElements.length > i; ) this._rowContainer.removeChild(this._rowElements.pop());
  }
  handleResize(e, i) {
    this._refreshRowElements(e, i), this._updateDimensions(), this.handleSelectionChanged(this._selectionRenderModel.selectionStart, this._selectionRenderModel.selectionEnd, this._selectionRenderModel.columnSelectMode);
  }
  handleCharSizeChanged() {
    this._updateDimensions(), this._widthCache.clear(), this._setDefaultSpacing();
  }
  handleBlur() {
    this._rowContainer.classList.remove(ki), this.renderRows(0, this._bufferService.rows - 1);
  }
  handleFocus() {
    this._rowContainer.classList.add(ki), this.renderRows(this._bufferService.buffer.y, this._bufferService.buffer.y);
  }
  handleSelectionChanged(e, i, r) {
    if (this._selectionContainer.replaceChildren(), this._rowFactory.handleSelectionChanged(e, i, r), this.renderRows(0, this._bufferService.rows - 1), !e || !i || (this._selectionRenderModel.update(this._terminal, e, i, r), !this._selectionRenderModel.hasSelection)) return;
    let n = this._selectionRenderModel.viewportStartRow, o2 = this._selectionRenderModel.viewportEndRow, l = this._selectionRenderModel.viewportCappedStartRow, a = this._selectionRenderModel.viewportCappedEndRow, u = this._document.createDocumentFragment();
    if (r) {
      let h3 = e[0] > i[0];
      u.appendChild(this._createSelectionElement(l, h3 ? i[0] : e[0], h3 ? e[0] : i[0], a - l + 1));
    } else {
      let h3 = n === l ? e[0] : 0, c = l === o2 ? i[0] : this._bufferService.cols;
      u.appendChild(this._createSelectionElement(l, h3, c));
      let d = a - l - 1;
      if (u.appendChild(this._createSelectionElement(l + 1, 0, this._bufferService.cols, d)), l !== a) {
        let _2 = o2 === a ? i[0] : this._bufferService.cols;
        u.appendChild(this._createSelectionElement(a, 0, _2));
      }
    }
    this._selectionContainer.appendChild(u);
  }
  _createSelectionElement(e, i, r, n = 1) {
    let o2 = this._document.createElement("div"), l = i * this.dimensions.css.cell.width, a = this.dimensions.css.cell.width * (r - i);
    return l + a > this.dimensions.css.canvas.width && (a = this.dimensions.css.canvas.width - l), o2.style.height = `${n * this.dimensions.css.cell.height}px`, o2.style.top = `${e * this.dimensions.css.cell.height}px`, o2.style.left = `${l}px`, o2.style.width = `${a}px`, o2;
  }
  handleCursorMove() {
  }
  _handleOptionsChanged() {
    this._updateDimensions(), this._injectCss(this._themeService.colors), this._widthCache.setFont(this._optionsService.rawOptions.fontFamily, this._optionsService.rawOptions.fontSize, this._optionsService.rawOptions.fontWeight, this._optionsService.rawOptions.fontWeightBold), this._setDefaultSpacing();
  }
  clear() {
    for (let e of this._rowElements) e.replaceChildren();
  }
  renderRows(e, i) {
    let r = this._bufferService.buffer, n = r.ybase + r.y, o2 = Math.min(r.x, this._bufferService.cols - 1), l = this._coreService.decPrivateModes.cursorBlink ?? this._optionsService.rawOptions.cursorBlink, a = this._coreService.decPrivateModes.cursorStyle ?? this._optionsService.rawOptions.cursorStyle, u = this._optionsService.rawOptions.cursorInactiveStyle;
    for (let h3 = e; h3 <= i; h3++) {
      let c = h3 + r.ydisp, d = this._rowElements[h3], _2 = r.lines.get(c);
      if (!d || !_2) break;
      d.replaceChildren(...this._rowFactory.createRow(_2, c, c === n, a, u, o2, l, this.dimensions.css.cell.width, this._widthCache, -1, -1));
    }
  }
  get _terminalSelector() {
    return `.${_s}${this._terminalClass}`;
  }
  _handleLinkHover(e) {
    this._setCellUnderline(e.x1, e.x2, e.y1, e.y2, e.cols, true);
  }
  _handleLinkLeave(e) {
    this._setCellUnderline(e.x1, e.x2, e.y1, e.y2, e.cols, false);
  }
  _setCellUnderline(e, i, r, n, o2, l) {
    r < 0 && (e = 0), n < 0 && (i = 0);
    let a = this._bufferService.rows - 1;
    r = Math.max(Math.min(r, a), 0), n = Math.max(Math.min(n, a), 0), o2 = Math.min(o2, this._bufferService.cols);
    let u = this._bufferService.buffer, h3 = u.ybase + u.y, c = Math.min(u.x, o2 - 1), d = this._optionsService.rawOptions.cursorBlink, _2 = this._optionsService.rawOptions.cursorStyle, p = this._optionsService.rawOptions.cursorInactiveStyle;
    for (let m = r; m <= n; ++m) {
      let f = m + u.ydisp, A = this._rowElements[m], R = u.lines.get(f);
      if (!A || !R) break;
      A.replaceChildren(...this._rowFactory.createRow(R, f, f === h3, _2, p, c, d, this.dimensions.css.cell.width, this._widthCache, l ? m === r ? e : 0 : -1, l ? (m === n ? i : o2) - 1 : -1));
    }
  }
};
Yt = M([S(7, xt), S(8, nt), S(9, H), S(10, F), S(11, ge), S(12, ae), S(13, Re)], Yt);
var jt = class extends D {
  constructor(e, i, r) {
    super();
    this._optionsService = r;
    this.width = 0;
    this.height = 0;
    this._onCharSizeChange = this._register(new v());
    this.onCharSizeChange = this._onCharSizeChange.event;
    try {
      this._measureStrategy = this._register(new vs(this._optionsService));
    } catch {
      this._measureStrategy = this._register(new bs(e, i, this._optionsService));
    }
    this._register(this._optionsService.onMultipleOptionChange(["fontFamily", "fontSize"], () => this.measure()));
  }
  get hasValidSize() {
    return this.width > 0 && this.height > 0;
  }
  measure() {
    let e = this._measureStrategy.measure();
    (e.width !== this.width || e.height !== this.height) && (this.width = e.width, this.height = e.height, this._onCharSizeChange.fire());
  }
};
jt = M([S(2, H)], jt);
var Zr = class extends D {
  constructor() {
    super(...arguments);
    this._result = { width: 0, height: 0 };
  }
  _validateAndSet(e, i) {
    e !== void 0 && e > 0 && i !== void 0 && i > 0 && (this._result.width = e, this._result.height = i);
  }
};
var bs = class extends Zr {
  constructor(e, i, r) {
    super();
    this._document = e;
    this._parentElement = i;
    this._optionsService = r;
    this._measureElement = this._document.createElement("span"), this._measureElement.classList.add("xterm-char-measure-element"), this._measureElement.textContent = "W".repeat(32), this._measureElement.setAttribute("aria-hidden", "true"), this._measureElement.style.whiteSpace = "pre", this._measureElement.style.fontKerning = "none", this._parentElement.appendChild(this._measureElement);
  }
  measure() {
    return this._measureElement.style.fontFamily = this._optionsService.rawOptions.fontFamily, this._measureElement.style.fontSize = `${this._optionsService.rawOptions.fontSize}px`, this._validateAndSet(Number(this._measureElement.offsetWidth) / 32, Number(this._measureElement.offsetHeight)), this._result;
  }
};
var vs = class extends Zr {
  constructor(e) {
    super();
    this._optionsService = e;
    this._canvas = new OffscreenCanvas(100, 100), this._ctx = this._canvas.getContext("2d");
    let i = this._ctx.measureText("W");
    if (!("width" in i && "fontBoundingBoxAscent" in i && "fontBoundingBoxDescent" in i)) throw new Error("Required font metrics not supported");
  }
  measure() {
    this._ctx.font = `${this._optionsService.rawOptions.fontSize}px ${this._optionsService.rawOptions.fontFamily}`;
    let e = this._ctx.measureText("W");
    return this._validateAndSet(e.width, e.fontBoundingBoxAscent + e.fontBoundingBoxDescent), this._result;
  }
};
var Jr = class extends D {
  constructor(e, i, r) {
    super();
    this._textarea = e;
    this._window = i;
    this.mainDocument = r;
    this._isFocused = false;
    this._cachedIsFocused = void 0;
    this._screenDprMonitor = this._register(new gs(this._window));
    this._onDprChange = this._register(new v());
    this.onDprChange = this._onDprChange.event;
    this._onWindowChange = this._register(new v());
    this.onWindowChange = this._onWindowChange.event;
    this._register(this.onWindowChange((n) => this._screenDprMonitor.setWindow(n))), this._register($.forward(this._screenDprMonitor.onDprChange, this._onDprChange)), this._register(L(this._textarea, "focus", () => this._isFocused = true)), this._register(L(this._textarea, "blur", () => this._isFocused = false));
  }
  get window() {
    return this._window;
  }
  set window(e) {
    this._window !== e && (this._window = e, this._onWindowChange.fire(this._window));
  }
  get dpr() {
    return this.window.devicePixelRatio;
  }
  get isFocused() {
    return this._cachedIsFocused === void 0 && (this._cachedIsFocused = this._isFocused && this._textarea.ownerDocument.hasFocus(), queueMicrotask(() => this._cachedIsFocused = void 0)), this._cachedIsFocused;
  }
};
var gs = class extends D {
  constructor(e) {
    super();
    this._parentWindow = e;
    this._windowResizeListener = this._register(new ye());
    this._onDprChange = this._register(new v());
    this.onDprChange = this._onDprChange.event;
    this._outerListener = () => this._setDprAndFireIfDiffers(), this._currentDevicePixelRatio = this._parentWindow.devicePixelRatio, this._updateDpr(), this._setWindowResizeListener(), this._register(C(() => this.clearListener()));
  }
  setWindow(e) {
    this._parentWindow = e, this._setWindowResizeListener(), this._setDprAndFireIfDiffers();
  }
  _setWindowResizeListener() {
    this._windowResizeListener.value = L(this._parentWindow, "resize", () => this._setDprAndFireIfDiffers());
  }
  _setDprAndFireIfDiffers() {
    this._parentWindow.devicePixelRatio !== this._currentDevicePixelRatio && this._onDprChange.fire(this._parentWindow.devicePixelRatio), this._updateDpr();
  }
  _updateDpr() {
    this._outerListener && (this._resolutionMediaMatchList?.removeListener(this._outerListener), this._currentDevicePixelRatio = this._parentWindow.devicePixelRatio, this._resolutionMediaMatchList = this._parentWindow.matchMedia(`screen and (resolution: ${this._parentWindow.devicePixelRatio}dppx)`), this._resolutionMediaMatchList.addListener(this._outerListener));
  }
  clearListener() {
    !this._resolutionMediaMatchList || !this._outerListener || (this._resolutionMediaMatchList.removeListener(this._outerListener), this._resolutionMediaMatchList = void 0, this._outerListener = void 0);
  }
};
var Qr = class extends D {
  constructor() {
    super();
    this.linkProviders = [];
    this._register(C(() => this.linkProviders.length = 0));
  }
  registerLinkProvider(e) {
    return this.linkProviders.push(e), { dispose: () => {
      let i = this.linkProviders.indexOf(e);
      i !== -1 && this.linkProviders.splice(i, 1);
    } };
  }
};
function Ci(s15, t, e) {
  let i = e.getBoundingClientRect(), r = s15.getComputedStyle(e), n = parseInt(r.getPropertyValue("padding-left")), o2 = parseInt(r.getPropertyValue("padding-top"));
  return [t.clientX - i.left - n, t.clientY - i.top - o2];
}
function Xo(s15, t, e, i, r, n, o2, l, a) {
  if (!n) return;
  let u = Ci(s15, t, e);
  if (u) return u[0] = Math.ceil((u[0] + (a ? o2 / 2 : 0)) / o2), u[1] = Math.ceil(u[1] / l), u[0] = Math.min(Math.max(u[0], 1), i + (a ? 1 : 0)), u[1] = Math.min(Math.max(u[1], 1), r), u;
}
var Xt = class {
  constructor(t, e) {
    this._renderService = t;
    this._charSizeService = e;
  }
  getCoords(t, e, i, r, n) {
    return Xo(window, t, e, i, r, this._charSizeService.hasValidSize, this._renderService.dimensions.css.cell.width, this._renderService.dimensions.css.cell.height, n);
  }
  getMouseReportCoords(t, e) {
    let i = Ci(window, t, e);
    if (this._charSizeService.hasValidSize) return i[0] = Math.min(Math.max(i[0], 0), this._renderService.dimensions.css.canvas.width - 1), i[1] = Math.min(Math.max(i[1], 0), this._renderService.dimensions.css.canvas.height - 1), { col: Math.floor(i[0] / this._renderService.dimensions.css.cell.width), row: Math.floor(i[1] / this._renderService.dimensions.css.cell.height), x: Math.floor(i[0]), y: Math.floor(i[1]) };
  }
};
Xt = M([S(0, ce), S(1, nt)], Xt);
var en = class {
  constructor(t, e) {
    this._renderCallback = t;
    this._coreBrowserService = e;
    this._refreshCallbacks = [];
  }
  dispose() {
    this._animationFrame && (this._coreBrowserService.window.cancelAnimationFrame(this._animationFrame), this._animationFrame = void 0);
  }
  addRefreshCallback(t) {
    return this._refreshCallbacks.push(t), this._animationFrame || (this._animationFrame = this._coreBrowserService.window.requestAnimationFrame(() => this._innerRefresh())), this._animationFrame;
  }
  refresh(t, e, i) {
    this._rowCount = i, t = t !== void 0 ? t : 0, e = e !== void 0 ? e : this._rowCount - 1, this._rowStart = this._rowStart !== void 0 ? Math.min(this._rowStart, t) : t, this._rowEnd = this._rowEnd !== void 0 ? Math.max(this._rowEnd, e) : e, !this._animationFrame && (this._animationFrame = this._coreBrowserService.window.requestAnimationFrame(() => this._innerRefresh()));
  }
  _innerRefresh() {
    if (this._animationFrame = void 0, this._rowStart === void 0 || this._rowEnd === void 0 || this._rowCount === void 0) {
      this._runRefreshCallbacks();
      return;
    }
    let t = Math.max(this._rowStart, 0), e = Math.min(this._rowEnd, this._rowCount - 1);
    this._rowStart = void 0, this._rowEnd = void 0, this._renderCallback(t, e), this._runRefreshCallbacks();
  }
  _runRefreshCallbacks() {
    for (let t of this._refreshCallbacks) t(0);
    this._refreshCallbacks = [];
  }
};
var tn = {};
Ll(tn, { getSafariVersion: () => Ha, isChromeOS: () => Ts, isFirefox: () => Ss, isIpad: () => Wa, isIphone: () => Ua, isLegacyEdge: () => Fa, isLinux: () => Bi, isMac: () => Zt, isNode: () => Mi, isSafari: () => Zo, isWindows: () => Es });
var Mi = typeof process < "u" && "title" in process;
var Pi = Mi ? "node" : navigator.userAgent;
var Oi = Mi ? "node" : navigator.platform;
var Ss = Pi.includes("Firefox");
var Fa = Pi.includes("Edge");
var Zo = /^((?!chrome|android).)*safari/i.test(Pi);
function Ha() {
  if (!Zo) return 0;
  let s15 = Pi.match(/Version\/(\d+)/);
  return s15 === null || s15.length < 2 ? 0 : parseInt(s15[1]);
}
var Zt = ["Macintosh", "MacIntel", "MacPPC", "Mac68K"].includes(Oi);
var Wa = Oi === "iPad";
var Ua = Oi === "iPhone";
var Es = ["Windows", "Win16", "Win32", "WinCE"].includes(Oi);
var Bi = Oi.indexOf("Linux") >= 0;
var Ts = /\bCrOS\b/.test(Pi);
var rn = class {
  constructor() {
    this._tasks = [];
    this._i = 0;
  }
  enqueue(t) {
    this._tasks.push(t), this._start();
  }
  flush() {
    for (; this._i < this._tasks.length; ) this._tasks[this._i]() || this._i++;
    this.clear();
  }
  clear() {
    this._idleCallback && (this._cancelCallback(this._idleCallback), this._idleCallback = void 0), this._i = 0, this._tasks.length = 0;
  }
  _start() {
    this._idleCallback || (this._idleCallback = this._requestCallback(this._process.bind(this)));
  }
  _process(t) {
    this._idleCallback = void 0;
    let e = 0, i = 0, r = t.timeRemaining(), n = 0;
    for (; this._i < this._tasks.length; ) {
      if (e = performance.now(), this._tasks[this._i]() || this._i++, e = Math.max(1, performance.now() - e), i = Math.max(e, i), n = t.timeRemaining(), i * 1.5 > n) {
        r - e < -20 && console.warn(`task queue exceeded allotted deadline by ${Math.abs(Math.round(r - e))}ms`), this._start();
        return;
      }
      r = n;
    }
    this.clear();
  }
};
var Is = class extends rn {
  _requestCallback(t) {
    return setTimeout(() => t(this._createDeadline(16)));
  }
  _cancelCallback(t) {
    clearTimeout(t);
  }
  _createDeadline(t) {
    let e = performance.now() + t;
    return { timeRemaining: () => Math.max(0, e - performance.now()) };
  }
};
var ys = class extends rn {
  _requestCallback(t) {
    return requestIdleCallback(t);
  }
  _cancelCallback(t) {
    cancelIdleCallback(t);
  }
};
var Jt = !Mi && "requestIdleCallback" in window ? ys : Is;
var nn = class {
  constructor() {
    this._queue = new Jt();
  }
  set(t) {
    this._queue.clear(), this._queue.enqueue(t);
  }
  flush() {
    this._queue.flush();
  }
};
var Qt = class extends D {
  constructor(e, i, r, n, o2, l, a, u, h3) {
    super();
    this._rowCount = e;
    this._optionsService = r;
    this._charSizeService = n;
    this._coreService = o2;
    this._coreBrowserService = u;
    this._renderer = this._register(new ye());
    this._pausedResizeTask = new nn();
    this._observerDisposable = this._register(new ye());
    this._isPaused = false;
    this._needsFullRefresh = false;
    this._isNextRenderRedrawOnly = true;
    this._needsSelectionRefresh = false;
    this._canvasWidth = 0;
    this._canvasHeight = 0;
    this._selectionState = { start: void 0, end: void 0, columnSelectMode: false };
    this._onDimensionsChange = this._register(new v());
    this.onDimensionsChange = this._onDimensionsChange.event;
    this._onRenderedViewportChange = this._register(new v());
    this.onRenderedViewportChange = this._onRenderedViewportChange.event;
    this._onRender = this._register(new v());
    this.onRender = this._onRender.event;
    this._onRefreshRequest = this._register(new v());
    this.onRefreshRequest = this._onRefreshRequest.event;
    this._renderDebouncer = new en((c, d) => this._renderRows(c, d), this._coreBrowserService), this._register(this._renderDebouncer), this._syncOutputHandler = new xs(this._coreBrowserService, this._coreService, () => this._fullRefresh()), this._register(C(() => this._syncOutputHandler.dispose())), this._register(this._coreBrowserService.onDprChange(() => this.handleDevicePixelRatioChange())), this._register(a.onResize(() => this._fullRefresh())), this._register(a.buffers.onBufferActivate(() => this._renderer.value?.clear())), this._register(this._optionsService.onOptionChange(() => this._handleOptionsChanged())), this._register(this._charSizeService.onCharSizeChange(() => this.handleCharSizeChanged())), this._register(l.onDecorationRegistered(() => this._fullRefresh())), this._register(l.onDecorationRemoved(() => this._fullRefresh())), this._register(this._optionsService.onMultipleOptionChange(["customGlyphs", "drawBoldTextInBrightColors", "letterSpacing", "lineHeight", "fontFamily", "fontSize", "fontWeight", "fontWeightBold", "minimumContrastRatio", "rescaleOverlappingGlyphs"], () => {
      this.clear(), this.handleResize(a.cols, a.rows), this._fullRefresh();
    })), this._register(this._optionsService.onMultipleOptionChange(["cursorBlink", "cursorStyle"], () => this.refreshRows(a.buffer.y, a.buffer.y, true))), this._register(h3.onChangeColors(() => this._fullRefresh())), this._registerIntersectionObserver(this._coreBrowserService.window, i), this._register(this._coreBrowserService.onWindowChange((c) => this._registerIntersectionObserver(c, i)));
  }
  get dimensions() {
    return this._renderer.value.dimensions;
  }
  _registerIntersectionObserver(e, i) {
    if ("IntersectionObserver" in e) {
      let r = new e.IntersectionObserver((n) => this._handleIntersectionChange(n[n.length - 1]), { threshold: 0 });
      r.observe(i), this._observerDisposable.value = C(() => r.disconnect());
    }
  }
  _handleIntersectionChange(e) {
    this._isPaused = e.isIntersecting === void 0 ? e.intersectionRatio === 0 : !e.isIntersecting, !this._isPaused && !this._charSizeService.hasValidSize && this._charSizeService.measure(), !this._isPaused && this._needsFullRefresh && (this._pausedResizeTask.flush(), this.refreshRows(0, this._rowCount - 1), this._needsFullRefresh = false);
  }
  refreshRows(e, i, r = false) {
    if (this._isPaused) {
      this._needsFullRefresh = true;
      return;
    }
    if (this._coreService.decPrivateModes.synchronizedOutput) {
      this._syncOutputHandler.bufferRows(e, i);
      return;
    }
    let n = this._syncOutputHandler.flush();
    n && (e = Math.min(e, n.start), i = Math.max(i, n.end)), r || (this._isNextRenderRedrawOnly = false), this._renderDebouncer.refresh(e, i, this._rowCount);
  }
  _renderRows(e, i) {
    if (this._renderer.value) {
      if (this._coreService.decPrivateModes.synchronizedOutput) {
        this._syncOutputHandler.bufferRows(e, i);
        return;
      }
      e = Math.min(e, this._rowCount - 1), i = Math.min(i, this._rowCount - 1), this._renderer.value.renderRows(e, i), this._needsSelectionRefresh && (this._renderer.value.handleSelectionChanged(this._selectionState.start, this._selectionState.end, this._selectionState.columnSelectMode), this._needsSelectionRefresh = false), this._isNextRenderRedrawOnly || this._onRenderedViewportChange.fire({ start: e, end: i }), this._onRender.fire({ start: e, end: i }), this._isNextRenderRedrawOnly = true;
    }
  }
  resize(e, i) {
    this._rowCount = i, this._fireOnCanvasResize();
  }
  _handleOptionsChanged() {
    this._renderer.value && (this.refreshRows(0, this._rowCount - 1), this._fireOnCanvasResize());
  }
  _fireOnCanvasResize() {
    this._renderer.value && (this._renderer.value.dimensions.css.canvas.width === this._canvasWidth && this._renderer.value.dimensions.css.canvas.height === this._canvasHeight || this._onDimensionsChange.fire(this._renderer.value.dimensions));
  }
  hasRenderer() {
    return !!this._renderer.value;
  }
  setRenderer(e) {
    this._renderer.value = e, this._renderer.value && (this._renderer.value.onRequestRedraw((i) => this.refreshRows(i.start, i.end, true)), this._needsSelectionRefresh = true, this._fullRefresh());
  }
  addRefreshCallback(e) {
    return this._renderDebouncer.addRefreshCallback(e);
  }
  _fullRefresh() {
    this._isPaused ? this._needsFullRefresh = true : this.refreshRows(0, this._rowCount - 1);
  }
  clearTextureAtlas() {
    this._renderer.value && (this._renderer.value.clearTextureAtlas?.(), this._fullRefresh());
  }
  handleDevicePixelRatioChange() {
    this._charSizeService.measure(), this._renderer.value && (this._renderer.value.handleDevicePixelRatioChange(), this.refreshRows(0, this._rowCount - 1));
  }
  handleResize(e, i) {
    this._renderer.value && (this._isPaused ? this._pausedResizeTask.set(() => this._renderer.value?.handleResize(e, i)) : this._renderer.value.handleResize(e, i), this._fullRefresh());
  }
  handleCharSizeChanged() {
    this._renderer.value?.handleCharSizeChanged();
  }
  handleBlur() {
    this._renderer.value?.handleBlur();
  }
  handleFocus() {
    this._renderer.value?.handleFocus();
  }
  handleSelectionChanged(e, i, r) {
    this._selectionState.start = e, this._selectionState.end = i, this._selectionState.columnSelectMode = r, this._renderer.value?.handleSelectionChanged(e, i, r);
  }
  handleCursorMove() {
    this._renderer.value?.handleCursorMove();
  }
  clear() {
    this._renderer.value?.clear();
  }
};
Qt = M([S(2, H), S(3, nt), S(4, ge), S(5, Be), S(6, F), S(7, ae), S(8, Re)], Qt);
var xs = class {
  constructor(t, e, i) {
    this._coreBrowserService = t;
    this._coreService = e;
    this._onTimeout = i;
    this._start = 0;
    this._end = 0;
    this._isBuffering = false;
  }
  bufferRows(t, e) {
    this._isBuffering ? (this._start = Math.min(this._start, t), this._end = Math.max(this._end, e)) : (this._start = t, this._end = e, this._isBuffering = true), this._timeout === void 0 && (this._timeout = this._coreBrowserService.window.setTimeout(() => {
      this._timeout = void 0, this._coreService.decPrivateModes.synchronizedOutput = false, this._onTimeout();
    }, 1e3));
  }
  flush() {
    if (this._timeout !== void 0 && (this._coreBrowserService.window.clearTimeout(this._timeout), this._timeout = void 0), !this._isBuffering) return;
    let t = { start: this._start, end: this._end };
    return this._isBuffering = false, t;
  }
  dispose() {
    this._timeout !== void 0 && (this._coreBrowserService.window.clearTimeout(this._timeout), this._timeout = void 0);
  }
};
function Jo(s15, t, e, i) {
  let r = e.buffer.x, n = e.buffer.y;
  if (!e.buffer.hasScrollback) return Ga(r, n, s15, t, e, i) + sn(n, t, e, i) + $a(r, n, s15, t, e, i);
  let o2;
  if (n === t) return o2 = r > s15 ? "D" : "C", Fi(Math.abs(r - s15), Ni(o2, i));
  o2 = n > t ? "D" : "C";
  let l = Math.abs(n - t), a = za(n > t ? s15 : r, e) + (l - 1) * e.cols + 1 + Ka(n > t ? r : s15, e);
  return Fi(a, Ni(o2, i));
}
function Ka(s15, t) {
  return s15 - 1;
}
function za(s15, t) {
  return t.cols - s15;
}
function Ga(s15, t, e, i, r, n) {
  return sn(t, i, r, n).length === 0 ? "" : Fi(el(s15, t, s15, t - gt(t, r), false, r).length, Ni("D", n));
}
function sn(s15, t, e, i) {
  let r = s15 - gt(s15, e), n = t - gt(t, e), o2 = Math.abs(r - n) - Va(s15, t, e);
  return Fi(o2, Ni(Qo(s15, t), i));
}
function $a(s15, t, e, i, r, n) {
  let o2;
  sn(t, i, r, n).length > 0 ? o2 = i - gt(i, r) : o2 = t;
  let l = i, a = qa(s15, t, e, i, r, n);
  return Fi(el(s15, o2, e, l, a === "C", r).length, Ni(a, n));
}
function Va(s15, t, e) {
  let i = 0, r = s15 - gt(s15, e), n = t - gt(t, e);
  for (let o2 = 0; o2 < Math.abs(r - n); o2++) {
    let l = Qo(s15, t) === "A" ? -1 : 1;
    e.buffer.lines.get(r + l * o2)?.isWrapped && i++;
  }
  return i;
}
function gt(s15, t) {
  let e = 0, i = t.buffer.lines.get(s15), r = i?.isWrapped;
  for (; r && s15 >= 0 && s15 < t.rows; ) e++, i = t.buffer.lines.get(--s15), r = i?.isWrapped;
  return e;
}
function qa(s15, t, e, i, r, n) {
  let o2;
  return sn(e, i, r, n).length > 0 ? o2 = i - gt(i, r) : o2 = t, s15 < e && o2 <= i || s15 >= e && o2 < i ? "C" : "D";
}
function Qo(s15, t) {
  return s15 > t ? "A" : "B";
}
function el(s15, t, e, i, r, n) {
  let o2 = s15, l = t, a = "";
  for (; (o2 !== e || l !== i) && l >= 0 && l < n.buffer.lines.length; ) o2 += r ? 1 : -1, r && o2 > n.cols - 1 ? (a += n.buffer.translateBufferLineToString(l, false, s15, o2), o2 = 0, s15 = 0, l++) : !r && o2 < 0 && (a += n.buffer.translateBufferLineToString(l, false, 0, s15 + 1), o2 = n.cols - 1, s15 = o2, l--);
  return a + n.buffer.translateBufferLineToString(l, false, s15, o2);
}
function Ni(s15, t) {
  let e = t ? "O" : "[";
  return b.ESC + e + s15;
}
function Fi(s15, t) {
  s15 = Math.floor(s15);
  let e = "";
  for (let i = 0; i < s15; i++) e += t;
  return e;
}
var on = class {
  constructor(t) {
    this._bufferService = t;
    this.isSelectAllActive = false;
    this.selectionStartLength = 0;
  }
  clearSelection() {
    this.selectionStart = void 0, this.selectionEnd = void 0, this.isSelectAllActive = false, this.selectionStartLength = 0;
  }
  get finalSelectionStart() {
    return this.isSelectAllActive ? [0, 0] : !this.selectionEnd || !this.selectionStart ? this.selectionStart : this.areSelectionValuesReversed() ? this.selectionEnd : this.selectionStart;
  }
  get finalSelectionEnd() {
    if (this.isSelectAllActive) return [this._bufferService.cols, this._bufferService.buffer.ybase + this._bufferService.rows - 1];
    if (this.selectionStart) {
      if (!this.selectionEnd || this.areSelectionValuesReversed()) {
        let t = this.selectionStart[0] + this.selectionStartLength;
        return t > this._bufferService.cols ? t % this._bufferService.cols === 0 ? [this._bufferService.cols, this.selectionStart[1] + Math.floor(t / this._bufferService.cols) - 1] : [t % this._bufferService.cols, this.selectionStart[1] + Math.floor(t / this._bufferService.cols)] : [t, this.selectionStart[1]];
      }
      if (this.selectionStartLength && this.selectionEnd[1] === this.selectionStart[1]) {
        let t = this.selectionStart[0] + this.selectionStartLength;
        return t > this._bufferService.cols ? [t % this._bufferService.cols, this.selectionStart[1] + Math.floor(t / this._bufferService.cols)] : [Math.max(t, this.selectionEnd[0]), this.selectionEnd[1]];
      }
      return this.selectionEnd;
    }
  }
  areSelectionValuesReversed() {
    let t = this.selectionStart, e = this.selectionEnd;
    return !t || !e ? false : t[1] > e[1] || t[1] === e[1] && t[0] > e[0];
  }
  handleTrim(t) {
    return this.selectionStart && (this.selectionStart[1] -= t), this.selectionEnd && (this.selectionEnd[1] -= t), this.selectionEnd && this.selectionEnd[1] < 0 ? (this.clearSelection(), true) : (this.selectionStart && this.selectionStart[1] < 0 && (this.selectionStart[1] = 0), false);
  }
};
function ws(s15, t) {
  if (s15.start.y > s15.end.y) throw new Error(`Buffer range end (${s15.end.x}, ${s15.end.y}) cannot be before start (${s15.start.x}, ${s15.start.y})`);
  return t * (s15.end.y - s15.start.y) + (s15.end.x - s15.start.x + 1);
}
var Ds = 50;
var Ya = 15;
var ja = 50;
var Xa = 500;
var Za = "\xA0";
var Ja = new RegExp(Za, "g");
var ei = class extends D {
  constructor(e, i, r, n, o2, l, a, u, h3) {
    super();
    this._element = e;
    this._screenElement = i;
    this._linkifier = r;
    this._bufferService = n;
    this._coreService = o2;
    this._mouseService = l;
    this._optionsService = a;
    this._renderService = u;
    this._coreBrowserService = h3;
    this._dragScrollAmount = 0;
    this._enabled = true;
    this._workCell = new q();
    this._mouseDownTimeStamp = 0;
    this._oldHasSelection = false;
    this._oldSelectionStart = void 0;
    this._oldSelectionEnd = void 0;
    this._onLinuxMouseSelection = this._register(new v());
    this.onLinuxMouseSelection = this._onLinuxMouseSelection.event;
    this._onRedrawRequest = this._register(new v());
    this.onRequestRedraw = this._onRedrawRequest.event;
    this._onSelectionChange = this._register(new v());
    this.onSelectionChange = this._onSelectionChange.event;
    this._onRequestScrollLines = this._register(new v());
    this.onRequestScrollLines = this._onRequestScrollLines.event;
    this._mouseMoveListener = (c) => this._handleMouseMove(c), this._mouseUpListener = (c) => this._handleMouseUp(c), this._coreService.onUserInput(() => {
      this.hasSelection && this.clearSelection();
    }), this._trimListener = this._bufferService.buffer.lines.onTrim((c) => this._handleTrim(c)), this._register(this._bufferService.buffers.onBufferActivate((c) => this._handleBufferActivate(c))), this.enable(), this._model = new on(this._bufferService), this._activeSelectionMode = 0, this._register(C(() => {
      this._removeMouseDownListeners();
    })), this._register(this._bufferService.onResize((c) => {
      c.rowsChanged && this.clearSelection();
    }));
  }
  reset() {
    this.clearSelection();
  }
  disable() {
    this.clearSelection(), this._enabled = false;
  }
  enable() {
    this._enabled = true;
  }
  get selectionStart() {
    return this._model.finalSelectionStart;
  }
  get selectionEnd() {
    return this._model.finalSelectionEnd;
  }
  get hasSelection() {
    let e = this._model.finalSelectionStart, i = this._model.finalSelectionEnd;
    return !e || !i ? false : e[0] !== i[0] || e[1] !== i[1];
  }
  get selectionText() {
    let e = this._model.finalSelectionStart, i = this._model.finalSelectionEnd;
    if (!e || !i) return "";
    let r = this._bufferService.buffer, n = [];
    if (this._activeSelectionMode === 3) {
      if (e[0] === i[0]) return "";
      let l = e[0] < i[0] ? e[0] : i[0], a = e[0] < i[0] ? i[0] : e[0];
      for (let u = e[1]; u <= i[1]; u++) {
        let h3 = r.translateBufferLineToString(u, true, l, a);
        n.push(h3);
      }
    } else {
      let l = e[1] === i[1] ? i[0] : void 0;
      n.push(r.translateBufferLineToString(e[1], true, e[0], l));
      for (let a = e[1] + 1; a <= i[1] - 1; a++) {
        let u = r.lines.get(a), h3 = r.translateBufferLineToString(a, true);
        u?.isWrapped ? n[n.length - 1] += h3 : n.push(h3);
      }
      if (e[1] !== i[1]) {
        let a = r.lines.get(i[1]), u = r.translateBufferLineToString(i[1], true, 0, i[0]);
        a && a.isWrapped ? n[n.length - 1] += u : n.push(u);
      }
    }
    return n.map((l) => l.replace(Ja, " ")).join(Es ? `\r
` : `
`);
  }
  clearSelection() {
    this._model.clearSelection(), this._removeMouseDownListeners(), this.refresh(), this._onSelectionChange.fire();
  }
  refresh(e) {
    this._refreshAnimationFrame || (this._refreshAnimationFrame = this._coreBrowserService.window.requestAnimationFrame(() => this._refresh())), Bi && e && this.selectionText.length && this._onLinuxMouseSelection.fire(this.selectionText);
  }
  _refresh() {
    this._refreshAnimationFrame = void 0, this._onRedrawRequest.fire({ start: this._model.finalSelectionStart, end: this._model.finalSelectionEnd, columnSelectMode: this._activeSelectionMode === 3 });
  }
  _isClickInSelection(e) {
    let i = this._getMouseBufferCoords(e), r = this._model.finalSelectionStart, n = this._model.finalSelectionEnd;
    return !r || !n || !i ? false : this._areCoordsInSelection(i, r, n);
  }
  isCellInSelection(e, i) {
    let r = this._model.finalSelectionStart, n = this._model.finalSelectionEnd;
    return !r || !n ? false : this._areCoordsInSelection([e, i], r, n);
  }
  _areCoordsInSelection(e, i, r) {
    return e[1] > i[1] && e[1] < r[1] || i[1] === r[1] && e[1] === i[1] && e[0] >= i[0] && e[0] < r[0] || i[1] < r[1] && e[1] === r[1] && e[0] < r[0] || i[1] < r[1] && e[1] === i[1] && e[0] >= i[0];
  }
  _selectWordAtCursor(e, i) {
    let r = this._linkifier.currentLink?.link?.range;
    if (r) return this._model.selectionStart = [r.start.x - 1, r.start.y - 1], this._model.selectionStartLength = ws(r, this._bufferService.cols), this._model.selectionEnd = void 0, true;
    let n = this._getMouseBufferCoords(e);
    return n ? (this._selectWordAt(n, i), this._model.selectionEnd = void 0, true) : false;
  }
  selectAll() {
    this._model.isSelectAllActive = true, this.refresh(), this._onSelectionChange.fire();
  }
  selectLines(e, i) {
    this._model.clearSelection(), e = Math.max(e, 0), i = Math.min(i, this._bufferService.buffer.lines.length - 1), this._model.selectionStart = [0, e], this._model.selectionEnd = [this._bufferService.cols, i], this.refresh(), this._onSelectionChange.fire();
  }
  _handleTrim(e) {
    this._model.handleTrim(e) && this.refresh();
  }
  _getMouseBufferCoords(e) {
    let i = this._mouseService.getCoords(e, this._screenElement, this._bufferService.cols, this._bufferService.rows, true);
    if (i) return i[0]--, i[1]--, i[1] += this._bufferService.buffer.ydisp, i;
  }
  _getMouseEventScrollAmount(e) {
    let i = Ci(this._coreBrowserService.window, e, this._screenElement)[1], r = this._renderService.dimensions.css.canvas.height;
    return i >= 0 && i <= r ? 0 : (i > r && (i -= r), i = Math.min(Math.max(i, -Ds), Ds), i /= Ds, i / Math.abs(i) + Math.round(i * (Ya - 1)));
  }
  shouldForceSelection(e) {
    return Zt ? e.altKey && this._optionsService.rawOptions.macOptionClickForcesSelection : e.shiftKey;
  }
  handleMouseDown(e) {
    if (this._mouseDownTimeStamp = e.timeStamp, !(e.button === 2 && this.hasSelection) && e.button === 0) {
      if (!this._enabled) {
        if (!this.shouldForceSelection(e)) return;
        e.stopPropagation();
      }
      e.preventDefault(), this._dragScrollAmount = 0, this._enabled && e.shiftKey ? this._handleIncrementalClick(e) : e.detail === 1 ? this._handleSingleClick(e) : e.detail === 2 ? this._handleDoubleClick(e) : e.detail === 3 && this._handleTripleClick(e), this._addMouseDownListeners(), this.refresh(true);
    }
  }
  _addMouseDownListeners() {
    this._screenElement.ownerDocument && (this._screenElement.ownerDocument.addEventListener("mousemove", this._mouseMoveListener), this._screenElement.ownerDocument.addEventListener("mouseup", this._mouseUpListener)), this._dragScrollIntervalTimer = this._coreBrowserService.window.setInterval(() => this._dragScroll(), ja);
  }
  _removeMouseDownListeners() {
    this._screenElement.ownerDocument && (this._screenElement.ownerDocument.removeEventListener("mousemove", this._mouseMoveListener), this._screenElement.ownerDocument.removeEventListener("mouseup", this._mouseUpListener)), this._coreBrowserService.window.clearInterval(this._dragScrollIntervalTimer), this._dragScrollIntervalTimer = void 0;
  }
  _handleIncrementalClick(e) {
    this._model.selectionStart && (this._model.selectionEnd = this._getMouseBufferCoords(e));
  }
  _handleSingleClick(e) {
    if (this._model.selectionStartLength = 0, this._model.isSelectAllActive = false, this._activeSelectionMode = this.shouldColumnSelect(e) ? 3 : 0, this._model.selectionStart = this._getMouseBufferCoords(e), !this._model.selectionStart) return;
    this._model.selectionEnd = void 0;
    let i = this._bufferService.buffer.lines.get(this._model.selectionStart[1]);
    i && i.length !== this._model.selectionStart[0] && i.hasWidth(this._model.selectionStart[0]) === 0 && this._model.selectionStart[0]++;
  }
  _handleDoubleClick(e) {
    this._selectWordAtCursor(e, true) && (this._activeSelectionMode = 1);
  }
  _handleTripleClick(e) {
    let i = this._getMouseBufferCoords(e);
    i && (this._activeSelectionMode = 2, this._selectLineAt(i[1]));
  }
  shouldColumnSelect(e) {
    return e.altKey && !(Zt && this._optionsService.rawOptions.macOptionClickForcesSelection);
  }
  _handleMouseMove(e) {
    if (e.stopImmediatePropagation(), !this._model.selectionStart) return;
    let i = this._model.selectionEnd ? [this._model.selectionEnd[0], this._model.selectionEnd[1]] : null;
    if (this._model.selectionEnd = this._getMouseBufferCoords(e), !this._model.selectionEnd) {
      this.refresh(true);
      return;
    }
    this._activeSelectionMode === 2 ? this._model.selectionEnd[1] < this._model.selectionStart[1] ? this._model.selectionEnd[0] = 0 : this._model.selectionEnd[0] = this._bufferService.cols : this._activeSelectionMode === 1 && this._selectToWordAt(this._model.selectionEnd), this._dragScrollAmount = this._getMouseEventScrollAmount(e), this._activeSelectionMode !== 3 && (this._dragScrollAmount > 0 ? this._model.selectionEnd[0] = this._bufferService.cols : this._dragScrollAmount < 0 && (this._model.selectionEnd[0] = 0));
    let r = this._bufferService.buffer;
    if (this._model.selectionEnd[1] < r.lines.length) {
      let n = r.lines.get(this._model.selectionEnd[1]);
      n && n.hasWidth(this._model.selectionEnd[0]) === 0 && this._model.selectionEnd[0] < this._bufferService.cols && this._model.selectionEnd[0]++;
    }
    (!i || i[0] !== this._model.selectionEnd[0] || i[1] !== this._model.selectionEnd[1]) && this.refresh(true);
  }
  _dragScroll() {
    if (!(!this._model.selectionEnd || !this._model.selectionStart) && this._dragScrollAmount) {
      this._onRequestScrollLines.fire({ amount: this._dragScrollAmount, suppressScrollEvent: false });
      let e = this._bufferService.buffer;
      this._dragScrollAmount > 0 ? (this._activeSelectionMode !== 3 && (this._model.selectionEnd[0] = this._bufferService.cols), this._model.selectionEnd[1] = Math.min(e.ydisp + this._bufferService.rows, e.lines.length - 1)) : (this._activeSelectionMode !== 3 && (this._model.selectionEnd[0] = 0), this._model.selectionEnd[1] = e.ydisp), this.refresh();
    }
  }
  _handleMouseUp(e) {
    let i = e.timeStamp - this._mouseDownTimeStamp;
    if (this._removeMouseDownListeners(), this.selectionText.length <= 1 && i < Xa && e.altKey && this._optionsService.rawOptions.altClickMovesCursor) {
      if (this._bufferService.buffer.ybase === this._bufferService.buffer.ydisp) {
        let r = this._mouseService.getCoords(e, this._element, this._bufferService.cols, this._bufferService.rows, false);
        if (r && r[0] !== void 0 && r[1] !== void 0) {
          let n = Jo(r[0] - 1, r[1] - 1, this._bufferService, this._coreService.decPrivateModes.applicationCursorKeys);
          this._coreService.triggerDataEvent(n, true);
        }
      }
    } else this._fireEventIfSelectionChanged();
  }
  _fireEventIfSelectionChanged() {
    let e = this._model.finalSelectionStart, i = this._model.finalSelectionEnd, r = !!e && !!i && (e[0] !== i[0] || e[1] !== i[1]);
    if (!r) {
      this._oldHasSelection && this._fireOnSelectionChange(e, i, r);
      return;
    }
    !e || !i || (!this._oldSelectionStart || !this._oldSelectionEnd || e[0] !== this._oldSelectionStart[0] || e[1] !== this._oldSelectionStart[1] || i[0] !== this._oldSelectionEnd[0] || i[1] !== this._oldSelectionEnd[1]) && this._fireOnSelectionChange(e, i, r);
  }
  _fireOnSelectionChange(e, i, r) {
    this._oldSelectionStart = e, this._oldSelectionEnd = i, this._oldHasSelection = r, this._onSelectionChange.fire();
  }
  _handleBufferActivate(e) {
    this.clearSelection(), this._trimListener.dispose(), this._trimListener = e.activeBuffer.lines.onTrim((i) => this._handleTrim(i));
  }
  _convertViewportColToCharacterIndex(e, i) {
    let r = i;
    for (let n = 0; i >= n; n++) {
      let o2 = e.loadCell(n, this._workCell).getChars().length;
      this._workCell.getWidth() === 0 ? r-- : o2 > 1 && i !== n && (r += o2 - 1);
    }
    return r;
  }
  setSelection(e, i, r) {
    this._model.clearSelection(), this._removeMouseDownListeners(), this._model.selectionStart = [e, i], this._model.selectionStartLength = r, this.refresh(), this._fireEventIfSelectionChanged();
  }
  rightClickSelect(e) {
    this._isClickInSelection(e) || (this._selectWordAtCursor(e, false) && this.refresh(true), this._fireEventIfSelectionChanged());
  }
  _getWordAt(e, i, r = true, n = true) {
    if (e[0] >= this._bufferService.cols) return;
    let o2 = this._bufferService.buffer, l = o2.lines.get(e[1]);
    if (!l) return;
    let a = o2.translateBufferLineToString(e[1], false), u = this._convertViewportColToCharacterIndex(l, e[0]), h3 = u, c = e[0] - u, d = 0, _2 = 0, p = 0, m = 0;
    if (a.charAt(u) === " ") {
      for (; u > 0 && a.charAt(u - 1) === " "; ) u--;
      for (; h3 < a.length && a.charAt(h3 + 1) === " "; ) h3++;
    } else {
      let R = e[0], O = e[0];
      l.getWidth(R) === 0 && (d++, R--), l.getWidth(O) === 2 && (_2++, O++);
      let I = l.getString(O).length;
      for (I > 1 && (m += I - 1, h3 += I - 1); R > 0 && u > 0 && !this._isCharWordSeparator(l.loadCell(R - 1, this._workCell)); ) {
        l.loadCell(R - 1, this._workCell);
        let k = this._workCell.getChars().length;
        this._workCell.getWidth() === 0 ? (d++, R--) : k > 1 && (p += k - 1, u -= k - 1), u--, R--;
      }
      for (; O < l.length && h3 + 1 < a.length && !this._isCharWordSeparator(l.loadCell(O + 1, this._workCell)); ) {
        l.loadCell(O + 1, this._workCell);
        let k = this._workCell.getChars().length;
        this._workCell.getWidth() === 2 ? (_2++, O++) : k > 1 && (m += k - 1, h3 += k - 1), h3++, O++;
      }
    }
    h3++;
    let f = u + c - d + p, A = Math.min(this._bufferService.cols, h3 - u + d + _2 - p - m);
    if (!(!i && a.slice(u, h3).trim() === "")) {
      if (r && f === 0 && l.getCodePoint(0) !== 32) {
        let R = o2.lines.get(e[1] - 1);
        if (R && l.isWrapped && R.getCodePoint(this._bufferService.cols - 1) !== 32) {
          let O = this._getWordAt([this._bufferService.cols - 1, e[1] - 1], false, true, false);
          if (O) {
            let I = this._bufferService.cols - O.start;
            f -= I, A += I;
          }
        }
      }
      if (n && f + A === this._bufferService.cols && l.getCodePoint(this._bufferService.cols - 1) !== 32) {
        let R = o2.lines.get(e[1] + 1);
        if (R?.isWrapped && R.getCodePoint(0) !== 32) {
          let O = this._getWordAt([0, e[1] + 1], false, false, true);
          O && (A += O.length);
        }
      }
      return { start: f, length: A };
    }
  }
  _selectWordAt(e, i) {
    let r = this._getWordAt(e, i);
    if (r) {
      for (; r.start < 0; ) r.start += this._bufferService.cols, e[1]--;
      this._model.selectionStart = [r.start, e[1]], this._model.selectionStartLength = r.length;
    }
  }
  _selectToWordAt(e) {
    let i = this._getWordAt(e, true);
    if (i) {
      let r = e[1];
      for (; i.start < 0; ) i.start += this._bufferService.cols, r--;
      if (!this._model.areSelectionValuesReversed()) for (; i.start + i.length > this._bufferService.cols; ) i.length -= this._bufferService.cols, r++;
      this._model.selectionEnd = [this._model.areSelectionValuesReversed() ? i.start : i.start + i.length, r];
    }
  }
  _isCharWordSeparator(e) {
    return e.getWidth() === 0 ? false : this._optionsService.rawOptions.wordSeparator.indexOf(e.getChars()) >= 0;
  }
  _selectLineAt(e) {
    let i = this._bufferService.buffer.getWrappedRangeForLine(e), r = { start: { x: 0, y: i.first }, end: { x: this._bufferService.cols - 1, y: i.last } };
    this._model.selectionStart = [0, i.first], this._model.selectionEnd = void 0, this._model.selectionStartLength = ws(r, this._bufferService.cols);
  }
};
ei = M([S(3, F), S(4, ge), S(5, Dt), S(6, H), S(7, ce), S(8, ae)], ei);
var Hi = class {
  constructor() {
    this._data = {};
  }
  set(t, e, i) {
    this._data[t] || (this._data[t] = {}), this._data[t][e] = i;
  }
  get(t, e) {
    return this._data[t] ? this._data[t][e] : void 0;
  }
  clear() {
    this._data = {};
  }
};
var Wi = class {
  constructor() {
    this._color = new Hi();
    this._css = new Hi();
  }
  setCss(t, e, i) {
    this._css.set(t, e, i);
  }
  getCss(t, e) {
    return this._css.get(t, e);
  }
  setColor(t, e, i) {
    this._color.set(t, e, i);
  }
  getColor(t, e) {
    return this._color.get(t, e);
  }
  clear() {
    this._color.clear(), this._css.clear();
  }
};
var re = Object.freeze((() => {
  let s15 = [z.toColor("#2e3436"), z.toColor("#cc0000"), z.toColor("#4e9a06"), z.toColor("#c4a000"), z.toColor("#3465a4"), z.toColor("#75507b"), z.toColor("#06989a"), z.toColor("#d3d7cf"), z.toColor("#555753"), z.toColor("#ef2929"), z.toColor("#8ae234"), z.toColor("#fce94f"), z.toColor("#729fcf"), z.toColor("#ad7fa8"), z.toColor("#34e2e2"), z.toColor("#eeeeec")], t = [0, 95, 135, 175, 215, 255];
  for (let e = 0; e < 216; e++) {
    let i = t[e / 36 % 6 | 0], r = t[e / 6 % 6 | 0], n = t[e % 6];
    s15.push({ css: j.toCss(i, r, n), rgba: j.toRgba(i, r, n) });
  }
  for (let e = 0; e < 24; e++) {
    let i = 8 + e * 10;
    s15.push({ css: j.toCss(i, i, i), rgba: j.toRgba(i, i, i) });
  }
  return s15;
})());
var St = z.toColor("#ffffff");
var Ki = z.toColor("#000000");
var tl = z.toColor("#ffffff");
var il = Ki;
var Ui = { css: "rgba(255, 255, 255, 0.3)", rgba: 4294967117 };
var Qa = St;
var ti = class extends D {
  constructor(e) {
    super();
    this._optionsService = e;
    this._contrastCache = new Wi();
    this._halfContrastCache = new Wi();
    this._onChangeColors = this._register(new v());
    this.onChangeColors = this._onChangeColors.event;
    this._colors = { foreground: St, background: Ki, cursor: tl, cursorAccent: il, selectionForeground: void 0, selectionBackgroundTransparent: Ui, selectionBackgroundOpaque: U.blend(Ki, Ui), selectionInactiveBackgroundTransparent: Ui, selectionInactiveBackgroundOpaque: U.blend(Ki, Ui), scrollbarSliderBackground: U.opacity(St, 0.2), scrollbarSliderHoverBackground: U.opacity(St, 0.4), scrollbarSliderActiveBackground: U.opacity(St, 0.5), overviewRulerBorder: St, ansi: re.slice(), contrastCache: this._contrastCache, halfContrastCache: this._halfContrastCache }, this._updateRestoreColors(), this._setTheme(this._optionsService.rawOptions.theme), this._register(this._optionsService.onSpecificOptionChange("minimumContrastRatio", () => this._contrastCache.clear())), this._register(this._optionsService.onSpecificOptionChange("theme", () => this._setTheme(this._optionsService.rawOptions.theme)));
  }
  get colors() {
    return this._colors;
  }
  _setTheme(e = {}) {
    let i = this._colors;
    if (i.foreground = K(e.foreground, St), i.background = K(e.background, Ki), i.cursor = U.blend(i.background, K(e.cursor, tl)), i.cursorAccent = U.blend(i.background, K(e.cursorAccent, il)), i.selectionBackgroundTransparent = K(e.selectionBackground, Ui), i.selectionBackgroundOpaque = U.blend(i.background, i.selectionBackgroundTransparent), i.selectionInactiveBackgroundTransparent = K(e.selectionInactiveBackground, i.selectionBackgroundTransparent), i.selectionInactiveBackgroundOpaque = U.blend(i.background, i.selectionInactiveBackgroundTransparent), i.selectionForeground = e.selectionForeground ? K(e.selectionForeground, ps) : void 0, i.selectionForeground === ps && (i.selectionForeground = void 0), U.isOpaque(i.selectionBackgroundTransparent) && (i.selectionBackgroundTransparent = U.opacity(i.selectionBackgroundTransparent, 0.3)), U.isOpaque(i.selectionInactiveBackgroundTransparent) && (i.selectionInactiveBackgroundTransparent = U.opacity(i.selectionInactiveBackgroundTransparent, 0.3)), i.scrollbarSliderBackground = K(e.scrollbarSliderBackground, U.opacity(i.foreground, 0.2)), i.scrollbarSliderHoverBackground = K(e.scrollbarSliderHoverBackground, U.opacity(i.foreground, 0.4)), i.scrollbarSliderActiveBackground = K(e.scrollbarSliderActiveBackground, U.opacity(i.foreground, 0.5)), i.overviewRulerBorder = K(e.overviewRulerBorder, Qa), i.ansi = re.slice(), i.ansi[0] = K(e.black, re[0]), i.ansi[1] = K(e.red, re[1]), i.ansi[2] = K(e.green, re[2]), i.ansi[3] = K(e.yellow, re[3]), i.ansi[4] = K(e.blue, re[4]), i.ansi[5] = K(e.magenta, re[5]), i.ansi[6] = K(e.cyan, re[6]), i.ansi[7] = K(e.white, re[7]), i.ansi[8] = K(e.brightBlack, re[8]), i.ansi[9] = K(e.brightRed, re[9]), i.ansi[10] = K(e.brightGreen, re[10]), i.ansi[11] = K(e.brightYellow, re[11]), i.ansi[12] = K(e.brightBlue, re[12]), i.ansi[13] = K(e.brightMagenta, re[13]), i.ansi[14] = K(e.brightCyan, re[14]), i.ansi[15] = K(e.brightWhite, re[15]), e.extendedAnsi) {
      let r = Math.min(i.ansi.length - 16, e.extendedAnsi.length);
      for (let n = 0; n < r; n++) i.ansi[n + 16] = K(e.extendedAnsi[n], re[n + 16]);
    }
    this._contrastCache.clear(), this._halfContrastCache.clear(), this._updateRestoreColors(), this._onChangeColors.fire(this.colors);
  }
  restoreColor(e) {
    this._restoreColor(e), this._onChangeColors.fire(this.colors);
  }
  _restoreColor(e) {
    if (e === void 0) {
      for (let i = 0; i < this._restoreColors.ansi.length; ++i) this._colors.ansi[i] = this._restoreColors.ansi[i];
      return;
    }
    switch (e) {
      case 256:
        this._colors.foreground = this._restoreColors.foreground;
        break;
      case 257:
        this._colors.background = this._restoreColors.background;
        break;
      case 258:
        this._colors.cursor = this._restoreColors.cursor;
        break;
      default:
        this._colors.ansi[e] = this._restoreColors.ansi[e];
    }
  }
  modifyColors(e) {
    e(this._colors), this._onChangeColors.fire(this.colors);
  }
  _updateRestoreColors() {
    this._restoreColors = { foreground: this._colors.foreground, background: this._colors.background, cursor: this._colors.cursor, ansi: this._colors.ansi.slice() };
  }
};
ti = M([S(0, H)], ti);
function K(s15, t) {
  if (s15 !== void 0) try {
    return z.toColor(s15);
  } catch {
  }
  return t;
}
var Rs = class {
  constructor(...t) {
    this._entries = /* @__PURE__ */ new Map();
    for (let [e, i] of t) this.set(e, i);
  }
  set(t, e) {
    let i = this._entries.get(t);
    return this._entries.set(t, e), i;
  }
  forEach(t) {
    for (let [e, i] of this._entries.entries()) t(e, i);
  }
  has(t) {
    return this._entries.has(t);
  }
  get(t) {
    return this._entries.get(t);
  }
};
var ln = class {
  constructor() {
    this._services = new Rs();
    this._services.set(xt, this);
  }
  setService(t, e) {
    this._services.set(t, e);
  }
  getService(t) {
    return this._services.get(t);
  }
  createInstance(t, ...e) {
    let i = Xs(t).sort((o2, l) => o2.index - l.index), r = [];
    for (let o2 of i) {
      let l = this._services.get(o2.id);
      if (!l) throw new Error(`[createInstance] ${t.name} depends on UNKNOWN service ${o2.id._id}.`);
      r.push(l);
    }
    let n = i.length > 0 ? i[0].index : e.length;
    if (e.length !== n) throw new Error(`[createInstance] First service dependency of ${t.name} at position ${n + 1} conflicts with ${e.length} static arguments`);
    return new t(...e, ...r);
  }
};
var ec = { trace: 0, debug: 1, info: 2, warn: 3, error: 4, off: 5 };
var tc = "xterm.js: ";
var ii = class extends D {
  constructor(e) {
    super();
    this._optionsService = e;
    this._logLevel = 5;
    this._updateLogLevel(), this._register(this._optionsService.onSpecificOptionChange("logLevel", () => this._updateLogLevel())), ic = this;
  }
  get logLevel() {
    return this._logLevel;
  }
  _updateLogLevel() {
    this._logLevel = ec[this._optionsService.rawOptions.logLevel];
  }
  _evalLazyOptionalParams(e) {
    for (let i = 0; i < e.length; i++) typeof e[i] == "function" && (e[i] = e[i]());
  }
  _log(e, i, r) {
    this._evalLazyOptionalParams(r), e.call(console, (this._optionsService.options.logger ? "" : tc) + i, ...r);
  }
  trace(e, ...i) {
    this._logLevel <= 0 && this._log(this._optionsService.options.logger?.trace.bind(this._optionsService.options.logger) ?? console.log, e, i);
  }
  debug(e, ...i) {
    this._logLevel <= 1 && this._log(this._optionsService.options.logger?.debug.bind(this._optionsService.options.logger) ?? console.log, e, i);
  }
  info(e, ...i) {
    this._logLevel <= 2 && this._log(this._optionsService.options.logger?.info.bind(this._optionsService.options.logger) ?? console.info, e, i);
  }
  warn(e, ...i) {
    this._logLevel <= 3 && this._log(this._optionsService.options.logger?.warn.bind(this._optionsService.options.logger) ?? console.warn, e, i);
  }
  error(e, ...i) {
    this._logLevel <= 4 && this._log(this._optionsService.options.logger?.error.bind(this._optionsService.options.logger) ?? console.error, e, i);
  }
};
ii = M([S(0, H)], ii);
var ic;
var zi = class extends D {
  constructor(e) {
    super();
    this._maxLength = e;
    this.onDeleteEmitter = this._register(new v());
    this.onDelete = this.onDeleteEmitter.event;
    this.onInsertEmitter = this._register(new v());
    this.onInsert = this.onInsertEmitter.event;
    this.onTrimEmitter = this._register(new v());
    this.onTrim = this.onTrimEmitter.event;
    this._array = new Array(this._maxLength), this._startIndex = 0, this._length = 0;
  }
  get maxLength() {
    return this._maxLength;
  }
  set maxLength(e) {
    if (this._maxLength === e) return;
    let i = new Array(e);
    for (let r = 0; r < Math.min(e, this.length); r++) i[r] = this._array[this._getCyclicIndex(r)];
    this._array = i, this._maxLength = e, this._startIndex = 0;
  }
  get length() {
    return this._length;
  }
  set length(e) {
    if (e > this._length) for (let i = this._length; i < e; i++) this._array[i] = void 0;
    this._length = e;
  }
  get(e) {
    return this._array[this._getCyclicIndex(e)];
  }
  set(e, i) {
    this._array[this._getCyclicIndex(e)] = i;
  }
  push(e) {
    this._array[this._getCyclicIndex(this._length)] = e, this._length === this._maxLength ? (this._startIndex = ++this._startIndex % this._maxLength, this.onTrimEmitter.fire(1)) : this._length++;
  }
  recycle() {
    if (this._length !== this._maxLength) throw new Error("Can only recycle when the buffer is full");
    return this._startIndex = ++this._startIndex % this._maxLength, this.onTrimEmitter.fire(1), this._array[this._getCyclicIndex(this._length - 1)];
  }
  get isFull() {
    return this._length === this._maxLength;
  }
  pop() {
    return this._array[this._getCyclicIndex(this._length-- - 1)];
  }
  splice(e, i, ...r) {
    if (i) {
      for (let n = e; n < this._length - i; n++) this._array[this._getCyclicIndex(n)] = this._array[this._getCyclicIndex(n + i)];
      this._length -= i, this.onDeleteEmitter.fire({ index: e, amount: i });
    }
    for (let n = this._length - 1; n >= e; n--) this._array[this._getCyclicIndex(n + r.length)] = this._array[this._getCyclicIndex(n)];
    for (let n = 0; n < r.length; n++) this._array[this._getCyclicIndex(e + n)] = r[n];
    if (r.length && this.onInsertEmitter.fire({ index: e, amount: r.length }), this._length + r.length > this._maxLength) {
      let n = this._length + r.length - this._maxLength;
      this._startIndex += n, this._length = this._maxLength, this.onTrimEmitter.fire(n);
    } else this._length += r.length;
  }
  trimStart(e) {
    e > this._length && (e = this._length), this._startIndex += e, this._length -= e, this.onTrimEmitter.fire(e);
  }
  shiftElements(e, i, r) {
    if (!(i <= 0)) {
      if (e < 0 || e >= this._length) throw new Error("start argument out of range");
      if (e + r < 0) throw new Error("Cannot shift elements in list beyond index 0");
      if (r > 0) {
        for (let o2 = i - 1; o2 >= 0; o2--) this.set(e + o2 + r, this.get(e + o2));
        let n = e + i + r - this._length;
        if (n > 0) for (this._length += n; this._length > this._maxLength; ) this._length--, this._startIndex++, this.onTrimEmitter.fire(1);
      } else for (let n = 0; n < i; n++) this.set(e + n + r, this.get(e + n));
    }
  }
  _getCyclicIndex(e) {
    return (this._startIndex + e) % this._maxLength;
  }
};
var B = 3;
var X = Object.freeze(new De());
var an = 0;
var Ls = 2;
var Ze = class s12 {
  constructor(t, e, i = false) {
    this.isWrapped = i;
    this._combined = {};
    this._extendedAttrs = {};
    this._data = new Uint32Array(t * B);
    let r = e || q.fromCharData([0, ir, 1, 0]);
    for (let n = 0; n < t; ++n) this.setCell(n, r);
    this.length = t;
  }
  get(t) {
    let e = this._data[t * B + 0], i = e & 2097151;
    return [this._data[t * B + 1], e & 2097152 ? this._combined[t] : i ? Ce(i) : "", e >> 22, e & 2097152 ? this._combined[t].charCodeAt(this._combined[t].length - 1) : i];
  }
  set(t, e) {
    this._data[t * B + 1] = e[0], e[1].length > 1 ? (this._combined[t] = e[1], this._data[t * B + 0] = t | 2097152 | e[2] << 22) : this._data[t * B + 0] = e[1].charCodeAt(0) | e[2] << 22;
  }
  getWidth(t) {
    return this._data[t * B + 0] >> 22;
  }
  hasWidth(t) {
    return this._data[t * B + 0] & 12582912;
  }
  getFg(t) {
    return this._data[t * B + 1];
  }
  getBg(t) {
    return this._data[t * B + 2];
  }
  hasContent(t) {
    return this._data[t * B + 0] & 4194303;
  }
  getCodePoint(t) {
    let e = this._data[t * B + 0];
    return e & 2097152 ? this._combined[t].charCodeAt(this._combined[t].length - 1) : e & 2097151;
  }
  isCombined(t) {
    return this._data[t * B + 0] & 2097152;
  }
  getString(t) {
    let e = this._data[t * B + 0];
    return e & 2097152 ? this._combined[t] : e & 2097151 ? Ce(e & 2097151) : "";
  }
  isProtected(t) {
    return this._data[t * B + 2] & 536870912;
  }
  loadCell(t, e) {
    return an = t * B, e.content = this._data[an + 0], e.fg = this._data[an + 1], e.bg = this._data[an + 2], e.content & 2097152 && (e.combinedData = this._combined[t]), e.bg & 268435456 && (e.extended = this._extendedAttrs[t]), e;
  }
  setCell(t, e) {
    e.content & 2097152 && (this._combined[t] = e.combinedData), e.bg & 268435456 && (this._extendedAttrs[t] = e.extended), this._data[t * B + 0] = e.content, this._data[t * B + 1] = e.fg, this._data[t * B + 2] = e.bg;
  }
  setCellFromCodepoint(t, e, i, r) {
    r.bg & 268435456 && (this._extendedAttrs[t] = r.extended), this._data[t * B + 0] = e | i << 22, this._data[t * B + 1] = r.fg, this._data[t * B + 2] = r.bg;
  }
  addCodepointToCell(t, e, i) {
    let r = this._data[t * B + 0];
    r & 2097152 ? this._combined[t] += Ce(e) : r & 2097151 ? (this._combined[t] = Ce(r & 2097151) + Ce(e), r &= -2097152, r |= 2097152) : r = e | 1 << 22, i && (r &= -12582913, r |= i << 22), this._data[t * B + 0] = r;
  }
  insertCells(t, e, i) {
    if (t %= this.length, t && this.getWidth(t - 1) === 2 && this.setCellFromCodepoint(t - 1, 0, 1, i), e < this.length - t) {
      let r = new q();
      for (let n = this.length - t - e - 1; n >= 0; --n) this.setCell(t + e + n, this.loadCell(t + n, r));
      for (let n = 0; n < e; ++n) this.setCell(t + n, i);
    } else for (let r = t; r < this.length; ++r) this.setCell(r, i);
    this.getWidth(this.length - 1) === 2 && this.setCellFromCodepoint(this.length - 1, 0, 1, i);
  }
  deleteCells(t, e, i) {
    if (t %= this.length, e < this.length - t) {
      let r = new q();
      for (let n = 0; n < this.length - t - e; ++n) this.setCell(t + n, this.loadCell(t + e + n, r));
      for (let n = this.length - e; n < this.length; ++n) this.setCell(n, i);
    } else for (let r = t; r < this.length; ++r) this.setCell(r, i);
    t && this.getWidth(t - 1) === 2 && this.setCellFromCodepoint(t - 1, 0, 1, i), this.getWidth(t) === 0 && !this.hasContent(t) && this.setCellFromCodepoint(t, 0, 1, i);
  }
  replaceCells(t, e, i, r = false) {
    if (r) {
      for (t && this.getWidth(t - 1) === 2 && !this.isProtected(t - 1) && this.setCellFromCodepoint(t - 1, 0, 1, i), e < this.length && this.getWidth(e - 1) === 2 && !this.isProtected(e) && this.setCellFromCodepoint(e, 0, 1, i); t < e && t < this.length; ) this.isProtected(t) || this.setCell(t, i), t++;
      return;
    }
    for (t && this.getWidth(t - 1) === 2 && this.setCellFromCodepoint(t - 1, 0, 1, i), e < this.length && this.getWidth(e - 1) === 2 && this.setCellFromCodepoint(e, 0, 1, i); t < e && t < this.length; ) this.setCell(t++, i);
  }
  resize(t, e) {
    if (t === this.length) return this._data.length * 4 * Ls < this._data.buffer.byteLength;
    let i = t * B;
    if (t > this.length) {
      if (this._data.buffer.byteLength >= i * 4) this._data = new Uint32Array(this._data.buffer, 0, i);
      else {
        let r = new Uint32Array(i);
        r.set(this._data), this._data = r;
      }
      for (let r = this.length; r < t; ++r) this.setCell(r, e);
    } else {
      this._data = this._data.subarray(0, i);
      let r = Object.keys(this._combined);
      for (let o2 = 0; o2 < r.length; o2++) {
        let l = parseInt(r[o2], 10);
        l >= t && delete this._combined[l];
      }
      let n = Object.keys(this._extendedAttrs);
      for (let o2 = 0; o2 < n.length; o2++) {
        let l = parseInt(n[o2], 10);
        l >= t && delete this._extendedAttrs[l];
      }
    }
    return this.length = t, i * 4 * Ls < this._data.buffer.byteLength;
  }
  cleanupMemory() {
    if (this._data.length * 4 * Ls < this._data.buffer.byteLength) {
      let t = new Uint32Array(this._data.length);
      return t.set(this._data), this._data = t, 1;
    }
    return 0;
  }
  fill(t, e = false) {
    if (e) {
      for (let i = 0; i < this.length; ++i) this.isProtected(i) || this.setCell(i, t);
      return;
    }
    this._combined = {}, this._extendedAttrs = {};
    for (let i = 0; i < this.length; ++i) this.setCell(i, t);
  }
  copyFrom(t) {
    this.length !== t.length ? this._data = new Uint32Array(t._data) : this._data.set(t._data), this.length = t.length, this._combined = {};
    for (let e in t._combined) this._combined[e] = t._combined[e];
    this._extendedAttrs = {};
    for (let e in t._extendedAttrs) this._extendedAttrs[e] = t._extendedAttrs[e];
    this.isWrapped = t.isWrapped;
  }
  clone() {
    let t = new s12(0);
    t._data = new Uint32Array(this._data), t.length = this.length;
    for (let e in this._combined) t._combined[e] = this._combined[e];
    for (let e in this._extendedAttrs) t._extendedAttrs[e] = this._extendedAttrs[e];
    return t.isWrapped = this.isWrapped, t;
  }
  getTrimmedLength() {
    for (let t = this.length - 1; t >= 0; --t) if (this._data[t * B + 0] & 4194303) return t + (this._data[t * B + 0] >> 22);
    return 0;
  }
  getNoBgTrimmedLength() {
    for (let t = this.length - 1; t >= 0; --t) if (this._data[t * B + 0] & 4194303 || this._data[t * B + 2] & 50331648) return t + (this._data[t * B + 0] >> 22);
    return 0;
  }
  copyCellsFrom(t, e, i, r, n) {
    let o2 = t._data;
    if (n) for (let a = r - 1; a >= 0; a--) {
      for (let u = 0; u < B; u++) this._data[(i + a) * B + u] = o2[(e + a) * B + u];
      o2[(e + a) * B + 2] & 268435456 && (this._extendedAttrs[i + a] = t._extendedAttrs[e + a]);
    }
    else for (let a = 0; a < r; a++) {
      for (let u = 0; u < B; u++) this._data[(i + a) * B + u] = o2[(e + a) * B + u];
      o2[(e + a) * B + 2] & 268435456 && (this._extendedAttrs[i + a] = t._extendedAttrs[e + a]);
    }
    let l = Object.keys(t._combined);
    for (let a = 0; a < l.length; a++) {
      let u = parseInt(l[a], 10);
      u >= e && (this._combined[u - e + i] = t._combined[u]);
    }
  }
  translateToString(t, e, i, r) {
    e = e ?? 0, i = i ?? this.length, t && (i = Math.min(i, this.getTrimmedLength())), r && (r.length = 0);
    let n = "";
    for (; e < i; ) {
      let o2 = this._data[e * B + 0], l = o2 & 2097151, a = o2 & 2097152 ? this._combined[e] : l ? Ce(l) : we;
      if (n += a, r) for (let u = 0; u < a.length; ++u) r.push(e);
      e += o2 >> 22 || 1;
    }
    return r && r.push(e), n;
  }
};
function sl(s15, t, e, i, r, n) {
  let o2 = [];
  for (let l = 0; l < s15.length - 1; l++) {
    let a = l, u = s15.get(++a);
    if (!u.isWrapped) continue;
    let h3 = [s15.get(l)];
    for (; a < s15.length && u.isWrapped; ) h3.push(u), u = s15.get(++a);
    if (!n && i >= l && i < a) {
      l += h3.length - 1;
      continue;
    }
    let c = 0, d = ri(h3, c, t), _2 = 1, p = 0;
    for (; _2 < h3.length; ) {
      let f = ri(h3, _2, t), A = f - p, R = e - d, O = Math.min(A, R);
      h3[c].copyCellsFrom(h3[_2], p, d, O, false), d += O, d === e && (c++, d = 0), p += O, p === f && (_2++, p = 0), d === 0 && c !== 0 && h3[c - 1].getWidth(e - 1) === 2 && (h3[c].copyCellsFrom(h3[c - 1], e - 1, d++, 1, false), h3[c - 1].setCell(e - 1, r));
    }
    h3[c].replaceCells(d, e, r);
    let m = 0;
    for (let f = h3.length - 1; f > 0 && (f > c || h3[f].getTrimmedLength() === 0); f--) m++;
    m > 0 && (o2.push(l + h3.length - m), o2.push(m)), l += h3.length - 1;
  }
  return o2;
}
function ol(s15, t) {
  let e = [], i = 0, r = t[i], n = 0;
  for (let o2 = 0; o2 < s15.length; o2++) if (r === o2) {
    let l = t[++i];
    s15.onDeleteEmitter.fire({ index: o2 - n, amount: l }), o2 += l - 1, n += l, r = t[++i];
  } else e.push(o2);
  return { layout: e, countRemoved: n };
}
function ll(s15, t) {
  let e = [];
  for (let i = 0; i < t.length; i++) e.push(s15.get(t[i]));
  for (let i = 0; i < e.length; i++) s15.set(i, e[i]);
  s15.length = t.length;
}
function al(s15, t, e) {
  let i = [], r = s15.map((a, u) => ri(s15, u, t)).reduce((a, u) => a + u), n = 0, o2 = 0, l = 0;
  for (; l < r; ) {
    if (r - l < e) {
      i.push(r - l);
      break;
    }
    n += e;
    let a = ri(s15, o2, t);
    n > a && (n -= a, o2++);
    let u = s15[o2].getWidth(n - 1) === 2;
    u && n--;
    let h3 = u ? e - 1 : e;
    i.push(h3), l += h3;
  }
  return i;
}
function ri(s15, t, e) {
  if (t === s15.length - 1) return s15[t].getTrimmedLength();
  let i = !s15[t].hasContent(e - 1) && s15[t].getWidth(e - 1) === 1, r = s15[t + 1].getWidth(0) === 2;
  return i && r ? e - 1 : e;
}
var un = class un2 {
  constructor(t) {
    this.line = t;
    this.isDisposed = false;
    this._disposables = [];
    this._id = un2._nextId++;
    this._onDispose = this.register(new v());
    this.onDispose = this._onDispose.event;
  }
  get id() {
    return this._id;
  }
  dispose() {
    this.isDisposed || (this.isDisposed = true, this.line = -1, this._onDispose.fire(), Ne(this._disposables), this._disposables.length = 0);
  }
  register(t) {
    return this._disposables.push(t), t;
  }
};
un._nextId = 1;
var cn = un;
var ne = {};
var Je = ne.B;
ne[0] = { "`": "\u25C6", a: "\u2592", b: "\u2409", c: "\u240C", d: "\u240D", e: "\u240A", f: "\xB0", g: "\xB1", h: "\u2424", i: "\u240B", j: "\u2518", k: "\u2510", l: "\u250C", m: "\u2514", n: "\u253C", o: "\u23BA", p: "\u23BB", q: "\u2500", r: "\u23BC", s: "\u23BD", t: "\u251C", u: "\u2524", v: "\u2534", w: "\u252C", x: "\u2502", y: "\u2264", z: "\u2265", "{": "\u03C0", "|": "\u2260", "}": "\xA3", "~": "\xB7" };
ne.A = { "#": "\xA3" };
ne.B = void 0;
ne[4] = { "#": "\xA3", "@": "\xBE", "[": "ij", "\\": "\xBD", "]": "|", "{": "\xA8", "|": "f", "}": "\xBC", "~": "\xB4" };
ne.C = ne[5] = { "[": "\xC4", "\\": "\xD6", "]": "\xC5", "^": "\xDC", "`": "\xE9", "{": "\xE4", "|": "\xF6", "}": "\xE5", "~": "\xFC" };
ne.R = { "#": "\xA3", "@": "\xE0", "[": "\xB0", "\\": "\xE7", "]": "\xA7", "{": "\xE9", "|": "\xF9", "}": "\xE8", "~": "\xA8" };
ne.Q = { "@": "\xE0", "[": "\xE2", "\\": "\xE7", "]": "\xEA", "^": "\xEE", "`": "\xF4", "{": "\xE9", "|": "\xF9", "}": "\xE8", "~": "\xFB" };
ne.K = { "@": "\xA7", "[": "\xC4", "\\": "\xD6", "]": "\xDC", "{": "\xE4", "|": "\xF6", "}": "\xFC", "~": "\xDF" };
ne.Y = { "#": "\xA3", "@": "\xA7", "[": "\xB0", "\\": "\xE7", "]": "\xE9", "`": "\xF9", "{": "\xE0", "|": "\xF2", "}": "\xE8", "~": "\xEC" };
ne.E = ne[6] = { "@": "\xC4", "[": "\xC6", "\\": "\xD8", "]": "\xC5", "^": "\xDC", "`": "\xE4", "{": "\xE6", "|": "\xF8", "}": "\xE5", "~": "\xFC" };
ne.Z = { "#": "\xA3", "@": "\xA7", "[": "\xA1", "\\": "\xD1", "]": "\xBF", "{": "\xB0", "|": "\xF1", "}": "\xE7" };
ne.H = ne[7] = { "@": "\xC9", "[": "\xC4", "\\": "\xD6", "]": "\xC5", "^": "\xDC", "`": "\xE9", "{": "\xE4", "|": "\xF6", "}": "\xE5", "~": "\xFC" };
ne["="] = { "#": "\xF9", "@": "\xE0", "[": "\xE9", "\\": "\xE7", "]": "\xEA", "^": "\xEE", _: "\xE8", "`": "\xF4", "{": "\xE4", "|": "\xF6", "}": "\xFC", "~": "\xFB" };
var cl = 4294967295;
var $i = class {
  constructor(t, e, i) {
    this._hasScrollback = t;
    this._optionsService = e;
    this._bufferService = i;
    this.ydisp = 0;
    this.ybase = 0;
    this.y = 0;
    this.x = 0;
    this.tabs = {};
    this.savedY = 0;
    this.savedX = 0;
    this.savedCurAttrData = X.clone();
    this.savedCharset = Je;
    this.markers = [];
    this._nullCell = q.fromCharData([0, ir, 1, 0]);
    this._whitespaceCell = q.fromCharData([0, we, 1, 32]);
    this._isClearing = false;
    this._memoryCleanupQueue = new Jt();
    this._memoryCleanupPosition = 0;
    this._cols = this._bufferService.cols, this._rows = this._bufferService.rows, this.lines = new zi(this._getCorrectBufferLength(this._rows)), this.scrollTop = 0, this.scrollBottom = this._rows - 1, this.setupTabStops();
  }
  getNullCell(t) {
    return t ? (this._nullCell.fg = t.fg, this._nullCell.bg = t.bg, this._nullCell.extended = t.extended) : (this._nullCell.fg = 0, this._nullCell.bg = 0, this._nullCell.extended = new rt()), this._nullCell;
  }
  getWhitespaceCell(t) {
    return t ? (this._whitespaceCell.fg = t.fg, this._whitespaceCell.bg = t.bg, this._whitespaceCell.extended = t.extended) : (this._whitespaceCell.fg = 0, this._whitespaceCell.bg = 0, this._whitespaceCell.extended = new rt()), this._whitespaceCell;
  }
  getBlankLine(t, e) {
    return new Ze(this._bufferService.cols, this.getNullCell(t), e);
  }
  get hasScrollback() {
    return this._hasScrollback && this.lines.maxLength > this._rows;
  }
  get isCursorInViewport() {
    let e = this.ybase + this.y - this.ydisp;
    return e >= 0 && e < this._rows;
  }
  _getCorrectBufferLength(t) {
    if (!this._hasScrollback) return t;
    let e = t + this._optionsService.rawOptions.scrollback;
    return e > cl ? cl : e;
  }
  fillViewportRows(t) {
    if (this.lines.length === 0) {
      t === void 0 && (t = X);
      let e = this._rows;
      for (; e--; ) this.lines.push(this.getBlankLine(t));
    }
  }
  clear() {
    this.ydisp = 0, this.ybase = 0, this.y = 0, this.x = 0, this.lines = new zi(this._getCorrectBufferLength(this._rows)), this.scrollTop = 0, this.scrollBottom = this._rows - 1, this.setupTabStops();
  }
  resize(t, e) {
    let i = this.getNullCell(X), r = 0, n = this._getCorrectBufferLength(e);
    if (n > this.lines.maxLength && (this.lines.maxLength = n), this.lines.length > 0) {
      if (this._cols < t) for (let l = 0; l < this.lines.length; l++) r += +this.lines.get(l).resize(t, i);
      let o2 = 0;
      if (this._rows < e) for (let l = this._rows; l < e; l++) this.lines.length < e + this.ybase && (this._optionsService.rawOptions.windowsMode || this._optionsService.rawOptions.windowsPty.backend !== void 0 || this._optionsService.rawOptions.windowsPty.buildNumber !== void 0 ? this.lines.push(new Ze(t, i)) : this.ybase > 0 && this.lines.length <= this.ybase + this.y + o2 + 1 ? (this.ybase--, o2++, this.ydisp > 0 && this.ydisp--) : this.lines.push(new Ze(t, i)));
      else for (let l = this._rows; l > e; l--) this.lines.length > e + this.ybase && (this.lines.length > this.ybase + this.y + 1 ? this.lines.pop() : (this.ybase++, this.ydisp++));
      if (n < this.lines.maxLength) {
        let l = this.lines.length - n;
        l > 0 && (this.lines.trimStart(l), this.ybase = Math.max(this.ybase - l, 0), this.ydisp = Math.max(this.ydisp - l, 0), this.savedY = Math.max(this.savedY - l, 0)), this.lines.maxLength = n;
      }
      this.x = Math.min(this.x, t - 1), this.y = Math.min(this.y, e - 1), o2 && (this.y += o2), this.savedX = Math.min(this.savedX, t - 1), this.scrollTop = 0;
    }
    if (this.scrollBottom = e - 1, this._isReflowEnabled && (this._reflow(t, e), this._cols > t)) for (let o2 = 0; o2 < this.lines.length; o2++) r += +this.lines.get(o2).resize(t, i);
    this._cols = t, this._rows = e, this._memoryCleanupQueue.clear(), r > 0.1 * this.lines.length && (this._memoryCleanupPosition = 0, this._memoryCleanupQueue.enqueue(() => this._batchedMemoryCleanup()));
  }
  _batchedMemoryCleanup() {
    let t = true;
    this._memoryCleanupPosition >= this.lines.length && (this._memoryCleanupPosition = 0, t = false);
    let e = 0;
    for (; this._memoryCleanupPosition < this.lines.length; ) if (e += this.lines.get(this._memoryCleanupPosition++).cleanupMemory(), e > 100) return true;
    return t;
  }
  get _isReflowEnabled() {
    let t = this._optionsService.rawOptions.windowsPty;
    return t && t.buildNumber ? this._hasScrollback && t.backend === "conpty" && t.buildNumber >= 21376 : this._hasScrollback && !this._optionsService.rawOptions.windowsMode;
  }
  _reflow(t, e) {
    this._cols !== t && (t > this._cols ? this._reflowLarger(t, e) : this._reflowSmaller(t, e));
  }
  _reflowLarger(t, e) {
    let i = this._optionsService.rawOptions.reflowCursorLine, r = sl(this.lines, this._cols, t, this.ybase + this.y, this.getNullCell(X), i);
    if (r.length > 0) {
      let n = ol(this.lines, r);
      ll(this.lines, n.layout), this._reflowLargerAdjustViewport(t, e, n.countRemoved);
    }
  }
  _reflowLargerAdjustViewport(t, e, i) {
    let r = this.getNullCell(X), n = i;
    for (; n-- > 0; ) this.ybase === 0 ? (this.y > 0 && this.y--, this.lines.length < e && this.lines.push(new Ze(t, r))) : (this.ydisp === this.ybase && this.ydisp--, this.ybase--);
    this.savedY = Math.max(this.savedY - i, 0);
  }
  _reflowSmaller(t, e) {
    let i = this._optionsService.rawOptions.reflowCursorLine, r = this.getNullCell(X), n = [], o2 = 0;
    for (let l = this.lines.length - 1; l >= 0; l--) {
      let a = this.lines.get(l);
      if (!a || !a.isWrapped && a.getTrimmedLength() <= t) continue;
      let u = [a];
      for (; a.isWrapped && l > 0; ) a = this.lines.get(--l), u.unshift(a);
      if (!i) {
        let I = this.ybase + this.y;
        if (I >= l && I < l + u.length) continue;
      }
      let h3 = u[u.length - 1].getTrimmedLength(), c = al(u, this._cols, t), d = c.length - u.length, _2;
      this.ybase === 0 && this.y !== this.lines.length - 1 ? _2 = Math.max(0, this.y - this.lines.maxLength + d) : _2 = Math.max(0, this.lines.length - this.lines.maxLength + d);
      let p = [];
      for (let I = 0; I < d; I++) {
        let k = this.getBlankLine(X, true);
        p.push(k);
      }
      p.length > 0 && (n.push({ start: l + u.length + o2, newLines: p }), o2 += p.length), u.push(...p);
      let m = c.length - 1, f = c[m];
      f === 0 && (m--, f = c[m]);
      let A = u.length - d - 1, R = h3;
      for (; A >= 0; ) {
        let I = Math.min(R, f);
        if (u[m] === void 0) break;
        if (u[m].copyCellsFrom(u[A], R - I, f - I, I, true), f -= I, f === 0 && (m--, f = c[m]), R -= I, R === 0) {
          A--;
          let k = Math.max(A, 0);
          R = ri(u, k, this._cols);
        }
      }
      for (let I = 0; I < u.length; I++) c[I] < t && u[I].setCell(c[I], r);
      let O = d - _2;
      for (; O-- > 0; ) this.ybase === 0 ? this.y < e - 1 ? (this.y++, this.lines.pop()) : (this.ybase++, this.ydisp++) : this.ybase < Math.min(this.lines.maxLength, this.lines.length + o2) - e && (this.ybase === this.ydisp && this.ydisp++, this.ybase++);
      this.savedY = Math.min(this.savedY + d, this.ybase + e - 1);
    }
    if (n.length > 0) {
      let l = [], a = [];
      for (let f = 0; f < this.lines.length; f++) a.push(this.lines.get(f));
      let u = this.lines.length, h3 = u - 1, c = 0, d = n[c];
      this.lines.length = Math.min(this.lines.maxLength, this.lines.length + o2);
      let _2 = 0;
      for (let f = Math.min(this.lines.maxLength - 1, u + o2 - 1); f >= 0; f--) if (d && d.start > h3 + _2) {
        for (let A = d.newLines.length - 1; A >= 0; A--) this.lines.set(f--, d.newLines[A]);
        f++, l.push({ index: h3 + 1, amount: d.newLines.length }), _2 += d.newLines.length, d = n[++c];
      } else this.lines.set(f, a[h3--]);
      let p = 0;
      for (let f = l.length - 1; f >= 0; f--) l[f].index += p, this.lines.onInsertEmitter.fire(l[f]), p += l[f].amount;
      let m = Math.max(0, u + o2 - this.lines.maxLength);
      m > 0 && this.lines.onTrimEmitter.fire(m);
    }
  }
  translateBufferLineToString(t, e, i = 0, r) {
    let n = this.lines.get(t);
    return n ? n.translateToString(e, i, r) : "";
  }
  getWrappedRangeForLine(t) {
    let e = t, i = t;
    for (; e > 0 && this.lines.get(e).isWrapped; ) e--;
    for (; i + 1 < this.lines.length && this.lines.get(i + 1).isWrapped; ) i++;
    return { first: e, last: i };
  }
  setupTabStops(t) {
    for (t != null ? this.tabs[t] || (t = this.prevStop(t)) : (this.tabs = {}, t = 0); t < this._cols; t += this._optionsService.rawOptions.tabStopWidth) this.tabs[t] = true;
  }
  prevStop(t) {
    for (t == null && (t = this.x); !this.tabs[--t] && t > 0; ) ;
    return t >= this._cols ? this._cols - 1 : t < 0 ? 0 : t;
  }
  nextStop(t) {
    for (t == null && (t = this.x); !this.tabs[++t] && t < this._cols; ) ;
    return t >= this._cols ? this._cols - 1 : t < 0 ? 0 : t;
  }
  clearMarkers(t) {
    this._isClearing = true;
    for (let e = 0; e < this.markers.length; e++) this.markers[e].line === t && (this.markers[e].dispose(), this.markers.splice(e--, 1));
    this._isClearing = false;
  }
  clearAllMarkers() {
    this._isClearing = true;
    for (let t = 0; t < this.markers.length; t++) this.markers[t].dispose();
    this.markers.length = 0, this._isClearing = false;
  }
  addMarker(t) {
    let e = new cn(t);
    return this.markers.push(e), e.register(this.lines.onTrim((i) => {
      e.line -= i, e.line < 0 && e.dispose();
    })), e.register(this.lines.onInsert((i) => {
      e.line >= i.index && (e.line += i.amount);
    })), e.register(this.lines.onDelete((i) => {
      e.line >= i.index && e.line < i.index + i.amount && e.dispose(), e.line > i.index && (e.line -= i.amount);
    })), e.register(e.onDispose(() => this._removeMarker(e))), e;
  }
  _removeMarker(t) {
    this._isClearing || this.markers.splice(this.markers.indexOf(t), 1);
  }
};
var hn = class extends D {
  constructor(e, i) {
    super();
    this._optionsService = e;
    this._bufferService = i;
    this._onBufferActivate = this._register(new v());
    this.onBufferActivate = this._onBufferActivate.event;
    this.reset(), this._register(this._optionsService.onSpecificOptionChange("scrollback", () => this.resize(this._bufferService.cols, this._bufferService.rows))), this._register(this._optionsService.onSpecificOptionChange("tabStopWidth", () => this.setupTabStops()));
  }
  reset() {
    this._normal = new $i(true, this._optionsService, this._bufferService), this._normal.fillViewportRows(), this._alt = new $i(false, this._optionsService, this._bufferService), this._activeBuffer = this._normal, this._onBufferActivate.fire({ activeBuffer: this._normal, inactiveBuffer: this._alt }), this.setupTabStops();
  }
  get alt() {
    return this._alt;
  }
  get active() {
    return this._activeBuffer;
  }
  get normal() {
    return this._normal;
  }
  activateNormalBuffer() {
    this._activeBuffer !== this._normal && (this._normal.x = this._alt.x, this._normal.y = this._alt.y, this._alt.clearAllMarkers(), this._alt.clear(), this._activeBuffer = this._normal, this._onBufferActivate.fire({ activeBuffer: this._normal, inactiveBuffer: this._alt }));
  }
  activateAltBuffer(e) {
    this._activeBuffer !== this._alt && (this._alt.fillViewportRows(e), this._alt.x = this._normal.x, this._alt.y = this._normal.y, this._activeBuffer = this._alt, this._onBufferActivate.fire({ activeBuffer: this._alt, inactiveBuffer: this._normal }));
  }
  resize(e, i) {
    this._normal.resize(e, i), this._alt.resize(e, i), this.setupTabStops(e);
  }
  setupTabStops(e) {
    this._normal.setupTabStops(e), this._alt.setupTabStops(e);
  }
};
var ks = 2;
var Cs = 1;
var ni = class extends D {
  constructor(e) {
    super();
    this.isUserScrolling = false;
    this._onResize = this._register(new v());
    this.onResize = this._onResize.event;
    this._onScroll = this._register(new v());
    this.onScroll = this._onScroll.event;
    this.cols = Math.max(e.rawOptions.cols || 0, ks), this.rows = Math.max(e.rawOptions.rows || 0, Cs), this.buffers = this._register(new hn(e, this)), this._register(this.buffers.onBufferActivate((i) => {
      this._onScroll.fire(i.activeBuffer.ydisp);
    }));
  }
  get buffer() {
    return this.buffers.active;
  }
  resize(e, i) {
    let r = this.cols !== e, n = this.rows !== i;
    this.cols = e, this.rows = i, this.buffers.resize(e, i), this._onResize.fire({ cols: e, rows: i, colsChanged: r, rowsChanged: n });
  }
  reset() {
    this.buffers.reset(), this.isUserScrolling = false;
  }
  scroll(e, i = false) {
    let r = this.buffer, n;
    n = this._cachedBlankLine, (!n || n.length !== this.cols || n.getFg(0) !== e.fg || n.getBg(0) !== e.bg) && (n = r.getBlankLine(e, i), this._cachedBlankLine = n), n.isWrapped = i;
    let o2 = r.ybase + r.scrollTop, l = r.ybase + r.scrollBottom;
    if (r.scrollTop === 0) {
      let a = r.lines.isFull;
      l === r.lines.length - 1 ? a ? r.lines.recycle().copyFrom(n) : r.lines.push(n.clone()) : r.lines.splice(l + 1, 0, n.clone()), a ? this.isUserScrolling && (r.ydisp = Math.max(r.ydisp - 1, 0)) : (r.ybase++, this.isUserScrolling || r.ydisp++);
    } else {
      let a = l - o2 + 1;
      r.lines.shiftElements(o2 + 1, a - 1, -1), r.lines.set(l, n.clone());
    }
    this.isUserScrolling || (r.ydisp = r.ybase), this._onScroll.fire(r.ydisp);
  }
  scrollLines(e, i) {
    let r = this.buffer;
    if (e < 0) {
      if (r.ydisp === 0) return;
      this.isUserScrolling = true;
    } else e + r.ydisp >= r.ybase && (this.isUserScrolling = false);
    let n = r.ydisp;
    r.ydisp = Math.max(Math.min(r.ydisp + e, r.ybase), 0), n !== r.ydisp && (i || this._onScroll.fire(r.ydisp));
  }
};
ni = M([S(0, H)], ni);
var si = { cols: 80, rows: 24, cursorBlink: false, cursorStyle: "block", cursorWidth: 1, cursorInactiveStyle: "outline", customGlyphs: true, drawBoldTextInBrightColors: true, documentOverride: null, fastScrollModifier: "alt", fastScrollSensitivity: 5, fontFamily: "monospace", fontSize: 15, fontWeight: "normal", fontWeightBold: "bold", ignoreBracketedPasteMode: false, lineHeight: 1, letterSpacing: 0, linkHandler: null, logLevel: "info", logger: null, scrollback: 1e3, scrollOnEraseInDisplay: false, scrollOnUserInput: true, scrollSensitivity: 1, screenReaderMode: false, smoothScrollDuration: 0, macOptionIsMeta: false, macOptionClickForcesSelection: false, minimumContrastRatio: 1, disableStdin: false, allowProposedApi: false, allowTransparency: false, tabStopWidth: 8, theme: {}, reflowCursorLine: false, rescaleOverlappingGlyphs: false, rightClickSelectsWord: Zt, windowOptions: {}, windowsMode: false, windowsPty: {}, wordSeparator: " ()[]{}',\"`", altClickMovesCursor: true, convertEol: false, termName: "xterm", cancelEvents: false, overviewRuler: {} };
var nc = ["normal", "bold", "100", "200", "300", "400", "500", "600", "700", "800", "900"];
var dn = class extends D {
  constructor(e) {
    super();
    this._onOptionChange = this._register(new v());
    this.onOptionChange = this._onOptionChange.event;
    let i = { ...si };
    for (let r in e) if (r in i) try {
      let n = e[r];
      i[r] = this._sanitizeAndValidateOption(r, n);
    } catch (n) {
      console.error(n);
    }
    this.rawOptions = i, this.options = { ...i }, this._setupOptions(), this._register(C(() => {
      this.rawOptions.linkHandler = null, this.rawOptions.documentOverride = null;
    }));
  }
  onSpecificOptionChange(e, i) {
    return this.onOptionChange((r) => {
      r === e && i(this.rawOptions[e]);
    });
  }
  onMultipleOptionChange(e, i) {
    return this.onOptionChange((r) => {
      e.indexOf(r) !== -1 && i();
    });
  }
  _setupOptions() {
    let e = (r) => {
      if (!(r in si)) throw new Error(`No option with key "${r}"`);
      return this.rawOptions[r];
    }, i = (r, n) => {
      if (!(r in si)) throw new Error(`No option with key "${r}"`);
      n = this._sanitizeAndValidateOption(r, n), this.rawOptions[r] !== n && (this.rawOptions[r] = n, this._onOptionChange.fire(r));
    };
    for (let r in this.rawOptions) {
      let n = { get: e.bind(this, r), set: i.bind(this, r) };
      Object.defineProperty(this.options, r, n);
    }
  }
  _sanitizeAndValidateOption(e, i) {
    switch (e) {
      case "cursorStyle":
        if (i || (i = si[e]), !sc(i)) throw new Error(`"${i}" is not a valid value for ${e}`);
        break;
      case "wordSeparator":
        i || (i = si[e]);
        break;
      case "fontWeight":
      case "fontWeightBold":
        if (typeof i == "number" && 1 <= i && i <= 1e3) break;
        i = nc.includes(i) ? i : si[e];
        break;
      case "cursorWidth":
        i = Math.floor(i);
      case "lineHeight":
      case "tabStopWidth":
        if (i < 1) throw new Error(`${e} cannot be less than 1, value: ${i}`);
        break;
      case "minimumContrastRatio":
        i = Math.max(1, Math.min(21, Math.round(i * 10) / 10));
        break;
      case "scrollback":
        if (i = Math.min(i, 4294967295), i < 0) throw new Error(`${e} cannot be less than 0, value: ${i}`);
        break;
      case "fastScrollSensitivity":
      case "scrollSensitivity":
        if (i <= 0) throw new Error(`${e} cannot be less than or equal to 0, value: ${i}`);
        break;
      case "rows":
      case "cols":
        if (!i && i !== 0) throw new Error(`${e} must be numeric, value: ${i}`);
        break;
      case "windowsPty":
        i = i ?? {};
        break;
    }
    return i;
  }
};
function sc(s15) {
  return s15 === "block" || s15 === "underline" || s15 === "bar";
}
function oi(s15, t = 5) {
  if (typeof s15 != "object") return s15;
  let e = Array.isArray(s15) ? [] : {};
  for (let i in s15) e[i] = t <= 1 ? s15[i] : s15[i] && oi(s15[i], t - 1);
  return e;
}
var ul = Object.freeze({ insertMode: false });
var hl = Object.freeze({ applicationCursorKeys: false, applicationKeypad: false, bracketedPasteMode: false, cursorBlink: void 0, cursorStyle: void 0, origin: false, reverseWraparound: false, sendFocus: false, synchronizedOutput: false, wraparound: true });
var li = class extends D {
  constructor(e, i, r) {
    super();
    this._bufferService = e;
    this._logService = i;
    this._optionsService = r;
    this.isCursorInitialized = false;
    this.isCursorHidden = false;
    this._onData = this._register(new v());
    this.onData = this._onData.event;
    this._onUserInput = this._register(new v());
    this.onUserInput = this._onUserInput.event;
    this._onBinary = this._register(new v());
    this.onBinary = this._onBinary.event;
    this._onRequestScrollToBottom = this._register(new v());
    this.onRequestScrollToBottom = this._onRequestScrollToBottom.event;
    this.modes = oi(ul), this.decPrivateModes = oi(hl);
  }
  reset() {
    this.modes = oi(ul), this.decPrivateModes = oi(hl);
  }
  triggerDataEvent(e, i = false) {
    if (this._optionsService.rawOptions.disableStdin) return;
    let r = this._bufferService.buffer;
    i && this._optionsService.rawOptions.scrollOnUserInput && r.ybase !== r.ydisp && this._onRequestScrollToBottom.fire(), i && this._onUserInput.fire(), this._logService.debug(`sending data "${e}"`), this._logService.trace("sending data (codes)", () => e.split("").map((n) => n.charCodeAt(0))), this._onData.fire(e);
  }
  triggerBinaryEvent(e) {
    this._optionsService.rawOptions.disableStdin || (this._logService.debug(`sending binary "${e}"`), this._logService.trace("sending binary (codes)", () => e.split("").map((i) => i.charCodeAt(0))), this._onBinary.fire(e));
  }
};
li = M([S(0, F), S(1, nr), S(2, H)], li);
var dl = { NONE: { events: 0, restrict: () => false }, X10: { events: 1, restrict: (s15) => s15.button === 4 || s15.action !== 1 ? false : (s15.ctrl = false, s15.alt = false, s15.shift = false, true) }, VT200: { events: 19, restrict: (s15) => s15.action !== 32 }, DRAG: { events: 23, restrict: (s15) => !(s15.action === 32 && s15.button === 3) }, ANY: { events: 31, restrict: (s15) => true } };
function Ms(s15, t) {
  let e = (s15.ctrl ? 16 : 0) | (s15.shift ? 4 : 0) | (s15.alt ? 8 : 0);
  return s15.button === 4 ? (e |= 64, e |= s15.action) : (e |= s15.button & 3, s15.button & 4 && (e |= 64), s15.button & 8 && (e |= 128), s15.action === 32 ? e |= 32 : s15.action === 0 && !t && (e |= 3)), e;
}
var Ps = String.fromCharCode;
var fl = { DEFAULT: (s15) => {
  let t = [Ms(s15, false) + 32, s15.col + 32, s15.row + 32];
  return t[0] > 255 || t[1] > 255 || t[2] > 255 ? "" : `\x1B[M${Ps(t[0])}${Ps(t[1])}${Ps(t[2])}`;
}, SGR: (s15) => {
  let t = s15.action === 0 && s15.button !== 4 ? "m" : "M";
  return `\x1B[<${Ms(s15, true)};${s15.col};${s15.row}${t}`;
}, SGR_PIXELS: (s15) => {
  let t = s15.action === 0 && s15.button !== 4 ? "m" : "M";
  return `\x1B[<${Ms(s15, true)};${s15.x};${s15.y}${t}`;
} };
var ai = class extends D {
  constructor(e, i, r) {
    super();
    this._bufferService = e;
    this._coreService = i;
    this._optionsService = r;
    this._protocols = {};
    this._encodings = {};
    this._activeProtocol = "";
    this._activeEncoding = "";
    this._lastEvent = null;
    this._wheelPartialScroll = 0;
    this._onProtocolChange = this._register(new v());
    this.onProtocolChange = this._onProtocolChange.event;
    for (let n of Object.keys(dl)) this.addProtocol(n, dl[n]);
    for (let n of Object.keys(fl)) this.addEncoding(n, fl[n]);
    this.reset();
  }
  addProtocol(e, i) {
    this._protocols[e] = i;
  }
  addEncoding(e, i) {
    this._encodings[e] = i;
  }
  get activeProtocol() {
    return this._activeProtocol;
  }
  get areMouseEventsActive() {
    return this._protocols[this._activeProtocol].events !== 0;
  }
  set activeProtocol(e) {
    if (!this._protocols[e]) throw new Error(`unknown protocol "${e}"`);
    this._activeProtocol = e, this._onProtocolChange.fire(this._protocols[e].events);
  }
  get activeEncoding() {
    return this._activeEncoding;
  }
  set activeEncoding(e) {
    if (!this._encodings[e]) throw new Error(`unknown encoding "${e}"`);
    this._activeEncoding = e;
  }
  reset() {
    this.activeProtocol = "NONE", this.activeEncoding = "DEFAULT", this._lastEvent = null, this._wheelPartialScroll = 0;
  }
  consumeWheelEvent(e, i, r) {
    if (e.deltaY === 0 || e.shiftKey || i === void 0 || r === void 0) return 0;
    let n = i / r, o2 = this._applyScrollModifier(e.deltaY, e);
    return e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? (o2 /= n + 0, Math.abs(e.deltaY) < 50 && (o2 *= 0.3), this._wheelPartialScroll += o2, o2 = Math.floor(Math.abs(this._wheelPartialScroll)) * (this._wheelPartialScroll > 0 ? 1 : -1), this._wheelPartialScroll %= 1) : e.deltaMode === WheelEvent.DOM_DELTA_PAGE && (o2 *= this._bufferService.rows), o2;
  }
  _applyScrollModifier(e, i) {
    return i.altKey || i.ctrlKey || i.shiftKey ? e * this._optionsService.rawOptions.fastScrollSensitivity * this._optionsService.rawOptions.scrollSensitivity : e * this._optionsService.rawOptions.scrollSensitivity;
  }
  triggerMouseEvent(e) {
    if (e.col < 0 || e.col >= this._bufferService.cols || e.row < 0 || e.row >= this._bufferService.rows || e.button === 4 && e.action === 32 || e.button === 3 && e.action !== 32 || e.button !== 4 && (e.action === 2 || e.action === 3) || (e.col++, e.row++, e.action === 32 && this._lastEvent && this._equalEvents(this._lastEvent, e, this._activeEncoding === "SGR_PIXELS")) || !this._protocols[this._activeProtocol].restrict(e)) return false;
    let i = this._encodings[this._activeEncoding](e);
    return i && (this._activeEncoding === "DEFAULT" ? this._coreService.triggerBinaryEvent(i) : this._coreService.triggerDataEvent(i, true)), this._lastEvent = e, true;
  }
  explainEvents(e) {
    return { down: !!(e & 1), up: !!(e & 2), drag: !!(e & 4), move: !!(e & 8), wheel: !!(e & 16) };
  }
  _equalEvents(e, i, r) {
    if (r) {
      if (e.x !== i.x || e.y !== i.y) return false;
    } else if (e.col !== i.col || e.row !== i.row) return false;
    return !(e.button !== i.button || e.action !== i.action || e.ctrl !== i.ctrl || e.alt !== i.alt || e.shift !== i.shift);
  }
};
ai = M([S(0, F), S(1, ge), S(2, H)], ai);
var Os = [[768, 879], [1155, 1158], [1160, 1161], [1425, 1469], [1471, 1471], [1473, 1474], [1476, 1477], [1479, 1479], [1536, 1539], [1552, 1557], [1611, 1630], [1648, 1648], [1750, 1764], [1767, 1768], [1770, 1773], [1807, 1807], [1809, 1809], [1840, 1866], [1958, 1968], [2027, 2035], [2305, 2306], [2364, 2364], [2369, 2376], [2381, 2381], [2385, 2388], [2402, 2403], [2433, 2433], [2492, 2492], [2497, 2500], [2509, 2509], [2530, 2531], [2561, 2562], [2620, 2620], [2625, 2626], [2631, 2632], [2635, 2637], [2672, 2673], [2689, 2690], [2748, 2748], [2753, 2757], [2759, 2760], [2765, 2765], [2786, 2787], [2817, 2817], [2876, 2876], [2879, 2879], [2881, 2883], [2893, 2893], [2902, 2902], [2946, 2946], [3008, 3008], [3021, 3021], [3134, 3136], [3142, 3144], [3146, 3149], [3157, 3158], [3260, 3260], [3263, 3263], [3270, 3270], [3276, 3277], [3298, 3299], [3393, 3395], [3405, 3405], [3530, 3530], [3538, 3540], [3542, 3542], [3633, 3633], [3636, 3642], [3655, 3662], [3761, 3761], [3764, 3769], [3771, 3772], [3784, 3789], [3864, 3865], [3893, 3893], [3895, 3895], [3897, 3897], [3953, 3966], [3968, 3972], [3974, 3975], [3984, 3991], [3993, 4028], [4038, 4038], [4141, 4144], [4146, 4146], [4150, 4151], [4153, 4153], [4184, 4185], [4448, 4607], [4959, 4959], [5906, 5908], [5938, 5940], [5970, 5971], [6002, 6003], [6068, 6069], [6071, 6077], [6086, 6086], [6089, 6099], [6109, 6109], [6155, 6157], [6313, 6313], [6432, 6434], [6439, 6440], [6450, 6450], [6457, 6459], [6679, 6680], [6912, 6915], [6964, 6964], [6966, 6970], [6972, 6972], [6978, 6978], [7019, 7027], [7616, 7626], [7678, 7679], [8203, 8207], [8234, 8238], [8288, 8291], [8298, 8303], [8400, 8431], [12330, 12335], [12441, 12442], [43014, 43014], [43019, 43019], [43045, 43046], [64286, 64286], [65024, 65039], [65056, 65059], [65279, 65279], [65529, 65531]];
var ac = [[68097, 68099], [68101, 68102], [68108, 68111], [68152, 68154], [68159, 68159], [119143, 119145], [119155, 119170], [119173, 119179], [119210, 119213], [119362, 119364], [917505, 917505], [917536, 917631], [917760, 917999]];
var se;
function cc(s15, t) {
  let e = 0, i = t.length - 1, r;
  if (s15 < t[0][0] || s15 > t[i][1]) return false;
  for (; i >= e; ) if (r = e + i >> 1, s15 > t[r][1]) e = r + 1;
  else if (s15 < t[r][0]) i = r - 1;
  else return true;
  return false;
}
var fn = class {
  constructor() {
    this.version = "6";
    if (!se) {
      se = new Uint8Array(65536), se.fill(1), se[0] = 0, se.fill(0, 1, 32), se.fill(0, 127, 160), se.fill(2, 4352, 4448), se[9001] = 2, se[9002] = 2, se.fill(2, 11904, 42192), se[12351] = 1, se.fill(2, 44032, 55204), se.fill(2, 63744, 64256), se.fill(2, 65040, 65050), se.fill(2, 65072, 65136), se.fill(2, 65280, 65377), se.fill(2, 65504, 65511);
      for (let t = 0; t < Os.length; ++t) se.fill(0, Os[t][0], Os[t][1] + 1);
    }
  }
  wcwidth(t) {
    return t < 32 ? 0 : t < 127 ? 1 : t < 65536 ? se[t] : cc(t, ac) ? 0 : t >= 131072 && t <= 196605 || t >= 196608 && t <= 262141 ? 2 : 1;
  }
  charProperties(t, e) {
    let i = this.wcwidth(t), r = i === 0 && e !== 0;
    if (r) {
      let n = Ae.extractWidth(e);
      n === 0 ? r = false : n > i && (i = n);
    }
    return Ae.createPropertyValue(0, i, r);
  }
};
var Ae = class s13 {
  constructor() {
    this._providers = /* @__PURE__ */ Object.create(null);
    this._active = "";
    this._onChange = new v();
    this.onChange = this._onChange.event;
    let t = new fn();
    this.register(t), this._active = t.version, this._activeProvider = t;
  }
  static extractShouldJoin(t) {
    return (t & 1) !== 0;
  }
  static extractWidth(t) {
    return t >> 1 & 3;
  }
  static extractCharKind(t) {
    return t >> 3;
  }
  static createPropertyValue(t, e, i = false) {
    return (t & 16777215) << 3 | (e & 3) << 1 | (i ? 1 : 0);
  }
  dispose() {
    this._onChange.dispose();
  }
  get versions() {
    return Object.keys(this._providers);
  }
  get activeVersion() {
    return this._active;
  }
  set activeVersion(t) {
    if (!this._providers[t]) throw new Error(`unknown Unicode version "${t}"`);
    this._active = t, this._activeProvider = this._providers[t], this._onChange.fire(t);
  }
  register(t) {
    this._providers[t.version] = t;
  }
  wcwidth(t) {
    return this._activeProvider.wcwidth(t);
  }
  getStringCellWidth(t) {
    let e = 0, i = 0, r = t.length;
    for (let n = 0; n < r; ++n) {
      let o2 = t.charCodeAt(n);
      if (55296 <= o2 && o2 <= 56319) {
        if (++n >= r) return e + this.wcwidth(o2);
        let u = t.charCodeAt(n);
        56320 <= u && u <= 57343 ? o2 = (o2 - 55296) * 1024 + u - 56320 + 65536 : e += this.wcwidth(u);
      }
      let l = this.charProperties(o2, i), a = s13.extractWidth(l);
      s13.extractShouldJoin(l) && (a -= s13.extractWidth(i)), e += a, i = l;
    }
    return e;
  }
  charProperties(t, e) {
    return this._activeProvider.charProperties(t, e);
  }
};
var pn = class {
  constructor() {
    this.glevel = 0;
    this._charsets = [];
  }
  reset() {
    this.charset = void 0, this._charsets = [], this.glevel = 0;
  }
  setgLevel(t) {
    this.glevel = t, this.charset = this._charsets[t];
  }
  setgCharset(t, e) {
    this._charsets[t] = e, this.glevel === t && (this.charset = e);
  }
};
function Bs(s15) {
  let e = s15.buffer.lines.get(s15.buffer.ybase + s15.buffer.y - 1)?.get(s15.cols - 1), i = s15.buffer.lines.get(s15.buffer.ybase + s15.buffer.y);
  i && e && (i.isWrapped = e[3] !== 0 && e[3] !== 32);
}
var Vi = 2147483647;
var uc = 256;
var ci = class s14 {
  constructor(t = 32, e = 32) {
    this.maxLength = t;
    this.maxSubParamsLength = e;
    if (e > uc) throw new Error("maxSubParamsLength must not be greater than 256");
    this.params = new Int32Array(t), this.length = 0, this._subParams = new Int32Array(e), this._subParamsLength = 0, this._subParamsIdx = new Uint16Array(t), this._rejectDigits = false, this._rejectSubDigits = false, this._digitIsSub = false;
  }
  static fromArray(t) {
    let e = new s14();
    if (!t.length) return e;
    for (let i = Array.isArray(t[0]) ? 1 : 0; i < t.length; ++i) {
      let r = t[i];
      if (Array.isArray(r)) for (let n = 0; n < r.length; ++n) e.addSubParam(r[n]);
      else e.addParam(r);
    }
    return e;
  }
  clone() {
    let t = new s14(this.maxLength, this.maxSubParamsLength);
    return t.params.set(this.params), t.length = this.length, t._subParams.set(this._subParams), t._subParamsLength = this._subParamsLength, t._subParamsIdx.set(this._subParamsIdx), t._rejectDigits = this._rejectDigits, t._rejectSubDigits = this._rejectSubDigits, t._digitIsSub = this._digitIsSub, t;
  }
  toArray() {
    let t = [];
    for (let e = 0; e < this.length; ++e) {
      t.push(this.params[e]);
      let i = this._subParamsIdx[e] >> 8, r = this._subParamsIdx[e] & 255;
      r - i > 0 && t.push(Array.prototype.slice.call(this._subParams, i, r));
    }
    return t;
  }
  reset() {
    this.length = 0, this._subParamsLength = 0, this._rejectDigits = false, this._rejectSubDigits = false, this._digitIsSub = false;
  }
  addParam(t) {
    if (this._digitIsSub = false, this.length >= this.maxLength) {
      this._rejectDigits = true;
      return;
    }
    if (t < -1) throw new Error("values lesser than -1 are not allowed");
    this._subParamsIdx[this.length] = this._subParamsLength << 8 | this._subParamsLength, this.params[this.length++] = t > Vi ? Vi : t;
  }
  addSubParam(t) {
    if (this._digitIsSub = true, !!this.length) {
      if (this._rejectDigits || this._subParamsLength >= this.maxSubParamsLength) {
        this._rejectSubDigits = true;
        return;
      }
      if (t < -1) throw new Error("values lesser than -1 are not allowed");
      this._subParams[this._subParamsLength++] = t > Vi ? Vi : t, this._subParamsIdx[this.length - 1]++;
    }
  }
  hasSubParams(t) {
    return (this._subParamsIdx[t] & 255) - (this._subParamsIdx[t] >> 8) > 0;
  }
  getSubParams(t) {
    let e = this._subParamsIdx[t] >> 8, i = this._subParamsIdx[t] & 255;
    return i - e > 0 ? this._subParams.subarray(e, i) : null;
  }
  getSubParamsAll() {
    let t = {};
    for (let e = 0; e < this.length; ++e) {
      let i = this._subParamsIdx[e] >> 8, r = this._subParamsIdx[e] & 255;
      r - i > 0 && (t[e] = this._subParams.slice(i, r));
    }
    return t;
  }
  addDigit(t) {
    let e;
    if (this._rejectDigits || !(e = this._digitIsSub ? this._subParamsLength : this.length) || this._digitIsSub && this._rejectSubDigits) return;
    let i = this._digitIsSub ? this._subParams : this.params, r = i[e - 1];
    i[e - 1] = ~r ? Math.min(r * 10 + t, Vi) : t;
  }
};
var qi = [];
var mn = class {
  constructor() {
    this._state = 0;
    this._active = qi;
    this._id = -1;
    this._handlers = /* @__PURE__ */ Object.create(null);
    this._handlerFb = () => {
    };
    this._stack = { paused: false, loopPosition: 0, fallThrough: false };
  }
  registerHandler(t, e) {
    this._handlers[t] === void 0 && (this._handlers[t] = []);
    let i = this._handlers[t];
    return i.push(e), { dispose: () => {
      let r = i.indexOf(e);
      r !== -1 && i.splice(r, 1);
    } };
  }
  clearHandler(t) {
    this._handlers[t] && delete this._handlers[t];
  }
  setHandlerFallback(t) {
    this._handlerFb = t;
  }
  dispose() {
    this._handlers = /* @__PURE__ */ Object.create(null), this._handlerFb = () => {
    }, this._active = qi;
  }
  reset() {
    if (this._state === 2) for (let t = this._stack.paused ? this._stack.loopPosition - 1 : this._active.length - 1; t >= 0; --t) this._active[t].end(false);
    this._stack.paused = false, this._active = qi, this._id = -1, this._state = 0;
  }
  _start() {
    if (this._active = this._handlers[this._id] || qi, !this._active.length) this._handlerFb(this._id, "START");
    else for (let t = this._active.length - 1; t >= 0; t--) this._active[t].start();
  }
  _put(t, e, i) {
    if (!this._active.length) this._handlerFb(this._id, "PUT", It(t, e, i));
    else for (let r = this._active.length - 1; r >= 0; r--) this._active[r].put(t, e, i);
  }
  start() {
    this.reset(), this._state = 1;
  }
  put(t, e, i) {
    if (this._state !== 3) {
      if (this._state === 1) for (; e < i; ) {
        let r = t[e++];
        if (r === 59) {
          this._state = 2, this._start();
          break;
        }
        if (r < 48 || 57 < r) {
          this._state = 3;
          return;
        }
        this._id === -1 && (this._id = 0), this._id = this._id * 10 + r - 48;
      }
      this._state === 2 && i - e > 0 && this._put(t, e, i);
    }
  }
  end(t, e = true) {
    if (this._state !== 0) {
      if (this._state !== 3) if (this._state === 1 && this._start(), !this._active.length) this._handlerFb(this._id, "END", t);
      else {
        let i = false, r = this._active.length - 1, n = false;
        if (this._stack.paused && (r = this._stack.loopPosition - 1, i = e, n = this._stack.fallThrough, this._stack.paused = false), !n && i === false) {
          for (; r >= 0 && (i = this._active[r].end(t), i !== true); r--) if (i instanceof Promise) return this._stack.paused = true, this._stack.loopPosition = r, this._stack.fallThrough = false, i;
          r--;
        }
        for (; r >= 0; r--) if (i = this._active[r].end(false), i instanceof Promise) return this._stack.paused = true, this._stack.loopPosition = r, this._stack.fallThrough = true, i;
      }
      this._active = qi, this._id = -1, this._state = 0;
    }
  }
};
var pe = class {
  constructor(t) {
    this._handler = t;
    this._data = "";
    this._hitLimit = false;
  }
  start() {
    this._data = "", this._hitLimit = false;
  }
  put(t, e, i) {
    this._hitLimit || (this._data += It(t, e, i), this._data.length > 1e7 && (this._data = "", this._hitLimit = true));
  }
  end(t) {
    let e = false;
    if (this._hitLimit) e = false;
    else if (t && (e = this._handler(this._data), e instanceof Promise)) return e.then((i) => (this._data = "", this._hitLimit = false, i));
    return this._data = "", this._hitLimit = false, e;
  }
};
var Yi = [];
var _n = class {
  constructor() {
    this._handlers = /* @__PURE__ */ Object.create(null);
    this._active = Yi;
    this._ident = 0;
    this._handlerFb = () => {
    };
    this._stack = { paused: false, loopPosition: 0, fallThrough: false };
  }
  dispose() {
    this._handlers = /* @__PURE__ */ Object.create(null), this._handlerFb = () => {
    }, this._active = Yi;
  }
  registerHandler(t, e) {
    this._handlers[t] === void 0 && (this._handlers[t] = []);
    let i = this._handlers[t];
    return i.push(e), { dispose: () => {
      let r = i.indexOf(e);
      r !== -1 && i.splice(r, 1);
    } };
  }
  clearHandler(t) {
    this._handlers[t] && delete this._handlers[t];
  }
  setHandlerFallback(t) {
    this._handlerFb = t;
  }
  reset() {
    if (this._active.length) for (let t = this._stack.paused ? this._stack.loopPosition - 1 : this._active.length - 1; t >= 0; --t) this._active[t].unhook(false);
    this._stack.paused = false, this._active = Yi, this._ident = 0;
  }
  hook(t, e) {
    if (this.reset(), this._ident = t, this._active = this._handlers[t] || Yi, !this._active.length) this._handlerFb(this._ident, "HOOK", e);
    else for (let i = this._active.length - 1; i >= 0; i--) this._active[i].hook(e);
  }
  put(t, e, i) {
    if (!this._active.length) this._handlerFb(this._ident, "PUT", It(t, e, i));
    else for (let r = this._active.length - 1; r >= 0; r--) this._active[r].put(t, e, i);
  }
  unhook(t, e = true) {
    if (!this._active.length) this._handlerFb(this._ident, "UNHOOK", t);
    else {
      let i = false, r = this._active.length - 1, n = false;
      if (this._stack.paused && (r = this._stack.loopPosition - 1, i = e, n = this._stack.fallThrough, this._stack.paused = false), !n && i === false) {
        for (; r >= 0 && (i = this._active[r].unhook(t), i !== true); r--) if (i instanceof Promise) return this._stack.paused = true, this._stack.loopPosition = r, this._stack.fallThrough = false, i;
        r--;
      }
      for (; r >= 0; r--) if (i = this._active[r].unhook(false), i instanceof Promise) return this._stack.paused = true, this._stack.loopPosition = r, this._stack.fallThrough = true, i;
    }
    this._active = Yi, this._ident = 0;
  }
};
var ji = new ci();
ji.addParam(0);
var Xi = class {
  constructor(t) {
    this._handler = t;
    this._data = "";
    this._params = ji;
    this._hitLimit = false;
  }
  hook(t) {
    this._params = t.length > 1 || t.params[0] ? t.clone() : ji, this._data = "", this._hitLimit = false;
  }
  put(t, e, i) {
    this._hitLimit || (this._data += It(t, e, i), this._data.length > 1e7 && (this._data = "", this._hitLimit = true));
  }
  unhook(t) {
    let e = false;
    if (this._hitLimit) e = false;
    else if (t && (e = this._handler(this._data, this._params), e instanceof Promise)) return e.then((i) => (this._params = ji, this._data = "", this._hitLimit = false, i));
    return this._params = ji, this._data = "", this._hitLimit = false, e;
  }
};
var Fs = class {
  constructor(t) {
    this.table = new Uint8Array(t);
  }
  setDefault(t, e) {
    this.table.fill(t << 4 | e);
  }
  add(t, e, i, r) {
    this.table[e << 8 | t] = i << 4 | r;
  }
  addMany(t, e, i, r) {
    for (let n = 0; n < t.length; n++) this.table[e << 8 | t[n]] = i << 4 | r;
  }
};
var ke = 160;
var hc = (function() {
  let s15 = new Fs(4095), e = Array.apply(null, Array(256)).map((a, u) => u), i = (a, u) => e.slice(a, u), r = i(32, 127), n = i(0, 24);
  n.push(25), n.push.apply(n, i(28, 32));
  let o2 = i(0, 14), l;
  s15.setDefault(1, 0), s15.addMany(r, 0, 2, 0);
  for (l in o2) s15.addMany([24, 26, 153, 154], l, 3, 0), s15.addMany(i(128, 144), l, 3, 0), s15.addMany(i(144, 152), l, 3, 0), s15.add(156, l, 0, 0), s15.add(27, l, 11, 1), s15.add(157, l, 4, 8), s15.addMany([152, 158, 159], l, 0, 7), s15.add(155, l, 11, 3), s15.add(144, l, 11, 9);
  return s15.addMany(n, 0, 3, 0), s15.addMany(n, 1, 3, 1), s15.add(127, 1, 0, 1), s15.addMany(n, 8, 0, 8), s15.addMany(n, 3, 3, 3), s15.add(127, 3, 0, 3), s15.addMany(n, 4, 3, 4), s15.add(127, 4, 0, 4), s15.addMany(n, 6, 3, 6), s15.addMany(n, 5, 3, 5), s15.add(127, 5, 0, 5), s15.addMany(n, 2, 3, 2), s15.add(127, 2, 0, 2), s15.add(93, 1, 4, 8), s15.addMany(r, 8, 5, 8), s15.add(127, 8, 5, 8), s15.addMany([156, 27, 24, 26, 7], 8, 6, 0), s15.addMany(i(28, 32), 8, 0, 8), s15.addMany([88, 94, 95], 1, 0, 7), s15.addMany(r, 7, 0, 7), s15.addMany(n, 7, 0, 7), s15.add(156, 7, 0, 0), s15.add(127, 7, 0, 7), s15.add(91, 1, 11, 3), s15.addMany(i(64, 127), 3, 7, 0), s15.addMany(i(48, 60), 3, 8, 4), s15.addMany([60, 61, 62, 63], 3, 9, 4), s15.addMany(i(48, 60), 4, 8, 4), s15.addMany(i(64, 127), 4, 7, 0), s15.addMany([60, 61, 62, 63], 4, 0, 6), s15.addMany(i(32, 64), 6, 0, 6), s15.add(127, 6, 0, 6), s15.addMany(i(64, 127), 6, 0, 0), s15.addMany(i(32, 48), 3, 9, 5), s15.addMany(i(32, 48), 5, 9, 5), s15.addMany(i(48, 64), 5, 0, 6), s15.addMany(i(64, 127), 5, 7, 0), s15.addMany(i(32, 48), 4, 9, 5), s15.addMany(i(32, 48), 1, 9, 2), s15.addMany(i(32, 48), 2, 9, 2), s15.addMany(i(48, 127), 2, 10, 0), s15.addMany(i(48, 80), 1, 10, 0), s15.addMany(i(81, 88), 1, 10, 0), s15.addMany([89, 90, 92], 1, 10, 0), s15.addMany(i(96, 127), 1, 10, 0), s15.add(80, 1, 11, 9), s15.addMany(n, 9, 0, 9), s15.add(127, 9, 0, 9), s15.addMany(i(28, 32), 9, 0, 9), s15.addMany(i(32, 48), 9, 9, 12), s15.addMany(i(48, 60), 9, 8, 10), s15.addMany([60, 61, 62, 63], 9, 9, 10), s15.addMany(n, 11, 0, 11), s15.addMany(i(32, 128), 11, 0, 11), s15.addMany(i(28, 32), 11, 0, 11), s15.addMany(n, 10, 0, 10), s15.add(127, 10, 0, 10), s15.addMany(i(28, 32), 10, 0, 10), s15.addMany(i(48, 60), 10, 8, 10), s15.addMany([60, 61, 62, 63], 10, 0, 11), s15.addMany(i(32, 48), 10, 9, 12), s15.addMany(n, 12, 0, 12), s15.add(127, 12, 0, 12), s15.addMany(i(28, 32), 12, 0, 12), s15.addMany(i(32, 48), 12, 9, 12), s15.addMany(i(48, 64), 12, 0, 11), s15.addMany(i(64, 127), 12, 12, 13), s15.addMany(i(64, 127), 10, 12, 13), s15.addMany(i(64, 127), 9, 12, 13), s15.addMany(n, 13, 13, 13), s15.addMany(r, 13, 13, 13), s15.add(127, 13, 0, 13), s15.addMany([27, 156, 24, 26], 13, 14, 0), s15.add(ke, 0, 2, 0), s15.add(ke, 8, 5, 8), s15.add(ke, 6, 0, 6), s15.add(ke, 11, 0, 11), s15.add(ke, 13, 13, 13), s15;
})();
var bn = class extends D {
  constructor(e = hc) {
    super();
    this._transitions = e;
    this._parseStack = { state: 0, handlers: [], handlerPos: 0, transition: 0, chunkPos: 0 };
    this.initialState = 0, this.currentState = this.initialState, this._params = new ci(), this._params.addParam(0), this._collect = 0, this.precedingJoinState = 0, this._printHandlerFb = (i, r, n) => {
    }, this._executeHandlerFb = (i) => {
    }, this._csiHandlerFb = (i, r) => {
    }, this._escHandlerFb = (i) => {
    }, this._errorHandlerFb = (i) => i, this._printHandler = this._printHandlerFb, this._executeHandlers = /* @__PURE__ */ Object.create(null), this._csiHandlers = /* @__PURE__ */ Object.create(null), this._escHandlers = /* @__PURE__ */ Object.create(null), this._register(C(() => {
      this._csiHandlers = /* @__PURE__ */ Object.create(null), this._executeHandlers = /* @__PURE__ */ Object.create(null), this._escHandlers = /* @__PURE__ */ Object.create(null);
    })), this._oscParser = this._register(new mn()), this._dcsParser = this._register(new _n()), this._errorHandler = this._errorHandlerFb, this.registerEscHandler({ final: "\\" }, () => true);
  }
  _identifier(e, i = [64, 126]) {
    let r = 0;
    if (e.prefix) {
      if (e.prefix.length > 1) throw new Error("only one byte as prefix supported");
      if (r = e.prefix.charCodeAt(0), r && 60 > r || r > 63) throw new Error("prefix must be in range 0x3c .. 0x3f");
    }
    if (e.intermediates) {
      if (e.intermediates.length > 2) throw new Error("only two bytes as intermediates are supported");
      for (let o2 = 0; o2 < e.intermediates.length; ++o2) {
        let l = e.intermediates.charCodeAt(o2);
        if (32 > l || l > 47) throw new Error("intermediate must be in range 0x20 .. 0x2f");
        r <<= 8, r |= l;
      }
    }
    if (e.final.length !== 1) throw new Error("final must be a single byte");
    let n = e.final.charCodeAt(0);
    if (i[0] > n || n > i[1]) throw new Error(`final must be in range ${i[0]} .. ${i[1]}`);
    return r <<= 8, r |= n, r;
  }
  identToString(e) {
    let i = [];
    for (; e; ) i.push(String.fromCharCode(e & 255)), e >>= 8;
    return i.reverse().join("");
  }
  setPrintHandler(e) {
    this._printHandler = e;
  }
  clearPrintHandler() {
    this._printHandler = this._printHandlerFb;
  }
  registerEscHandler(e, i) {
    let r = this._identifier(e, [48, 126]);
    this._escHandlers[r] === void 0 && (this._escHandlers[r] = []);
    let n = this._escHandlers[r];
    return n.push(i), { dispose: () => {
      let o2 = n.indexOf(i);
      o2 !== -1 && n.splice(o2, 1);
    } };
  }
  clearEscHandler(e) {
    this._escHandlers[this._identifier(e, [48, 126])] && delete this._escHandlers[this._identifier(e, [48, 126])];
  }
  setEscHandlerFallback(e) {
    this._escHandlerFb = e;
  }
  setExecuteHandler(e, i) {
    this._executeHandlers[e.charCodeAt(0)] = i;
  }
  clearExecuteHandler(e) {
    this._executeHandlers[e.charCodeAt(0)] && delete this._executeHandlers[e.charCodeAt(0)];
  }
  setExecuteHandlerFallback(e) {
    this._executeHandlerFb = e;
  }
  registerCsiHandler(e, i) {
    let r = this._identifier(e);
    this._csiHandlers[r] === void 0 && (this._csiHandlers[r] = []);
    let n = this._csiHandlers[r];
    return n.push(i), { dispose: () => {
      let o2 = n.indexOf(i);
      o2 !== -1 && n.splice(o2, 1);
    } };
  }
  clearCsiHandler(e) {
    this._csiHandlers[this._identifier(e)] && delete this._csiHandlers[this._identifier(e)];
  }
  setCsiHandlerFallback(e) {
    this._csiHandlerFb = e;
  }
  registerDcsHandler(e, i) {
    return this._dcsParser.registerHandler(this._identifier(e), i);
  }
  clearDcsHandler(e) {
    this._dcsParser.clearHandler(this._identifier(e));
  }
  setDcsHandlerFallback(e) {
    this._dcsParser.setHandlerFallback(e);
  }
  registerOscHandler(e, i) {
    return this._oscParser.registerHandler(e, i);
  }
  clearOscHandler(e) {
    this._oscParser.clearHandler(e);
  }
  setOscHandlerFallback(e) {
    this._oscParser.setHandlerFallback(e);
  }
  setErrorHandler(e) {
    this._errorHandler = e;
  }
  clearErrorHandler() {
    this._errorHandler = this._errorHandlerFb;
  }
  reset() {
    this.currentState = this.initialState, this._oscParser.reset(), this._dcsParser.reset(), this._params.reset(), this._params.addParam(0), this._collect = 0, this.precedingJoinState = 0, this._parseStack.state !== 0 && (this._parseStack.state = 2, this._parseStack.handlers = []);
  }
  _preserveStack(e, i, r, n, o2) {
    this._parseStack.state = e, this._parseStack.handlers = i, this._parseStack.handlerPos = r, this._parseStack.transition = n, this._parseStack.chunkPos = o2;
  }
  parse(e, i, r) {
    let n = 0, o2 = 0, l = 0, a;
    if (this._parseStack.state) if (this._parseStack.state === 2) this._parseStack.state = 0, l = this._parseStack.chunkPos + 1;
    else {
      if (r === void 0 || this._parseStack.state === 1) throw this._parseStack.state = 1, new Error("improper continuation due to previous async handler, giving up parsing");
      let u = this._parseStack.handlers, h3 = this._parseStack.handlerPos - 1;
      switch (this._parseStack.state) {
        case 3:
          if (r === false && h3 > -1) {
            for (; h3 >= 0 && (a = u[h3](this._params), a !== true); h3--) if (a instanceof Promise) return this._parseStack.handlerPos = h3, a;
          }
          this._parseStack.handlers = [];
          break;
        case 4:
          if (r === false && h3 > -1) {
            for (; h3 >= 0 && (a = u[h3](), a !== true); h3--) if (a instanceof Promise) return this._parseStack.handlerPos = h3, a;
          }
          this._parseStack.handlers = [];
          break;
        case 6:
          if (n = e[this._parseStack.chunkPos], a = this._dcsParser.unhook(n !== 24 && n !== 26, r), a) return a;
          n === 27 && (this._parseStack.transition |= 1), this._params.reset(), this._params.addParam(0), this._collect = 0;
          break;
        case 5:
          if (n = e[this._parseStack.chunkPos], a = this._oscParser.end(n !== 24 && n !== 26, r), a) return a;
          n === 27 && (this._parseStack.transition |= 1), this._params.reset(), this._params.addParam(0), this._collect = 0;
          break;
      }
      this._parseStack.state = 0, l = this._parseStack.chunkPos + 1, this.precedingJoinState = 0, this.currentState = this._parseStack.transition & 15;
    }
    for (let u = l; u < i; ++u) {
      switch (n = e[u], o2 = this._transitions.table[this.currentState << 8 | (n < 160 ? n : ke)], o2 >> 4) {
        case 2:
          for (let m = u + 1; ; ++m) {
            if (m >= i || (n = e[m]) < 32 || n > 126 && n < ke) {
              this._printHandler(e, u, m), u = m - 1;
              break;
            }
            if (++m >= i || (n = e[m]) < 32 || n > 126 && n < ke) {
              this._printHandler(e, u, m), u = m - 1;
              break;
            }
            if (++m >= i || (n = e[m]) < 32 || n > 126 && n < ke) {
              this._printHandler(e, u, m), u = m - 1;
              break;
            }
            if (++m >= i || (n = e[m]) < 32 || n > 126 && n < ke) {
              this._printHandler(e, u, m), u = m - 1;
              break;
            }
          }
          break;
        case 3:
          this._executeHandlers[n] ? this._executeHandlers[n]() : this._executeHandlerFb(n), this.precedingJoinState = 0;
          break;
        case 0:
          break;
        case 1:
          if (this._errorHandler({ position: u, code: n, currentState: this.currentState, collect: this._collect, params: this._params, abort: false }).abort) return;
          break;
        case 7:
          let c = this._csiHandlers[this._collect << 8 | n], d = c ? c.length - 1 : -1;
          for (; d >= 0 && (a = c[d](this._params), a !== true); d--) if (a instanceof Promise) return this._preserveStack(3, c, d, o2, u), a;
          d < 0 && this._csiHandlerFb(this._collect << 8 | n, this._params), this.precedingJoinState = 0;
          break;
        case 8:
          do
            switch (n) {
              case 59:
                this._params.addParam(0);
                break;
              case 58:
                this._params.addSubParam(-1);
                break;
              default:
                this._params.addDigit(n - 48);
            }
          while (++u < i && (n = e[u]) > 47 && n < 60);
          u--;
          break;
        case 9:
          this._collect <<= 8, this._collect |= n;
          break;
        case 10:
          let _2 = this._escHandlers[this._collect << 8 | n], p = _2 ? _2.length - 1 : -1;
          for (; p >= 0 && (a = _2[p](), a !== true); p--) if (a instanceof Promise) return this._preserveStack(4, _2, p, o2, u), a;
          p < 0 && this._escHandlerFb(this._collect << 8 | n), this.precedingJoinState = 0;
          break;
        case 11:
          this._params.reset(), this._params.addParam(0), this._collect = 0;
          break;
        case 12:
          this._dcsParser.hook(this._collect << 8 | n, this._params);
          break;
        case 13:
          for (let m = u + 1; ; ++m) if (m >= i || (n = e[m]) === 24 || n === 26 || n === 27 || n > 127 && n < ke) {
            this._dcsParser.put(e, u, m), u = m - 1;
            break;
          }
          break;
        case 14:
          if (a = this._dcsParser.unhook(n !== 24 && n !== 26), a) return this._preserveStack(6, [], 0, o2, u), a;
          n === 27 && (o2 |= 1), this._params.reset(), this._params.addParam(0), this._collect = 0, this.precedingJoinState = 0;
          break;
        case 4:
          this._oscParser.start();
          break;
        case 5:
          for (let m = u + 1; ; m++) if (m >= i || (n = e[m]) < 32 || n > 127 && n < ke) {
            this._oscParser.put(e, u, m), u = m - 1;
            break;
          }
          break;
        case 6:
          if (a = this._oscParser.end(n !== 24 && n !== 26), a) return this._preserveStack(5, [], 0, o2, u), a;
          n === 27 && (o2 |= 1), this._params.reset(), this._params.addParam(0), this._collect = 0, this.precedingJoinState = 0;
          break;
      }
      this.currentState = o2 & 15;
    }
  }
};
var dc = /^([\da-f])\/([\da-f])\/([\da-f])$|^([\da-f]{2})\/([\da-f]{2})\/([\da-f]{2})$|^([\da-f]{3})\/([\da-f]{3})\/([\da-f]{3})$|^([\da-f]{4})\/([\da-f]{4})\/([\da-f]{4})$/;
var fc = /^[\da-f]+$/;
function Ws(s15) {
  if (!s15) return;
  let t = s15.toLowerCase();
  if (t.indexOf("rgb:") === 0) {
    t = t.slice(4);
    let e = dc.exec(t);
    if (e) {
      let i = e[1] ? 15 : e[4] ? 255 : e[7] ? 4095 : 65535;
      return [Math.round(parseInt(e[1] || e[4] || e[7] || e[10], 16) / i * 255), Math.round(parseInt(e[2] || e[5] || e[8] || e[11], 16) / i * 255), Math.round(parseInt(e[3] || e[6] || e[9] || e[12], 16) / i * 255)];
    }
  } else if (t.indexOf("#") === 0 && (t = t.slice(1), fc.exec(t) && [3, 6, 9, 12].includes(t.length))) {
    let e = t.length / 3, i = [0, 0, 0];
    for (let r = 0; r < 3; ++r) {
      let n = parseInt(t.slice(e * r, e * r + e), 16);
      i[r] = e === 1 ? n << 4 : e === 2 ? n : e === 3 ? n >> 4 : n >> 8;
    }
    return i;
  }
}
function Hs(s15, t) {
  let e = s15.toString(16), i = e.length < 2 ? "0" + e : e;
  switch (t) {
    case 4:
      return e[0];
    case 8:
      return i;
    case 12:
      return (i + i).slice(0, 3);
    default:
      return i + i;
  }
}
function ml(s15, t = 16) {
  let [e, i, r] = s15;
  return `rgb:${Hs(e, t)}/${Hs(i, t)}/${Hs(r, t)}`;
}
var mc = { "(": 0, ")": 1, "*": 2, "+": 3, "-": 1, ".": 2 };
var ut = 131072;
var _l = 10;
function bl(s15, t) {
  if (s15 > 24) return t.setWinLines || false;
  switch (s15) {
    case 1:
      return !!t.restoreWin;
    case 2:
      return !!t.minimizeWin;
    case 3:
      return !!t.setWinPosition;
    case 4:
      return !!t.setWinSizePixels;
    case 5:
      return !!t.raiseWin;
    case 6:
      return !!t.lowerWin;
    case 7:
      return !!t.refreshWin;
    case 8:
      return !!t.setWinSizeChars;
    case 9:
      return !!t.maximizeWin;
    case 10:
      return !!t.fullscreenWin;
    case 11:
      return !!t.getWinState;
    case 13:
      return !!t.getWinPosition;
    case 14:
      return !!t.getWinSizePixels;
    case 15:
      return !!t.getScreenSizePixels;
    case 16:
      return !!t.getCellSizePixels;
    case 18:
      return !!t.getWinSizeChars;
    case 19:
      return !!t.getScreenSizeChars;
    case 20:
      return !!t.getIconTitle;
    case 21:
      return !!t.getWinTitle;
    case 22:
      return !!t.pushTitle;
    case 23:
      return !!t.popTitle;
    case 24:
      return !!t.setWinLines;
  }
  return false;
}
var vl = 5e3;
var gl = 0;
var vn = class extends D {
  constructor(e, i, r, n, o2, l, a, u, h3 = new bn()) {
    super();
    this._bufferService = e;
    this._charsetService = i;
    this._coreService = r;
    this._logService = n;
    this._optionsService = o2;
    this._oscLinkService = l;
    this._coreMouseService = a;
    this._unicodeService = u;
    this._parser = h3;
    this._parseBuffer = new Uint32Array(4096);
    this._stringDecoder = new er();
    this._utf8Decoder = new tr();
    this._windowTitle = "";
    this._iconName = "";
    this._windowTitleStack = [];
    this._iconNameStack = [];
    this._curAttrData = X.clone();
    this._eraseAttrDataInternal = X.clone();
    this._onRequestBell = this._register(new v());
    this.onRequestBell = this._onRequestBell.event;
    this._onRequestRefreshRows = this._register(new v());
    this.onRequestRefreshRows = this._onRequestRefreshRows.event;
    this._onRequestReset = this._register(new v());
    this.onRequestReset = this._onRequestReset.event;
    this._onRequestSendFocus = this._register(new v());
    this.onRequestSendFocus = this._onRequestSendFocus.event;
    this._onRequestSyncScrollBar = this._register(new v());
    this.onRequestSyncScrollBar = this._onRequestSyncScrollBar.event;
    this._onRequestWindowsOptionsReport = this._register(new v());
    this.onRequestWindowsOptionsReport = this._onRequestWindowsOptionsReport.event;
    this._onA11yChar = this._register(new v());
    this.onA11yChar = this._onA11yChar.event;
    this._onA11yTab = this._register(new v());
    this.onA11yTab = this._onA11yTab.event;
    this._onCursorMove = this._register(new v());
    this.onCursorMove = this._onCursorMove.event;
    this._onLineFeed = this._register(new v());
    this.onLineFeed = this._onLineFeed.event;
    this._onScroll = this._register(new v());
    this.onScroll = this._onScroll.event;
    this._onTitleChange = this._register(new v());
    this.onTitleChange = this._onTitleChange.event;
    this._onColor = this._register(new v());
    this.onColor = this._onColor.event;
    this._parseStack = { paused: false, cursorStartX: 0, cursorStartY: 0, decodedLength: 0, position: 0 };
    this._specialColors = [256, 257, 258];
    this._register(this._parser), this._dirtyRowTracker = new Zi(this._bufferService), this._activeBuffer = this._bufferService.buffer, this._register(this._bufferService.buffers.onBufferActivate((c) => this._activeBuffer = c.activeBuffer)), this._parser.setCsiHandlerFallback((c, d) => {
      this._logService.debug("Unknown CSI code: ", { identifier: this._parser.identToString(c), params: d.toArray() });
    }), this._parser.setEscHandlerFallback((c) => {
      this._logService.debug("Unknown ESC code: ", { identifier: this._parser.identToString(c) });
    }), this._parser.setExecuteHandlerFallback((c) => {
      this._logService.debug("Unknown EXECUTE code: ", { code: c });
    }), this._parser.setOscHandlerFallback((c, d, _2) => {
      this._logService.debug("Unknown OSC code: ", { identifier: c, action: d, data: _2 });
    }), this._parser.setDcsHandlerFallback((c, d, _2) => {
      d === "HOOK" && (_2 = _2.toArray()), this._logService.debug("Unknown DCS code: ", { identifier: this._parser.identToString(c), action: d, payload: _2 });
    }), this._parser.setPrintHandler((c, d, _2) => this.print(c, d, _2)), this._parser.registerCsiHandler({ final: "@" }, (c) => this.insertChars(c)), this._parser.registerCsiHandler({ intermediates: " ", final: "@" }, (c) => this.scrollLeft(c)), this._parser.registerCsiHandler({ final: "A" }, (c) => this.cursorUp(c)), this._parser.registerCsiHandler({ intermediates: " ", final: "A" }, (c) => this.scrollRight(c)), this._parser.registerCsiHandler({ final: "B" }, (c) => this.cursorDown(c)), this._parser.registerCsiHandler({ final: "C" }, (c) => this.cursorForward(c)), this._parser.registerCsiHandler({ final: "D" }, (c) => this.cursorBackward(c)), this._parser.registerCsiHandler({ final: "E" }, (c) => this.cursorNextLine(c)), this._parser.registerCsiHandler({ final: "F" }, (c) => this.cursorPrecedingLine(c)), this._parser.registerCsiHandler({ final: "G" }, (c) => this.cursorCharAbsolute(c)), this._parser.registerCsiHandler({ final: "H" }, (c) => this.cursorPosition(c)), this._parser.registerCsiHandler({ final: "I" }, (c) => this.cursorForwardTab(c)), this._parser.registerCsiHandler({ final: "J" }, (c) => this.eraseInDisplay(c, false)), this._parser.registerCsiHandler({ prefix: "?", final: "J" }, (c) => this.eraseInDisplay(c, true)), this._parser.registerCsiHandler({ final: "K" }, (c) => this.eraseInLine(c, false)), this._parser.registerCsiHandler({ prefix: "?", final: "K" }, (c) => this.eraseInLine(c, true)), this._parser.registerCsiHandler({ final: "L" }, (c) => this.insertLines(c)), this._parser.registerCsiHandler({ final: "M" }, (c) => this.deleteLines(c)), this._parser.registerCsiHandler({ final: "P" }, (c) => this.deleteChars(c)), this._parser.registerCsiHandler({ final: "S" }, (c) => this.scrollUp(c)), this._parser.registerCsiHandler({ final: "T" }, (c) => this.scrollDown(c)), this._parser.registerCsiHandler({ final: "X" }, (c) => this.eraseChars(c)), this._parser.registerCsiHandler({ final: "Z" }, (c) => this.cursorBackwardTab(c)), this._parser.registerCsiHandler({ final: "`" }, (c) => this.charPosAbsolute(c)), this._parser.registerCsiHandler({ final: "a" }, (c) => this.hPositionRelative(c)), this._parser.registerCsiHandler({ final: "b" }, (c) => this.repeatPrecedingCharacter(c)), this._parser.registerCsiHandler({ final: "c" }, (c) => this.sendDeviceAttributesPrimary(c)), this._parser.registerCsiHandler({ prefix: ">", final: "c" }, (c) => this.sendDeviceAttributesSecondary(c)), this._parser.registerCsiHandler({ final: "d" }, (c) => this.linePosAbsolute(c)), this._parser.registerCsiHandler({ final: "e" }, (c) => this.vPositionRelative(c)), this._parser.registerCsiHandler({ final: "f" }, (c) => this.hVPosition(c)), this._parser.registerCsiHandler({ final: "g" }, (c) => this.tabClear(c)), this._parser.registerCsiHandler({ final: "h" }, (c) => this.setMode(c)), this._parser.registerCsiHandler({ prefix: "?", final: "h" }, (c) => this.setModePrivate(c)), this._parser.registerCsiHandler({ final: "l" }, (c) => this.resetMode(c)), this._parser.registerCsiHandler({ prefix: "?", final: "l" }, (c) => this.resetModePrivate(c)), this._parser.registerCsiHandler({ final: "m" }, (c) => this.charAttributes(c)), this._parser.registerCsiHandler({ final: "n" }, (c) => this.deviceStatus(c)), this._parser.registerCsiHandler({ prefix: "?", final: "n" }, (c) => this.deviceStatusPrivate(c)), this._parser.registerCsiHandler({ intermediates: "!", final: "p" }, (c) => this.softReset(c)), this._parser.registerCsiHandler({ intermediates: " ", final: "q" }, (c) => this.setCursorStyle(c)), this._parser.registerCsiHandler({ final: "r" }, (c) => this.setScrollRegion(c)), this._parser.registerCsiHandler({ final: "s" }, (c) => this.saveCursor(c)), this._parser.registerCsiHandler({ final: "t" }, (c) => this.windowOptions(c)), this._parser.registerCsiHandler({ final: "u" }, (c) => this.restoreCursor(c)), this._parser.registerCsiHandler({ intermediates: "'", final: "}" }, (c) => this.insertColumns(c)), this._parser.registerCsiHandler({ intermediates: "'", final: "~" }, (c) => this.deleteColumns(c)), this._parser.registerCsiHandler({ intermediates: '"', final: "q" }, (c) => this.selectProtected(c)), this._parser.registerCsiHandler({ intermediates: "$", final: "p" }, (c) => this.requestMode(c, true)), this._parser.registerCsiHandler({ prefix: "?", intermediates: "$", final: "p" }, (c) => this.requestMode(c, false)), this._parser.setExecuteHandler(b.BEL, () => this.bell()), this._parser.setExecuteHandler(b.LF, () => this.lineFeed()), this._parser.setExecuteHandler(b.VT, () => this.lineFeed()), this._parser.setExecuteHandler(b.FF, () => this.lineFeed()), this._parser.setExecuteHandler(b.CR, () => this.carriageReturn()), this._parser.setExecuteHandler(b.BS, () => this.backspace()), this._parser.setExecuteHandler(b.HT, () => this.tab()), this._parser.setExecuteHandler(b.SO, () => this.shiftOut()), this._parser.setExecuteHandler(b.SI, () => this.shiftIn()), this._parser.setExecuteHandler(Ai.IND, () => this.index()), this._parser.setExecuteHandler(Ai.NEL, () => this.nextLine()), this._parser.setExecuteHandler(Ai.HTS, () => this.tabSet()), this._parser.registerOscHandler(0, new pe((c) => (this.setTitle(c), this.setIconName(c), true))), this._parser.registerOscHandler(1, new pe((c) => this.setIconName(c))), this._parser.registerOscHandler(2, new pe((c) => this.setTitle(c))), this._parser.registerOscHandler(4, new pe((c) => this.setOrReportIndexedColor(c))), this._parser.registerOscHandler(8, new pe((c) => this.setHyperlink(c))), this._parser.registerOscHandler(10, new pe((c) => this.setOrReportFgColor(c))), this._parser.registerOscHandler(11, new pe((c) => this.setOrReportBgColor(c))), this._parser.registerOscHandler(12, new pe((c) => this.setOrReportCursorColor(c))), this._parser.registerOscHandler(104, new pe((c) => this.restoreIndexedColor(c))), this._parser.registerOscHandler(110, new pe((c) => this.restoreFgColor(c))), this._parser.registerOscHandler(111, new pe((c) => this.restoreBgColor(c))), this._parser.registerOscHandler(112, new pe((c) => this.restoreCursorColor(c))), this._parser.registerEscHandler({ final: "7" }, () => this.saveCursor()), this._parser.registerEscHandler({ final: "8" }, () => this.restoreCursor()), this._parser.registerEscHandler({ final: "D" }, () => this.index()), this._parser.registerEscHandler({ final: "E" }, () => this.nextLine()), this._parser.registerEscHandler({ final: "H" }, () => this.tabSet()), this._parser.registerEscHandler({ final: "M" }, () => this.reverseIndex()), this._parser.registerEscHandler({ final: "=" }, () => this.keypadApplicationMode()), this._parser.registerEscHandler({ final: ">" }, () => this.keypadNumericMode()), this._parser.registerEscHandler({ final: "c" }, () => this.fullReset()), this._parser.registerEscHandler({ final: "n" }, () => this.setgLevel(2)), this._parser.registerEscHandler({ final: "o" }, () => this.setgLevel(3)), this._parser.registerEscHandler({ final: "|" }, () => this.setgLevel(3)), this._parser.registerEscHandler({ final: "}" }, () => this.setgLevel(2)), this._parser.registerEscHandler({ final: "~" }, () => this.setgLevel(1)), this._parser.registerEscHandler({ intermediates: "%", final: "@" }, () => this.selectDefaultCharset()), this._parser.registerEscHandler({ intermediates: "%", final: "G" }, () => this.selectDefaultCharset());
    for (let c in ne) this._parser.registerEscHandler({ intermediates: "(", final: c }, () => this.selectCharset("(" + c)), this._parser.registerEscHandler({ intermediates: ")", final: c }, () => this.selectCharset(")" + c)), this._parser.registerEscHandler({ intermediates: "*", final: c }, () => this.selectCharset("*" + c)), this._parser.registerEscHandler({ intermediates: "+", final: c }, () => this.selectCharset("+" + c)), this._parser.registerEscHandler({ intermediates: "-", final: c }, () => this.selectCharset("-" + c)), this._parser.registerEscHandler({ intermediates: ".", final: c }, () => this.selectCharset("." + c)), this._parser.registerEscHandler({ intermediates: "/", final: c }, () => this.selectCharset("/" + c));
    this._parser.registerEscHandler({ intermediates: "#", final: "8" }, () => this.screenAlignmentPattern()), this._parser.setErrorHandler((c) => (this._logService.error("Parsing error: ", c), c)), this._parser.registerDcsHandler({ intermediates: "$", final: "q" }, new Xi((c, d) => this.requestStatusString(c, d)));
  }
  getAttrData() {
    return this._curAttrData;
  }
  _preserveStack(e, i, r, n) {
    this._parseStack.paused = true, this._parseStack.cursorStartX = e, this._parseStack.cursorStartY = i, this._parseStack.decodedLength = r, this._parseStack.position = n;
  }
  _logSlowResolvingAsync(e) {
    this._logService.logLevel <= 3 && Promise.race([e, new Promise((i, r) => setTimeout(() => r("#SLOW_TIMEOUT"), vl))]).catch((i) => {
      if (i !== "#SLOW_TIMEOUT") throw i;
      console.warn(`async parser handler taking longer than ${vl} ms`);
    });
  }
  _getCurrentLinkId() {
    return this._curAttrData.extended.urlId;
  }
  parse(e, i) {
    let r, n = this._activeBuffer.x, o2 = this._activeBuffer.y, l = 0, a = this._parseStack.paused;
    if (a) {
      if (r = this._parser.parse(this._parseBuffer, this._parseStack.decodedLength, i)) return this._logSlowResolvingAsync(r), r;
      n = this._parseStack.cursorStartX, o2 = this._parseStack.cursorStartY, this._parseStack.paused = false, e.length > ut && (l = this._parseStack.position + ut);
    }
    if (this._logService.logLevel <= 1 && this._logService.debug(`parsing data ${typeof e == "string" ? ` "${e}"` : ` "${Array.prototype.map.call(e, (c) => String.fromCharCode(c)).join("")}"`}`), this._logService.logLevel === 0 && this._logService.trace("parsing data (codes)", typeof e == "string" ? e.split("").map((c) => c.charCodeAt(0)) : e), this._parseBuffer.length < e.length && this._parseBuffer.length < ut && (this._parseBuffer = new Uint32Array(Math.min(e.length, ut))), a || this._dirtyRowTracker.clearRange(), e.length > ut) for (let c = l; c < e.length; c += ut) {
      let d = c + ut < e.length ? c + ut : e.length, _2 = typeof e == "string" ? this._stringDecoder.decode(e.substring(c, d), this._parseBuffer) : this._utf8Decoder.decode(e.subarray(c, d), this._parseBuffer);
      if (r = this._parser.parse(this._parseBuffer, _2)) return this._preserveStack(n, o2, _2, c), this._logSlowResolvingAsync(r), r;
    }
    else if (!a) {
      let c = typeof e == "string" ? this._stringDecoder.decode(e, this._parseBuffer) : this._utf8Decoder.decode(e, this._parseBuffer);
      if (r = this._parser.parse(this._parseBuffer, c)) return this._preserveStack(n, o2, c, 0), this._logSlowResolvingAsync(r), r;
    }
    (this._activeBuffer.x !== n || this._activeBuffer.y !== o2) && this._onCursorMove.fire();
    let u = this._dirtyRowTracker.end + (this._bufferService.buffer.ybase - this._bufferService.buffer.ydisp), h3 = this._dirtyRowTracker.start + (this._bufferService.buffer.ybase - this._bufferService.buffer.ydisp);
    h3 < this._bufferService.rows && this._onRequestRefreshRows.fire({ start: Math.min(h3, this._bufferService.rows - 1), end: Math.min(u, this._bufferService.rows - 1) });
  }
  print(e, i, r) {
    let n, o2, l = this._charsetService.charset, a = this._optionsService.rawOptions.screenReaderMode, u = this._bufferService.cols, h3 = this._coreService.decPrivateModes.wraparound, c = this._coreService.modes.insertMode, d = this._curAttrData, _2 = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
    this._dirtyRowTracker.markDirty(this._activeBuffer.y), this._activeBuffer.x && r - i > 0 && _2.getWidth(this._activeBuffer.x - 1) === 2 && _2.setCellFromCodepoint(this._activeBuffer.x - 1, 0, 1, d);
    let p = this._parser.precedingJoinState;
    for (let m = i; m < r; ++m) {
      if (n = e[m], n < 127 && l) {
        let O = l[String.fromCharCode(n)];
        O && (n = O.charCodeAt(0));
      }
      let f = this._unicodeService.charProperties(n, p);
      o2 = Ae.extractWidth(f);
      let A = Ae.extractShouldJoin(f), R = A ? Ae.extractWidth(p) : 0;
      if (p = f, a && this._onA11yChar.fire(Ce(n)), this._getCurrentLinkId() && this._oscLinkService.addLineToLink(this._getCurrentLinkId(), this._activeBuffer.ybase + this._activeBuffer.y), this._activeBuffer.x + o2 - R > u) {
        if (h3) {
          let O = _2, I = this._activeBuffer.x - R;
          for (this._activeBuffer.x = R, this._activeBuffer.y++, this._activeBuffer.y === this._activeBuffer.scrollBottom + 1 ? (this._activeBuffer.y--, this._bufferService.scroll(this._eraseAttrData(), true)) : (this._activeBuffer.y >= this._bufferService.rows && (this._activeBuffer.y = this._bufferService.rows - 1), this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y).isWrapped = true), _2 = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y), R > 0 && _2 instanceof Ze && _2.copyCellsFrom(O, I, 0, R, false); I < u; ) O.setCellFromCodepoint(I++, 0, 1, d);
        } else if (this._activeBuffer.x = u - 1, o2 === 2) continue;
      }
      if (A && this._activeBuffer.x) {
        let O = _2.getWidth(this._activeBuffer.x - 1) ? 1 : 2;
        _2.addCodepointToCell(this._activeBuffer.x - O, n, o2);
        for (let I = o2 - R; --I >= 0; ) _2.setCellFromCodepoint(this._activeBuffer.x++, 0, 0, d);
        continue;
      }
      if (c && (_2.insertCells(this._activeBuffer.x, o2 - R, this._activeBuffer.getNullCell(d)), _2.getWidth(u - 1) === 2 && _2.setCellFromCodepoint(u - 1, 0, 1, d)), _2.setCellFromCodepoint(this._activeBuffer.x++, n, o2, d), o2 > 0) for (; --o2; ) _2.setCellFromCodepoint(this._activeBuffer.x++, 0, 0, d);
    }
    this._parser.precedingJoinState = p, this._activeBuffer.x < u && r - i > 0 && _2.getWidth(this._activeBuffer.x) === 0 && !_2.hasContent(this._activeBuffer.x) && _2.setCellFromCodepoint(this._activeBuffer.x, 0, 1, d), this._dirtyRowTracker.markDirty(this._activeBuffer.y);
  }
  registerCsiHandler(e, i) {
    return e.final === "t" && !e.prefix && !e.intermediates ? this._parser.registerCsiHandler(e, (r) => bl(r.params[0], this._optionsService.rawOptions.windowOptions) ? i(r) : true) : this._parser.registerCsiHandler(e, i);
  }
  registerDcsHandler(e, i) {
    return this._parser.registerDcsHandler(e, new Xi(i));
  }
  registerEscHandler(e, i) {
    return this._parser.registerEscHandler(e, i);
  }
  registerOscHandler(e, i) {
    return this._parser.registerOscHandler(e, new pe(i));
  }
  bell() {
    return this._onRequestBell.fire(), true;
  }
  lineFeed() {
    return this._dirtyRowTracker.markDirty(this._activeBuffer.y), this._optionsService.rawOptions.convertEol && (this._activeBuffer.x = 0), this._activeBuffer.y++, this._activeBuffer.y === this._activeBuffer.scrollBottom + 1 ? (this._activeBuffer.y--, this._bufferService.scroll(this._eraseAttrData())) : this._activeBuffer.y >= this._bufferService.rows ? this._activeBuffer.y = this._bufferService.rows - 1 : this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y).isWrapped = false, this._activeBuffer.x >= this._bufferService.cols && this._activeBuffer.x--, this._dirtyRowTracker.markDirty(this._activeBuffer.y), this._onLineFeed.fire(), true;
  }
  carriageReturn() {
    return this._activeBuffer.x = 0, true;
  }
  backspace() {
    if (!this._coreService.decPrivateModes.reverseWraparound) return this._restrictCursor(), this._activeBuffer.x > 0 && this._activeBuffer.x--, true;
    if (this._restrictCursor(this._bufferService.cols), this._activeBuffer.x > 0) this._activeBuffer.x--;
    else if (this._activeBuffer.x === 0 && this._activeBuffer.y > this._activeBuffer.scrollTop && this._activeBuffer.y <= this._activeBuffer.scrollBottom && this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y)?.isWrapped) {
      this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y).isWrapped = false, this._activeBuffer.y--, this._activeBuffer.x = this._bufferService.cols - 1;
      let e = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
      e.hasWidth(this._activeBuffer.x) && !e.hasContent(this._activeBuffer.x) && this._activeBuffer.x--;
    }
    return this._restrictCursor(), true;
  }
  tab() {
    if (this._activeBuffer.x >= this._bufferService.cols) return true;
    let e = this._activeBuffer.x;
    return this._activeBuffer.x = this._activeBuffer.nextStop(), this._optionsService.rawOptions.screenReaderMode && this._onA11yTab.fire(this._activeBuffer.x - e), true;
  }
  shiftOut() {
    return this._charsetService.setgLevel(1), true;
  }
  shiftIn() {
    return this._charsetService.setgLevel(0), true;
  }
  _restrictCursor(e = this._bufferService.cols - 1) {
    this._activeBuffer.x = Math.min(e, Math.max(0, this._activeBuffer.x)), this._activeBuffer.y = this._coreService.decPrivateModes.origin ? Math.min(this._activeBuffer.scrollBottom, Math.max(this._activeBuffer.scrollTop, this._activeBuffer.y)) : Math.min(this._bufferService.rows - 1, Math.max(0, this._activeBuffer.y)), this._dirtyRowTracker.markDirty(this._activeBuffer.y);
  }
  _setCursor(e, i) {
    this._dirtyRowTracker.markDirty(this._activeBuffer.y), this._coreService.decPrivateModes.origin ? (this._activeBuffer.x = e, this._activeBuffer.y = this._activeBuffer.scrollTop + i) : (this._activeBuffer.x = e, this._activeBuffer.y = i), this._restrictCursor(), this._dirtyRowTracker.markDirty(this._activeBuffer.y);
  }
  _moveCursor(e, i) {
    this._restrictCursor(), this._setCursor(this._activeBuffer.x + e, this._activeBuffer.y + i);
  }
  cursorUp(e) {
    let i = this._activeBuffer.y - this._activeBuffer.scrollTop;
    return i >= 0 ? this._moveCursor(0, -Math.min(i, e.params[0] || 1)) : this._moveCursor(0, -(e.params[0] || 1)), true;
  }
  cursorDown(e) {
    let i = this._activeBuffer.scrollBottom - this._activeBuffer.y;
    return i >= 0 ? this._moveCursor(0, Math.min(i, e.params[0] || 1)) : this._moveCursor(0, e.params[0] || 1), true;
  }
  cursorForward(e) {
    return this._moveCursor(e.params[0] || 1, 0), true;
  }
  cursorBackward(e) {
    return this._moveCursor(-(e.params[0] || 1), 0), true;
  }
  cursorNextLine(e) {
    return this.cursorDown(e), this._activeBuffer.x = 0, true;
  }
  cursorPrecedingLine(e) {
    return this.cursorUp(e), this._activeBuffer.x = 0, true;
  }
  cursorCharAbsolute(e) {
    return this._setCursor((e.params[0] || 1) - 1, this._activeBuffer.y), true;
  }
  cursorPosition(e) {
    return this._setCursor(e.length >= 2 ? (e.params[1] || 1) - 1 : 0, (e.params[0] || 1) - 1), true;
  }
  charPosAbsolute(e) {
    return this._setCursor((e.params[0] || 1) - 1, this._activeBuffer.y), true;
  }
  hPositionRelative(e) {
    return this._moveCursor(e.params[0] || 1, 0), true;
  }
  linePosAbsolute(e) {
    return this._setCursor(this._activeBuffer.x, (e.params[0] || 1) - 1), true;
  }
  vPositionRelative(e) {
    return this._moveCursor(0, e.params[0] || 1), true;
  }
  hVPosition(e) {
    return this.cursorPosition(e), true;
  }
  tabClear(e) {
    let i = e.params[0];
    return i === 0 ? delete this._activeBuffer.tabs[this._activeBuffer.x] : i === 3 && (this._activeBuffer.tabs = {}), true;
  }
  cursorForwardTab(e) {
    if (this._activeBuffer.x >= this._bufferService.cols) return true;
    let i = e.params[0] || 1;
    for (; i--; ) this._activeBuffer.x = this._activeBuffer.nextStop();
    return true;
  }
  cursorBackwardTab(e) {
    if (this._activeBuffer.x >= this._bufferService.cols) return true;
    let i = e.params[0] || 1;
    for (; i--; ) this._activeBuffer.x = this._activeBuffer.prevStop();
    return true;
  }
  selectProtected(e) {
    let i = e.params[0];
    return i === 1 && (this._curAttrData.bg |= 536870912), (i === 2 || i === 0) && (this._curAttrData.bg &= -536870913), true;
  }
  _eraseInBufferLine(e, i, r, n = false, o2 = false) {
    let l = this._activeBuffer.lines.get(this._activeBuffer.ybase + e);
    l.replaceCells(i, r, this._activeBuffer.getNullCell(this._eraseAttrData()), o2), n && (l.isWrapped = false);
  }
  _resetBufferLine(e, i = false) {
    let r = this._activeBuffer.lines.get(this._activeBuffer.ybase + e);
    r && (r.fill(this._activeBuffer.getNullCell(this._eraseAttrData()), i), this._bufferService.buffer.clearMarkers(this._activeBuffer.ybase + e), r.isWrapped = false);
  }
  eraseInDisplay(e, i = false) {
    this._restrictCursor(this._bufferService.cols);
    let r;
    switch (e.params[0]) {
      case 0:
        for (r = this._activeBuffer.y, this._dirtyRowTracker.markDirty(r), this._eraseInBufferLine(r++, this._activeBuffer.x, this._bufferService.cols, this._activeBuffer.x === 0, i); r < this._bufferService.rows; r++) this._resetBufferLine(r, i);
        this._dirtyRowTracker.markDirty(r);
        break;
      case 1:
        for (r = this._activeBuffer.y, this._dirtyRowTracker.markDirty(r), this._eraseInBufferLine(r, 0, this._activeBuffer.x + 1, true, i), this._activeBuffer.x + 1 >= this._bufferService.cols && (this._activeBuffer.lines.get(r + 1).isWrapped = false); r--; ) this._resetBufferLine(r, i);
        this._dirtyRowTracker.markDirty(0);
        break;
      case 2:
        if (this._optionsService.rawOptions.scrollOnEraseInDisplay) {
          for (r = this._bufferService.rows, this._dirtyRowTracker.markRangeDirty(0, r - 1); r-- && !this._activeBuffer.lines.get(this._activeBuffer.ybase + r)?.getTrimmedLength(); ) ;
          for (; r >= 0; r--) this._bufferService.scroll(this._eraseAttrData());
        } else {
          for (r = this._bufferService.rows, this._dirtyRowTracker.markDirty(r - 1); r--; ) this._resetBufferLine(r, i);
          this._dirtyRowTracker.markDirty(0);
        }
        break;
      case 3:
        let n = this._activeBuffer.lines.length - this._bufferService.rows;
        n > 0 && (this._activeBuffer.lines.trimStart(n), this._activeBuffer.ybase = Math.max(this._activeBuffer.ybase - n, 0), this._activeBuffer.ydisp = Math.max(this._activeBuffer.ydisp - n, 0), this._onScroll.fire(0));
        break;
    }
    return true;
  }
  eraseInLine(e, i = false) {
    switch (this._restrictCursor(this._bufferService.cols), e.params[0]) {
      case 0:
        this._eraseInBufferLine(this._activeBuffer.y, this._activeBuffer.x, this._bufferService.cols, this._activeBuffer.x === 0, i);
        break;
      case 1:
        this._eraseInBufferLine(this._activeBuffer.y, 0, this._activeBuffer.x + 1, false, i);
        break;
      case 2:
        this._eraseInBufferLine(this._activeBuffer.y, 0, this._bufferService.cols, true, i);
        break;
    }
    return this._dirtyRowTracker.markDirty(this._activeBuffer.y), true;
  }
  insertLines(e) {
    this._restrictCursor();
    let i = e.params[0] || 1;
    if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return true;
    let r = this._activeBuffer.ybase + this._activeBuffer.y, n = this._bufferService.rows - 1 - this._activeBuffer.scrollBottom, o2 = this._bufferService.rows - 1 + this._activeBuffer.ybase - n + 1;
    for (; i--; ) this._activeBuffer.lines.splice(o2 - 1, 1), this._activeBuffer.lines.splice(r, 0, this._activeBuffer.getBlankLine(this._eraseAttrData()));
    return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.y, this._activeBuffer.scrollBottom), this._activeBuffer.x = 0, true;
  }
  deleteLines(e) {
    this._restrictCursor();
    let i = e.params[0] || 1;
    if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return true;
    let r = this._activeBuffer.ybase + this._activeBuffer.y, n;
    for (n = this._bufferService.rows - 1 - this._activeBuffer.scrollBottom, n = this._bufferService.rows - 1 + this._activeBuffer.ybase - n; i--; ) this._activeBuffer.lines.splice(r, 1), this._activeBuffer.lines.splice(n, 0, this._activeBuffer.getBlankLine(this._eraseAttrData()));
    return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.y, this._activeBuffer.scrollBottom), this._activeBuffer.x = 0, true;
  }
  insertChars(e) {
    this._restrictCursor();
    let i = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
    return i && (i.insertCells(this._activeBuffer.x, e.params[0] || 1, this._activeBuffer.getNullCell(this._eraseAttrData())), this._dirtyRowTracker.markDirty(this._activeBuffer.y)), true;
  }
  deleteChars(e) {
    this._restrictCursor();
    let i = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
    return i && (i.deleteCells(this._activeBuffer.x, e.params[0] || 1, this._activeBuffer.getNullCell(this._eraseAttrData())), this._dirtyRowTracker.markDirty(this._activeBuffer.y)), true;
  }
  scrollUp(e) {
    let i = e.params[0] || 1;
    for (; i--; ) this._activeBuffer.lines.splice(this._activeBuffer.ybase + this._activeBuffer.scrollTop, 1), this._activeBuffer.lines.splice(this._activeBuffer.ybase + this._activeBuffer.scrollBottom, 0, this._activeBuffer.getBlankLine(this._eraseAttrData()));
    return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), true;
  }
  scrollDown(e) {
    let i = e.params[0] || 1;
    for (; i--; ) this._activeBuffer.lines.splice(this._activeBuffer.ybase + this._activeBuffer.scrollBottom, 1), this._activeBuffer.lines.splice(this._activeBuffer.ybase + this._activeBuffer.scrollTop, 0, this._activeBuffer.getBlankLine(X));
    return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), true;
  }
  scrollLeft(e) {
    if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return true;
    let i = e.params[0] || 1;
    for (let r = this._activeBuffer.scrollTop; r <= this._activeBuffer.scrollBottom; ++r) {
      let n = this._activeBuffer.lines.get(this._activeBuffer.ybase + r);
      n.deleteCells(0, i, this._activeBuffer.getNullCell(this._eraseAttrData())), n.isWrapped = false;
    }
    return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), true;
  }
  scrollRight(e) {
    if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return true;
    let i = e.params[0] || 1;
    for (let r = this._activeBuffer.scrollTop; r <= this._activeBuffer.scrollBottom; ++r) {
      let n = this._activeBuffer.lines.get(this._activeBuffer.ybase + r);
      n.insertCells(0, i, this._activeBuffer.getNullCell(this._eraseAttrData())), n.isWrapped = false;
    }
    return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), true;
  }
  insertColumns(e) {
    if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return true;
    let i = e.params[0] || 1;
    for (let r = this._activeBuffer.scrollTop; r <= this._activeBuffer.scrollBottom; ++r) {
      let n = this._activeBuffer.lines.get(this._activeBuffer.ybase + r);
      n.insertCells(this._activeBuffer.x, i, this._activeBuffer.getNullCell(this._eraseAttrData())), n.isWrapped = false;
    }
    return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), true;
  }
  deleteColumns(e) {
    if (this._activeBuffer.y > this._activeBuffer.scrollBottom || this._activeBuffer.y < this._activeBuffer.scrollTop) return true;
    let i = e.params[0] || 1;
    for (let r = this._activeBuffer.scrollTop; r <= this._activeBuffer.scrollBottom; ++r) {
      let n = this._activeBuffer.lines.get(this._activeBuffer.ybase + r);
      n.deleteCells(this._activeBuffer.x, i, this._activeBuffer.getNullCell(this._eraseAttrData())), n.isWrapped = false;
    }
    return this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom), true;
  }
  eraseChars(e) {
    this._restrictCursor();
    let i = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y);
    return i && (i.replaceCells(this._activeBuffer.x, this._activeBuffer.x + (e.params[0] || 1), this._activeBuffer.getNullCell(this._eraseAttrData())), this._dirtyRowTracker.markDirty(this._activeBuffer.y)), true;
  }
  repeatPrecedingCharacter(e) {
    let i = this._parser.precedingJoinState;
    if (!i) return true;
    let r = e.params[0] || 1, n = Ae.extractWidth(i), o2 = this._activeBuffer.x - n, a = this._activeBuffer.lines.get(this._activeBuffer.ybase + this._activeBuffer.y).getString(o2), u = new Uint32Array(a.length * r), h3 = 0;
    for (let d = 0; d < a.length; ) {
      let _2 = a.codePointAt(d) || 0;
      u[h3++] = _2, d += _2 > 65535 ? 2 : 1;
    }
    let c = h3;
    for (let d = 1; d < r; ++d) u.copyWithin(c, 0, h3), c += h3;
    return this.print(u, 0, c), true;
  }
  sendDeviceAttributesPrimary(e) {
    return e.params[0] > 0 || (this._is("xterm") || this._is("rxvt-unicode") || this._is("screen") ? this._coreService.triggerDataEvent(b.ESC + "[?1;2c") : this._is("linux") && this._coreService.triggerDataEvent(b.ESC + "[?6c")), true;
  }
  sendDeviceAttributesSecondary(e) {
    return e.params[0] > 0 || (this._is("xterm") ? this._coreService.triggerDataEvent(b.ESC + "[>0;276;0c") : this._is("rxvt-unicode") ? this._coreService.triggerDataEvent(b.ESC + "[>85;95;0c") : this._is("linux") ? this._coreService.triggerDataEvent(e.params[0] + "c") : this._is("screen") && this._coreService.triggerDataEvent(b.ESC + "[>83;40003;0c")), true;
  }
  _is(e) {
    return (this._optionsService.rawOptions.termName + "").indexOf(e) === 0;
  }
  setMode(e) {
    for (let i = 0; i < e.length; i++) switch (e.params[i]) {
      case 4:
        this._coreService.modes.insertMode = true;
        break;
      case 20:
        this._optionsService.options.convertEol = true;
        break;
    }
    return true;
  }
  setModePrivate(e) {
    for (let i = 0; i < e.length; i++) switch (e.params[i]) {
      case 1:
        this._coreService.decPrivateModes.applicationCursorKeys = true;
        break;
      case 2:
        this._charsetService.setgCharset(0, Je), this._charsetService.setgCharset(1, Je), this._charsetService.setgCharset(2, Je), this._charsetService.setgCharset(3, Je);
        break;
      case 3:
        this._optionsService.rawOptions.windowOptions.setWinLines && (this._bufferService.resize(132, this._bufferService.rows), this._onRequestReset.fire());
        break;
      case 6:
        this._coreService.decPrivateModes.origin = true, this._setCursor(0, 0);
        break;
      case 7:
        this._coreService.decPrivateModes.wraparound = true;
        break;
      case 12:
        this._optionsService.options.cursorBlink = true;
        break;
      case 45:
        this._coreService.decPrivateModes.reverseWraparound = true;
        break;
      case 66:
        this._logService.debug("Serial port requested application keypad."), this._coreService.decPrivateModes.applicationKeypad = true, this._onRequestSyncScrollBar.fire();
        break;
      case 9:
        this._coreMouseService.activeProtocol = "X10";
        break;
      case 1e3:
        this._coreMouseService.activeProtocol = "VT200";
        break;
      case 1002:
        this._coreMouseService.activeProtocol = "DRAG";
        break;
      case 1003:
        this._coreMouseService.activeProtocol = "ANY";
        break;
      case 1004:
        this._coreService.decPrivateModes.sendFocus = true, this._onRequestSendFocus.fire();
        break;
      case 1005:
        this._logService.debug("DECSET 1005 not supported (see #2507)");
        break;
      case 1006:
        this._coreMouseService.activeEncoding = "SGR";
        break;
      case 1015:
        this._logService.debug("DECSET 1015 not supported (see #2507)");
        break;
      case 1016:
        this._coreMouseService.activeEncoding = "SGR_PIXELS";
        break;
      case 25:
        this._coreService.isCursorHidden = false;
        break;
      case 1048:
        this.saveCursor();
        break;
      case 1049:
        this.saveCursor();
      case 47:
      case 1047:
        this._bufferService.buffers.activateAltBuffer(this._eraseAttrData()), this._coreService.isCursorInitialized = true, this._onRequestRefreshRows.fire(void 0), this._onRequestSyncScrollBar.fire();
        break;
      case 2004:
        this._coreService.decPrivateModes.bracketedPasteMode = true;
        break;
      case 2026:
        this._coreService.decPrivateModes.synchronizedOutput = true;
        break;
    }
    return true;
  }
  resetMode(e) {
    for (let i = 0; i < e.length; i++) switch (e.params[i]) {
      case 4:
        this._coreService.modes.insertMode = false;
        break;
      case 20:
        this._optionsService.options.convertEol = false;
        break;
    }
    return true;
  }
  resetModePrivate(e) {
    for (let i = 0; i < e.length; i++) switch (e.params[i]) {
      case 1:
        this._coreService.decPrivateModes.applicationCursorKeys = false;
        break;
      case 3:
        this._optionsService.rawOptions.windowOptions.setWinLines && (this._bufferService.resize(80, this._bufferService.rows), this._onRequestReset.fire());
        break;
      case 6:
        this._coreService.decPrivateModes.origin = false, this._setCursor(0, 0);
        break;
      case 7:
        this._coreService.decPrivateModes.wraparound = false;
        break;
      case 12:
        this._optionsService.options.cursorBlink = false;
        break;
      case 45:
        this._coreService.decPrivateModes.reverseWraparound = false;
        break;
      case 66:
        this._logService.debug("Switching back to normal keypad."), this._coreService.decPrivateModes.applicationKeypad = false, this._onRequestSyncScrollBar.fire();
        break;
      case 9:
      case 1e3:
      case 1002:
      case 1003:
        this._coreMouseService.activeProtocol = "NONE";
        break;
      case 1004:
        this._coreService.decPrivateModes.sendFocus = false;
        break;
      case 1005:
        this._logService.debug("DECRST 1005 not supported (see #2507)");
        break;
      case 1006:
        this._coreMouseService.activeEncoding = "DEFAULT";
        break;
      case 1015:
        this._logService.debug("DECRST 1015 not supported (see #2507)");
        break;
      case 1016:
        this._coreMouseService.activeEncoding = "DEFAULT";
        break;
      case 25:
        this._coreService.isCursorHidden = true;
        break;
      case 1048:
        this.restoreCursor();
        break;
      case 1049:
      case 47:
      case 1047:
        this._bufferService.buffers.activateNormalBuffer(), e.params[i] === 1049 && this.restoreCursor(), this._coreService.isCursorInitialized = true, this._onRequestRefreshRows.fire(void 0), this._onRequestSyncScrollBar.fire();
        break;
      case 2004:
        this._coreService.decPrivateModes.bracketedPasteMode = false;
        break;
      case 2026:
        this._coreService.decPrivateModes.synchronizedOutput = false, this._onRequestRefreshRows.fire(void 0);
        break;
    }
    return true;
  }
  requestMode(e, i) {
    let r;
    ((P) => (P[P.NOT_RECOGNIZED = 0] = "NOT_RECOGNIZED", P[P.SET = 1] = "SET", P[P.RESET = 2] = "RESET", P[P.PERMANENTLY_SET = 3] = "PERMANENTLY_SET", P[P.PERMANENTLY_RESET = 4] = "PERMANENTLY_RESET"))(r ||= {});
    let n = this._coreService.decPrivateModes, { activeProtocol: o2, activeEncoding: l } = this._coreMouseService, a = this._coreService, { buffers: u, cols: h3 } = this._bufferService, { active: c, alt: d } = u, _2 = this._optionsService.rawOptions, p = (A, R) => (a.triggerDataEvent(`${b.ESC}[${i ? "" : "?"}${A};${R}$y`), true), m = (A) => A ? 1 : 2, f = e.params[0];
    return i ? f === 2 ? p(f, 4) : f === 4 ? p(f, m(a.modes.insertMode)) : f === 12 ? p(f, 3) : f === 20 ? p(f, m(_2.convertEol)) : p(f, 0) : f === 1 ? p(f, m(n.applicationCursorKeys)) : f === 3 ? p(f, _2.windowOptions.setWinLines ? h3 === 80 ? 2 : h3 === 132 ? 1 : 0 : 0) : f === 6 ? p(f, m(n.origin)) : f === 7 ? p(f, m(n.wraparound)) : f === 8 ? p(f, 3) : f === 9 ? p(f, m(o2 === "X10")) : f === 12 ? p(f, m(_2.cursorBlink)) : f === 25 ? p(f, m(!a.isCursorHidden)) : f === 45 ? p(f, m(n.reverseWraparound)) : f === 66 ? p(f, m(n.applicationKeypad)) : f === 67 ? p(f, 4) : f === 1e3 ? p(f, m(o2 === "VT200")) : f === 1002 ? p(f, m(o2 === "DRAG")) : f === 1003 ? p(f, m(o2 === "ANY")) : f === 1004 ? p(f, m(n.sendFocus)) : f === 1005 ? p(f, 4) : f === 1006 ? p(f, m(l === "SGR")) : f === 1015 ? p(f, 4) : f === 1016 ? p(f, m(l === "SGR_PIXELS")) : f === 1048 ? p(f, 1) : f === 47 || f === 1047 || f === 1049 ? p(f, m(c === d)) : f === 2004 ? p(f, m(n.bracketedPasteMode)) : f === 2026 ? p(f, m(n.synchronizedOutput)) : p(f, 0);
  }
  _updateAttrColor(e, i, r, n, o2) {
    return i === 2 ? (e |= 50331648, e &= -16777216, e |= De.fromColorRGB([r, n, o2])) : i === 5 && (e &= -50331904, e |= 33554432 | r & 255), e;
  }
  _extractColor(e, i, r) {
    let n = [0, 0, -1, 0, 0, 0], o2 = 0, l = 0;
    do {
      if (n[l + o2] = e.params[i + l], e.hasSubParams(i + l)) {
        let a = e.getSubParams(i + l), u = 0;
        do
          n[1] === 5 && (o2 = 1), n[l + u + 1 + o2] = a[u];
        while (++u < a.length && u + l + 1 + o2 < n.length);
        break;
      }
      if (n[1] === 5 && l + o2 >= 2 || n[1] === 2 && l + o2 >= 5) break;
      n[1] && (o2 = 1);
    } while (++l + i < e.length && l + o2 < n.length);
    for (let a = 2; a < n.length; ++a) n[a] === -1 && (n[a] = 0);
    switch (n[0]) {
      case 38:
        r.fg = this._updateAttrColor(r.fg, n[1], n[3], n[4], n[5]);
        break;
      case 48:
        r.bg = this._updateAttrColor(r.bg, n[1], n[3], n[4], n[5]);
        break;
      case 58:
        r.extended = r.extended.clone(), r.extended.underlineColor = this._updateAttrColor(r.extended.underlineColor, n[1], n[3], n[4], n[5]);
    }
    return l;
  }
  _processUnderline(e, i) {
    i.extended = i.extended.clone(), (!~e || e > 5) && (e = 1), i.extended.underlineStyle = e, i.fg |= 268435456, e === 0 && (i.fg &= -268435457), i.updateExtended();
  }
  _processSGR0(e) {
    e.fg = X.fg, e.bg = X.bg, e.extended = e.extended.clone(), e.extended.underlineStyle = 0, e.extended.underlineColor &= -67108864, e.updateExtended();
  }
  charAttributes(e) {
    if (e.length === 1 && e.params[0] === 0) return this._processSGR0(this._curAttrData), true;
    let i = e.length, r, n = this._curAttrData;
    for (let o2 = 0; o2 < i; o2++) r = e.params[o2], r >= 30 && r <= 37 ? (n.fg &= -50331904, n.fg |= 16777216 | r - 30) : r >= 40 && r <= 47 ? (n.bg &= -50331904, n.bg |= 16777216 | r - 40) : r >= 90 && r <= 97 ? (n.fg &= -50331904, n.fg |= 16777216 | r - 90 | 8) : r >= 100 && r <= 107 ? (n.bg &= -50331904, n.bg |= 16777216 | r - 100 | 8) : r === 0 ? this._processSGR0(n) : r === 1 ? n.fg |= 134217728 : r === 3 ? n.bg |= 67108864 : r === 4 ? (n.fg |= 268435456, this._processUnderline(e.hasSubParams(o2) ? e.getSubParams(o2)[0] : 1, n)) : r === 5 ? n.fg |= 536870912 : r === 7 ? n.fg |= 67108864 : r === 8 ? n.fg |= 1073741824 : r === 9 ? n.fg |= 2147483648 : r === 2 ? n.bg |= 134217728 : r === 21 ? this._processUnderline(2, n) : r === 22 ? (n.fg &= -134217729, n.bg &= -134217729) : r === 23 ? n.bg &= -67108865 : r === 24 ? (n.fg &= -268435457, this._processUnderline(0, n)) : r === 25 ? n.fg &= -536870913 : r === 27 ? n.fg &= -67108865 : r === 28 ? n.fg &= -1073741825 : r === 29 ? n.fg &= 2147483647 : r === 39 ? (n.fg &= -67108864, n.fg |= X.fg & 16777215) : r === 49 ? (n.bg &= -67108864, n.bg |= X.bg & 16777215) : r === 38 || r === 48 || r === 58 ? o2 += this._extractColor(e, o2, n) : r === 53 ? n.bg |= 1073741824 : r === 55 ? n.bg &= -1073741825 : r === 59 ? (n.extended = n.extended.clone(), n.extended.underlineColor = -1, n.updateExtended()) : r === 100 ? (n.fg &= -67108864, n.fg |= X.fg & 16777215, n.bg &= -67108864, n.bg |= X.bg & 16777215) : this._logService.debug("Unknown SGR attribute: %d.", r);
    return true;
  }
  deviceStatus(e) {
    switch (e.params[0]) {
      case 5:
        this._coreService.triggerDataEvent(`${b.ESC}[0n`);
        break;
      case 6:
        let i = this._activeBuffer.y + 1, r = this._activeBuffer.x + 1;
        this._coreService.triggerDataEvent(`${b.ESC}[${i};${r}R`);
        break;
    }
    return true;
  }
  deviceStatusPrivate(e) {
    switch (e.params[0]) {
      case 6:
        let i = this._activeBuffer.y + 1, r = this._activeBuffer.x + 1;
        this._coreService.triggerDataEvent(`${b.ESC}[?${i};${r}R`);
        break;
      case 15:
        break;
      case 25:
        break;
      case 26:
        break;
      case 53:
        break;
    }
    return true;
  }
  softReset(e) {
    return this._coreService.isCursorHidden = false, this._onRequestSyncScrollBar.fire(), this._activeBuffer.scrollTop = 0, this._activeBuffer.scrollBottom = this._bufferService.rows - 1, this._curAttrData = X.clone(), this._coreService.reset(), this._charsetService.reset(), this._activeBuffer.savedX = 0, this._activeBuffer.savedY = this._activeBuffer.ybase, this._activeBuffer.savedCurAttrData.fg = this._curAttrData.fg, this._activeBuffer.savedCurAttrData.bg = this._curAttrData.bg, this._activeBuffer.savedCharset = this._charsetService.charset, this._coreService.decPrivateModes.origin = false, true;
  }
  setCursorStyle(e) {
    let i = e.length === 0 ? 1 : e.params[0];
    if (i === 0) this._coreService.decPrivateModes.cursorStyle = void 0, this._coreService.decPrivateModes.cursorBlink = void 0;
    else {
      switch (i) {
        case 1:
        case 2:
          this._coreService.decPrivateModes.cursorStyle = "block";
          break;
        case 3:
        case 4:
          this._coreService.decPrivateModes.cursorStyle = "underline";
          break;
        case 5:
        case 6:
          this._coreService.decPrivateModes.cursorStyle = "bar";
          break;
      }
      let r = i % 2 === 1;
      this._coreService.decPrivateModes.cursorBlink = r;
    }
    return true;
  }
  setScrollRegion(e) {
    let i = e.params[0] || 1, r;
    return (e.length < 2 || (r = e.params[1]) > this._bufferService.rows || r === 0) && (r = this._bufferService.rows), r > i && (this._activeBuffer.scrollTop = i - 1, this._activeBuffer.scrollBottom = r - 1, this._setCursor(0, 0)), true;
  }
  windowOptions(e) {
    if (!bl(e.params[0], this._optionsService.rawOptions.windowOptions)) return true;
    let i = e.length > 1 ? e.params[1] : 0;
    switch (e.params[0]) {
      case 14:
        i !== 2 && this._onRequestWindowsOptionsReport.fire(0);
        break;
      case 16:
        this._onRequestWindowsOptionsReport.fire(1);
        break;
      case 18:
        this._bufferService && this._coreService.triggerDataEvent(`${b.ESC}[8;${this._bufferService.rows};${this._bufferService.cols}t`);
        break;
      case 22:
        (i === 0 || i === 2) && (this._windowTitleStack.push(this._windowTitle), this._windowTitleStack.length > _l && this._windowTitleStack.shift()), (i === 0 || i === 1) && (this._iconNameStack.push(this._iconName), this._iconNameStack.length > _l && this._iconNameStack.shift());
        break;
      case 23:
        (i === 0 || i === 2) && this._windowTitleStack.length && this.setTitle(this._windowTitleStack.pop()), (i === 0 || i === 1) && this._iconNameStack.length && this.setIconName(this._iconNameStack.pop());
        break;
    }
    return true;
  }
  saveCursor(e) {
    return this._activeBuffer.savedX = this._activeBuffer.x, this._activeBuffer.savedY = this._activeBuffer.ybase + this._activeBuffer.y, this._activeBuffer.savedCurAttrData.fg = this._curAttrData.fg, this._activeBuffer.savedCurAttrData.bg = this._curAttrData.bg, this._activeBuffer.savedCharset = this._charsetService.charset, true;
  }
  restoreCursor(e) {
    return this._activeBuffer.x = this._activeBuffer.savedX || 0, this._activeBuffer.y = Math.max(this._activeBuffer.savedY - this._activeBuffer.ybase, 0), this._curAttrData.fg = this._activeBuffer.savedCurAttrData.fg, this._curAttrData.bg = this._activeBuffer.savedCurAttrData.bg, this._charsetService.charset = this._savedCharset, this._activeBuffer.savedCharset && (this._charsetService.charset = this._activeBuffer.savedCharset), this._restrictCursor(), true;
  }
  setTitle(e) {
    return this._windowTitle = e, this._onTitleChange.fire(e), true;
  }
  setIconName(e) {
    return this._iconName = e, true;
  }
  setOrReportIndexedColor(e) {
    let i = [], r = e.split(";");
    for (; r.length > 1; ) {
      let n = r.shift(), o2 = r.shift();
      if (/^\d+$/.exec(n)) {
        let l = parseInt(n);
        if (Sl(l)) if (o2 === "?") i.push({ type: 0, index: l });
        else {
          let a = Ws(o2);
          a && i.push({ type: 1, index: l, color: a });
        }
      }
    }
    return i.length && this._onColor.fire(i), true;
  }
  setHyperlink(e) {
    let i = e.indexOf(";");
    if (i === -1) return true;
    let r = e.slice(0, i).trim(), n = e.slice(i + 1);
    return n ? this._createHyperlink(r, n) : r.trim() ? false : this._finishHyperlink();
  }
  _createHyperlink(e, i) {
    this._getCurrentLinkId() && this._finishHyperlink();
    let r = e.split(":"), n, o2 = r.findIndex((l) => l.startsWith("id="));
    return o2 !== -1 && (n = r[o2].slice(3) || void 0), this._curAttrData.extended = this._curAttrData.extended.clone(), this._curAttrData.extended.urlId = this._oscLinkService.registerLink({ id: n, uri: i }), this._curAttrData.updateExtended(), true;
  }
  _finishHyperlink() {
    return this._curAttrData.extended = this._curAttrData.extended.clone(), this._curAttrData.extended.urlId = 0, this._curAttrData.updateExtended(), true;
  }
  _setOrReportSpecialColor(e, i) {
    let r = e.split(";");
    for (let n = 0; n < r.length && !(i >= this._specialColors.length); ++n, ++i) if (r[n] === "?") this._onColor.fire([{ type: 0, index: this._specialColors[i] }]);
    else {
      let o2 = Ws(r[n]);
      o2 && this._onColor.fire([{ type: 1, index: this._specialColors[i], color: o2 }]);
    }
    return true;
  }
  setOrReportFgColor(e) {
    return this._setOrReportSpecialColor(e, 0);
  }
  setOrReportBgColor(e) {
    return this._setOrReportSpecialColor(e, 1);
  }
  setOrReportCursorColor(e) {
    return this._setOrReportSpecialColor(e, 2);
  }
  restoreIndexedColor(e) {
    if (!e) return this._onColor.fire([{ type: 2 }]), true;
    let i = [], r = e.split(";");
    for (let n = 0; n < r.length; ++n) if (/^\d+$/.exec(r[n])) {
      let o2 = parseInt(r[n]);
      Sl(o2) && i.push({ type: 2, index: o2 });
    }
    return i.length && this._onColor.fire(i), true;
  }
  restoreFgColor(e) {
    return this._onColor.fire([{ type: 2, index: 256 }]), true;
  }
  restoreBgColor(e) {
    return this._onColor.fire([{ type: 2, index: 257 }]), true;
  }
  restoreCursorColor(e) {
    return this._onColor.fire([{ type: 2, index: 258 }]), true;
  }
  nextLine() {
    return this._activeBuffer.x = 0, this.index(), true;
  }
  keypadApplicationMode() {
    return this._logService.debug("Serial port requested application keypad."), this._coreService.decPrivateModes.applicationKeypad = true, this._onRequestSyncScrollBar.fire(), true;
  }
  keypadNumericMode() {
    return this._logService.debug("Switching back to normal keypad."), this._coreService.decPrivateModes.applicationKeypad = false, this._onRequestSyncScrollBar.fire(), true;
  }
  selectDefaultCharset() {
    return this._charsetService.setgLevel(0), this._charsetService.setgCharset(0, Je), true;
  }
  selectCharset(e) {
    return e.length !== 2 ? (this.selectDefaultCharset(), true) : (e[0] === "/" || this._charsetService.setgCharset(mc[e[0]], ne[e[1]] || Je), true);
  }
  index() {
    return this._restrictCursor(), this._activeBuffer.y++, this._activeBuffer.y === this._activeBuffer.scrollBottom + 1 ? (this._activeBuffer.y--, this._bufferService.scroll(this._eraseAttrData())) : this._activeBuffer.y >= this._bufferService.rows && (this._activeBuffer.y = this._bufferService.rows - 1), this._restrictCursor(), true;
  }
  tabSet() {
    return this._activeBuffer.tabs[this._activeBuffer.x] = true, true;
  }
  reverseIndex() {
    if (this._restrictCursor(), this._activeBuffer.y === this._activeBuffer.scrollTop) {
      let e = this._activeBuffer.scrollBottom - this._activeBuffer.scrollTop;
      this._activeBuffer.lines.shiftElements(this._activeBuffer.ybase + this._activeBuffer.y, e, 1), this._activeBuffer.lines.set(this._activeBuffer.ybase + this._activeBuffer.y, this._activeBuffer.getBlankLine(this._eraseAttrData())), this._dirtyRowTracker.markRangeDirty(this._activeBuffer.scrollTop, this._activeBuffer.scrollBottom);
    } else this._activeBuffer.y--, this._restrictCursor();
    return true;
  }
  fullReset() {
    return this._parser.reset(), this._onRequestReset.fire(), true;
  }
  reset() {
    this._curAttrData = X.clone(), this._eraseAttrDataInternal = X.clone();
  }
  _eraseAttrData() {
    return this._eraseAttrDataInternal.bg &= -67108864, this._eraseAttrDataInternal.bg |= this._curAttrData.bg & 67108863, this._eraseAttrDataInternal;
  }
  setgLevel(e) {
    return this._charsetService.setgLevel(e), true;
  }
  screenAlignmentPattern() {
    let e = new q();
    e.content = 1 << 22 | 69, e.fg = this._curAttrData.fg, e.bg = this._curAttrData.bg, this._setCursor(0, 0);
    for (let i = 0; i < this._bufferService.rows; ++i) {
      let r = this._activeBuffer.ybase + this._activeBuffer.y + i, n = this._activeBuffer.lines.get(r);
      n && (n.fill(e), n.isWrapped = false);
    }
    return this._dirtyRowTracker.markAllDirty(), this._setCursor(0, 0), true;
  }
  requestStatusString(e, i) {
    let r = (a) => (this._coreService.triggerDataEvent(`${b.ESC}${a}${b.ESC}\\`), true), n = this._bufferService.buffer, o2 = this._optionsService.rawOptions, l = { block: 2, underline: 4, bar: 6 };
    return r(e === '"q' ? `P1$r${this._curAttrData.isProtected() ? 1 : 0}"q` : e === '"p' ? 'P1$r61;1"p' : e === "r" ? `P1$r${n.scrollTop + 1};${n.scrollBottom + 1}r` : e === "m" ? "P1$r0m" : e === " q" ? `P1$r${l[o2.cursorStyle] - (o2.cursorBlink ? 1 : 0)} q` : "P0$r");
  }
  markRangeDirty(e, i) {
    this._dirtyRowTracker.markRangeDirty(e, i);
  }
};
var Zi = class {
  constructor(t) {
    this._bufferService = t;
    this.clearRange();
  }
  clearRange() {
    this.start = this._bufferService.buffer.y, this.end = this._bufferService.buffer.y;
  }
  markDirty(t) {
    t < this.start ? this.start = t : t > this.end && (this.end = t);
  }
  markRangeDirty(t, e) {
    t > e && (gl = t, t = e, e = gl), t < this.start && (this.start = t), e > this.end && (this.end = e);
  }
  markAllDirty() {
    this.markRangeDirty(0, this._bufferService.rows - 1);
  }
};
Zi = M([S(0, F)], Zi);
function Sl(s15) {
  return 0 <= s15 && s15 < 256;
}
var _c = 5e7;
var El = 12;
var bc = 50;
var gn = class extends D {
  constructor(e) {
    super();
    this._action = e;
    this._writeBuffer = [];
    this._callbacks = [];
    this._pendingData = 0;
    this._bufferOffset = 0;
    this._isSyncWriting = false;
    this._syncCalls = 0;
    this._didUserInput = false;
    this._onWriteParsed = this._register(new v());
    this.onWriteParsed = this._onWriteParsed.event;
  }
  handleUserInput() {
    this._didUserInput = true;
  }
  writeSync(e, i) {
    if (i !== void 0 && this._syncCalls > i) {
      this._syncCalls = 0;
      return;
    }
    if (this._pendingData += e.length, this._writeBuffer.push(e), this._callbacks.push(void 0), this._syncCalls++, this._isSyncWriting) return;
    this._isSyncWriting = true;
    let r;
    for (; r = this._writeBuffer.shift(); ) {
      this._action(r);
      let n = this._callbacks.shift();
      n && n();
    }
    this._pendingData = 0, this._bufferOffset = 2147483647, this._isSyncWriting = false, this._syncCalls = 0;
  }
  write(e, i) {
    if (this._pendingData > _c) throw new Error("write data discarded, use flow control to avoid losing data");
    if (!this._writeBuffer.length) {
      if (this._bufferOffset = 0, this._didUserInput) {
        this._didUserInput = false, this._pendingData += e.length, this._writeBuffer.push(e), this._callbacks.push(i), this._innerWrite();
        return;
      }
      setTimeout(() => this._innerWrite());
    }
    this._pendingData += e.length, this._writeBuffer.push(e), this._callbacks.push(i);
  }
  _innerWrite(e = 0, i = true) {
    let r = e || performance.now();
    for (; this._writeBuffer.length > this._bufferOffset; ) {
      let n = this._writeBuffer[this._bufferOffset], o2 = this._action(n, i);
      if (o2) {
        let a = (u) => performance.now() - r >= El ? setTimeout(() => this._innerWrite(0, u)) : this._innerWrite(r, u);
        o2.catch((u) => (queueMicrotask(() => {
          throw u;
        }), Promise.resolve(false))).then(a);
        return;
      }
      let l = this._callbacks[this._bufferOffset];
      if (l && l(), this._bufferOffset++, this._pendingData -= n.length, performance.now() - r >= El) break;
    }
    this._writeBuffer.length > this._bufferOffset ? (this._bufferOffset > bc && (this._writeBuffer = this._writeBuffer.slice(this._bufferOffset), this._callbacks = this._callbacks.slice(this._bufferOffset), this._bufferOffset = 0), setTimeout(() => this._innerWrite())) : (this._writeBuffer.length = 0, this._callbacks.length = 0, this._pendingData = 0, this._bufferOffset = 0), this._onWriteParsed.fire();
  }
};
var ui = class {
  constructor(t) {
    this._bufferService = t;
    this._nextId = 1;
    this._entriesWithId = /* @__PURE__ */ new Map();
    this._dataByLinkId = /* @__PURE__ */ new Map();
  }
  registerLink(t) {
    let e = this._bufferService.buffer;
    if (t.id === void 0) {
      let a = e.addMarker(e.ybase + e.y), u = { data: t, id: this._nextId++, lines: [a] };
      return a.onDispose(() => this._removeMarkerFromLink(u, a)), this._dataByLinkId.set(u.id, u), u.id;
    }
    let i = t, r = this._getEntryIdKey(i), n = this._entriesWithId.get(r);
    if (n) return this.addLineToLink(n.id, e.ybase + e.y), n.id;
    let o2 = e.addMarker(e.ybase + e.y), l = { id: this._nextId++, key: this._getEntryIdKey(i), data: i, lines: [o2] };
    return o2.onDispose(() => this._removeMarkerFromLink(l, o2)), this._entriesWithId.set(l.key, l), this._dataByLinkId.set(l.id, l), l.id;
  }
  addLineToLink(t, e) {
    let i = this._dataByLinkId.get(t);
    if (i && i.lines.every((r) => r.line !== e)) {
      let r = this._bufferService.buffer.addMarker(e);
      i.lines.push(r), r.onDispose(() => this._removeMarkerFromLink(i, r));
    }
  }
  getLinkData(t) {
    return this._dataByLinkId.get(t)?.data;
  }
  _getEntryIdKey(t) {
    return `${t.id};;${t.uri}`;
  }
  _removeMarkerFromLink(t, e) {
    let i = t.lines.indexOf(e);
    i !== -1 && (t.lines.splice(i, 1), t.lines.length === 0 && (t.data.id !== void 0 && this._entriesWithId.delete(t.key), this._dataByLinkId.delete(t.id)));
  }
};
ui = M([S(0, F)], ui);
var Tl = false;
var Sn = class extends D {
  constructor(e) {
    super();
    this._windowsWrappingHeuristics = this._register(new ye());
    this._onBinary = this._register(new v());
    this.onBinary = this._onBinary.event;
    this._onData = this._register(new v());
    this.onData = this._onData.event;
    this._onLineFeed = this._register(new v());
    this.onLineFeed = this._onLineFeed.event;
    this._onResize = this._register(new v());
    this.onResize = this._onResize.event;
    this._onWriteParsed = this._register(new v());
    this.onWriteParsed = this._onWriteParsed.event;
    this._onScroll = this._register(new v());
    this._instantiationService = new ln(), this.optionsService = this._register(new dn(e)), this._instantiationService.setService(H, this.optionsService), this._bufferService = this._register(this._instantiationService.createInstance(ni)), this._instantiationService.setService(F, this._bufferService), this._logService = this._register(this._instantiationService.createInstance(ii)), this._instantiationService.setService(nr, this._logService), this.coreService = this._register(this._instantiationService.createInstance(li)), this._instantiationService.setService(ge, this.coreService), this.coreMouseService = this._register(this._instantiationService.createInstance(ai)), this._instantiationService.setService(rr, this.coreMouseService), this.unicodeService = this._register(this._instantiationService.createInstance(Ae)), this._instantiationService.setService(Js, this.unicodeService), this._charsetService = this._instantiationService.createInstance(pn), this._instantiationService.setService(Zs, this._charsetService), this._oscLinkService = this._instantiationService.createInstance(ui), this._instantiationService.setService(sr, this._oscLinkService), this._inputHandler = this._register(new vn(this._bufferService, this._charsetService, this.coreService, this._logService, this.optionsService, this._oscLinkService, this.coreMouseService, this.unicodeService)), this._register($.forward(this._inputHandler.onLineFeed, this._onLineFeed)), this._register(this._inputHandler), this._register($.forward(this._bufferService.onResize, this._onResize)), this._register($.forward(this.coreService.onData, this._onData)), this._register($.forward(this.coreService.onBinary, this._onBinary)), this._register(this.coreService.onRequestScrollToBottom(() => this.scrollToBottom(true))), this._register(this.coreService.onUserInput(() => this._writeBuffer.handleUserInput())), this._register(this.optionsService.onMultipleOptionChange(["windowsMode", "windowsPty"], () => this._handleWindowsPtyOptionChange())), this._register(this._bufferService.onScroll(() => {
      this._onScroll.fire({ position: this._bufferService.buffer.ydisp }), this._inputHandler.markRangeDirty(this._bufferService.buffer.scrollTop, this._bufferService.buffer.scrollBottom);
    })), this._writeBuffer = this._register(new gn((i, r) => this._inputHandler.parse(i, r))), this._register($.forward(this._writeBuffer.onWriteParsed, this._onWriteParsed));
  }
  get onScroll() {
    return this._onScrollApi || (this._onScrollApi = this._register(new v()), this._onScroll.event((e) => {
      this._onScrollApi?.fire(e.position);
    })), this._onScrollApi.event;
  }
  get cols() {
    return this._bufferService.cols;
  }
  get rows() {
    return this._bufferService.rows;
  }
  get buffers() {
    return this._bufferService.buffers;
  }
  get options() {
    return this.optionsService.options;
  }
  set options(e) {
    for (let i in e) this.optionsService.options[i] = e[i];
  }
  write(e, i) {
    this._writeBuffer.write(e, i);
  }
  writeSync(e, i) {
    this._logService.logLevel <= 3 && !Tl && (this._logService.warn("writeSync is unreliable and will be removed soon."), Tl = true), this._writeBuffer.writeSync(e, i);
  }
  input(e, i = true) {
    this.coreService.triggerDataEvent(e, i);
  }
  resize(e, i) {
    isNaN(e) || isNaN(i) || (e = Math.max(e, ks), i = Math.max(i, Cs), this._bufferService.resize(e, i));
  }
  scroll(e, i = false) {
    this._bufferService.scroll(e, i);
  }
  scrollLines(e, i) {
    this._bufferService.scrollLines(e, i);
  }
  scrollPages(e) {
    this.scrollLines(e * (this.rows - 1));
  }
  scrollToTop() {
    this.scrollLines(-this._bufferService.buffer.ydisp);
  }
  scrollToBottom(e) {
    this.scrollLines(this._bufferService.buffer.ybase - this._bufferService.buffer.ydisp);
  }
  scrollToLine(e) {
    let i = e - this._bufferService.buffer.ydisp;
    i !== 0 && this.scrollLines(i);
  }
  registerEscHandler(e, i) {
    return this._inputHandler.registerEscHandler(e, i);
  }
  registerDcsHandler(e, i) {
    return this._inputHandler.registerDcsHandler(e, i);
  }
  registerCsiHandler(e, i) {
    return this._inputHandler.registerCsiHandler(e, i);
  }
  registerOscHandler(e, i) {
    return this._inputHandler.registerOscHandler(e, i);
  }
  _setup() {
    this._handleWindowsPtyOptionChange();
  }
  reset() {
    this._inputHandler.reset(), this._bufferService.reset(), this._charsetService.reset(), this.coreService.reset(), this.coreMouseService.reset();
  }
  _handleWindowsPtyOptionChange() {
    let e = false, i = this.optionsService.rawOptions.windowsPty;
    i && i.buildNumber !== void 0 && i.buildNumber !== void 0 ? e = i.backend === "conpty" && i.buildNumber < 21376 : this.optionsService.rawOptions.windowsMode && (e = true), e ? this._enableWindowsWrappingHeuristics() : this._windowsWrappingHeuristics.clear();
  }
  _enableWindowsWrappingHeuristics() {
    if (!this._windowsWrappingHeuristics.value) {
      let e = [];
      e.push(this.onLineFeed(Bs.bind(null, this._bufferService))), e.push(this.registerCsiHandler({ final: "H" }, () => (Bs(this._bufferService), false))), this._windowsWrappingHeuristics.value = C(() => {
        for (let i of e) i.dispose();
      });
    }
  }
};
var gc = { 48: ["0", ")"], 49: ["1", "!"], 50: ["2", "@"], 51: ["3", "#"], 52: ["4", "$"], 53: ["5", "%"], 54: ["6", "^"], 55: ["7", "&"], 56: ["8", "*"], 57: ["9", "("], 186: [";", ":"], 187: ["=", "+"], 188: [",", "<"], 189: ["-", "_"], 190: [".", ">"], 191: ["/", "?"], 192: ["`", "~"], 219: ["[", "{"], 220: ["\\", "|"], 221: ["]", "}"], 222: ["'", '"'] };
function Il(s15, t, e, i) {
  let r = { type: 0, cancel: false, key: void 0 }, n = (s15.shiftKey ? 1 : 0) | (s15.altKey ? 2 : 0) | (s15.ctrlKey ? 4 : 0) | (s15.metaKey ? 8 : 0);
  switch (s15.keyCode) {
    case 0:
      s15.key === "UIKeyInputUpArrow" ? t ? r.key = b.ESC + "OA" : r.key = b.ESC + "[A" : s15.key === "UIKeyInputLeftArrow" ? t ? r.key = b.ESC + "OD" : r.key = b.ESC + "[D" : s15.key === "UIKeyInputRightArrow" ? t ? r.key = b.ESC + "OC" : r.key = b.ESC + "[C" : s15.key === "UIKeyInputDownArrow" && (t ? r.key = b.ESC + "OB" : r.key = b.ESC + "[B");
      break;
    case 8:
      r.key = s15.ctrlKey ? "\b" : b.DEL, s15.altKey && (r.key = b.ESC + r.key);
      break;
    case 9:
      if (s15.shiftKey) {
        r.key = b.ESC + "[Z";
        break;
      }
      r.key = b.HT, r.cancel = true;
      break;
    case 13:
      r.key = s15.altKey ? b.ESC + b.CR : b.CR, r.cancel = true;
      break;
    case 27:
      r.key = b.ESC, s15.altKey && (r.key = b.ESC + b.ESC), r.cancel = true;
      break;
    case 37:
      if (s15.metaKey) break;
      n ? r.key = b.ESC + "[1;" + (n + 1) + "D" : t ? r.key = b.ESC + "OD" : r.key = b.ESC + "[D";
      break;
    case 39:
      if (s15.metaKey) break;
      n ? r.key = b.ESC + "[1;" + (n + 1) + "C" : t ? r.key = b.ESC + "OC" : r.key = b.ESC + "[C";
      break;
    case 38:
      if (s15.metaKey) break;
      n ? r.key = b.ESC + "[1;" + (n + 1) + "A" : t ? r.key = b.ESC + "OA" : r.key = b.ESC + "[A";
      break;
    case 40:
      if (s15.metaKey) break;
      n ? r.key = b.ESC + "[1;" + (n + 1) + "B" : t ? r.key = b.ESC + "OB" : r.key = b.ESC + "[B";
      break;
    case 45:
      !s15.shiftKey && !s15.ctrlKey && (r.key = b.ESC + "[2~");
      break;
    case 46:
      n ? r.key = b.ESC + "[3;" + (n + 1) + "~" : r.key = b.ESC + "[3~";
      break;
    case 36:
      n ? r.key = b.ESC + "[1;" + (n + 1) + "H" : t ? r.key = b.ESC + "OH" : r.key = b.ESC + "[H";
      break;
    case 35:
      n ? r.key = b.ESC + "[1;" + (n + 1) + "F" : t ? r.key = b.ESC + "OF" : r.key = b.ESC + "[F";
      break;
    case 33:
      s15.shiftKey ? r.type = 2 : s15.ctrlKey ? r.key = b.ESC + "[5;" + (n + 1) + "~" : r.key = b.ESC + "[5~";
      break;
    case 34:
      s15.shiftKey ? r.type = 3 : s15.ctrlKey ? r.key = b.ESC + "[6;" + (n + 1) + "~" : r.key = b.ESC + "[6~";
      break;
    case 112:
      n ? r.key = b.ESC + "[1;" + (n + 1) + "P" : r.key = b.ESC + "OP";
      break;
    case 113:
      n ? r.key = b.ESC + "[1;" + (n + 1) + "Q" : r.key = b.ESC + "OQ";
      break;
    case 114:
      n ? r.key = b.ESC + "[1;" + (n + 1) + "R" : r.key = b.ESC + "OR";
      break;
    case 115:
      n ? r.key = b.ESC + "[1;" + (n + 1) + "S" : r.key = b.ESC + "OS";
      break;
    case 116:
      n ? r.key = b.ESC + "[15;" + (n + 1) + "~" : r.key = b.ESC + "[15~";
      break;
    case 117:
      n ? r.key = b.ESC + "[17;" + (n + 1) + "~" : r.key = b.ESC + "[17~";
      break;
    case 118:
      n ? r.key = b.ESC + "[18;" + (n + 1) + "~" : r.key = b.ESC + "[18~";
      break;
    case 119:
      n ? r.key = b.ESC + "[19;" + (n + 1) + "~" : r.key = b.ESC + "[19~";
      break;
    case 120:
      n ? r.key = b.ESC + "[20;" + (n + 1) + "~" : r.key = b.ESC + "[20~";
      break;
    case 121:
      n ? r.key = b.ESC + "[21;" + (n + 1) + "~" : r.key = b.ESC + "[21~";
      break;
    case 122:
      n ? r.key = b.ESC + "[23;" + (n + 1) + "~" : r.key = b.ESC + "[23~";
      break;
    case 123:
      n ? r.key = b.ESC + "[24;" + (n + 1) + "~" : r.key = b.ESC + "[24~";
      break;
    default:
      if (s15.ctrlKey && !s15.shiftKey && !s15.altKey && !s15.metaKey) s15.keyCode >= 65 && s15.keyCode <= 90 ? r.key = String.fromCharCode(s15.keyCode - 64) : s15.keyCode === 32 ? r.key = b.NUL : s15.keyCode >= 51 && s15.keyCode <= 55 ? r.key = String.fromCharCode(s15.keyCode - 51 + 27) : s15.keyCode === 56 ? r.key = b.DEL : s15.keyCode === 219 ? r.key = b.ESC : s15.keyCode === 220 ? r.key = b.FS : s15.keyCode === 221 && (r.key = b.GS);
      else if ((!e || i) && s15.altKey && !s15.metaKey) {
        let l = gc[s15.keyCode]?.[s15.shiftKey ? 1 : 0];
        if (l) r.key = b.ESC + l;
        else if (s15.keyCode >= 65 && s15.keyCode <= 90) {
          let a = s15.ctrlKey ? s15.keyCode - 64 : s15.keyCode + 32, u = String.fromCharCode(a);
          s15.shiftKey && (u = u.toUpperCase()), r.key = b.ESC + u;
        } else if (s15.keyCode === 32) r.key = b.ESC + (s15.ctrlKey ? b.NUL : " ");
        else if (s15.key === "Dead" && s15.code.startsWith("Key")) {
          let a = s15.code.slice(3, 4);
          s15.shiftKey || (a = a.toLowerCase()), r.key = b.ESC + a, r.cancel = true;
        }
      } else e && !s15.altKey && !s15.ctrlKey && !s15.shiftKey && s15.metaKey ? s15.keyCode === 65 && (r.type = 1) : s15.key && !s15.ctrlKey && !s15.altKey && !s15.metaKey && s15.keyCode >= 48 && s15.key.length === 1 ? r.key = s15.key : s15.key && s15.ctrlKey && (s15.key === "_" && (r.key = b.US), s15.key === "@" && (r.key = b.NUL));
      break;
  }
  return r;
}
var ee = 0;
var En = class {
  constructor(t) {
    this._getKey = t;
    this._array = [];
    this._insertedValues = [];
    this._flushInsertedTask = new Jt();
    this._isFlushingInserted = false;
    this._deletedIndices = [];
    this._flushDeletedTask = new Jt();
    this._isFlushingDeleted = false;
  }
  clear() {
    this._array.length = 0, this._insertedValues.length = 0, this._flushInsertedTask.clear(), this._isFlushingInserted = false, this._deletedIndices.length = 0, this._flushDeletedTask.clear(), this._isFlushingDeleted = false;
  }
  insert(t) {
    this._flushCleanupDeleted(), this._insertedValues.length === 0 && this._flushInsertedTask.enqueue(() => this._flushInserted()), this._insertedValues.push(t);
  }
  _flushInserted() {
    let t = this._insertedValues.sort((n, o2) => this._getKey(n) - this._getKey(o2)), e = 0, i = 0, r = new Array(this._array.length + this._insertedValues.length);
    for (let n = 0; n < r.length; n++) i >= this._array.length || this._getKey(t[e]) <= this._getKey(this._array[i]) ? (r[n] = t[e], e++) : r[n] = this._array[i++];
    this._array = r, this._insertedValues.length = 0;
  }
  _flushCleanupInserted() {
    !this._isFlushingInserted && this._insertedValues.length > 0 && this._flushInsertedTask.flush();
  }
  delete(t) {
    if (this._flushCleanupInserted(), this._array.length === 0) return false;
    let e = this._getKey(t);
    if (e === void 0 || (ee = this._search(e), ee === -1) || this._getKey(this._array[ee]) !== e) return false;
    do
      if (this._array[ee] === t) return this._deletedIndices.length === 0 && this._flushDeletedTask.enqueue(() => this._flushDeleted()), this._deletedIndices.push(ee), true;
    while (++ee < this._array.length && this._getKey(this._array[ee]) === e);
    return false;
  }
  _flushDeleted() {
    this._isFlushingDeleted = true;
    let t = this._deletedIndices.sort((n, o2) => n - o2), e = 0, i = new Array(this._array.length - t.length), r = 0;
    for (let n = 0; n < this._array.length; n++) t[e] === n ? e++ : i[r++] = this._array[n];
    this._array = i, this._deletedIndices.length = 0, this._isFlushingDeleted = false;
  }
  _flushCleanupDeleted() {
    !this._isFlushingDeleted && this._deletedIndices.length > 0 && this._flushDeletedTask.flush();
  }
  *getKeyIterator(t) {
    if (this._flushCleanupInserted(), this._flushCleanupDeleted(), this._array.length !== 0 && (ee = this._search(t), !(ee < 0 || ee >= this._array.length) && this._getKey(this._array[ee]) === t)) do
      yield this._array[ee];
    while (++ee < this._array.length && this._getKey(this._array[ee]) === t);
  }
  forEachByKey(t, e) {
    if (this._flushCleanupInserted(), this._flushCleanupDeleted(), this._array.length !== 0 && (ee = this._search(t), !(ee < 0 || ee >= this._array.length) && this._getKey(this._array[ee]) === t)) do
      e(this._array[ee]);
    while (++ee < this._array.length && this._getKey(this._array[ee]) === t);
  }
  values() {
    return this._flushCleanupInserted(), this._flushCleanupDeleted(), [...this._array].values();
  }
  _search(t) {
    let e = 0, i = this._array.length - 1;
    for (; i >= e; ) {
      let r = e + i >> 1, n = this._getKey(this._array[r]);
      if (n > t) i = r - 1;
      else if (n < t) e = r + 1;
      else {
        for (; r > 0 && this._getKey(this._array[r - 1]) === t; ) r--;
        return r;
      }
    }
    return e;
  }
};
var Us = 0;
var yl = 0;
var Tn = class extends D {
  constructor() {
    super();
    this._decorations = new En((e) => e?.marker.line);
    this._onDecorationRegistered = this._register(new v());
    this.onDecorationRegistered = this._onDecorationRegistered.event;
    this._onDecorationRemoved = this._register(new v());
    this.onDecorationRemoved = this._onDecorationRemoved.event;
    this._register(C(() => this.reset()));
  }
  get decorations() {
    return this._decorations.values();
  }
  registerDecoration(e) {
    if (e.marker.isDisposed) return;
    let i = new Ks(e);
    if (i) {
      let r = i.marker.onDispose(() => i.dispose()), n = i.onDispose(() => {
        n.dispose(), i && (this._decorations.delete(i) && this._onDecorationRemoved.fire(i), r.dispose());
      });
      this._decorations.insert(i), this._onDecorationRegistered.fire(i);
    }
    return i;
  }
  reset() {
    for (let e of this._decorations.values()) e.dispose();
    this._decorations.clear();
  }
  *getDecorationsAtCell(e, i, r) {
    let n = 0, o2 = 0;
    for (let l of this._decorations.getKeyIterator(i)) n = l.options.x ?? 0, o2 = n + (l.options.width ?? 1), e >= n && e < o2 && (!r || (l.options.layer ?? "bottom") === r) && (yield l);
  }
  forEachDecorationAtCell(e, i, r, n) {
    this._decorations.forEachByKey(i, (o2) => {
      Us = o2.options.x ?? 0, yl = Us + (o2.options.width ?? 1), e >= Us && e < yl && (!r || (o2.options.layer ?? "bottom") === r) && n(o2);
    });
  }
};
var Ks = class extends Ee {
  constructor(e) {
    super();
    this.options = e;
    this.onRenderEmitter = this.add(new v());
    this.onRender = this.onRenderEmitter.event;
    this._onDispose = this.add(new v());
    this.onDispose = this._onDispose.event;
    this._cachedBg = null;
    this._cachedFg = null;
    this.marker = e.marker, this.options.overviewRulerOptions && !this.options.overviewRulerOptions.position && (this.options.overviewRulerOptions.position = "full");
  }
  get backgroundColorRGB() {
    return this._cachedBg === null && (this.options.backgroundColor ? this._cachedBg = z.toColor(this.options.backgroundColor) : this._cachedBg = void 0), this._cachedBg;
  }
  get foregroundColorRGB() {
    return this._cachedFg === null && (this.options.foregroundColor ? this._cachedFg = z.toColor(this.options.foregroundColor) : this._cachedFg = void 0), this._cachedFg;
  }
  dispose() {
    this._onDispose.fire(), super.dispose();
  }
};
var Sc = 1e3;
var In = class {
  constructor(t, e = Sc) {
    this._renderCallback = t;
    this._debounceThresholdMS = e;
    this._lastRefreshMs = 0;
    this._additionalRefreshRequested = false;
  }
  dispose() {
    this._refreshTimeoutID && clearTimeout(this._refreshTimeoutID);
  }
  refresh(t, e, i) {
    this._rowCount = i, t = t !== void 0 ? t : 0, e = e !== void 0 ? e : this._rowCount - 1, this._rowStart = this._rowStart !== void 0 ? Math.min(this._rowStart, t) : t, this._rowEnd = this._rowEnd !== void 0 ? Math.max(this._rowEnd, e) : e;
    let r = performance.now();
    if (r - this._lastRefreshMs >= this._debounceThresholdMS) this._lastRefreshMs = r, this._innerRefresh();
    else if (!this._additionalRefreshRequested) {
      let n = r - this._lastRefreshMs, o2 = this._debounceThresholdMS - n;
      this._additionalRefreshRequested = true, this._refreshTimeoutID = window.setTimeout(() => {
        this._lastRefreshMs = performance.now(), this._innerRefresh(), this._additionalRefreshRequested = false, this._refreshTimeoutID = void 0;
      }, o2);
    }
  }
  _innerRefresh() {
    if (this._rowStart === void 0 || this._rowEnd === void 0 || this._rowCount === void 0) return;
    let t = Math.max(this._rowStart, 0), e = Math.min(this._rowEnd, this._rowCount - 1);
    this._rowStart = void 0, this._rowEnd = void 0, this._renderCallback(t, e);
  }
};
var xl = 20;
var wl = false;
var Tt = class extends D {
  constructor(e, i, r, n) {
    super();
    this._terminal = e;
    this._coreBrowserService = r;
    this._renderService = n;
    this._rowColumns = /* @__PURE__ */ new WeakMap();
    this._liveRegionLineCount = 0;
    this._charsToConsume = [];
    this._charsToAnnounce = "";
    let o2 = this._coreBrowserService.mainDocument;
    this._accessibilityContainer = o2.createElement("div"), this._accessibilityContainer.classList.add("xterm-accessibility"), this._rowContainer = o2.createElement("div"), this._rowContainer.setAttribute("role", "list"), this._rowContainer.classList.add("xterm-accessibility-tree"), this._rowElements = [];
    for (let l = 0; l < this._terminal.rows; l++) this._rowElements[l] = this._createAccessibilityTreeNode(), this._rowContainer.appendChild(this._rowElements[l]);
    if (this._topBoundaryFocusListener = (l) => this._handleBoundaryFocus(l, 0), this._bottomBoundaryFocusListener = (l) => this._handleBoundaryFocus(l, 1), this._rowElements[0].addEventListener("focus", this._topBoundaryFocusListener), this._rowElements[this._rowElements.length - 1].addEventListener("focus", this._bottomBoundaryFocusListener), this._accessibilityContainer.appendChild(this._rowContainer), this._liveRegion = o2.createElement("div"), this._liveRegion.classList.add("live-region"), this._liveRegion.setAttribute("aria-live", "assertive"), this._accessibilityContainer.appendChild(this._liveRegion), this._liveRegionDebouncer = this._register(new In(this._renderRows.bind(this))), !this._terminal.element) throw new Error("Cannot enable accessibility before Terminal.open");
    wl ? (this._accessibilityContainer.classList.add("debug"), this._rowContainer.classList.add("debug"), this._debugRootContainer = o2.createElement("div"), this._debugRootContainer.classList.add("xterm"), this._debugRootContainer.appendChild(o2.createTextNode("------start a11y------")), this._debugRootContainer.appendChild(this._accessibilityContainer), this._debugRootContainer.appendChild(o2.createTextNode("------end a11y------")), this._terminal.element.insertAdjacentElement("afterend", this._debugRootContainer)) : this._terminal.element.insertAdjacentElement("afterbegin", this._accessibilityContainer), this._register(this._terminal.onResize((l) => this._handleResize(l.rows))), this._register(this._terminal.onRender((l) => this._refreshRows(l.start, l.end))), this._register(this._terminal.onScroll(() => this._refreshRows())), this._register(this._terminal.onA11yChar((l) => this._handleChar(l))), this._register(this._terminal.onLineFeed(() => this._handleChar(`
`))), this._register(this._terminal.onA11yTab((l) => this._handleTab(l))), this._register(this._terminal.onKey((l) => this._handleKey(l.key))), this._register(this._terminal.onBlur(() => this._clearLiveRegion())), this._register(this._renderService.onDimensionsChange(() => this._refreshRowsDimensions())), this._register(L(o2, "selectionchange", () => this._handleSelectionChange())), this._register(this._coreBrowserService.onDprChange(() => this._refreshRowsDimensions())), this._refreshRowsDimensions(), this._refreshRows(), this._register(C(() => {
      wl ? this._debugRootContainer.remove() : this._accessibilityContainer.remove(), this._rowElements.length = 0;
    }));
  }
  _handleTab(e) {
    for (let i = 0; i < e; i++) this._handleChar(" ");
  }
  _handleChar(e) {
    this._liveRegionLineCount < xl + 1 && (this._charsToConsume.length > 0 ? this._charsToConsume.shift() !== e && (this._charsToAnnounce += e) : this._charsToAnnounce += e, e === `
` && (this._liveRegionLineCount++, this._liveRegionLineCount === xl + 1 && (this._liveRegion.textContent += _i.get())));
  }
  _clearLiveRegion() {
    this._liveRegion.textContent = "", this._liveRegionLineCount = 0;
  }
  _handleKey(e) {
    this._clearLiveRegion(), new RegExp("\\p{Control}", "u").test(e) || this._charsToConsume.push(e);
  }
  _refreshRows(e, i) {
    this._liveRegionDebouncer.refresh(e, i, this._terminal.rows);
  }
  _renderRows(e, i) {
    let r = this._terminal.buffer, n = r.lines.length.toString();
    for (let o2 = e; o2 <= i; o2++) {
      let l = r.lines.get(r.ydisp + o2), a = [], u = l?.translateToString(true, void 0, void 0, a) || "", h3 = (r.ydisp + o2 + 1).toString(), c = this._rowElements[o2];
      c && (u.length === 0 ? (c.textContent = "\xA0", this._rowColumns.set(c, [0, 1])) : (c.textContent = u, this._rowColumns.set(c, a)), c.setAttribute("aria-posinset", h3), c.setAttribute("aria-setsize", n), this._alignRowWidth(c));
    }
    this._announceCharacters();
  }
  _announceCharacters() {
    this._charsToAnnounce.length !== 0 && (this._liveRegion.textContent += this._charsToAnnounce, this._charsToAnnounce = "");
  }
  _handleBoundaryFocus(e, i) {
    let r = e.target, n = this._rowElements[i === 0 ? 1 : this._rowElements.length - 2], o2 = r.getAttribute("aria-posinset"), l = i === 0 ? "1" : `${this._terminal.buffer.lines.length}`;
    if (o2 === l || e.relatedTarget !== n) return;
    let a, u;
    if (i === 0 ? (a = r, u = this._rowElements.pop(), this._rowContainer.removeChild(u)) : (a = this._rowElements.shift(), u = r, this._rowContainer.removeChild(a)), a.removeEventListener("focus", this._topBoundaryFocusListener), u.removeEventListener("focus", this._bottomBoundaryFocusListener), i === 0) {
      let h3 = this._createAccessibilityTreeNode();
      this._rowElements.unshift(h3), this._rowContainer.insertAdjacentElement("afterbegin", h3);
    } else {
      let h3 = this._createAccessibilityTreeNode();
      this._rowElements.push(h3), this._rowContainer.appendChild(h3);
    }
    this._rowElements[0].addEventListener("focus", this._topBoundaryFocusListener), this._rowElements[this._rowElements.length - 1].addEventListener("focus", this._bottomBoundaryFocusListener), this._terminal.scrollLines(i === 0 ? -1 : 1), this._rowElements[i === 0 ? 1 : this._rowElements.length - 2].focus(), e.preventDefault(), e.stopImmediatePropagation();
  }
  _handleSelectionChange() {
    if (this._rowElements.length === 0) return;
    let e = this._coreBrowserService.mainDocument.getSelection();
    if (!e) return;
    if (e.isCollapsed) {
      this._rowContainer.contains(e.anchorNode) && this._terminal.clearSelection();
      return;
    }
    if (!e.anchorNode || !e.focusNode) {
      console.error("anchorNode and/or focusNode are null");
      return;
    }
    let i = { node: e.anchorNode, offset: e.anchorOffset }, r = { node: e.focusNode, offset: e.focusOffset };
    if ((i.node.compareDocumentPosition(r.node) & Node.DOCUMENT_POSITION_PRECEDING || i.node === r.node && i.offset > r.offset) && ([i, r] = [r, i]), i.node.compareDocumentPosition(this._rowElements[0]) & (Node.DOCUMENT_POSITION_CONTAINED_BY | Node.DOCUMENT_POSITION_FOLLOWING) && (i = { node: this._rowElements[0].childNodes[0], offset: 0 }), !this._rowContainer.contains(i.node)) return;
    let n = this._rowElements.slice(-1)[0];
    if (r.node.compareDocumentPosition(n) & (Node.DOCUMENT_POSITION_CONTAINED_BY | Node.DOCUMENT_POSITION_PRECEDING) && (r = { node: n, offset: n.textContent?.length ?? 0 }), !this._rowContainer.contains(r.node)) return;
    let o2 = ({ node: u, offset: h3 }) => {
      let c = u instanceof Text ? u.parentNode : u, d = parseInt(c?.getAttribute("aria-posinset"), 10) - 1;
      if (isNaN(d)) return console.warn("row is invalid. Race condition?"), null;
      let _2 = this._rowColumns.get(c);
      if (!_2) return console.warn("columns is null. Race condition?"), null;
      let p = h3 < _2.length ? _2[h3] : _2.slice(-1)[0] + 1;
      return p >= this._terminal.cols && (++d, p = 0), { row: d, column: p };
    }, l = o2(i), a = o2(r);
    if (!(!l || !a)) {
      if (l.row > a.row || l.row === a.row && l.column >= a.column) throw new Error("invalid range");
      this._terminal.select(l.column, l.row, (a.row - l.row) * this._terminal.cols - l.column + a.column);
    }
  }
  _handleResize(e) {
    this._rowElements[this._rowElements.length - 1].removeEventListener("focus", this._bottomBoundaryFocusListener);
    for (let i = this._rowContainer.children.length; i < this._terminal.rows; i++) this._rowElements[i] = this._createAccessibilityTreeNode(), this._rowContainer.appendChild(this._rowElements[i]);
    for (; this._rowElements.length > e; ) this._rowContainer.removeChild(this._rowElements.pop());
    this._rowElements[this._rowElements.length - 1].addEventListener("focus", this._bottomBoundaryFocusListener), this._refreshRowsDimensions();
  }
  _createAccessibilityTreeNode() {
    let e = this._coreBrowserService.mainDocument.createElement("div");
    return e.setAttribute("role", "listitem"), e.tabIndex = -1, this._refreshRowDimensions(e), e;
  }
  _refreshRowsDimensions() {
    if (this._renderService.dimensions.css.cell.height) {
      Object.assign(this._accessibilityContainer.style, { width: `${this._renderService.dimensions.css.canvas.width}px`, fontSize: `${this._terminal.options.fontSize}px` }), this._rowElements.length !== this._terminal.rows && this._handleResize(this._terminal.rows);
      for (let e = 0; e < this._terminal.rows; e++) this._refreshRowDimensions(this._rowElements[e]), this._alignRowWidth(this._rowElements[e]);
    }
  }
  _refreshRowDimensions(e) {
    e.style.height = `${this._renderService.dimensions.css.cell.height}px`;
  }
  _alignRowWidth(e) {
    e.style.transform = "";
    let i = e.getBoundingClientRect().width, r = this._rowColumns.get(e)?.slice(-1)?.[0];
    if (!r) return;
    let n = r * this._renderService.dimensions.css.cell.width;
    e.style.transform = `scaleX(${n / i})`;
  }
};
Tt = M([S(1, xt), S(2, ae), S(3, ce)], Tt);
var hi = class extends D {
  constructor(e, i, r, n, o2) {
    super();
    this._element = e;
    this._mouseService = i;
    this._renderService = r;
    this._bufferService = n;
    this._linkProviderService = o2;
    this._linkCacheDisposables = [];
    this._isMouseOut = true;
    this._wasResized = false;
    this._activeLine = -1;
    this._onShowLinkUnderline = this._register(new v());
    this.onShowLinkUnderline = this._onShowLinkUnderline.event;
    this._onHideLinkUnderline = this._register(new v());
    this.onHideLinkUnderline = this._onHideLinkUnderline.event;
    this._register(C(() => {
      Ne(this._linkCacheDisposables), this._linkCacheDisposables.length = 0, this._lastMouseEvent = void 0, this._activeProviderReplies?.clear();
    })), this._register(this._bufferService.onResize(() => {
      this._clearCurrentLink(), this._wasResized = true;
    })), this._register(L(this._element, "mouseleave", () => {
      this._isMouseOut = true, this._clearCurrentLink();
    })), this._register(L(this._element, "mousemove", this._handleMouseMove.bind(this))), this._register(L(this._element, "mousedown", this._handleMouseDown.bind(this))), this._register(L(this._element, "mouseup", this._handleMouseUp.bind(this)));
  }
  get currentLink() {
    return this._currentLink;
  }
  _handleMouseMove(e) {
    this._lastMouseEvent = e;
    let i = this._positionFromMouseEvent(e, this._element, this._mouseService);
    if (!i) return;
    this._isMouseOut = false;
    let r = e.composedPath();
    for (let n = 0; n < r.length; n++) {
      let o2 = r[n];
      if (o2.classList.contains("xterm")) break;
      if (o2.classList.contains("xterm-hover")) return;
    }
    (!this._lastBufferCell || i.x !== this._lastBufferCell.x || i.y !== this._lastBufferCell.y) && (this._handleHover(i), this._lastBufferCell = i);
  }
  _handleHover(e) {
    if (this._activeLine !== e.y || this._wasResized) {
      this._clearCurrentLink(), this._askForLink(e, false), this._wasResized = false;
      return;
    }
    this._currentLink && this._linkAtPosition(this._currentLink.link, e) || (this._clearCurrentLink(), this._askForLink(e, true));
  }
  _askForLink(e, i) {
    (!this._activeProviderReplies || !i) && (this._activeProviderReplies?.forEach((n) => {
      n?.forEach((o2) => {
        o2.link.dispose && o2.link.dispose();
      });
    }), this._activeProviderReplies = /* @__PURE__ */ new Map(), this._activeLine = e.y);
    let r = false;
    for (let [n, o2] of this._linkProviderService.linkProviders.entries()) i ? this._activeProviderReplies?.get(n) && (r = this._checkLinkProviderResult(n, e, r)) : o2.provideLinks(e.y, (l) => {
      if (this._isMouseOut) return;
      let a = l?.map((u) => ({ link: u }));
      this._activeProviderReplies?.set(n, a), r = this._checkLinkProviderResult(n, e, r), this._activeProviderReplies?.size === this._linkProviderService.linkProviders.length && this._removeIntersectingLinks(e.y, this._activeProviderReplies);
    });
  }
  _removeIntersectingLinks(e, i) {
    let r = /* @__PURE__ */ new Set();
    for (let n = 0; n < i.size; n++) {
      let o2 = i.get(n);
      if (o2) for (let l = 0; l < o2.length; l++) {
        let a = o2[l], u = a.link.range.start.y < e ? 0 : a.link.range.start.x, h3 = a.link.range.end.y > e ? this._bufferService.cols : a.link.range.end.x;
        for (let c = u; c <= h3; c++) {
          if (r.has(c)) {
            o2.splice(l--, 1);
            break;
          }
          r.add(c);
        }
      }
    }
  }
  _checkLinkProviderResult(e, i, r) {
    if (!this._activeProviderReplies) return r;
    let n = this._activeProviderReplies.get(e), o2 = false;
    for (let l = 0; l < e; l++) (!this._activeProviderReplies.has(l) || this._activeProviderReplies.get(l)) && (o2 = true);
    if (!o2 && n) {
      let l = n.find((a) => this._linkAtPosition(a.link, i));
      l && (r = true, this._handleNewLink(l));
    }
    if (this._activeProviderReplies.size === this._linkProviderService.linkProviders.length && !r) for (let l = 0; l < this._activeProviderReplies.size; l++) {
      let a = this._activeProviderReplies.get(l)?.find((u) => this._linkAtPosition(u.link, i));
      if (a) {
        r = true, this._handleNewLink(a);
        break;
      }
    }
    return r;
  }
  _handleMouseDown() {
    this._mouseDownLink = this._currentLink;
  }
  _handleMouseUp(e) {
    if (!this._currentLink) return;
    let i = this._positionFromMouseEvent(e, this._element, this._mouseService);
    i && this._mouseDownLink && Ec(this._mouseDownLink.link, this._currentLink.link) && this._linkAtPosition(this._currentLink.link, i) && this._currentLink.link.activate(e, this._currentLink.link.text);
  }
  _clearCurrentLink(e, i) {
    !this._currentLink || !this._lastMouseEvent || (!e || !i || this._currentLink.link.range.start.y >= e && this._currentLink.link.range.end.y <= i) && (this._linkLeave(this._element, this._currentLink.link, this._lastMouseEvent), this._currentLink = void 0, Ne(this._linkCacheDisposables), this._linkCacheDisposables.length = 0);
  }
  _handleNewLink(e) {
    if (!this._lastMouseEvent) return;
    let i = this._positionFromMouseEvent(this._lastMouseEvent, this._element, this._mouseService);
    i && this._linkAtPosition(e.link, i) && (this._currentLink = e, this._currentLink.state = { decorations: { underline: e.link.decorations === void 0 ? true : e.link.decorations.underline, pointerCursor: e.link.decorations === void 0 ? true : e.link.decorations.pointerCursor }, isHovered: true }, this._linkHover(this._element, e.link, this._lastMouseEvent), e.link.decorations = {}, Object.defineProperties(e.link.decorations, { pointerCursor: { get: () => this._currentLink?.state?.decorations.pointerCursor, set: (r) => {
      this._currentLink?.state && this._currentLink.state.decorations.pointerCursor !== r && (this._currentLink.state.decorations.pointerCursor = r, this._currentLink.state.isHovered && this._element.classList.toggle("xterm-cursor-pointer", r));
    } }, underline: { get: () => this._currentLink?.state?.decorations.underline, set: (r) => {
      this._currentLink?.state && this._currentLink?.state?.decorations.underline !== r && (this._currentLink.state.decorations.underline = r, this._currentLink.state.isHovered && this._fireUnderlineEvent(e.link, r));
    } } }), this._linkCacheDisposables.push(this._renderService.onRenderedViewportChange((r) => {
      if (!this._currentLink) return;
      let n = r.start === 0 ? 0 : r.start + 1 + this._bufferService.buffer.ydisp, o2 = this._bufferService.buffer.ydisp + 1 + r.end;
      if (this._currentLink.link.range.start.y >= n && this._currentLink.link.range.end.y <= o2 && (this._clearCurrentLink(n, o2), this._lastMouseEvent)) {
        let l = this._positionFromMouseEvent(this._lastMouseEvent, this._element, this._mouseService);
        l && this._askForLink(l, false);
      }
    })));
  }
  _linkHover(e, i, r) {
    this._currentLink?.state && (this._currentLink.state.isHovered = true, this._currentLink.state.decorations.underline && this._fireUnderlineEvent(i, true), this._currentLink.state.decorations.pointerCursor && e.classList.add("xterm-cursor-pointer")), i.hover && i.hover(r, i.text);
  }
  _fireUnderlineEvent(e, i) {
    let r = e.range, n = this._bufferService.buffer.ydisp, o2 = this._createLinkUnderlineEvent(r.start.x - 1, r.start.y - n - 1, r.end.x, r.end.y - n - 1, void 0);
    (i ? this._onShowLinkUnderline : this._onHideLinkUnderline).fire(o2);
  }
  _linkLeave(e, i, r) {
    this._currentLink?.state && (this._currentLink.state.isHovered = false, this._currentLink.state.decorations.underline && this._fireUnderlineEvent(i, false), this._currentLink.state.decorations.pointerCursor && e.classList.remove("xterm-cursor-pointer")), i.leave && i.leave(r, i.text);
  }
  _linkAtPosition(e, i) {
    let r = e.range.start.y * this._bufferService.cols + e.range.start.x, n = e.range.end.y * this._bufferService.cols + e.range.end.x, o2 = i.y * this._bufferService.cols + i.x;
    return r <= o2 && o2 <= n;
  }
  _positionFromMouseEvent(e, i, r) {
    let n = r.getCoords(e, i, this._bufferService.cols, this._bufferService.rows);
    if (n) return { x: n[0], y: n[1] + this._bufferService.buffer.ydisp };
  }
  _createLinkUnderlineEvent(e, i, r, n, o2) {
    return { x1: e, y1: i, x2: r, y2: n, cols: this._bufferService.cols, fg: o2 };
  }
};
hi = M([S(1, Dt), S(2, ce), S(3, F), S(4, lr)], hi);
function Ec(s15, t) {
  return s15.text === t.text && s15.range.start.x === t.range.start.x && s15.range.start.y === t.range.start.y && s15.range.end.x === t.range.end.x && s15.range.end.y === t.range.end.y;
}
var yn = class extends Sn {
  constructor(e = {}) {
    super(e);
    this._linkifier = this._register(new ye());
    this.browser = tn;
    this._keyDownHandled = false;
    this._keyDownSeen = false;
    this._keyPressHandled = false;
    this._unprocessedDeadKey = false;
    this._accessibilityManager = this._register(new ye());
    this._onCursorMove = this._register(new v());
    this.onCursorMove = this._onCursorMove.event;
    this._onKey = this._register(new v());
    this.onKey = this._onKey.event;
    this._onRender = this._register(new v());
    this.onRender = this._onRender.event;
    this._onSelectionChange = this._register(new v());
    this.onSelectionChange = this._onSelectionChange.event;
    this._onTitleChange = this._register(new v());
    this.onTitleChange = this._onTitleChange.event;
    this._onBell = this._register(new v());
    this.onBell = this._onBell.event;
    this._onFocus = this._register(new v());
    this._onBlur = this._register(new v());
    this._onA11yCharEmitter = this._register(new v());
    this._onA11yTabEmitter = this._register(new v());
    this._onWillOpen = this._register(new v());
    this._setup(), this._decorationService = this._instantiationService.createInstance(Tn), this._instantiationService.setService(Be, this._decorationService), this._linkProviderService = this._instantiationService.createInstance(Qr), this._instantiationService.setService(lr, this._linkProviderService), this._linkProviderService.registerLinkProvider(this._instantiationService.createInstance(wt)), this._register(this._inputHandler.onRequestBell(() => this._onBell.fire())), this._register(this._inputHandler.onRequestRefreshRows((i) => this.refresh(i?.start ?? 0, i?.end ?? this.rows - 1))), this._register(this._inputHandler.onRequestSendFocus(() => this._reportFocus())), this._register(this._inputHandler.onRequestReset(() => this.reset())), this._register(this._inputHandler.onRequestWindowsOptionsReport((i) => this._reportWindowsOptions(i))), this._register(this._inputHandler.onColor((i) => this._handleColorEvent(i))), this._register($.forward(this._inputHandler.onCursorMove, this._onCursorMove)), this._register($.forward(this._inputHandler.onTitleChange, this._onTitleChange)), this._register($.forward(this._inputHandler.onA11yChar, this._onA11yCharEmitter)), this._register($.forward(this._inputHandler.onA11yTab, this._onA11yTabEmitter)), this._register(this._bufferService.onResize((i) => this._afterResize(i.cols, i.rows))), this._register(C(() => {
      this._customKeyEventHandler = void 0, this.element?.parentNode?.removeChild(this.element);
    }));
  }
  get linkifier() {
    return this._linkifier.value;
  }
  get onFocus() {
    return this._onFocus.event;
  }
  get onBlur() {
    return this._onBlur.event;
  }
  get onA11yChar() {
    return this._onA11yCharEmitter.event;
  }
  get onA11yTab() {
    return this._onA11yTabEmitter.event;
  }
  get onWillOpen() {
    return this._onWillOpen.event;
  }
  _handleColorEvent(e) {
    if (this._themeService) for (let i of e) {
      let r, n = "";
      switch (i.index) {
        case 256:
          r = "foreground", n = "10";
          break;
        case 257:
          r = "background", n = "11";
          break;
        case 258:
          r = "cursor", n = "12";
          break;
        default:
          r = "ansi", n = "4;" + i.index;
      }
      switch (i.type) {
        case 0:
          let o2 = U.toColorRGB(r === "ansi" ? this._themeService.colors.ansi[i.index] : this._themeService.colors[r]);
          this.coreService.triggerDataEvent(`${b.ESC}]${n};${ml(o2)}${fs.ST}`);
          break;
        case 1:
          if (r === "ansi") this._themeService.modifyColors((l) => l.ansi[i.index] = j.toColor(...i.color));
          else {
            let l = r;
            this._themeService.modifyColors((a) => a[l] = j.toColor(...i.color));
          }
          break;
        case 2:
          this._themeService.restoreColor(i.index);
          break;
      }
    }
  }
  _setup() {
    super._setup(), this._customKeyEventHandler = void 0;
  }
  get buffer() {
    return this.buffers.active;
  }
  focus() {
    this.textarea && this.textarea.focus({ preventScroll: true });
  }
  _handleScreenReaderModeOptionChange(e) {
    e ? !this._accessibilityManager.value && this._renderService && (this._accessibilityManager.value = this._instantiationService.createInstance(Tt, this)) : this._accessibilityManager.clear();
  }
  _handleTextAreaFocus(e) {
    this.coreService.decPrivateModes.sendFocus && this.coreService.triggerDataEvent(b.ESC + "[I"), this.element.classList.add("focus"), this._showCursor(), this._onFocus.fire();
  }
  blur() {
    return this.textarea?.blur();
  }
  _handleTextAreaBlur() {
    this.textarea.value = "", this.refresh(this.buffer.y, this.buffer.y), this.coreService.decPrivateModes.sendFocus && this.coreService.triggerDataEvent(b.ESC + "[O"), this.element.classList.remove("focus"), this._onBlur.fire();
  }
  _syncTextArea() {
    if (!this.textarea || !this.buffer.isCursorInViewport || this._compositionHelper.isComposing || !this._renderService) return;
    let e = this.buffer.ybase + this.buffer.y, i = this.buffer.lines.get(e);
    if (!i) return;
    let r = Math.min(this.buffer.x, this.cols - 1), n = this._renderService.dimensions.css.cell.height, o2 = i.getWidth(r), l = this._renderService.dimensions.css.cell.width * o2, a = this.buffer.y * this._renderService.dimensions.css.cell.height, u = r * this._renderService.dimensions.css.cell.width;
    this.textarea.style.left = u + "px", this.textarea.style.top = a + "px", this.textarea.style.width = l + "px", this.textarea.style.height = n + "px", this.textarea.style.lineHeight = n + "px", this.textarea.style.zIndex = "-5";
  }
  _initGlobal() {
    this._bindKeys(), this._register(L(this.element, "copy", (i) => {
      this.hasSelection() && Vs(i, this._selectionService);
    }));
    let e = (i) => qs(i, this.textarea, this.coreService, this.optionsService);
    this._register(L(this.textarea, "paste", e)), this._register(L(this.element, "paste", e)), Ss ? this._register(L(this.element, "mousedown", (i) => {
      i.button === 2 && Pn(i, this.textarea, this.screenElement, this._selectionService, this.options.rightClickSelectsWord);
    })) : this._register(L(this.element, "contextmenu", (i) => {
      Pn(i, this.textarea, this.screenElement, this._selectionService, this.options.rightClickSelectsWord);
    })), Bi && this._register(L(this.element, "auxclick", (i) => {
      i.button === 1 && Mn(i, this.textarea, this.screenElement);
    }));
  }
  _bindKeys() {
    this._register(L(this.textarea, "keyup", (e) => this._keyUp(e), true)), this._register(L(this.textarea, "keydown", (e) => this._keyDown(e), true)), this._register(L(this.textarea, "keypress", (e) => this._keyPress(e), true)), this._register(L(this.textarea, "compositionstart", () => this._compositionHelper.compositionstart())), this._register(L(this.textarea, "compositionupdate", (e) => this._compositionHelper.compositionupdate(e))), this._register(L(this.textarea, "compositionend", () => this._compositionHelper.compositionend())), this._register(L(this.textarea, "input", (e) => this._inputEvent(e), true)), this._register(this.onRender(() => this._compositionHelper.updateCompositionElements()));
  }
  open(e) {
    if (!e) throw new Error("Terminal requires a parent element.");
    if (e.isConnected || this._logService.debug("Terminal.open was called on an element that was not attached to the DOM"), this.element?.ownerDocument.defaultView && this._coreBrowserService) {
      this.element.ownerDocument.defaultView !== this._coreBrowserService.window && (this._coreBrowserService.window = this.element.ownerDocument.defaultView);
      return;
    }
    this._document = e.ownerDocument, this.options.documentOverride && this.options.documentOverride instanceof Document && (this._document = this.optionsService.rawOptions.documentOverride), this.element = this._document.createElement("div"), this.element.dir = "ltr", this.element.classList.add("terminal"), this.element.classList.add("xterm"), e.appendChild(this.element);
    let i = this._document.createDocumentFragment();
    this._viewportElement = this._document.createElement("div"), this._viewportElement.classList.add("xterm-viewport"), i.appendChild(this._viewportElement), this.screenElement = this._document.createElement("div"), this.screenElement.classList.add("xterm-screen"), this._register(L(this.screenElement, "mousemove", (o2) => this.updateCursorStyle(o2))), this._helperContainer = this._document.createElement("div"), this._helperContainer.classList.add("xterm-helpers"), this.screenElement.appendChild(this._helperContainer), i.appendChild(this.screenElement);
    let r = this.textarea = this._document.createElement("textarea");
    this.textarea.classList.add("xterm-helper-textarea"), this.textarea.setAttribute("aria-label", mi.get()), Ts || this.textarea.setAttribute("aria-multiline", "false"), this.textarea.setAttribute("autocorrect", "off"), this.textarea.setAttribute("autocapitalize", "off"), this.textarea.setAttribute("spellcheck", "false"), this.textarea.tabIndex = 0, this._register(this.optionsService.onSpecificOptionChange("disableStdin", () => r.readOnly = this.optionsService.rawOptions.disableStdin)), this.textarea.readOnly = this.optionsService.rawOptions.disableStdin, this._coreBrowserService = this._register(this._instantiationService.createInstance(Jr, this.textarea, e.ownerDocument.defaultView ?? window, this._document ?? typeof window < "u" ? window.document : null)), this._instantiationService.setService(ae, this._coreBrowserService), this._register(L(this.textarea, "focus", (o2) => this._handleTextAreaFocus(o2))), this._register(L(this.textarea, "blur", () => this._handleTextAreaBlur())), this._helperContainer.appendChild(this.textarea), this._charSizeService = this._instantiationService.createInstance(jt, this._document, this._helperContainer), this._instantiationService.setService(nt, this._charSizeService), this._themeService = this._instantiationService.createInstance(ti), this._instantiationService.setService(Re, this._themeService), this._characterJoinerService = this._instantiationService.createInstance(ct), this._instantiationService.setService(or, this._characterJoinerService), this._renderService = this._register(this._instantiationService.createInstance(Qt, this.rows, this.screenElement)), this._instantiationService.setService(ce, this._renderService), this._register(this._renderService.onRenderedViewportChange((o2) => this._onRender.fire(o2))), this.onResize((o2) => this._renderService.resize(o2.cols, o2.rows)), this._compositionView = this._document.createElement("div"), this._compositionView.classList.add("composition-view"), this._compositionHelper = this._instantiationService.createInstance($t, this.textarea, this._compositionView), this._helperContainer.appendChild(this._compositionView), this._mouseService = this._instantiationService.createInstance(Xt), this._instantiationService.setService(Dt, this._mouseService);
    let n = this._linkifier.value = this._register(this._instantiationService.createInstance(hi, this.screenElement));
    this.element.appendChild(i);
    try {
      this._onWillOpen.fire(this.element);
    } catch {
    }
    this._renderService.hasRenderer() || this._renderService.setRenderer(this._createRenderer()), this._register(this.onCursorMove(() => {
      this._renderService.handleCursorMove(), this._syncTextArea();
    })), this._register(this.onResize(() => this._renderService.handleResize(this.cols, this.rows))), this._register(this.onBlur(() => this._renderService.handleBlur())), this._register(this.onFocus(() => this._renderService.handleFocus())), this._viewport = this._register(this._instantiationService.createInstance(zt, this.element, this.screenElement)), this._register(this._viewport.onRequestScrollLines((o2) => {
      super.scrollLines(o2, false), this.refresh(0, this.rows - 1);
    })), this._selectionService = this._register(this._instantiationService.createInstance(ei, this.element, this.screenElement, n)), this._instantiationService.setService(Qs, this._selectionService), this._register(this._selectionService.onRequestScrollLines((o2) => this.scrollLines(o2.amount, o2.suppressScrollEvent))), this._register(this._selectionService.onSelectionChange(() => this._onSelectionChange.fire())), this._register(this._selectionService.onRequestRedraw((o2) => this._renderService.handleSelectionChanged(o2.start, o2.end, o2.columnSelectMode))), this._register(this._selectionService.onLinuxMouseSelection((o2) => {
      this.textarea.value = o2, this.textarea.focus(), this.textarea.select();
    })), this._register($.any(this._onScroll.event, this._inputHandler.onScroll)(() => {
      this._selectionService.refresh(), this._viewport?.queueSync();
    })), this._register(this._instantiationService.createInstance(Gt, this.screenElement)), this._register(L(this.element, "mousedown", (o2) => this._selectionService.handleMouseDown(o2))), this.coreMouseService.areMouseEventsActive ? (this._selectionService.disable(), this.element.classList.add("enable-mouse-events")) : this._selectionService.enable(), this.options.screenReaderMode && (this._accessibilityManager.value = this._instantiationService.createInstance(Tt, this)), this._register(this.optionsService.onSpecificOptionChange("screenReaderMode", (o2) => this._handleScreenReaderModeOptionChange(o2))), this.options.overviewRuler.width && (this._overviewRulerRenderer = this._register(this._instantiationService.createInstance(bt, this._viewportElement, this.screenElement))), this.optionsService.onSpecificOptionChange("overviewRuler", (o2) => {
      !this._overviewRulerRenderer && o2 && this._viewportElement && this.screenElement && (this._overviewRulerRenderer = this._register(this._instantiationService.createInstance(bt, this._viewportElement, this.screenElement)));
    }), this._charSizeService.measure(), this.refresh(0, this.rows - 1), this._initGlobal(), this.bindMouse();
  }
  _createRenderer() {
    return this._instantiationService.createInstance(Yt, this, this._document, this.element, this.screenElement, this._viewportElement, this._helperContainer, this.linkifier);
  }
  bindMouse() {
    let e = this, i = this.element;
    function r(l) {
      let a = e._mouseService.getMouseReportCoords(l, e.screenElement);
      if (!a) return false;
      let u, h3;
      switch (l.overrideType || l.type) {
        case "mousemove":
          h3 = 32, l.buttons === void 0 ? (u = 3, l.button !== void 0 && (u = l.button < 3 ? l.button : 3)) : u = l.buttons & 1 ? 0 : l.buttons & 4 ? 1 : l.buttons & 2 ? 2 : 3;
          break;
        case "mouseup":
          h3 = 0, u = l.button < 3 ? l.button : 3;
          break;
        case "mousedown":
          h3 = 1, u = l.button < 3 ? l.button : 3;
          break;
        case "wheel":
          if (e._customWheelEventHandler && e._customWheelEventHandler(l) === false) return false;
          let c = l.deltaY;
          if (c === 0 || e.coreMouseService.consumeWheelEvent(l, e._renderService?.dimensions?.device?.cell?.height, e._coreBrowserService?.dpr) === 0) return false;
          h3 = c < 0 ? 0 : 1, u = 4;
          break;
        default:
          return false;
      }
      return h3 === void 0 || u === void 0 || u > 4 ? false : e.coreMouseService.triggerMouseEvent({ col: a.col, row: a.row, x: a.x, y: a.y, button: u, action: h3, ctrl: l.ctrlKey, alt: l.altKey, shift: l.shiftKey });
    }
    let n = { mouseup: null, wheel: null, mousedrag: null, mousemove: null }, o2 = { mouseup: (l) => (r(l), l.buttons || (this._document.removeEventListener("mouseup", n.mouseup), n.mousedrag && this._document.removeEventListener("mousemove", n.mousedrag)), this.cancel(l)), wheel: (l) => (r(l), this.cancel(l, true)), mousedrag: (l) => {
      l.buttons && r(l);
    }, mousemove: (l) => {
      l.buttons || r(l);
    } };
    this._register(this.coreMouseService.onProtocolChange((l) => {
      l ? (this.optionsService.rawOptions.logLevel === "debug" && this._logService.debug("Binding to mouse events:", this.coreMouseService.explainEvents(l)), this.element.classList.add("enable-mouse-events"), this._selectionService.disable()) : (this._logService.debug("Unbinding from mouse events."), this.element.classList.remove("enable-mouse-events"), this._selectionService.enable()), l & 8 ? n.mousemove || (i.addEventListener("mousemove", o2.mousemove), n.mousemove = o2.mousemove) : (i.removeEventListener("mousemove", n.mousemove), n.mousemove = null), l & 16 ? n.wheel || (i.addEventListener("wheel", o2.wheel, { passive: false }), n.wheel = o2.wheel) : (i.removeEventListener("wheel", n.wheel), n.wheel = null), l & 2 ? n.mouseup || (n.mouseup = o2.mouseup) : (this._document.removeEventListener("mouseup", n.mouseup), n.mouseup = null), l & 4 ? n.mousedrag || (n.mousedrag = o2.mousedrag) : (this._document.removeEventListener("mousemove", n.mousedrag), n.mousedrag = null);
    })), this.coreMouseService.activeProtocol = this.coreMouseService.activeProtocol, this._register(L(i, "mousedown", (l) => {
      if (l.preventDefault(), this.focus(), !(!this.coreMouseService.areMouseEventsActive || this._selectionService.shouldForceSelection(l))) return r(l), n.mouseup && this._document.addEventListener("mouseup", n.mouseup), n.mousedrag && this._document.addEventListener("mousemove", n.mousedrag), this.cancel(l);
    })), this._register(L(i, "wheel", (l) => {
      if (!n.wheel) {
        if (this._customWheelEventHandler && this._customWheelEventHandler(l) === false) return false;
        if (!this.buffer.hasScrollback) {
          if (l.deltaY === 0) return false;
          if (e.coreMouseService.consumeWheelEvent(l, e._renderService?.dimensions?.device?.cell?.height, e._coreBrowserService?.dpr) === 0) return this.cancel(l, true);
          let h3 = b.ESC + (this.coreService.decPrivateModes.applicationCursorKeys ? "O" : "[") + (l.deltaY < 0 ? "A" : "B");
          return this.coreService.triggerDataEvent(h3, true), this.cancel(l, true);
        }
      }
    }, { passive: false }));
  }
  refresh(e, i) {
    this._renderService?.refreshRows(e, i);
  }
  updateCursorStyle(e) {
    this._selectionService?.shouldColumnSelect(e) ? this.element.classList.add("column-select") : this.element.classList.remove("column-select");
  }
  _showCursor() {
    this.coreService.isCursorInitialized || (this.coreService.isCursorInitialized = true, this.refresh(this.buffer.y, this.buffer.y));
  }
  scrollLines(e, i) {
    this._viewport ? this._viewport.scrollLines(e) : super.scrollLines(e, i), this.refresh(0, this.rows - 1);
  }
  scrollPages(e) {
    this.scrollLines(e * (this.rows - 1));
  }
  scrollToTop() {
    this.scrollLines(-this._bufferService.buffer.ydisp);
  }
  scrollToBottom(e) {
    e && this._viewport ? this._viewport.scrollToLine(this.buffer.ybase, true) : this.scrollLines(this._bufferService.buffer.ybase - this._bufferService.buffer.ydisp);
  }
  scrollToLine(e) {
    let i = e - this._bufferService.buffer.ydisp;
    i !== 0 && this.scrollLines(i);
  }
  paste(e) {
    Cn(e, this.textarea, this.coreService, this.optionsService);
  }
  attachCustomKeyEventHandler(e) {
    this._customKeyEventHandler = e;
  }
  attachCustomWheelEventHandler(e) {
    this._customWheelEventHandler = e;
  }
  registerLinkProvider(e) {
    return this._linkProviderService.registerLinkProvider(e);
  }
  registerCharacterJoiner(e) {
    if (!this._characterJoinerService) throw new Error("Terminal must be opened first");
    let i = this._characterJoinerService.register(e);
    return this.refresh(0, this.rows - 1), i;
  }
  deregisterCharacterJoiner(e) {
    if (!this._characterJoinerService) throw new Error("Terminal must be opened first");
    this._characterJoinerService.deregister(e) && this.refresh(0, this.rows - 1);
  }
  get markers() {
    return this.buffer.markers;
  }
  registerMarker(e) {
    return this.buffer.addMarker(this.buffer.ybase + this.buffer.y + e);
  }
  registerDecoration(e) {
    return this._decorationService.registerDecoration(e);
  }
  hasSelection() {
    return this._selectionService ? this._selectionService.hasSelection : false;
  }
  select(e, i, r) {
    this._selectionService.setSelection(e, i, r);
  }
  getSelection() {
    return this._selectionService ? this._selectionService.selectionText : "";
  }
  getSelectionPosition() {
    if (!(!this._selectionService || !this._selectionService.hasSelection)) return { start: { x: this._selectionService.selectionStart[0], y: this._selectionService.selectionStart[1] }, end: { x: this._selectionService.selectionEnd[0], y: this._selectionService.selectionEnd[1] } };
  }
  clearSelection() {
    this._selectionService?.clearSelection();
  }
  selectAll() {
    this._selectionService?.selectAll();
  }
  selectLines(e, i) {
    this._selectionService?.selectLines(e, i);
  }
  _keyDown(e) {
    if (this._keyDownHandled = false, this._keyDownSeen = true, this._customKeyEventHandler && this._customKeyEventHandler(e) === false) return false;
    let i = this.browser.isMac && this.options.macOptionIsMeta && e.altKey;
    if (!i && !this._compositionHelper.keydown(e)) return this.options.scrollOnUserInput && this.buffer.ybase !== this.buffer.ydisp && this.scrollToBottom(true), false;
    !i && (e.key === "Dead" || e.key === "AltGraph") && (this._unprocessedDeadKey = true);
    let r = Il(e, this.coreService.decPrivateModes.applicationCursorKeys, this.browser.isMac, this.options.macOptionIsMeta);
    if (this.updateCursorStyle(e), r.type === 3 || r.type === 2) {
      let n = this.rows - 1;
      return this.scrollLines(r.type === 2 ? -n : n), this.cancel(e, true);
    }
    if (r.type === 1 && this.selectAll(), this._isThirdLevelShift(this.browser, e) || (r.cancel && this.cancel(e, true), !r.key) || e.key && !e.ctrlKey && !e.altKey && !e.metaKey && e.key.length === 1 && e.key.charCodeAt(0) >= 65 && e.key.charCodeAt(0) <= 90) return true;
    if (this._unprocessedDeadKey) return this._unprocessedDeadKey = false, true;
    if ((r.key === b.ETX || r.key === b.CR) && (this.textarea.value = ""), this._onKey.fire({ key: r.key, domEvent: e }), this._showCursor(), this.coreService.triggerDataEvent(r.key, true), !this.optionsService.rawOptions.screenReaderMode || e.altKey || e.ctrlKey) return this.cancel(e, true);
    this._keyDownHandled = true;
  }
  _isThirdLevelShift(e, i) {
    let r = e.isMac && !this.options.macOptionIsMeta && i.altKey && !i.ctrlKey && !i.metaKey || e.isWindows && i.altKey && i.ctrlKey && !i.metaKey || e.isWindows && i.getModifierState("AltGraph");
    return i.type === "keypress" ? r : r && (!i.keyCode || i.keyCode > 47);
  }
  _keyUp(e) {
    this._keyDownSeen = false, !(this._customKeyEventHandler && this._customKeyEventHandler(e) === false) && (Tc(e) || this.focus(), this.updateCursorStyle(e), this._keyPressHandled = false);
  }
  _keyPress(e) {
    let i;
    if (this._keyPressHandled = false, this._keyDownHandled || this._customKeyEventHandler && this._customKeyEventHandler(e) === false) return false;
    if (this.cancel(e), e.charCode) i = e.charCode;
    else if (e.which === null || e.which === void 0) i = e.keyCode;
    else if (e.which !== 0 && e.charCode !== 0) i = e.which;
    else return false;
    return !i || (e.altKey || e.ctrlKey || e.metaKey) && !this._isThirdLevelShift(this.browser, e) ? false : (i = String.fromCharCode(i), this._onKey.fire({ key: i, domEvent: e }), this._showCursor(), this.coreService.triggerDataEvent(i, true), this._keyPressHandled = true, this._unprocessedDeadKey = false, true);
  }
  _inputEvent(e) {
    if (e.data && e.inputType === "insertText" && (!e.composed || !this._keyDownSeen) && !this.optionsService.rawOptions.screenReaderMode) {
      if (this._keyPressHandled) return false;
      this._unprocessedDeadKey = false;
      let i = e.data;
      return this.coreService.triggerDataEvent(i, true), this.cancel(e), true;
    }
    return false;
  }
  resize(e, i) {
    if (e === this.cols && i === this.rows) {
      this._charSizeService && !this._charSizeService.hasValidSize && this._charSizeService.measure();
      return;
    }
    super.resize(e, i);
  }
  _afterResize(e, i) {
    this._charSizeService?.measure();
  }
  clear() {
    if (!(this.buffer.ybase === 0 && this.buffer.y === 0)) {
      this.buffer.clearAllMarkers(), this.buffer.lines.set(0, this.buffer.lines.get(this.buffer.ybase + this.buffer.y)), this.buffer.lines.length = 1, this.buffer.ydisp = 0, this.buffer.ybase = 0, this.buffer.y = 0;
      for (let e = 1; e < this.rows; e++) this.buffer.lines.push(this.buffer.getBlankLine(X));
      this._onScroll.fire({ position: this.buffer.ydisp }), this.refresh(0, this.rows - 1);
    }
  }
  reset() {
    this.options.rows = this.rows, this.options.cols = this.cols;
    let e = this._customKeyEventHandler;
    this._setup(), super.reset(), this._selectionService?.reset(), this._decorationService.reset(), this._customKeyEventHandler = e, this.refresh(0, this.rows - 1);
  }
  clearTextureAtlas() {
    this._renderService?.clearTextureAtlas();
  }
  _reportFocus() {
    this.element?.classList.contains("focus") ? this.coreService.triggerDataEvent(b.ESC + "[I") : this.coreService.triggerDataEvent(b.ESC + "[O");
  }
  _reportWindowsOptions(e) {
    if (this._renderService) switch (e) {
      case 0:
        let i = this._renderService.dimensions.css.canvas.width.toFixed(0), r = this._renderService.dimensions.css.canvas.height.toFixed(0);
        this.coreService.triggerDataEvent(`${b.ESC}[4;${r};${i}t`);
        break;
      case 1:
        let n = this._renderService.dimensions.css.cell.width.toFixed(0), o2 = this._renderService.dimensions.css.cell.height.toFixed(0);
        this.coreService.triggerDataEvent(`${b.ESC}[6;${o2};${n}t`);
        break;
    }
  }
  cancel(e, i) {
    if (!(!this.options.cancelEvents && !i)) return e.preventDefault(), e.stopPropagation(), false;
  }
};
function Tc(s15) {
  return s15.keyCode === 16 || s15.keyCode === 17 || s15.keyCode === 18;
}
var xn = class {
  constructor() {
    this._addons = [];
  }
  dispose() {
    for (let t = this._addons.length - 1; t >= 0; t--) this._addons[t].instance.dispose();
  }
  loadAddon(t, e) {
    let i = { instance: e, dispose: e.dispose, isDisposed: false };
    this._addons.push(i), e.dispose = () => this._wrappedAddonDispose(i), e.activate(t);
  }
  _wrappedAddonDispose(t) {
    if (t.isDisposed) return;
    let e = -1;
    for (let i = 0; i < this._addons.length; i++) if (this._addons[i] === t) {
      e = i;
      break;
    }
    if (e === -1) throw new Error("Could not dispose an addon that has not been loaded");
    t.isDisposed = true, t.dispose.apply(t.instance), this._addons.splice(e, 1);
  }
};
var wn = class {
  constructor(t) {
    this._line = t;
  }
  get isWrapped() {
    return this._line.isWrapped;
  }
  get length() {
    return this._line.length;
  }
  getCell(t, e) {
    if (!(t < 0 || t >= this._line.length)) return e ? (this._line.loadCell(t, e), e) : this._line.loadCell(t, new q());
  }
  translateToString(t, e, i) {
    return this._line.translateToString(t, e, i);
  }
};
var Ji = class {
  constructor(t, e) {
    this._buffer = t;
    this.type = e;
  }
  init(t) {
    return this._buffer = t, this;
  }
  get cursorY() {
    return this._buffer.y;
  }
  get cursorX() {
    return this._buffer.x;
  }
  get viewportY() {
    return this._buffer.ydisp;
  }
  get baseY() {
    return this._buffer.ybase;
  }
  get length() {
    return this._buffer.lines.length;
  }
  getLine(t) {
    let e = this._buffer.lines.get(t);
    if (e) return new wn(e);
  }
  getNullCell() {
    return new q();
  }
};
var Dn = class extends D {
  constructor(e) {
    super();
    this._core = e;
    this._onBufferChange = this._register(new v());
    this.onBufferChange = this._onBufferChange.event;
    this._normal = new Ji(this._core.buffers.normal, "normal"), this._alternate = new Ji(this._core.buffers.alt, "alternate"), this._core.buffers.onBufferActivate(() => this._onBufferChange.fire(this.active));
  }
  get active() {
    if (this._core.buffers.active === this._core.buffers.normal) return this.normal;
    if (this._core.buffers.active === this._core.buffers.alt) return this.alternate;
    throw new Error("Active buffer is neither normal nor alternate");
  }
  get normal() {
    return this._normal.init(this._core.buffers.normal);
  }
  get alternate() {
    return this._alternate.init(this._core.buffers.alt);
  }
};
var Rn = class {
  constructor(t) {
    this._core = t;
  }
  registerCsiHandler(t, e) {
    return this._core.registerCsiHandler(t, (i) => e(i.toArray()));
  }
  addCsiHandler(t, e) {
    return this.registerCsiHandler(t, e);
  }
  registerDcsHandler(t, e) {
    return this._core.registerDcsHandler(t, (i, r) => e(i, r.toArray()));
  }
  addDcsHandler(t, e) {
    return this.registerDcsHandler(t, e);
  }
  registerEscHandler(t, e) {
    return this._core.registerEscHandler(t, e);
  }
  addEscHandler(t, e) {
    return this.registerEscHandler(t, e);
  }
  registerOscHandler(t, e) {
    return this._core.registerOscHandler(t, e);
  }
  addOscHandler(t, e) {
    return this.registerOscHandler(t, e);
  }
};
var Ln = class {
  constructor(t) {
    this._core = t;
  }
  register(t) {
    this._core.unicodeService.register(t);
  }
  get versions() {
    return this._core.unicodeService.versions;
  }
  get activeVersion() {
    return this._core.unicodeService.activeVersion;
  }
  set activeVersion(t) {
    this._core.unicodeService.activeVersion = t;
  }
};
var Ic = ["cols", "rows"];
var Ue = 0;
var Dl = class extends D {
  constructor(t) {
    super(), this._core = this._register(new yn(t)), this._addonManager = this._register(new xn()), this._publicOptions = { ...this._core.options };
    let e = (r) => this._core.options[r], i = (r, n) => {
      this._checkReadonlyOptions(r), this._core.options[r] = n;
    };
    for (let r in this._core.options) {
      let n = { get: e.bind(this, r), set: i.bind(this, r) };
      Object.defineProperty(this._publicOptions, r, n);
    }
  }
  _checkReadonlyOptions(t) {
    if (Ic.includes(t)) throw new Error(`Option "${t}" can only be set in the constructor`);
  }
  _checkProposedApi() {
    if (!this._core.optionsService.rawOptions.allowProposedApi) throw new Error("You must set the allowProposedApi option to true to use proposed API");
  }
  get onBell() {
    return this._core.onBell;
  }
  get onBinary() {
    return this._core.onBinary;
  }
  get onCursorMove() {
    return this._core.onCursorMove;
  }
  get onData() {
    return this._core.onData;
  }
  get onKey() {
    return this._core.onKey;
  }
  get onLineFeed() {
    return this._core.onLineFeed;
  }
  get onRender() {
    return this._core.onRender;
  }
  get onResize() {
    return this._core.onResize;
  }
  get onScroll() {
    return this._core.onScroll;
  }
  get onSelectionChange() {
    return this._core.onSelectionChange;
  }
  get onTitleChange() {
    return this._core.onTitleChange;
  }
  get onWriteParsed() {
    return this._core.onWriteParsed;
  }
  get element() {
    return this._core.element;
  }
  get parser() {
    return this._parser || (this._parser = new Rn(this._core)), this._parser;
  }
  get unicode() {
    return this._checkProposedApi(), new Ln(this._core);
  }
  get textarea() {
    return this._core.textarea;
  }
  get rows() {
    return this._core.rows;
  }
  get cols() {
    return this._core.cols;
  }
  get buffer() {
    return this._buffer || (this._buffer = this._register(new Dn(this._core))), this._buffer;
  }
  get markers() {
    return this._checkProposedApi(), this._core.markers;
  }
  get modes() {
    let t = this._core.coreService.decPrivateModes, e = "none";
    switch (this._core.coreMouseService.activeProtocol) {
      case "X10":
        e = "x10";
        break;
      case "VT200":
        e = "vt200";
        break;
      case "DRAG":
        e = "drag";
        break;
      case "ANY":
        e = "any";
        break;
    }
    return { applicationCursorKeysMode: t.applicationCursorKeys, applicationKeypadMode: t.applicationKeypad, bracketedPasteMode: t.bracketedPasteMode, insertMode: this._core.coreService.modes.insertMode, mouseTrackingMode: e, originMode: t.origin, reverseWraparoundMode: t.reverseWraparound, sendFocusMode: t.sendFocus, synchronizedOutputMode: t.synchronizedOutput, wraparoundMode: t.wraparound };
  }
  get options() {
    return this._publicOptions;
  }
  set options(t) {
    for (let e in t) this._publicOptions[e] = t[e];
  }
  blur() {
    this._core.blur();
  }
  focus() {
    this._core.focus();
  }
  input(t, e = true) {
    this._core.input(t, e);
  }
  resize(t, e) {
    this._verifyIntegers(t, e), this._core.resize(t, e);
  }
  open(t) {
    this._core.open(t);
  }
  attachCustomKeyEventHandler(t) {
    this._core.attachCustomKeyEventHandler(t);
  }
  attachCustomWheelEventHandler(t) {
    this._core.attachCustomWheelEventHandler(t);
  }
  registerLinkProvider(t) {
    return this._core.registerLinkProvider(t);
  }
  registerCharacterJoiner(t) {
    return this._checkProposedApi(), this._core.registerCharacterJoiner(t);
  }
  deregisterCharacterJoiner(t) {
    this._checkProposedApi(), this._core.deregisterCharacterJoiner(t);
  }
  registerMarker(t = 0) {
    return this._verifyIntegers(t), this._core.registerMarker(t);
  }
  registerDecoration(t) {
    return this._checkProposedApi(), this._verifyPositiveIntegers(t.x ?? 0, t.width ?? 0, t.height ?? 0), this._core.registerDecoration(t);
  }
  hasSelection() {
    return this._core.hasSelection();
  }
  select(t, e, i) {
    this._verifyIntegers(t, e, i), this._core.select(t, e, i);
  }
  getSelection() {
    return this._core.getSelection();
  }
  getSelectionPosition() {
    return this._core.getSelectionPosition();
  }
  clearSelection() {
    this._core.clearSelection();
  }
  selectAll() {
    this._core.selectAll();
  }
  selectLines(t, e) {
    this._verifyIntegers(t, e), this._core.selectLines(t, e);
  }
  dispose() {
    super.dispose();
  }
  scrollLines(t) {
    this._verifyIntegers(t), this._core.scrollLines(t);
  }
  scrollPages(t) {
    this._verifyIntegers(t), this._core.scrollPages(t);
  }
  scrollToTop() {
    this._core.scrollToTop();
  }
  scrollToBottom() {
    this._core.scrollToBottom();
  }
  scrollToLine(t) {
    this._verifyIntegers(t), this._core.scrollToLine(t);
  }
  clear() {
    this._core.clear();
  }
  write(t, e) {
    this._core.write(t, e);
  }
  writeln(t, e) {
    this._core.write(t), this._core.write(`\r
`, e);
  }
  paste(t) {
    this._core.paste(t);
  }
  refresh(t, e) {
    this._verifyIntegers(t, e), this._core.refresh(t, e);
  }
  reset() {
    this._core.reset();
  }
  clearTextureAtlas() {
    this._core.clearTextureAtlas();
  }
  loadAddon(t) {
    this._addonManager.loadAddon(this, t);
  }
  static get strings() {
    return { get promptLabel() {
      return mi.get();
    }, set promptLabel(t) {
      mi.set(t);
    }, get tooMuchOutput() {
      return _i.get();
    }, set tooMuchOutput(t) {
      _i.set(t);
    } };
  }
  _verifyIntegers(...t) {
    for (Ue of t) if (Ue === 1 / 0 || isNaN(Ue) || Ue % 1 !== 0) throw new Error("This API only accepts integers");
  }
  _verifyPositiveIntegers(...t) {
    for (Ue of t) if (Ue && (Ue === 1 / 0 || isNaN(Ue) || Ue % 1 !== 0 || Ue < 0)) throw new Error("This API only accepts positive integers");
  }
};

// node_modules/.pnpm/@xterm+addon-fit@0.11.0/node_modules/@xterm/addon-fit/lib/addon-fit.mjs
var h2 = 2;
var _ = 1;
var o = class {
  activate(e) {
    this._terminal = e;
  }
  dispose() {
  }
  fit() {
    let e = this.proposeDimensions();
    if (!e || !this._terminal || isNaN(e.cols) || isNaN(e.rows)) return;
    let t = this._terminal._core;
    (this._terminal.rows !== e.rows || this._terminal.cols !== e.cols) && (t._renderService.clear(), this._terminal.resize(e.cols, e.rows));
  }
  proposeDimensions() {
    if (!this._terminal || !this._terminal.element || !this._terminal.element.parentElement) return;
    let t = this._terminal._core._renderService.dimensions;
    if (t.css.cell.width === 0 || t.css.cell.height === 0) return;
    let s15 = this._terminal.options.scrollback === 0 ? 0 : this._terminal.options.overviewRuler?.width || 14, r = window.getComputedStyle(this._terminal.element.parentElement), l = parseInt(r.getPropertyValue("height")), a = Math.max(0, parseInt(r.getPropertyValue("width"))), i = window.getComputedStyle(this._terminal.element), n = { top: parseInt(i.getPropertyValue("padding-top")), bottom: parseInt(i.getPropertyValue("padding-bottom")), right: parseInt(i.getPropertyValue("padding-right")), left: parseInt(i.getPropertyValue("padding-left")) }, m = n.top + n.bottom, d = n.right + n.left, c = l - m, p = a - d - s15;
    return { cols: Math.max(h2, Math.floor(p / t.css.cell.width)), rows: Math.max(_, Math.floor(c / t.css.cell.height)) };
  }
};

// plugins/cli-bridge/src/client/components/native-terminal.js
function useNativeTerminalStore() {
  return React.useSyncExternalStore(
    nativeTerminalStore.subscribe,
    nativeTerminalStore.getSnapshot,
    nativeTerminalStore.getSnapshot
  );
}
var { useCallback, useEffect: useEffect2, useLayoutEffect, useMemo, useRef, useState: useState2 } = React;
var TERMINAL_FONT_STACK = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
var IDLE_TERMINAL_STATE = { phase: "idle", writable: false };
var TYPED_INPUT_WINDOW_MS = 250;
var INPUT_GESTURES = ["keydown", "beforeinput", "paste", "compositionend", "drop", "mousedown", "touchstart"];
var FOCUS_REPORTS = /* @__PURE__ */ new Set(["\x1B[I", "\x1B[O"]);
var ANSI_KEYS = [
  "black",
  "red",
  "green",
  "yellow",
  "blue",
  "magenta",
  "cyan",
  "white",
  "brightBlack",
  "brightRed",
  "brightGreen",
  "brightYellow",
  "brightBlue",
  "brightMagenta",
  "brightCyan",
  "brightWhite"
];
var SPECIAL_KEYS = ["foreground", "background", "cursor"];
var DARK_ANSI = {
  black: "#1f2328",
  red: "#f85149",
  green: "#3fb950",
  yellow: "#d29922",
  blue: "#58a6ff",
  magenta: "#bc8cff",
  cyan: "#39c5cf",
  white: "#d0d7de",
  brightBlack: "#6e7681",
  brightRed: "#ff7b72",
  brightGreen: "#56d364",
  brightYellow: "#e3b341",
  brightBlue: "#79c0ff",
  brightMagenta: "#d2a8ff",
  brightCyan: "#56d4dd",
  brightWhite: "#ffffff"
};
var LIGHT_ANSI = {
  black: "#24292f",
  red: "#cf222e",
  green: "#116329",
  yellow: "#9a6700",
  blue: "#0969da",
  magenta: "#8250df",
  cyan: "#1b7c83",
  white: "#6e7781",
  brightBlack: "#57606a",
  brightRed: "#a40e26",
  brightGreen: "#1a7f37",
  brightYellow: "#bf8700",
  brightBlue: "#218bff",
  brightMagenta: "#a475f9",
  brightCyan: "#3192aa",
  brightWhite: "#8c959f"
};
function parseRgbChannels(color) {
  if (typeof color !== "string") return [0, 0, 0];
  if (color.startsWith("#") && color.length >= 7) {
    return [
      Number.parseInt(color.slice(1, 3), 16),
      Number.parseInt(color.slice(3, 5), 16),
      Number.parseInt(color.slice(5, 7), 16)
    ];
  }
  const nums = color.match(/[\d.]+/g);
  if (!nums || nums.length < 3) return [0, 0, 0];
  return [Number(nums[0]), Number(nums[1]), Number(nums[2])];
}
function isLightColor(color) {
  const [r, g, b2] = parseRgbChannels(color).map((c) => {
    const v2 = c / 255;
    return v2 <= 0.04045 ? v2 / 12.92 : ((v2 + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b2 > 0.35;
}
function oscColor(value) {
  const rgb = /^rgb:([\da-f]{1,4})\/([\da-f]{1,4})\/([\da-f]{1,4})$/i.exec(value);
  let channels;
  if (rgb !== null) {
    channels = rgb.slice(1);
    if (!channels.every((ch) => ch.length === channels[0].length)) return void 0;
  } else {
    if (!/^#(?:[\da-f]{3}){1,4}$/i.test(value)) return void 0;
    const width = (value.length - 1) / 3;
    channels = [value.slice(1, width + 1), value.slice(width + 1, 2 * width + 1), value.slice(2 * width + 1)];
  }
  return "#" + channels.map((ch) => {
    const n = rgb === null ? Number.parseInt(ch.padEnd(2, "0").slice(0, 2), 16) : Math.round(Number.parseInt(ch, 16) * 255 / (16 ** ch.length - 1));
    return n.toString(16).padStart(2, "0");
  }).join("");
}
function createTerminalTheme(xterm) {
  let defaults = {};
  const indexed = /* @__PURE__ */ new Map();
  const special = /* @__PURE__ */ new Map();
  const apply = () => {
    const theme = { ...defaults, ...Object.fromEntries(special) };
    for (const [idx, color] of indexed) {
      if (idx < ANSI_KEYS.length) theme[ANSI_KEYS[idx]] = color;
      else (theme.extendedAnsi ??= [])[idx - ANSI_KEYS.length] = color;
    }
    xterm.options.theme = theme;
  };
  const observe = (code, handler) => xterm.parser.registerOscHandler(code, (data) => {
    handler(data);
    return false;
  });
  const subs = [
    observe(4, (data) => {
      const parts = data.split(";");
      for (let i = 0; i + 1 < parts.length; i += 2) {
        const idx = /^\d+$/.test(parts[i]) && Number(parts[i]) < 256 ? Number(parts[i]) : void 0;
        const color = oscColor(parts[i + 1]);
        if (idx !== void 0 && color !== void 0) indexed.set(idx, color);
      }
      apply();
    }),
    observe(104, (data) => {
      if (data === "") indexed.clear();
      else {
        for (const p of data.split(";")) {
          const idx = /^\d+$/.test(p) && Number(p) < 256 ? Number(p) : void 0;
          if (idx !== void 0) indexed.delete(idx);
        }
      }
      apply();
    }),
    ...SPECIAL_KEYS.flatMap((key, offset) => [
      observe(10 + offset, (data) => {
        for (const [i, part] of data.split(";").entries()) {
          const target = SPECIAL_KEYS[offset + i];
          const color = oscColor(part);
          if (target !== void 0 && color !== void 0) special.set(target, color);
        }
        apply();
      }),
      observe(110 + offset, () => {
        special.delete(key);
        apply();
      })
    ])
  ];
  return {
    update(background, foreground) {
      if (defaults.background === background && defaults.foreground === foreground) return;
      const light = isLightColor(background);
      defaults = {
        ...light ? LIGHT_ANSI : DARK_ANSI,
        background,
        foreground,
        cursor: foreground,
        cursorAccent: background,
        selectionBackground: light ? "rgba(9, 105, 218, 0.22)" : "rgba(88, 166, 255, 0.30)",
        selectionInactiveBackground: light ? "rgba(9, 105, 218, 0.12)" : "rgba(88, 166, 255, 0.18)"
      };
      apply();
    },
    dispose() {
      for (const s15 of subs) s15.dispose();
    }
  };
}
function observeImeCommits(xterm, container) {
  let disposed = false;
  let forwarding = false;
  let sent = 0;
  let pending = 0;
  let typed;
  const delivered = [];
  const data = xterm.onData((payload) => {
    if (forwarding) return;
    sent += 1;
    if (pending > 0) delivered.push({ at: sent, data: payload });
  });
  const keydown = (event) => {
    typed = event.keyCode === 229 ? sent : void 0;
  };
  const keyup = () => {
    typed = void 0;
  };
  const commit = (event) => {
    const mark = typed;
    const text = event.data;
    if (mark === void 0 || event.isComposing || event.inputType !== "insertText" || !text) return;
    pending += 1;
    setTimeout(() => {
      pending -= 1;
      const handled = delivered.some((entry) => entry.at > mark && entry.data.includes(text));
      if (pending === 0) delivered.length = 0;
      if (disposed || handled) return;
      forwarding = true;
      try {
        xterm.input(text, true);
      } finally {
        forwarding = false;
      }
    }, 0);
  };
  container.addEventListener("keydown", keydown, { capture: true });
  container.addEventListener("keyup", keyup, { capture: true });
  container.addEventListener("input", commit, { capture: true });
  return {
    dispose() {
      disposed = true;
      container.removeEventListener("keydown", keydown, { capture: true });
      container.removeEventListener("keyup", keyup, { capture: true });
      container.removeEventListener("input", commit, { capture: true });
      data.dispose();
    }
  };
}
function terminalFontFamily(list) {
  return typeof list === "string" && list.trim() !== "" ? `${list}, ${TERMINAL_FONT_STACK}` : TERMINAL_FONT_STACK;
}
function cwdBasename(cwd) {
  if (typeof cwd !== "string" || cwd.trim() === "") return "";
  const wsl = parseWslCwd(cwd);
  if (wsl !== null) {
    const base = wsl.linuxPath.split("/").filter(Boolean).pop() || "/";
    return `${wsl.distro}:${base}`;
  }
  const parts = cwd.trim().replace(/[\\/]+$/, "").split(/[\\/]/);
  return parts[parts.length - 1] || cwd;
}
function vendorDisplayName(vendor) {
  if (vendor === "antigravity") return "Antigravity";
  if (vendor === "codex") return "Codex";
  if (vendor === "claude") return "Claude";
  if (vendor === "grok") return "Grok";
  return vendor || "CLI";
}
function TerminalIcon({ size = 14 }) {
  return h("svg", {
    className: "clib-term-icon",
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    "aria-hidden": true,
    focusable: "false"
  }, [
    h("rect", {
      key: "box",
      x: 1.5,
      y: 2.5,
      width: 13,
      height: 11,
      rx: 2.2,
      stroke: "currentColor",
      strokeWidth: 1.35
    }),
    h("path", {
      key: "prompt",
      d: "M4.5 6.2 6.8 8 4.5 9.8M8.3 9.8h3.2",
      stroke: "currentColor",
      strokeWidth: 1.35,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })
  ]);
}
function RestartIcon({ size = 13 }) {
  return h("svg", {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    "aria-hidden": true,
    focusable: "false"
  }, [
    h("path", {
      key: "arc",
      d: "M13.2 8a5.2 5.2 0 1 1-1.3-3.45",
      stroke: "currentColor",
      strokeWidth: 1.4,
      strokeLinecap: "round"
    }),
    h("path", {
      key: "head",
      d: "M12.2 2.2v2.7H9.5",
      stroke: "currentColor",
      strokeWidth: 1.4,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })
  ]);
}
function PlusIcon({ size = 13 }) {
  return h("svg", {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    "aria-hidden": true,
    focusable: "false"
  }, h("path", {
    d: "M8 3.2v9.6M3.2 8h9.6",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round"
  }));
}
function useSessionCwd(sessionId, useSessions, useWorkspaces, ctx) {
  let sessionCwd = "";
  if (typeof useSessions === "function") {
    try {
      sessionCwd = useSessions((s15) => sessionId ? s15?.byId?.[sessionId]?.cwd ?? "" : "") || "";
    } catch {
    }
  }
  let workspaceCwd = "";
  if (typeof useWorkspaces === "function") {
    try {
      workspaceCwd = useWorkspaces((s15) => {
        if (sessionCwd || !sessionId || !Array.isArray(s15?.items)) return "";
        const ws2 = s15.items.find((item) => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId));
        return ws2?.path ?? "";
      });
    } catch {
    }
  }
  if (sessionCwd || workspaceCwd) return sessionCwd || workspaceCwd;
  if (ctx && sessionId) {
    try {
      const binding = ctx.get?.("sessions")?.binding?.(sessionId);
      const wd = binding?.session?.projections?.faceOf?.("workingDirectory")?.getSnapshot?.();
      if (typeof wd === "string") return wd.trim();
    } catch {
    }
  }
  return "";
}
function useIsSubagent(sessionId, useSession, useSessions) {
  let sub = false;
  if (typeof useSession === "function") {
    try {
      if (useSession((s15) => s15?.subagent !== null)) sub = true;
    } catch {
    }
  }
  if (typeof useSessions === "function") {
    try {
      if (useSessions((s15) => sessionId ? s15?.byId?.[sessionId]?.origin === "subagent" : false)) sub = true;
    } catch {
    }
  }
  return sub;
}
function useFallbackModelRoute(sessionId, ctx) {
  const [route, setRoute] = useState2(null);
  useEffect2(() => {
    if (!sessionId || !ctx) {
      setRoute(null);
      return void 0;
    }
    let face;
    try {
      face = ctx.get?.("sessions")?.binding?.(sessionId)?.session?.projections?.faceOf?.("modelSelection");
    } catch {
      face = void 0;
    }
    if (!face || typeof face.getSnapshot !== "function") {
      setRoute(null);
      return void 0;
    }
    const read = () => {
      try {
        setRoute(face.getSnapshot()?.next?.provider ?? null);
      } catch {
        setRoute(null);
      }
    };
    read();
    if (typeof face.subscribe === "function") return face.subscribe(read);
    return void 0;
  }, [sessionId, ctx]);
  return route;
}
function NativeTerminalHeaderButton({
  sessionId,
  subscribeModelDir,
  getDirectory,
  useProjection,
  useSession,
  useSessions,
  ctx,
  t,
  placement = "utilities"
}) {
  useNativeTerminalStore();
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, useProjection);
  const fallbackRoute = useFallbackModelRoute(selection?.provider ? null : sessionId, ctx);
  const route = selection?.provider ?? fallbackRoute ?? null;
  const isSubagent = useIsSubagent(sessionId, useSession, useSessions);
  const vendor = vendorOf(route);
  if (!sessionId || isSubagent || !vendor) return null;
  const active = nativeTerminalStore.isActive(sessionId);
  const tip = active ? t("cliTerminalExitTip") : t("cliTerminalEnterTip", { cli: vendorDisplayName(vendor) });
  return h("button", {
    type: "button",
    className: "clib-header-term-btn",
    "data-clib-header-toggle": placement,
    "data-active": active ? "true" : "false",
    "aria-pressed": active ? "true" : "false",
    "aria-label": tip,
    title: tip,
    onMouseDown: (e) => {
      e.preventDefault();
    },
    onClick: () => {
      nativeTerminalStore.setActive(sessionId, !active);
    }
  }, [
    h(TerminalIcon, { key: "icon", size: 14 }),
    h("span", { key: "label", className: "clib-header-term-label" }, t(active ? "cliTerminalBack" : "cliTerminal"))
  ]);
}
function NativeTerminalBlankHeaderPortal({ frameRef, sessionId, subscribeModelDir, getDirectory, useSessions, ctx, t }) {
  const [mountEl, setMountEl] = useState2(null);
  useEffect2(() => {
    const frameNode = frameRef.current;
    if (!frameNode || typeof document === "undefined") {
      setMountEl(null);
      return void 0;
    }
    const contentEl = frameNode.closest("[data-conversation-content]");
    const rootEl = contentEl?.parentElement;
    const headerEl = rootEl?.querySelector("header");
    if (!headerEl) {
      setMountEl(null);
      return void 0;
    }
    let host = null;
    const sync = () => {
      const hasUtilitiesBtn = headerEl.querySelector('[data-clib-header-toggle="utilities"]') !== null;
      if (hasUtilitiesBtn) {
        if (host !== null) {
          host.remove();
          host = null;
          setMountEl(null);
        }
        return;
      }
      const corner = headerEl.querySelector("[data-conversation-header-corner]");
      const titleRow = corner?.parentElement;
      if (!corner || !titleRow) {
        if (host !== null) {
          host.remove();
          host = null;
          setMountEl(null);
        }
        return;
      }
      if (host === null || host.parentElement !== titleRow) {
        if (host !== null) host.remove();
        host = document.createElement("div");
        host.className = "clib-header-blank-slot";
        titleRow.insertBefore(host, corner);
        setMountEl(host);
      }
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(headerEl, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (host !== null) host.remove();
      setMountEl(null);
    };
  }, [frameRef, sessionId]);
  if (mountEl === null || !ReactDOM || typeof ReactDOM.createPortal !== "function") return null;
  return ReactDOM.createPortal(
    h(NativeTerminalHeaderButton, {
      sessionId,
      subscribeModelDir,
      getDirectory,
      useSessions,
      ctx,
      t,
      placement: "blank-portal"
    }),
    mountEl
  );
}
function fitXterm(xterm, fit, state, model) {
  let dims;
  try {
    dims = fit.proposeDimensions();
  } catch {
    return;
  }
  if (!dims || !Number.isFinite(dims.cols) || !Number.isFinite(dims.rows)) return;
  const env = state.environment;
  const cols = Math.min(dims.cols, env?.maxCols ?? 500);
  const rows = Math.min(dims.rows, env?.maxRows ?? 200);
  if (cols < 2 || rows < 1) return;
  if (xterm.cols !== cols || xterm.rows !== rows) {
    try {
      xterm.resize(cols, rows);
    } catch {
    }
  }
  model.resize(cols, rows);
}
function XtermCanvas({ model, state, theme, label }) {
  const containerRef = useRef(null);
  const xtermRef = useRef(null);
  const fitRef = useRef(null);
  const themeMgrRef = useRef(null);
  const lastRevisionRef = useRef(0);
  const fontFamily = terminalFontFamily(theme?.fontFamilies?.terminal ?? "");
  const fontSize = Number.isFinite(theme?.fontSizes?.terminal) ? theme.fontSizes.terminal : 13;
  const liveRef = useRef({ state, fontFamily, fontSize });
  liveRef.current = { state, fontFamily, fontSize };
  useLayoutEffect(() => {
    const node = containerRef.current;
    if (!node || !model) return void 0;
    const xterm = new Dl({
      minimumContrastRatio: 4.5,
      cursorBlink: true,
      fontSize: liveRef.current.fontSize,
      fontFamily: liveRef.current.fontFamily,
      scrollback: liveRef.current.state.environment?.scrollback ?? 2e3,
      allowProposedApi: false
    });
    const fit = new o();
    xterm.loadAddon(fit);
    xterm.open(node);
    const themeMgr = createTerminalTheme(xterm);
    themeMgrRef.current = themeMgr;
    xtermRef.current = xterm;
    fitRef.current = fit;
    lastRevisionRef.current = 0;
    try {
      const style = getComputedStyle(node);
      themeMgr.update(style.backgroundColor || "#1e1e1e", style.color || "#d4d4d4");
    } catch {
    }
    if (xterm.textarea) xterm.textarea.setAttribute("aria-label", label);
    xterm.attachCustomKeyEventHandler((ev) => {
      if (ev.type !== "keydown") return true;
      const mod = ev.ctrlKey || ev.metaKey;
      if (mod && ev.shiftKey && (ev.key === "C" || ev.key === "c")) {
        const sel = xterm.getSelection();
        if (sel) void navigator.clipboard?.writeText?.(sel).catch(() => {
        });
        return false;
      }
      if (ev.ctrlKey && !ev.shiftKey && !ev.altKey && !ev.metaKey && (ev.key === "c" || ev.key === "C") && xterm.hasSelection()) {
        const sel = xterm.getSelection();
        if (sel) {
          void navigator.clipboard?.writeText?.(sel).catch(() => {
          });
          xterm.clearSelection();
          return false;
        }
      }
      if (mod && ev.shiftKey && (ev.key === "V" || ev.key === "v")) {
        void navigator.clipboard?.readText?.().then((text) => {
          if (text) xterm.paste(text);
        }).catch(() => {
        });
        return false;
      }
      if (ev.ctrlKey && !ev.shiftKey && !ev.altKey && !ev.metaKey && (ev.key === "v" || ev.key === "V")) {
        return false;
      }
      return true;
    });
    let gestureAt = Number.NEGATIVE_INFINITY;
    const onGesture = () => {
      gestureAt = performance.now();
    };
    for (const type of INPUT_GESTURES) node.addEventListener(type, onGesture, { capture: true, passive: true });
    const dataSub = xterm.onData((data) => {
      const isTyped = performance.now() - gestureAt < TYPED_INPUT_WINDOW_MS && !FOCUS_REPORTS.has(data);
      model.write(data, isTyped);
    });
    const ime = observeImeCommits(xterm, node);
    let fitRaf = 0;
    const scheduleFit = () => {
      if (fitRaf) cancelAnimationFrame(fitRaf);
      fitRaf = requestAnimationFrame(() => {
        fitRaf = 0;
        if (!node.clientWidth || !node.clientHeight) return;
        if (!liveRef.current.state.writable) return;
        fitXterm(xterm, fit, liveRef.current.state, model);
      });
    };
    const observer = new ResizeObserver(scheduleFit);
    observer.observe(node);
    return () => {
      if (fitRaf) cancelAnimationFrame(fitRaf);
      ime.dispose();
      observer.disconnect();
      for (const type of INPUT_GESTURES) node.removeEventListener(type, onGesture, { capture: true });
      dataSub.dispose();
      themeMgr.dispose();
      xterm.dispose();
      xtermRef.current = null;
      fitRef.current = null;
      themeMgrRef.current = null;
    };
  }, [model]);
  useLayoutEffect(() => {
    const node = containerRef.current;
    const mgr = themeMgrRef.current;
    if (!node || !mgr) return;
    try {
      const style = getComputedStyle(node);
      mgr.update(style.backgroundColor || "#1e1e1e", style.color || "#d4d4d4");
    } catch {
    }
  }, [theme, model]);
  useLayoutEffect(() => {
    const xterm = xtermRef.current;
    const fit = fitRef.current;
    const node = containerRef.current;
    if (!xterm || !fit || !node) return;
    if (xterm.options.fontFamily === fontFamily && xterm.options.fontSize === fontSize) return;
    xterm.options.fontFamily = fontFamily;
    xterm.options.fontSize = fontSize;
    if (liveRef.current.state.writable && node.clientWidth && node.clientHeight) {
      fitXterm(xterm, fit, liveRef.current.state, model);
    }
  }, [fontFamily, fontSize, model]);
  useLayoutEffect(() => {
    const xterm = xtermRef.current;
    const render = state.render;
    if (!xterm || !render || render.revision <= lastRevisionRef.current) return;
    lastRevisionRef.current = render.revision;
    if (render.frame.type === "snapshot") {
      xterm.reset();
      if (render.frame.info?.cols && render.frame.info?.rows) {
        try {
          xterm.resize(render.frame.info.cols, render.frame.info.rows);
        } catch {
        }
      }
      xterm.write(render.frame.screen, () => {
        model.acknowledge(render.revision);
      });
    } else {
      xterm.write(render.frame.data, () => {
        model.acknowledge(render.revision);
      });
    }
  }, [state.render, model]);
  useLayoutEffect(() => {
    const xterm = xtermRef.current;
    const fit = fitRef.current;
    const node = containerRef.current;
    if (!xterm || !fit || !node) return;
    xterm.options.disableStdin = !state.writable;
    if (state.writable && node.clientWidth && node.clientHeight) {
      fitXterm(xterm, fit, state, model);
    } else if (state.info && !state.writable) {
      try {
        xterm.resize(state.info.cols, state.info.rows);
      } catch {
      }
    }
  }, [state.writable, state.info?.cols, state.info?.rows, model]);
  useEffect2(() => {
    if (state.writable) {
      try {
        xtermRef.current?.focus();
      } catch {
      }
    }
  }, [state.writable, model]);
  return h("div", {
    className: "clib-term-screen",
    ref: containerRef,
    onMouseDown: () => {
      try {
        xtermRef.current?.focus();
      } catch {
      }
    }
  });
}
function ActiveTerminalView({ sessionId, tab, cwd, binPath, runtime, useTheme, onRestartCli, onNewShell, t }) {
  const theme = typeof useTheme === "function" ? useTheme((v2) => v2) : null;
  const available = React.useSyncExternalStore(
    runtime.subscribeAvailability,
    runtime.isAvailable,
    runtime.isAvailable
  );
  const model = useMemo(() => {
    if (!available || !sessionId || !tab?.terminalId) return null;
    const resolveAutoCommand = tab.kind === "cli" ? ({ shellPath }) => buildCliLaunchCommand({
      vendor: tab.vendor,
      route: tab.route,
      nativeId: tab.nativeId,
      binPath,
      cwd,
      shellPath
    }) : null;
    return runtime.getOrCreate(sessionId, tab.terminalId, { resolveAutoCommand });
  }, [available, runtime, sessionId, tab, binPath, cwd]);
  const state = React.useSyncExternalStore(
    useCallback((fn2) => model ? model.subscribe(fn2) : () => {
    }, [model]),
    useCallback(() => model ? model.getSnapshot() : IDLE_TERMINAL_STATE, [model]),
    () => IDLE_TERMINAL_STATE
  );
  useEffect2(() => {
    if (!model) return void 0;
    return model.mount();
  }, [model]);
  if (!available) {
    return h("div", { className: "clib-term-empty", role: "status" }, t("cliTerminalUnavailable"));
  }
  const ended = state.info?.state === "exited" || state.phase === "closed";
  const retryable = !ended && (state.phase === "failed" || state.phase === "disconnected");
  let bannerText = "";
  if (state.phase === "idle" || state.phase === "loading") bannerText = t("cliTerminalConnecting");
  else if (state.phase === "creating") bannerText = t("cliTerminalStarting");
  else if (state.phase === "connecting") bannerText = t("cliTerminalConnecting");
  else if (state.phase === "disconnected") bannerText = t("cliTerminalDisconnected");
  else if (state.info?.state === "exited") bannerText = t("cliTerminalExited", { code: String(state.info.exitCode ?? "\u2014") });
  else if (state.phase === "closed") bannerText = t("cliTerminalClosed");
  else if (state.phase === "failed") bannerText = state.error || t("cliTerminalFailed");
  return h("div", { className: "clib-term-stage" }, [
    bannerText ? h("div", { className: "clib-term-banner", role: "status", key: "banner" }, [
      h("span", { key: "msg", className: "clib-term-banner-msg" }, bannerText),
      retryable ? h("button", {
        key: "reconnect",
        type: "button",
        className: "clib-term-action",
        onClick: () => {
          if (state.info) model?.connect();
          else void model?.refresh();
        }
      }, t("cliTerminalReconnect")) : null,
      ended ? h("button", {
        key: "restart",
        type: "button",
        className: "clib-term-action clib-term-action-primary",
        onClick: onRestartCli
      }, t("cliTerminalRestart")) : null,
      ended ? h("button", {
        key: "shell",
        type: "button",
        className: "clib-term-action",
        onClick: onNewShell
      }, t("cliTerminalNewShell")) : null
    ]) : null,
    model && state.info ? h(XtermCanvas, {
      key: tab.terminalId,
      model,
      state,
      theme,
      label: tab.label || t("cliTerminal")
    }) : h("div", { className: "clib-term-placeholder", key: "placeholder" })
  ]);
}
function NativeTerminalPane({ sessionId, route, vendor, cwd, runtime, useTheme, t }) {
  useNativeTerminalStore();
  const saved = nativeTerminalStore.getTabs(sessionId);
  const [target, setTarget] = useState2(null);
  const [retry, setRetry] = useState2(0);
  useEffect2(() => {
    let cancelled = false;
    let timer;
    setTarget(null);
    const load = async () => {
      try {
        const { terminal } = await request("POST", { action: "cli-terminal", sessionId, route });
        if (cancelled) return;
        if (terminal?.status === "running") {
          setTarget({ error: "cliTerminalBusy" });
          timer = setTimeout(load, 1500);
          return;
        }
        if (terminal?.status === "unavailable") {
          setTarget({ error: "cliTerminalNoBinary" });
          return;
        }
        const launch = terminal && buildCliLaunchCommand({ ...terminal, route, vendor });
        if (!launch || terminal.status !== (launch.resumed ? "resume" : "blank")) {
          setTarget({ error: "cliTerminalNoSession" });
          return;
        }
        const current = nativeTerminalStore.getTabs(sessionId);
        const tabs2 = current?.tabs ?? [];
        const { nativeId, messageId } = terminal;
        const matching = tabs2.find((item) => item.kind === "cli" && item.route === route && item.vendor === vendor && item.nativeId === nativeId && item.messageId === messageId);
        if (matching) {
          nativeTerminalStore.setTabs(sessionId, { activeId: matching.id, tabs: tabs2 });
        } else {
          const id = runtime.newTerminalId();
          const tab = { id, terminalId: id, kind: "cli", vendor, route, nativeId, messageId, label: vendorDisplayName(vendor) };
          nativeTerminalStore.setTabs(sessionId, { activeId: id, tabs: [...tabs2.slice(-7), tab] });
        }
        setTarget(terminal);
      } catch (error) {
        if (!cancelled) setTarget({ error: /unknown action/i.test(error.message) ? "cliTerminalOldHost" : "cliTerminalFailed" });
      }
    };
    void load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sessionId, vendor, route, runtime, retry]);
  const tabs = saved?.tabs ?? [];
  const activeTab = tabs.find((item) => item.id === saved?.activeId) ?? tabs[0] ?? null;
  const selectTab = useCallback((tabId) => {
    const current = nativeTerminalStore.getTabs(sessionId);
    if (!current) return;
    nativeTerminalStore.setTabs(sessionId, { ...current, activeId: tabId });
  }, [sessionId]);
  const handleRestartCli = useCallback(() => {
    if (!sessionId || !vendor) return;
    const current = nativeTerminalStore.getTabs(sessionId) ?? { activeId: null, tabs: [] };
    const previous = current.tabs.find((item) => item.kind === "cli" && item.route === route && item.nativeId === target?.nativeId && item.messageId === target?.messageId);
    if (previous) {
      void runtime.closeTerminal(sessionId, previous.terminalId);
      nativeTerminalStore.setTabs(sessionId, { activeId: null, tabs: current.tabs.filter((item) => item !== previous) });
    }
    setTarget(null);
    setRetry((value) => value + 1);
  }, [sessionId, vendor, route, target, runtime]);
  const handleNewShell = useCallback(() => {
    if (!sessionId) return;
    const current = nativeTerminalStore.getTabs(sessionId) ?? { activeId: null, tabs: [] };
    const shellCount = current.tabs.filter((item) => item.kind === "shell").length;
    const freshId = runtime.newTerminalId();
    const shellTab = {
      id: freshId,
      terminalId: freshId,
      kind: "shell",
      vendor: null,
      route: null,
      label: shellCount === 0 ? t("cliTerminalShell") : `${t("cliTerminalShell")} ${shellCount + 1}`
    };
    nativeTerminalStore.setTabs(sessionId, {
      activeId: shellTab.id,
      tabs: [...current.tabs.slice(-7), shellTab]
    });
  }, [sessionId, runtime, t]);
  const handleCloseTab = useCallback((tabId, ev) => {
    ev.stopPropagation();
    const current = nativeTerminalStore.getTabs(sessionId);
    if (!current) return;
    const target2 = current.tabs.find((item) => item.id === tabId);
    if (!target2) return;
    void runtime.closeTerminal(sessionId, target2.terminalId);
    const remaining = current.tabs.filter((item) => item.id !== tabId);
    if (remaining.length === 0) {
      nativeTerminalStore.setTabs(sessionId, null);
      nativeTerminalStore.setActive(sessionId, false);
      return;
    }
    const nextActive = current.activeId === tabId ? remaining[remaining.length - 1].id : current.activeId;
    nativeTerminalStore.setTabs(sessionId, { activeId: nextActive, tabs: remaining });
  }, [sessionId, runtime]);
  const backToChat = h("button", {
    key: "back",
    type: "button",
    className: "clib-term-action",
    title: t("cliTerminalExitTip"),
    onClick: () => nativeTerminalStore.setActive(sessionId, false)
  }, t("cliTerminalBack"));
  if (!target || target.error) {
    return h(
      "section",
      { className: "clib-term-pane", "data-conversation-region": "terminal" },
      h("div", { className: "clib-term-empty", role: "status" }, [
        h("span", { key: "status" }, t(target?.error ?? "cliTerminalConnecting")),
        backToChat,
        target?.error && target.error !== "cliTerminalBusy" ? h("button", {
          key: "retry",
          type: "button",
          className: "clib-term-action",
          onClick: () => setRetry((value) => value + 1)
        }, t("cliTerminalReconnect")) : null
      ])
    );
  }
  const shortCwd = cwdBasename(cwd);
  return h("section", {
    className: "clib-term-pane",
    "data-conversation-region": "terminal",
    onKeyDown: (e) => {
      e.stopPropagation();
    }
  }, [
    h("div", { className: "clib-term-bar", key: "bar" }, [
      backToChat,
      h("div", { className: "clib-term-tabs", role: "tablist", key: "tabs" }, tabs.map((tab) => {
        const isCurrent = tab.id === activeTab?.id;
        return h("div", {
          key: tab.id,
          role: "tab",
          tabIndex: 0,
          "aria-selected": isCurrent ? "true" : "false",
          className: isCurrent ? "clib-term-tab clib-term-tab-active" : "clib-term-tab",
          onClick: () => selectTab(tab.id),
          onKeyDown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              selectTab(tab.id);
            }
          }
        }, [
          h("span", { className: "clib-term-tab-dot", "data-kind": tab.kind, key: "dot" }),
          h("span", { className: "clib-term-tab-label", key: "label" }, tab.label),
          tabs.length > 1 || tab.kind === "shell" ? h("button", {
            key: "close",
            type: "button",
            className: "clib-term-tab-close",
            "aria-label": t("cliTerminalCloseTab"),
            title: t("cliTerminalCloseTab"),
            onClick: (e) => handleCloseTab(tab.id, e)
          }, "\xD7") : null
        ]);
      })),
      h("div", { className: "clib-term-tools", key: "tools" }, [
        shortCwd ? h("span", { className: "clib-term-cwd", title: cwd, key: "cwd" }, shortCwd) : null,
        h("button", {
          key: "restart",
          type: "button",
          className: "clib-term-tool-btn",
          title: t("cliTerminalRestartTip", { cli: vendorDisplayName(vendor) }),
          onMouseDown: (e) => {
            e.preventDefault();
          },
          onClick: handleRestartCli
        }, [
          h(RestartIcon, { key: "icon", size: 13 }),
          h("span", { key: "label" }, t("cliTerminalRestart"))
        ]),
        h("button", {
          key: "new-shell",
          type: "button",
          className: "clib-term-tool-btn",
          title: t("cliTerminalNewShellTip"),
          onMouseDown: (e) => {
            e.preventDefault();
          },
          onClick: handleNewShell
        }, [
          h(PlusIcon, { key: "icon", size: 13 }),
          h("span", { key: "label" }, t("cliTerminalNewShell"))
        ])
      ])
    ]),
    activeTab ? h(ActiveTerminalView, {
      key: `${sessionId}:${activeTab.terminalId}`,
      sessionId,
      tab: activeTab,
      binPath: activeTab.route === route ? target.binPath : void 0,
      cwd: target.cwd || cwd,
      runtime,
      useTheme,
      onRestartCli: handleRestartCli,
      onNewShell: handleNewShell,
      t
    }) : null
  ]);
}
function NativeTerminalFrame({
  hero,
  children,
  subscribeModelDir,
  getDirectory,
  runtime,
  ctx,
  useSessions,
  useWorkspaces,
  useTheme,
  t
}) {
  useNativeTerminalStore();
  const frameRef = useRef(null);
  const [hostMeta, setHostMeta] = useState2({ sessionId: "", variant: "main", phase: "" });
  useLayoutEffect(() => {
    const node = frameRef.current;
    if (!node) return void 0;
    const contentEl = node.closest("[data-conversation-content]");
    if (!contentEl) return void 0;
    const read = () => {
      const nextSessionId = contentEl.getAttribute("data-conversation-session") || "";
      const nextVariant = contentEl.getAttribute("data-conversation-variant") || "main";
      const nextPhase = contentEl.getAttribute("data-content-phase") || "";
      setHostMeta((prev) => prev.sessionId === nextSessionId && prev.variant === nextVariant && prev.phase === nextPhase ? prev : { sessionId: nextSessionId, variant: nextVariant, phase: nextPhase });
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(contentEl, {
      attributes: true,
      attributeFilter: ["data-conversation-session", "data-conversation-variant", "data-content-phase"]
    });
    return () => {
      observer.disconnect();
    };
  }, []);
  const sessionId = hostMeta.sessionId;
  const isMain = hostMeta.variant !== "embedded";
  const selection = useSessionModelSelection(sessionId, subscribeModelDir, getDirectory, void 0);
  const fallbackRoute = useFallbackModelRoute(selection?.provider ? null : sessionId, ctx);
  const route = selection?.provider ?? fallbackRoute ?? null;
  const isSubagent = useIsSubagent(sessionId, void 0, useSessions);
  const vendor = vendorOf(route);
  const cwd = useSessionCwd(sessionId, useSessions, useWorkspaces, ctx);
  const eligible = Boolean(isMain && sessionId && !isSubagent && vendor);
  const showTerminal = eligible && nativeTerminalStore.isActive(sessionId);
  const isBlankPhase = hero === true || hostMeta.phase === "hero";
  return h("div", {
    ref: frameRef,
    className: showTerminal ? "clib-hero-frame clib-hero-frame-terminal" : "clib-hero-frame"
  }, [
    h("div", {
      key: "chat",
      className: showTerminal ? "clib-hero-chat-hidden" : "clib-hero-chat-slot"
    }, children),
    showTerminal ? h(NativeTerminalPane, {
      key: `term:${sessionId}:${route}`,
      sessionId,
      route,
      vendor,
      cwd,
      runtime,
      useTheme,
      t
    }) : null,
    eligible && isBlankPhase ? h(NativeTerminalBlankHeaderPortal, {
      key: `blank-hdr:${sessionId}`,
      frameRef,
      sessionId,
      subscribeModelDir,
      getDirectory,
      useSessions,
      ctx,
      t
    }) : null
  ]);
}

// plugins/cli-bridge/src/client/features/model-env-filter.js
function wslDistroSlug(distro) {
  return String(distro ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "wsl";
}
function workspaceEnvironmentOf(cwd) {
  const raw = String(cwd ?? "").trim();
  if (raw === "") return { kind: "unknown" };
  const normalized = raw.replace(/\//g, "\\");
  const wsl = /^\\\\wsl(?:\.localhost|\$)\\([^\\]+)/i.exec(normalized);
  if (wsl !== null) return { kind: "wsl", distro: wsl[1].trim().toLowerCase() };
  if (raw.startsWith("/")) return { kind: "guest" };
  return { kind: "windows" };
}
function groupMatchesEnvironment(group, env) {
  const label = typeof group?.name === "string" ? group.name : "";
  const labelMatch = /\(WSL:\s*([^)]+)\)\s*$/i.exec(label);
  const id = typeof group?.id === "string" ? group.id : "";
  const isWslId = id.startsWith("dsh-workbench-wsl-");
  if (env.kind === "wsl") {
    if (labelMatch !== null) {
      return labelMatch[1].trim().toLowerCase() === env.distro;
    }
    if (isWslId) {
      return id.startsWith(`dsh-workbench-wsl-${wslDistroSlug(env.distro)}-`);
    }
    return false;
  }
  return labelMatch === null && !isWslId;
}
function filterModelStateForSession(state, cwd) {
  if (state === null || typeof state !== "object") return state;
  const groups = Array.isArray(state.groups) ? state.groups : [];
  if (groups.length === 0) return state;
  const env = workspaceEnvironmentOf(cwd);
  if (env.kind === "guest" || env.kind === "unknown") return state;
  const current = state.current ?? null;
  const keptMatching = [];
  const keptRetained = [];
  let changed = false;
  for (const group of groups) {
    const isCli = typeof group?.id === "string" && group.id.startsWith("dsh-workbench-");
    if (!isCli) {
      keptMatching.push(group);
      continue;
    }
    if (groupMatchesEnvironment(group, env)) {
      keptMatching.push(group);
      continue;
    }
    changed = true;
    if (current !== null && current.provider === group.id) {
      const allModels = Array.isArray(group.models) ? group.models : [];
      const models = allModels.filter((model) => model.id === current.model);
      if (models.length > 0) {
        keptRetained.push(models.length === allModels.length ? group : { ...group, models });
      }
    }
  }
  if (!changed) return state;
  return { ...state, groups: [...keptMatching, ...keptRetained] };
}
function resolveSessionCwd(sessionId, sessions, workspaces) {
  try {
    const list = sessions?.list?.getSnapshot?.();
    const fromList = list?.byId?.[sessionId]?.cwd;
    if (typeof fromList === "string" && fromList.trim() !== "") return fromList.trim();
  } catch {
  }
  try {
    const items = workspaces?.list?.getSnapshot?.()?.items;
    if (Array.isArray(items)) {
      const ws2 = items.find((item) => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId));
      if (typeof ws2?.path === "string" && ws2.path.trim() !== "") return ws2.path.trim();
    }
  } catch {
  }
  try {
    const binding = sessions?.binding?.(sessionId);
    const wd = binding?.session?.projections?.faceOf?.("workingDirectory")?.getSnapshot?.();
    if (typeof wd === "string" && wd.trim() !== "") return wd.trim();
  } catch {
  }
  return null;
}
var WORKSPACE_MODELS_STORAGE_KEY = "dsh-workbench-cli-workspace-models-v1";
function normalizeWorkspaceKey(cwd) {
  const raw = String(cwd ?? "").trim();
  if (raw === "") return null;
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw.replace(/\/+$/, "") || "/";
  }
  return raw.replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();
}
function envKeyOf(env) {
  if (env === null || env === void 0) return null;
  if (env.kind === "windows") return "windows";
  if (env.kind === "wsl" && typeof env.distro === "string" && env.distro !== "") return `wsl:${env.distro}`;
  if (env.kind === "guest") return "guest";
  return null;
}
function vendorIdOfProvider(providerId) {
  const id = String(providerId ?? "");
  if (!id.startsWith("dsh-workbench-")) return null;
  if (id.startsWith("dsh-workbench-wsl-")) {
    const match = /-(claude|codex|antigravity|grok)$/.exec(id);
    return match !== null ? match[1] : null;
  }
  const rest = id.slice("dsh-workbench-".length);
  return rest === "" ? null : rest;
}
function sanitizeSelection(sel) {
  if (sel === null || typeof sel !== "object") return null;
  if (typeof sel.provider !== "string" || sel.provider === "") return null;
  if (typeof sel.model !== "string" || sel.model === "") return null;
  return {
    provider: sel.provider,
    model: sel.model,
    ...typeof sel.reasoningEffort === "string" && sel.reasoningEffort !== "" ? { reasoningEffort: sel.reasoningEffort } : {}
  };
}
function sameSelection(a, b2) {
  if (a === null || a === void 0 || b2 === null || b2 === void 0) return false;
  return a.provider === b2.provider && a.model === b2.model && (a.reasoningEffort ?? void 0) === (b2.reasoningEffort ?? void 0);
}
function modelKey(selection) {
  return JSON.stringify([selection.provider, selection.model]);
}
function loadWorkspaceModelPrefs() {
  const empty = { byWorkspace: {}, byEnv: {}, effortByModel: /* @__PURE__ */ Object.create(null) };
  try {
    const raw = globalThis.localStorage?.getItem(WORKSPACE_MODELS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object") return empty;
    const byWorkspace = {};
    const byEnv = {};
    if (parsed.byWorkspace !== null && typeof parsed.byWorkspace === "object") {
      for (const [k, v2] of Object.entries(parsed.byWorkspace)) {
        const clean = sanitizeSelection(v2);
        if (clean !== null) byWorkspace[k] = clean;
      }
    }
    if (parsed.byEnv !== null && typeof parsed.byEnv === "object") {
      for (const [k, v2] of Object.entries(parsed.byEnv)) {
        const clean = sanitizeSelection(v2);
        if (clean !== null) byEnv[k] = clean;
      }
    }
    const effortByModel = /* @__PURE__ */ Object.create(null);
    if (parsed.effortByModel && typeof parsed.effortByModel === "object") {
      for (const [key, effort] of Object.entries(parsed.effortByModel)) {
        if (effort === null || typeof effort === "string" && effort !== "") effortByModel[key] = effort;
      }
    } else {
      for (const selection of [...Object.values(byWorkspace), ...Object.values(byEnv)]) {
        effortByModel[modelKey(selection)] = selection.reasoningEffort ?? null;
      }
    }
    return { byWorkspace, byEnv, effortByModel };
  } catch {
    return empty;
  }
}
var workspaceModelPrefs = loadWorkspaceModelPrefs();
function persistWorkspaceModelPrefs() {
  try {
    globalThis.localStorage?.setItem(WORKSPACE_MODELS_STORAGE_KEY, JSON.stringify(workspaceModelPrefs));
  } catch {
  }
}
function restoreModelEffort(selection, current, groups) {
  if (current && current.provider === selection.provider && current.model === selection.model) return selection;
  const effort = workspaceModelPrefs.effortByModel[modelKey(selection)];
  if (!effort) return selection;
  const group = groups?.find((g) => g.id === selection.provider);
  const reasoning = group?.models?.find((m) => m.id === selection.model)?.reasoning;
  if (selection.reasoningEffort !== void 0 && selection.reasoningEffort !== reasoning?.defaultEffort) return selection;
  return reasoning?.efforts?.some((level) => level.id === effort) ? { ...selection, reasoningEffort: effort } : selection;
}
function rememberModelEffort(selection, previous) {
  const { effortByModel } = workspaceModelPrefs;
  if (previous?.reasoningEffort && effortByModel[modelKey(previous)] === void 0) {
    effortByModel[modelKey(previous)] = previous.reasoningEffort;
  }
  effortByModel[modelKey(selection)] = selection.reasoningEffort ?? null;
  persistWorkspaceModelPrefs();
}
function selectionMatchesEnv(selection, env, groups = null) {
  if (selection === null || selection === void 0) return false;
  const providerId = typeof selection.provider === "string" ? selection.provider : "";
  if (!providerId.startsWith("dsh-workbench-")) return true;
  if (env.kind === "guest" || env.kind === "unknown") return true;
  const group = Array.isArray(groups) ? groups.find((g) => g?.id === providerId) : null;
  return groupMatchesEnvironment(group ?? { id: providerId, name: "" }, env);
}
function recordWorkspacePreference(cwd, selection, groups, { onlyIfEmpty = false } = {}) {
  const clean = sanitizeSelection(selection);
  if (clean === null) return;
  const wsKey = normalizeWorkspaceKey(cwd);
  const env = workspaceEnvironmentOf(cwd);
  const envKey = envKeyOf(env);
  if (!selectionMatchesEnv(clean, env, groups)) return;
  let changed = false;
  if (wsKey !== null && (!onlyIfEmpty || workspaceModelPrefs.byWorkspace[wsKey] === void 0)) {
    if (!sameSelection(workspaceModelPrefs.byWorkspace[wsKey], clean)) {
      workspaceModelPrefs.byWorkspace[wsKey] = clean;
      changed = true;
    }
  }
  if (envKey !== null && (!onlyIfEmpty || workspaceModelPrefs.byEnv[envKey] === void 0)) {
    if (!sameSelection(workspaceModelPrefs.byEnv[envKey], clean)) {
      workspaceModelPrefs.byEnv[envKey] = clean;
      changed = true;
    }
  }
  if (changed) persistWorkspaceModelPrefs();
}
function seedPrefsFromSessionList(sessions) {
  try {
    const byId = sessions?.list?.getSnapshot?.()?.byId;
    if (byId === null || typeof byId !== "object") return;
    const entries = Object.values(byId).filter((item) => item !== null && typeof item === "object" && typeof item.cwd === "string" && item.cwd.trim() !== "").sort((a, b2) => Number(b2.updatedAt ?? b2.createdAt ?? 0) - Number(a.updatedAt ?? a.createdAt ?? 0));
    for (const item of entries) {
      const pv = item.projectionValues?.modelSelection;
      const sel = pv?.next ?? pv?.pending ?? pv?.lastUsed ?? null;
      if (sel !== null) recordWorkspacePreference(item.cwd, sel, null, { onlyIfEmpty: true });
    }
  } catch {
  }
}
function buildSelectionForModel(group, model, preferredEffort) {
  const efforts = Array.isArray(model?.reasoning?.efforts) ? model.reasoning.efforts : [];
  let effort;
  if (typeof preferredEffort === "string" && preferredEffort !== "" && efforts.some((e) => e?.id === preferredEffort)) {
    effort = preferredEffort;
  } else if (typeof model?.reasoning?.defaultEffort === "string" && model.reasoning.defaultEffort !== "") {
    effort = model.reasoning.defaultEffort;
  }
  return {
    provider: group.id,
    model: model.id,
    ...effort !== void 0 ? { reasoningEffort: effort } : {}
  };
}
var LEGACY_EFFORT_SUFFIX_RE = /^(.+)-(none|minimal|low|medium|high|xhigh|max)$/i;
function findModelWithLegacyEffortFallback(models, modelId, preferredEffort) {
  if (!Array.isArray(models) || typeof modelId !== "string" || modelId === "") return null;
  const exact = models.find((m) => m?.id === modelId);
  if (exact !== void 0) return { model: exact, effort: preferredEffort };
  const legacy = LEGACY_EFFORT_SUFFIX_RE.exec(modelId);
  if (legacy !== null) {
    const baseModel = models.find((m) => m?.id === legacy[1]);
    if (baseModel !== void 0) {
      return { model: baseModel, effort: preferredEffort || legacy[2].toLowerCase() };
    }
  }
  return null;
}
function resolveRoutableSelection(candidate, groups, { allowProviderFallback = false } = {}) {
  if (candidate === null || candidate === void 0 || !Array.isArray(groups)) return null;
  const group = groups.find((g) => g?.id === candidate.provider);
  if (group === void 0 || !Array.isArray(group.models) || group.models.length === 0) return null;
  const matched = findModelWithLegacyEffortFallback(group.models, candidate.model, candidate.reasoningEffort);
  if (matched !== null) {
    return matched.effort === void 0 ? { provider: group.id, model: matched.model.id } : buildSelectionForModel(group, matched.model, matched.effort);
  }
  if (allowProviderFallback) return buildSelectionForModel(group, group.models[0], candidate.reasoningEffort);
  return null;
}
function matchingGroupsForEnv(groups, env) {
  if (!Array.isArray(groups)) return [];
  if (env.kind === "guest" || env.kind === "unknown") return groups;
  return groups.filter((group) => {
    const isCli = typeof group?.id === "string" && group.id.startsWith("dsh-workbench-");
    return !isCli || groupMatchesEnvironment(group, env);
  });
}
function pickFallbackSelectionForEnv(rawCurrent, matchingGroups, cwd, env) {
  const wsKey = normalizeWorkspaceKey(cwd);
  const envKey = envKeyOf(env);
  const byWs = wsKey !== null ? resolveRoutableSelection(workspaceModelPrefs.byWorkspace[wsKey], matchingGroups, { allowProviderFallback: true }) : null;
  if (byWs !== null) return byWs;
  const byEnv = envKey !== null ? resolveRoutableSelection(workspaceModelPrefs.byEnv[envKey], matchingGroups, { allowProviderFallback: true }) : null;
  if (byEnv !== null) return byEnv;
  const currentVendor = vendorIdOfProvider(rawCurrent?.provider);
  if (currentVendor !== null) {
    const sameVendorGroup = matchingGroups.find((g) => vendorIdOfProvider(g?.id) === currentVendor && Array.isArray(g?.models) && g.models.length > 0);
    if (sameVendorGroup !== void 0) {
      const matched = findModelWithLegacyEffortFallback(sameVendorGroup.models, rawCurrent?.model, rawCurrent?.reasoningEffort);
      return buildSelectionForModel(
        sameVendorGroup,
        matched?.model ?? sameVendorGroup.models[0],
        matched?.effort ?? rawCurrent?.reasoningEffort
      );
    }
  }
  const firstCli = matchingGroups.find((g) => typeof g?.id === "string" && g.id.startsWith("dsh-workbench-") && Array.isArray(g?.models) && g.models.length > 0);
  if (firstCli !== void 0) return buildSelectionForModel(firstCli, firstCli.models[0], void 0);
  const firstAny = matchingGroups.find((g) => Array.isArray(g?.models) && g.models.length > 0);
  if (firstAny !== void 0) return buildSelectionForModel(firstAny, firstAny.models[0], void 0);
  return null;
}
function wrapDirectory(directory, sessionId, sessions, getWorkspaces, metaWatchers) {
  const store = directory?.store;
  if (store === null || typeof store !== "object" || typeof store.getSnapshot !== "function") return;
  if (store.__dshWorkbenchEnvFilter === true) return;
  if (!envFilterEnabled && directory.__dshWorkbenchSelectWrapped === true) return;
  const originalGetSnapshot = store.getSnapshot.bind(store);
  const originalSubscribe = typeof store.subscribe === "function" ? store.subscribe.bind(store) : null;
  const originalSelect = typeof directory.select === "function" ? directory.select.bind(directory) : null;
  let cachedRaw = null;
  let cachedCwd;
  let cachedValue = null;
  let activeSubscribers = 0;
  let syncQueued = false;
  let autoSelecting = false;
  let lastAutoAttempt = null;
  let manualSelectionsInFlight = 0;
  let manualSelectionVersion = 0;
  let acceptedManualChoice = null;
  const currentCwd = () => resolveSessionCwd(sessionId, sessions, getWorkspaces());
  const runWorkspaceModelSync = async () => {
    if (originalSelect === null) return;
    const cwd = currentCwd();
    if (cwd === null) return;
    const raw = originalGetSnapshot();
    if (raw === null || typeof raw !== "object") return;
    if (acceptedManualChoice !== null && !acceptedManualChoice.remembered) {
      recordWorkspacePreference(cwd, acceptedManualChoice.selection, raw.groups);
      acceptedManualChoice.remembered = true;
    }
    if (activeSubscribers <= 0 || manualSelectionsInFlight > 0 || autoSelecting) return;
    if (raw.status !== "ready" || raw.pending !== null || raw.current === null) return;
    if (!Array.isArray(raw.groups) || raw.groups.length === 0) return;
    try {
      if (sessions?.subagentAddress?.(sessionId) !== void 0) return;
    } catch {
    }
    const env = workspaceEnvironmentOf(cwd);
    if (env.kind === "unknown") return;
    const matchingGroups = matchingGroupsForEnv(raw.groups, env);
    if (matchingGroups.length === 0) return;
    let isBlank = false;
    let recorded = null;
    try {
      const session = sessions?.binding?.(sessionId)?.session;
      const listed = sessions?.list?.getSnapshot?.()?.byId?.[sessionId];
      isBlank = (session?.getSnapshot?.()?.blank ?? listed?.blank) === true;
      const projected = session?.projections?.faceOf?.("modelSelection")?.getSnapshot?.() ?? listed?.projectionValues?.modelSelection;
      recorded = sanitizeSelection(projected?.next ?? projected?.pending ?? projected?.lastUsed);
    } catch {
    }
    if (acceptedManualChoice !== null && !acceptedManualChoice.projected) {
      if (sameSelection(recorded, acceptedManualChoice.selection)) {
        acceptedManualChoice.projected = true;
      } else if (selectionMatchesEnv(acceptedManualChoice.selection, env, raw.groups)) {
        return;
      }
    }
    const current = recorded ?? raw.current;
    const isCurrentCli = typeof current.provider === "string" && current.provider.startsWith("dsh-workbench-");
    const currentGroup = raw.groups.find((g) => g?.id === current.provider);
    const isCrossEnvMismatch = (env.kind === "windows" || env.kind === "wsl") && isCurrentCli && !groupMatchesEnvironment(currentGroup ?? { id: current.provider, name: "" }, env);
    if (recorded !== null && !isCrossEnvMismatch) {
      recordWorkspacePreference(cwd, recorded, raw.groups, { onlyIfEmpty: true });
      return;
    }
    let target = null;
    if (isCrossEnvMismatch) {
      seedPrefsFromSessionList(sessions);
      target = pickFallbackSelectionForEnv(current, matchingGroups, cwd, env);
    } else if (isBlank) {
      seedPrefsFromSessionList(sessions);
      const wsKey = normalizeWorkspaceKey(cwd);
      const envKey = envKeyOf(env);
      target = (wsKey !== null ? resolveRoutableSelection(workspaceModelPrefs.byWorkspace[wsKey], matchingGroups) : null) ?? (envKey !== null ? resolveRoutableSelection(workspaceModelPrefs.byEnv[envKey], matchingGroups) : null);
    }
    if (target === null || sameSelection(target, current)) return;
    const attemptKey = JSON.stringify([normalizeWorkspaceKey(cwd), current, target]);
    if (lastAutoAttempt === attemptKey) return;
    lastAutoAttempt = attemptKey;
    autoSelecting = true;
    try {
      await originalSelect(target);
    } finally {
      autoSelecting = false;
    }
  };
  const scheduleWorkspaceModelSync = () => {
    if (syncQueued) return;
    syncQueued = true;
    queueMicrotask(() => {
      syncQueued = false;
      void runWorkspaceModelSync().catch(() => {
      });
    });
  };
  if (originalSelect !== null && directory.__dshWorkbenchSelectWrapped !== true) {
    directory.select = async function wrappedSelect(selection) {
      const version = ++manualSelectionVersion;
      manualSelectionsInFlight += 1;
      try {
        const raw = originalGetSnapshot();
        const previous = envFilterEnabled && acceptedManualChoice && !acceptedManualChoice.projected ? acceptedManualChoice.selection : raw.current;
        const target = restoreModelEffort(selection, previous, raw.groups);
        const result = await originalSelect(target);
        const clean = sanitizeSelection(target);
        if (clean !== null && result?.ok !== false && version > (acceptedManualChoice?.version ?? 0)) {
          rememberModelEffort(clean, previous);
          acceptedManualChoice = { version, selection: clean, remembered: false, projected: false };
        }
        return result;
      } finally {
        manualSelectionsInFlight -= 1;
        if (envFilterEnabled) scheduleWorkspaceModelSync();
      }
    };
    try {
      Object.defineProperty(directory, "__dshWorkbenchSelectWrapped", { value: true, enumerable: false });
    } catch {
    }
  }
  if (!envFilterEnabled) return;
  store.getSnapshot = () => {
    const raw = originalGetSnapshot();
    try {
      const cwd = currentCwd();
      if (raw === cachedRaw && cwd === cachedCwd && cachedValue !== null) return cachedValue;
      const next = filterModelStateForSession(raw, cwd);
      cachedRaw = raw;
      cachedCwd = cwd;
      cachedValue = next;
      return next;
    } catch {
      return raw;
    }
  };
  if (originalSubscribe !== null) {
    store.subscribe = (listener) => {
      activeSubscribers += 1;
      const unsubs = [];
      const onStoreChange = () => {
        scheduleWorkspaceModelSync();
        listener();
      };
      const unsubStore = originalSubscribe(onStoreChange);
      if (typeof unsubStore === "function") unsubs.push(unsubStore);
      let lastCwd = currentCwd();
      const onMetaChange = () => {
        scheduleWorkspaceModelSync();
        const nextCwd = currentCwd();
        if (nextCwd === lastCwd) return;
        lastCwd = nextCwd;
        listener();
      };
      const addSub = (observable) => {
        try {
          const off = observable?.subscribe?.(onMetaChange);
          if (typeof off === "function") unsubs.push(off);
        } catch {
        }
      };
      addSub(sessions?.list);
      addSub(getWorkspaces()?.list);
      try {
        addSub(sessions?.binding?.(sessionId)?.session?.projections?.faceOf?.("workingDirectory"));
      } catch {
      }
      if (metaWatchers !== void 0) metaWatchers.add(onMetaChange);
      scheduleWorkspaceModelSync();
      return () => {
        activeSubscribers = Math.max(0, activeSubscribers - 1);
        if (metaWatchers !== void 0) metaWatchers.delete(onMetaChange);
        for (const off of unsubs) {
          try {
            off();
          } catch {
          }
        }
      };
    };
  }
  try {
    Object.defineProperty(store, "__dshWorkbenchEnvFilter", { value: true, enumerable: false });
  } catch {
  }
}
function hiddenModelsFingerprint(bridgeState) {
  if (bridgeState === null || typeof bridgeState !== "object") return null;
  const entries = [];
  const collect = (list) => {
    if (!Array.isArray(list)) return;
    for (const provider of list) {
      if (typeof provider?.route !== "string") continue;
      const hidden = Array.isArray(provider.hiddenModels) ? [...provider.hiddenModels].filter((id) => typeof id === "string").sort() : [];
      entries.push(`${provider.route}:${hidden.join(",")}`);
    }
  };
  collect(bridgeState.providers);
  if (bridgeState.wslProviders !== null && typeof bridgeState.wslProviders === "object") {
    for (const list of Object.values(bridgeState.wslProviders)) collect(list);
  }
  entries.sort();
  return entries.join("|");
}
function installModelEnvironmentFilter(context) {
  try {
    let workspacesService;
    const metaWatchers = /* @__PURE__ */ new Set();
    const notifyMetaWatchers = () => {
      for (const watcher of metaWatchers) {
        try {
          watcher();
        } catch {
        }
      }
    };
    if (envFilterEnabled) {
      try {
        context.inject(["workspaces"], (wsScope) => {
          const ws2 = wsScope.get("workspaces");
          workspacesService = ws2;
          notifyMetaWatchers();
          let unsubWs;
          try {
            unsubWs = ws2?.list?.subscribe?.(notifyMetaWatchers);
          } catch {
            unsubWs = void 0;
          }
          wsScope.effect(() => () => {
            if (typeof unsubWs === "function") {
              try {
                unsubWs();
              } catch {
              }
            }
            if (workspacesService === ws2) workspacesService = void 0;
          });
        });
      } catch {
      }
    }
    context.inject(["modelDirectories", "sessions"], (scope) => {
      try {
        const resolver = scope.get("modelDirectories");
        const sessions = scope.get("sessions");
        if (resolver === void 0 || typeof resolver.directoryFor !== "function") return;
        const rawResolver = resolver[Symbol.for("cordis.original")] ?? resolver;
        const trackedRefs = /* @__PURE__ */ new Set();
        const trackDirectory = (directory) => {
          if (directory === null || directory === void 0) return;
          if (typeof WeakRef === "function") {
            for (const ref of trackedRefs) {
              const value = ref.deref();
              if (value === void 0) trackedRefs.delete(ref);
              else if (value === directory) return;
            }
            trackedRefs.add(new WeakRef(directory));
          } else {
            trackedRefs.add(directory);
          }
        };
        const collectLiveDirectories = () => {
          const dirs = /* @__PURE__ */ new Set();
          for (const entry of trackedRefs) {
            if (typeof WeakRef === "function" && entry instanceof WeakRef) {
              const value = entry.deref();
              if (value === void 0) trackedRefs.delete(entry);
              else dirs.add(value);
            } else if (entry !== null && entry !== void 0) {
              dirs.add(entry);
            }
          }
          try {
            const liveDirs = rawResolver?.live?.directories?.values;
            if (liveDirs !== void 0 && typeof liveDirs[Symbol.iterator] === "function") {
              for (const dir of liveDirs) {
                if (dir !== null && dir !== void 0) dirs.add(dir);
              }
            }
          } catch {
          }
          try {
            const byId = sessions?.list?.getSnapshot?.()?.byId ?? {};
            for (const id of Object.keys(byId)) {
              if (sessions?.scope?.(id) === void 0 || sessions?.binding?.(id) === void 0) continue;
              try {
                const dir = resolver.directoryFor(id);
                if (dir !== null && dir !== void 0) dirs.add(dir);
              } catch {
              }
            }
          } catch {
          }
          return dirs;
        };
        let lastHiddenFp = null;
        const unsubVisibilitySync = registerStateSync((bridgeState) => {
          const nextFp = hiddenModelsFingerprint(bridgeState);
          if (nextFp === null) return;
          if (lastHiddenFp === null) {
            lastHiddenFp = nextFp;
            return;
          }
          if (nextFp === lastHiddenFp) return;
          lastHiddenFp = nextFp;
          for (const dir of collectLiveDirectories()) {
            try {
              void dir.load?.().catch?.(() => {
              });
            } catch {
            }
          }
        });
        if (envFilterEnabled) seedPrefsFromSessionList(sessions);
        const getWorkspaces = () => workspacesService ?? scope.get("workspaces");
        const original = rawResolver.directoryFor;
        const hasOwnOriginal = Object.prototype.hasOwnProperty.call(rawResolver, "directoryFor");
        const wrapExisting = () => {
          const wrapped = /* @__PURE__ */ new Set();
          const wrapOne = (directory, id) => {
            if (directory === void 0 || directory === null || typeof id !== "string" || id === "") return;
            if (wrapped.has(directory)) return;
            wrapped.add(directory);
            trackDirectory(directory);
            const already = directory.store?.__dshWorkbenchEnvFilter === true;
            wrapDirectory(directory, id, sessions, getWorkspaces, metaWatchers);
            if (envFilterEnabled && !already) {
              try {
                void directory.load?.().catch?.(() => {
                });
              } catch {
              }
            }
          };
          try {
            const liveDirs = rawResolver?.live?.directories?.values;
            if (liveDirs !== void 0 && typeof liveDirs[Symbol.iterator] === "function") {
              for (const dir of liveDirs) {
                if (typeof dir?.sessionId === "string") wrapOne(dir, dir.sessionId);
              }
            }
          } catch {
          }
          try {
            const byId = sessions?.list?.getSnapshot?.()?.byId ?? {};
            for (const id of Object.keys(byId)) {
              if (sessions?.scope?.(id) === void 0 || sessions?.binding?.(id) === void 0) continue;
              try {
                wrapOne(resolver.directoryFor(id), id);
              } catch {
              }
            }
          } catch {
          }
        };
        const patched = function directoryFor(sessionId) {
          const directory = original.call(this, sessionId);
          try {
            trackDirectory(directory);
            wrapDirectory(directory, sessionId, sessions, getWorkspaces, metaWatchers);
          } catch {
          }
          return directory;
        };
        scope.effect(() => {
          rawResolver.directoryFor = patched;
          wrapExisting();
          return () => {
            unsubVisibilitySync();
            trackedRefs.clear();
            if (rawResolver.directoryFor === patched) {
              if (hasOwnOriginal) rawResolver.directoryFor = original;
              else delete rawResolver.directoryFor;
            }
          };
        });
      } catch {
      }
    });
  } catch {
  }
}

// plugins/cli-bridge/src/client/features/native-terminal-runtime.js
var SHELL_PREF_KEY = "dsh.terminal.shell.v1";
function randomId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
  }
  return "clib-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
}
function readPreferredShell() {
  if (typeof localStorage === "undefined") return void 0;
  try {
    const raw = localStorage.getItem(SHELL_PREF_KEY);
    if (raw === null) return void 0;
    const parsed = JSON.parse(raw);
    return typeof parsed === "string" && parsed.trim() !== "" ? parsed : void 0;
  } catch {
    return void 0;
  }
}
function valueOf(result) {
  if (result && result.ok === true) return result.value;
  const err = result?.error;
  if (err instanceof Error) throw err;
  const message = typeof err?.message === "string" ? err.message : String(err ?? "Terminal request failed");
  const wrapped = new Error(message);
  if (typeof err?.code === "string") wrapped.code = err.code;
  throw wrapped;
}
function isCarrierFailure(error) {
  const code = error?.code ?? error?.cause?.code;
  if (typeof code === "string" && /disconnect|transport|carrier|closed|network/i.test(code)) return true;
  const msg = String(error?.message ?? "");
  return /disconnect|transport|websocket|connection/i.test(msg);
}
function createHold(gateway, terminalRemote, sessionId, id) {
  let generation = null;
  let failure = null;
  const waiters = /* @__PURE__ */ new Set();
  const rejectAll = (error) => {
    failure = error instanceof Error ? error : new Error(String(error ?? "Terminal hold failed"));
    generation = null;
    for (const w of waiters) w.reject(failure);
    waiters.clear();
  };
  const stream = gateway.$stream({
    name: "CLI Bridge terminal window hold",
    open: (signal) => terminalRemote.retain(sessionId, id, signal),
    ended: () => {
      const err = new Error("Terminal hold ended");
      err.code = "terminal/unavailable";
      return err;
    }
  });
  void (async () => {
    try {
      for await (const item of stream) {
        item.accept();
        generation = item.signal;
        for (const w of waiters) w.resolve();
        waiters.clear();
      }
    } catch (error) {
      rejectAll(error);
    }
  })();
  return {
    get failed() {
      return failure !== null;
    },
    async ready(signal) {
      if (signal?.aborted) throw signal.reason ?? new Error("Aborted");
      if (failure !== null) throw failure;
      if (generation !== null && !generation.aborted) return;
      await new Promise((resolve, reject) => {
        const entry = { resolve, reject };
        const onAbort = () => {
          waiters.delete(entry);
          reject(signal.reason ?? new Error("Aborted"));
        };
        waiters.add(entry);
        signal?.addEventListener("abort", onAbort, { once: true });
        const origResolve = entry.resolve;
        const origReject = entry.reject;
        entry.resolve = () => {
          signal?.removeEventListener("abort", onAbort);
          origResolve();
        };
        entry.reject = (err) => {
          signal?.removeEventListener("abort", onAbort);
          origReject(err);
        };
      });
    },
    dispose() {
      rejectAll(new Error("Terminal hold released"));
      return stream.dispose().catch(() => {
      });
    }
  };
}
var CenterTerminalSession = class {
  constructor({ sessionId, terminalId, gateway, terminalRemote, ensureHold, resolveAutoCommand }) {
    this.sessionId = sessionId;
    this.id = terminalId;
    this.gateway = gateway;
    this.remote = terminalRemote;
    this.ensureHold = ensureHold;
    this.resolveAutoCommand = resolveAutoCommand;
    this.state = {
      phase: "idle",
      environment: void 0,
      info: void 0,
      title: void 0,
      writable: false,
      render: void 0,
      error: void 0,
      newlyCreated: false,
      launchedCommand: null
    };
    this.listeners = /* @__PURE__ */ new Set();
    this.lifetime = new AbortController();
    this.mounted = false;
    this.stream = null;
    this.attachment = null;
    this.pendingRender = null;
    this.revision = 0;
    this.loading = null;
    this.closing = null;
    this.detaching = /* @__PURE__ */ new Set();
    this.autoSent = false;
    this.autoTimer = null;
    this.autoCommandPromise = null;
  }
  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getSnapshot = () => this.state;
  patch(partial) {
    if (this.lifetime.signal.aborted) return;
    this.state = { ...this.state, ...partial };
    for (const fn2 of this.listeners) {
      try {
        fn2();
      } catch {
      }
    }
  }
  stopped() {
    return this.lifetime.signal.aborted || this.closing !== null;
  }
  mount() {
    this.mounted = true;
    if (this.state.phase === "idle") {
      void this.refresh();
    } else if (this.state.info !== void 0 && this.state.phase !== "failed" && this.state.phase !== "closed") {
      this.connect();
    }
    return () => {
      this.mounted = false;
      this.clearAutoTimer();
      this.detach();
    };
  }
  clearAutoTimer() {
    if (this.autoTimer !== null) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
  }
  async refresh() {
    if (this.loading !== null) return this.loading;
    if (this.stopped()) return;
    this.patch({ phase: "loading", error: void 0 });
    this.loading = (async () => {
      const [envRes, listRes] = await Promise.all([
        this.remote.environment(this.sessionId, this.lifetime.signal),
        this.remote.list(this.sessionId)
      ]);
      if (this.stopped()) return;
      const environment = valueOf(envRes);
      this.patch({ environment });
      const listed = listRes?.ok === true && Array.isArray(listRes.value) ? listRes.value : [];
      const existing = listed.find((item) => item.id === this.id);
      if (existing !== void 0) {
        this.adopt(existing, false);
        return;
      }
      this.patch({ phase: "creating", error: void 0 });
      let shellPath;
      try {
        const shells = valueOf(await this.remote.shells(this.sessionId, this.lifetime.signal));
        const preferred = readPreferredShell();
        shellPath = shells.find((s15) => s15.path === preferred)?.path ?? shells[0]?.path;
      } catch {
        shellPath = void 0;
      }
      if (this.stopped()) return;
      if (typeof this.resolveAutoCommand === "function" && this.autoCommandPromise === null) {
        this.autoCommandPromise = Promise.resolve(this.resolveAutoCommand({ shellPath, environment })).catch(() => null);
      }
      const created = valueOf(await this.remote.create(this.sessionId, {
        id: this.id,
        ...shellPath ? { shellPath } : {},
        cols: Math.min(100, environment.maxCols),
        rows: Math.min(30, environment.maxRows)
      }, this.lifetime.signal));
      if (this.stopped()) return;
      this.adopt(created, true);
    })().catch((error) => {
      this.fail(error);
    }).finally(() => {
      this.loading = null;
    });
    return this.loading;
  }
  adopt(info, newlyCreated) {
    this.patch({ info, title: info.title, newlyCreated });
    const hold = this.ensureHold(this.sessionId, this.id);
    void hold.ready(this.lifetime.signal).then(() => {
      if (this.mounted && !this.stopped()) this.connect();
    }).catch((error) => {
      if (!this.stopped()) this.fail(error);
    });
  }
  connect() {
    const info = this.state.info;
    if (info === void 0 || !this.mounted || this.stopped()) return;
    this.detach();
    const hold = this.ensureHold(this.sessionId, this.id);
    const self = this;
    const stream = this.gateway.$stream({
      name: "CLI Bridge terminal output",
      open: async function* (signal) {
        await hold.ready(signal);
        if (signal.aborted) throw signal.reason ?? new Error("Aborted");
        const handle = self.remote.attach(self.sessionId, info.id, signal);
        const attachment = {
          handle,
          signal,
          sequence: 0,
          acknowledged: 0,
          pending: /* @__PURE__ */ new Map(),
          queued: [],
          window: void 0,
          bytes: 0,
          bufferedBytes: 0,
          inFlightBytes: 0
        };
        self.attachment = attachment;
        try {
          for await (const frame of handle) {
            if (frame.type === "snapshot") attachment.window = frame.inputWindow;
            yield frame;
          }
        } finally {
          if (self.attachment === attachment) self.attachment = null;
        }
      },
      ended: () => new Error("Terminal attachment ended"),
      carrierFailed: () => {
        if (this.stream === stream) this.patch({ phase: "disconnected", writable: false });
      }
    });
    this.stream = stream;
    this.patch({ phase: "connecting", writable: false, error: void 0, render: void 0 });
    void this.consume(stream);
  }
  scheduleAutoLaunch(delayMs) {
    if (!this.state.newlyCreated || this.autoSent || this.autoCommandPromise === null) return;
    if (this.autoTimer !== null) return;
    this.autoTimer = setTimeout(() => {
      this.autoTimer = null;
      void this.flushAutoLaunch();
    }, delayMs);
  }
  async flushAutoLaunch() {
    if (this.autoSent || this.stopped() || !this.state.writable) return;
    const resolved = await this.autoCommandPromise;
    if (this.autoSent || this.stopped() || !this.state.writable) return;
    const cmd = typeof resolved === "string" ? resolved : resolved?.command;
    if (typeof cmd !== "string" || cmd.trim() === "") {
      this.autoSent = true;
      return;
    }
    this.autoSent = true;
    this.patch({ launchedCommand: resolved?.display ?? cmd });
    this.write(cmd + "\r", true);
  }
  async consume(stream) {
    let generation = 0;
    let sequence = 0;
    let sawOutputAfterSnapshot = false;
    try {
      for await (const item of stream) {
        if (this.stream !== stream) return;
        const frame = item.value;
        if (generation !== item.generation) {
          if (frame.type !== "snapshot") throw new Error("Terminal stream missing screen snapshot");
          generation = item.generation;
          sequence = frame.sequence;
          item.accept();
        } else if (frame.type === "output") {
          if (frame.sequence !== sequence + 1) throw new Error("Terminal output sequence gap");
          sequence = frame.sequence;
        } else if (frame.type === "snapshot") {
          throw new Error("Unexpected terminal snapshot");
        }
        if (frame.type === "ack") {
          const attachment = this.attachment;
          if (attachment === null) throw new Error("Terminal ack without attachment");
          const pending = attachment.pending.get(frame.sequence);
          if (frame.sequence !== attachment.acknowledged + 1 || pending === void 0) {
            throw new Error("Terminal ack out of order");
          }
          attachment.acknowledged = frame.sequence;
          attachment.bytes -= pending.inputBytes;
          attachment.bufferedBytes -= pending.frameBytes;
          attachment.inFlightBytes -= pending.frameBytes;
          attachment.pending.delete(frame.sequence);
          if (frame.refusal !== void 0) this.patch({ writable: false });
          this.flushInput(attachment);
          continue;
        }
        if (frame.type !== "output") {
          const writable = frame.info.state === "running" && frame.writable;
          this.patch({
            info: frame.info,
            title: frame.info.title,
            phase: "connected",
            writable
          });
          if (writable && this.state.newlyCreated && !this.autoSent) {
            this.scheduleAutoLaunch(950);
          }
        } else if (!sawOutputAfterSnapshot && this.state.newlyCreated && !this.autoSent && this.state.writable) {
          sawOutputAfterSnapshot = true;
          this.clearAutoTimer();
          this.scheduleAutoLaunch(180);
        }
        if (frame.type !== "state") {
          const revision = ++this.revision;
          await new Promise((resolve) => {
            this.pendingRender = { revision, resolve };
            const aborted = () => {
              this.acknowledge(revision);
            };
            item.signal.addEventListener("abort", aborted, { once: true });
            this.pendingRender.resolve = () => {
              item.signal.removeEventListener("abort", aborted);
              resolve();
            };
            this.patch({ render: { revision, frame } });
            if (item.signal.aborted) aborted();
          });
        }
      }
    } catch (error) {
      if (this.stream === stream) {
        if (this.state.info?.state === "exited") {
          this.patch({ phase: "closed", writable: false });
        } else {
          this.fail(error);
        }
      }
    }
  }
  acknowledge(revision) {
    if (this.pendingRender?.revision !== revision) return;
    const resolve = this.pendingRender.resolve;
    this.pendingRender = null;
    resolve();
  }
  write(data, typed = false) {
    const attachment = this.attachment;
    if (!this.state.writable || this.state.info === void 0 || attachment === null || attachment.signal.aborted) return;
    if (typeof data !== "string" || data.length === 0) return;
    const bytes = new TextEncoder().encode(data).byteLength;
    const maxInput = this.state.environment?.maxInputBytes ?? 65536;
    if (attachment.bytes + bytes > maxInput) {
      this.failInput(new Error("Terminal input buffer full"));
      return;
    }
    this.send(attachment, {
      type: "write",
      sequence: attachment.sequence + 1,
      data,
      ...typed ? { typed: true } : {}
    }, bytes);
  }
  resize(cols, rows) {
    const attachment = this.attachment;
    if (!this.state.writable || this.state.info === void 0 || attachment === null || attachment.signal.aborted) return;
    const clampedCols = Math.max(2, Math.min(cols, this.state.environment?.maxCols ?? cols));
    const clampedRows = Math.max(1, Math.min(rows, this.state.environment?.maxRows ?? rows));
    if (this.state.info.cols === clampedCols && this.state.info.rows === clampedRows) return;
    this.send(attachment, {
      type: "resize",
      sequence: attachment.sequence + 1,
      cols: clampedCols,
      rows: clampedRows
    }, 0);
  }
  send(attachment, command, inputBytes) {
    const frameBytes = new TextEncoder().encode(JSON.stringify(command)).byteLength + (attachment.window?.frameOverheadBytes ?? 0);
    const maxBuffered = this.state.environment?.maxBufferedBytes ?? 2 * 1024 * 1024;
    if (attachment.bufferedBytes + frameBytes > maxBuffered || attachment.window !== void 0 && frameBytes > attachment.window.maxBytes) {
      this.failInput(new Error("Terminal input buffer full"));
      return;
    }
    attachment.queued.push({ command, inputBytes, frameBytes });
    attachment.sequence = command.sequence;
    attachment.bytes += inputBytes;
    attachment.bufferedBytes += frameBytes;
    this.flushInput(attachment);
  }
  flushInput(attachment) {
    while (this.attachment === attachment && !attachment.signal.aborted && this.state.writable) {
      const next = attachment.queued[0];
      if (next === void 0) return;
      if (attachment.window !== void 0 && attachment.inFlightBytes + next.frameBytes > attachment.window.maxBytes) {
        return;
      }
      attachment.queued.shift();
      try {
        attachment.handle.send(next.command);
      } catch (error) {
        this.failInput(error);
        return;
      }
      attachment.pending.set(next.command.sequence, { inputBytes: next.inputBytes, frameBytes: next.frameBytes });
      attachment.inFlightBytes += next.frameBytes;
    }
  }
  failInput(error) {
    this.fail(error);
    this.detach();
  }
  detach() {
    const previous = this.stream;
    this.stream = null;
    this.attachment = null;
    if (this.pendingRender !== null) {
      const resolve = this.pendingRender.resolve;
      this.pendingRender = null;
      resolve();
    }
    if (this.state.render !== void 0) {
      this.patch({ render: void 0 });
    }
    if (previous !== null) {
      const cleanup = previous.dispose().catch(() => {
      }).finally(() => {
        this.detaching.delete(cleanup);
      });
      this.detaching.add(cleanup);
    }
  }
  fail(error) {
    this.patch({
      phase: isCarrierFailure(error) ? "disconnected" : "failed",
      writable: false,
      error: error instanceof Error ? error.message : String(error ?? "Unknown error")
    });
  }
  async close() {
    if (this.closing !== null) return this.closing;
    this.clearAutoTimer();
    this.patch({ phase: "closing", writable: false });
    this.closing = (async () => {
      try {
        await this.loading;
      } catch {
      }
      try {
        await this.remote.close(this.sessionId, this.id);
      } catch {
      }
      this.detach();
      this.patch({ phase: "closed", writable: false });
    })();
    return this.closing;
  }
  async dispose() {
    this.mounted = false;
    this.clearAutoTimer();
    this.lifetime.abort();
    this.detach();
    await Promise.allSettled([...this.detaching]);
  }
};
function createCenterTerminalRuntime() {
  let gateway = null;
  let terminalRemote = null;
  const sessions = /* @__PURE__ */ new Map();
  const holds = /* @__PURE__ */ new Map();
  const readyListeners = /* @__PURE__ */ new Set();
  const keyOf = (sessionId, terminalId) => `${sessionId}:${terminalId}`;
  const notifyReady = () => {
    for (const fn2 of readyListeners) {
      try {
        fn2();
      } catch {
      }
    }
  };
  const ensureHold = (sessionId, terminalId) => {
    const key = keyOf(sessionId, terminalId);
    let hold = holds.get(key);
    if (hold === void 0 || hold.failed) {
      if (hold !== void 0) void hold.dispose();
      hold = createHold(gateway, terminalRemote, sessionId, terminalId);
      holds.set(key, hold);
    }
    return hold;
  };
  return {
    attachServices(nextGateway, nextTerminalRemote) {
      gateway = nextGateway ?? null;
      terminalRemote = nextTerminalRemote ?? null;
      notifyReady();
    },
    detachServices() {
      gateway = null;
      terminalRemote = null;
      for (const s15 of sessions.values()) void s15.dispose();
      sessions.clear();
      for (const h3 of holds.values()) void h3.dispose();
      holds.clear();
      notifyReady();
    },
    isAvailable() {
      return gateway !== null && terminalRemote !== null && typeof gateway.$stream === "function";
    },
    subscribeAvailability(listener) {
      readyListeners.add(listener);
      return () => {
        readyListeners.delete(listener);
      };
    },
    newTerminalId() {
      return randomId();
    },
    getOrCreate(sessionId, terminalId, { resolveAutoCommand } = {}) {
      if (!this.isAvailable()) return null;
      const key = keyOf(sessionId, terminalId);
      let model = sessions.get(key);
      if (model === void 0) {
        model = new CenterTerminalSession({
          sessionId,
          terminalId,
          gateway,
          terminalRemote,
          ensureHold,
          resolveAutoCommand
        });
        sessions.set(key, model);
      }
      return model;
    },
    async closeTerminal(sessionId, terminalId) {
      const key = keyOf(sessionId, terminalId);
      const model = sessions.get(key);
      sessions.delete(key);
      const hold = holds.get(key);
      holds.delete(key);
      if (model !== void 0) {
        await model.close();
        await model.dispose();
      } else if (terminalRemote !== null) {
        try {
          await terminalRemote.close(sessionId, terminalId);
        } catch {
        }
      }
      if (hold !== void 0) await hold.dispose();
    }
  };
}

// shared/client/i18n.js
function createI18n({ en: en2, zh: zh2, namespace = null }) {
  function dictFor2(context) {
    try {
      const locale = context?.locale?.getLocale?.();
      const id = String(locale?.active ?? locale?.id ?? "en");
      return id.toLowerCase().startsWith("zh") ? zh2 : en2;
    } catch {
      return en2;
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
      if (text === void 0) text = fallback[key] ?? en2[key] ?? key;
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

// plugins/cli-bridge/src/client/i18n/en.js
var EN = {
  cliLog: "Activity",
  cliRestart: "The CLI Bridge host is out of date. Restart DSH after active tasks finish to enable activity and native commands.",
  cliModel: "Use a different model for this request only",
  cliStopAgent: "Stop this subagent",
  cliReview: "Review working changes, a base branch or a commit",
  cliFork: "Fork and switch to a new Codex thread",
  cliTerminal: "Native terminal",
  cliTerminalBack: "Back to chat",
  cliTerminalEnterTip: "Switch center area to native terminal and launch {cli} (remembered)",
  cliTerminalExitTip: "Return to chat view (terminal stays running in background)",
  cliTerminalRestart: "Restart CLI",
  cliTerminalRestartTip: "Close the current CLI terminal and restart {cli}",
  cliTerminalNewShell: "New Shell",
  cliTerminalNewShellTip: "Open a clean bare shell tab without auto-launching the CLI",
  cliTerminalShell: "Shell",
  cliTerminalCloseTab: "Close terminal",
  cliTerminalReconnect: "Reconnect",
  cliTerminalConnecting: "Connecting to terminal\u2026",
  cliTerminalStarting: "Starting terminal\u2026",
  cliTerminalDisconnected: "Terminal disconnected",
  cliTerminalExited: "Terminal exited (code {code})",
  cliTerminalClosed: "Terminal closed",
  cliTerminalFailed: "Failed to start terminal",
  cliTerminalUnavailable: "DSH terminal service is unavailable in this environment",
  cliTerminalBusy: "Waiting for the current reply to finish before resuming\u2026",
  cliTerminalNoSession: "No matching native session found. Return to chat and complete a turn with this CLI before retrying.",
  cliTerminalNoBinary: "CLI executable not found. Check your CLI connection settings.",
  cliTerminalOldHost: "Quit and reopen DSH to load the CLI plugin with session recovery.",
  cliTerminalHint: "Click to prefill a new terminal. Check environment, directory and permissions before pressing Enter. The terminal runs independently of DSH approvals and chat. Restoring a snapshot overwrites files.",
  cliKeys: "Use these inside the CLI. Click to copy text or press the indicated keys.",
  cliSteer: "Steer",
  cliSteerHint: "Send only to the active Codex turn, outside the DSH queue",
  cliOther: "Other answer",
  cliReply: "Submit answers",
  cliCancel: "Skip",
  cliLimit: "Older output omitted because the activity limit was reached.",
  cliEmpty: "No activity yet. Type / to see commands for this session.",
  steeringWaitingForStep: "Follow-up received. DSH will process it in the next step.",
  steeringWaitingForSession: "Follow-up received. Waiting for the conversation to resume.",
  sectionTitle: "CLI connections",
  sectionDesc: "Use the AI CLIs already signed in on this machine as models. A connected CLI appears in the composer model picker.",
  capabilitiesHint: "Use /skill-name with every CLI. The bridge converts it on send. CLIs can use their native tools and request DSH tools, MCP tools and subagents offered in this step. Missing permissions default to read-only. A steering message interrupts the current CLI step by default.",
  detecting: "Detecting\u2026",
  modelsReading: "Reading models\u2026",
  extToggle: "Skills & plugins",
  extLoading: "Reading this CLI's plugins and skills\u2026",
  extFailed: "Could not read them: {error}",
  extMissing: "This CLI is not installed yet.",
  extPlugins: "Plugins",
  extMcp: "MCP servers",
  extSkills: "Skills",
  extNoPlugins: "No plugins installed.",
  extNoMcp: "No MCP servers configured.",
  extNoSkills: "No custom skills.",
  extBuiltinToggle: "Show built-in skills ({count})",
  extBuiltinHide: "Hide built-in skills",
  extBuiltin: "Built-in",
  extDisabled: "Disabled",
  signedOut: "Not signed in",
  signInHint: "This CLI is not signed in. Run {cmd} to sign in before using its models.",
  modelsNeedSignIn: "Not signed in yet, so its models cannot be used. Click Sign in or run {cmd} first.",
  login: "Sign in",
  loggingIn: "Opening\u2026",
  loginLaunched: "Opened a terminal window to sign in to {name}. Complete sign-in there; this page will detect it automatically.",
  loginManual: "Could not open a terminal window automatically. Run the command below in your terminal to sign in to {name}:",
  loginSignedIn: "Signed in to {name}. It is ready to use.",
  loginNotInstalled: "This CLI is not installed yet.",
  loginFailed: "Could not start sign-in: {error}",
  loginWaiting: "Waiting for sign-in to complete\u2026",
  loginStillSignedOut: "Not signed in yet. Complete sign-in in the terminal, then check again.",
  loginCopyCmd: "Copy command",
  loginCopied: "Copied",
  loginCheckNow: "Check now",
  loginChecking: "Checking\u2026",
  iconLabel: "CLI connections",
  refresh: "Refresh",
  refreshing: "Checking\u2026",
  connect: "Connect",
  disconnect: "Disconnect",
  connecting: "Connecting\u2026",
  disconnecting: "Disconnecting\u2026",
  install: "Install",
  installing: "Installing\u2026",
  update: "Update",
  updating: "Updating\u2026",
  upToDate: "Already up to date.",
  upToDateVersion: "Already up to date ({version}).",
  updatedGeneric: "Updated to the latest version.",
  updatedTo: "Updated to {after}.",
  updatedFromTo: "Updated: {before} \u2192 {after}.",
  installed: "Installed.",
  installedVersion: "Installed ({version}).",
  installedSignIn: "Installed. Run `{cmd}` in your terminal to sign in.",
  installedVersionSignIn: "Installed ({version}). Run `{cmd}` in your terminal to sign in.",
  alreadyInstalled: "This CLI is already installed.",
  installedRestartNeeded: "Installer finished, but the CLI was not detected yet. Click Refresh or restart DSH.",
  codexDesktopUpdateRestart: "Codex Desktop was updated. Reopen it, then click Refresh to check the bundled CLI version.",
  updateTerminalOpened: "The update is waiting for administrator authentication in the terminal. Click Refresh when it finishes.",
  updateInProgress: "A background update is already in progress. Wait a moment, then click Refresh to check the latest version.",
  updateNotInstalled: "This CLI is not installed yet.",
  installFailed: "Install failed: {error}",
  updateFailed: "Update failed: {error}",
  dismiss: "Dismiss",
  connected: "Connected",
  notConnected: "Not connected",
  missing: "Not installed",
  found: "Installed, no sign-in detected",
  ready: "Installed and signed in",
  models: "Models",
  modelsExpand: "Models",
  modelsCollapse: "Hide",
  expandDetails: "Expand details",
  collapseDetails: "Collapse details",
  noModels: "This CLI reports no models yet.",
  modelsNotConnected: "Connect this CLI to use these models.",
  quotaUnlimited: "Unused \u2014 no reset scheduled.",
  quotaUnusedReset: "Unused \u2014 resets in {time}.",
  quotaExhausted: "Limit reached; it resets in {time}.",
  quotaUnknown: "Reset time unknown.",
  usedGeneric: "Part of this limit is used; it resets in {time}.",
  limitGeneric: "Limit remaining",
  lessThanMinute: "<1m",
  unitDay: "{n}d",
  unitHour: "{n}h",
  unitMinute: "{n}m",
  unitSeparator: " ",
  loadFailed: "Could not read the CLI state.",
  refreshFailed: "Could not refresh the CLI state.",
  reloadHint: "Reload the page, then open Settings again.",
  retry: "Retry",
  readingHost: "Reading state\u2026",
  emptyHost: "CLI connections are not available in this environment.",
  saveFailed: "The change did not apply.",
  needReload: "Reload the page to finish connecting.",
  modelsTitle: "CLI connections",
  modelsDesc: "Models provided by the AI CLIs signed in on this machine. Expand a provider to toggle individual models, or hide/show all at once.",
  modelsEmpty: "No CLI is connected yet. Open Settings \u2192 CLI connections to connect one.",
  modelsCount: "{count} models",
  modelsVisibleCount: "{visible} / {total} models",
  modelToggleHide: "Hide {name} from sessions",
  modelToggleShow: "Show {name} in sessions",
  modelsHideAll: "Hide all",
  modelsShowAll: "Show all",
  allCliModelsHideAll: "Hide all CLI models from sessions",
  allCliModelsShowAll: "Show all CLI models in sessions",
  providerModelsHideAll: "Hide all models for {name}",
  providerModelsShowAll: "Show all models for {name}",
  connectedCount: "{connected} of {total} connected",
  scopeGemini: "Gemini models",
  scopeClaude: "Claude and GPT models",
  limitWeekly: "Weekly limit remaining",
  limitMonthly: "Monthly limit remaining",
  limitDaily: "Daily limit remaining",
  limitFiveHour: "Five-hour limit remaining",
  usedWeekly: "Part of the weekly limit is used; it resets in {time}.",
  usedMonthly: "Part of the monthly limit is used; it resets in {time}.",
  usedDaily: "Part of the daily limit is used; it resets in {time}.",
  usedFiveHour: "Part of the five-hour limit is used; it resets in {time}.",
  quotaShortFiveHour: "5h",
  quotaShortDaily: "1d",
  quotaShortWeekly: "Wk",
  quotaShortMonthly: "Mo",
  quotaShortGeneric: "Quota",
  quotaNextRefresh: "Next reset: {time}",
  quotaResetSoon: "Resetting soon",
  quotaToday: "Today {time}",
  quotaTomorrow: "Tomorrow {time}",
  quotaClickToRefresh: "Click to refresh",
  quotaRefreshing: "Refreshing\u2026",
  envLocalWin: "Windows Local",
  envLocal: "This Machine",
  envWslTag: "WSL \xB7 {distro}",
  envWslDesc: `Showing CLIs installed natively inside WSL "{distro}". Connecting one syncs with that distro's Linux DSH Host and also adds a WSL model route here.`,
  envGuestDesc: 'Running natively inside WSL "{distro}". Only Linux CLIs installed inside this distro are shown.',
  probingWsl: 'Detecting CLIs inside WSL "{distro}"\u2026',
  capImages: "Images",
  capFastMode: "Fast mode",
  capAcp: "Live steps",
  capStream: "Streaming",
  capQuota: "Usage",
  capPermission: "Follows permission mode",
  fastModeLabel: "Fast mode",
  fastModeShort: "Fast",
  fastModeDesc: "Faster responses \xB7 increased usage",
  fastModeSpeed: "{rate}x speed",
  fastModeSpeedUsage: "{rate}x speed \xB7 increased usage",
  fastModeOnTip: "Fast mode ON ({desc}) \u2014 click to turn off",
  fastModeOffTip: "Fast mode OFF ({desc}) \u2014 click to enable",
  fastModeFailed: "Could not change Fast mode: {error}"
};

// plugins/cli-bridge/src/client/i18n/zh.js
var ZH = {
  cliLog: "\u6267\u884C\u8BE6\u60C5",
  cliRestart: "CLI \u6865\u63A5\u7684\u5BBF\u4E3B\u4ECD\u662F\u65E7\u7248\u3002\u8BF7\u5728\u4EFB\u52A1\u7ED3\u675F\u540E\u91CD\u542F DSH\uFF0C\u5373\u53EF\u4F7F\u7528\u6267\u884C\u8BE6\u60C5\u548C\u539F\u751F\u547D\u4EE4\u3002",
  cliModel: "\u4EC5\u672C\u6B21\u8BF7\u6C42\u4F7F\u7528\u6307\u5B9A\u6A21\u578B",
  cliStopAgent: "\u505C\u6B62\u6B64\u5B50\u4EE3\u7406",
  cliReview: "\u5BA1\u67E5\u5DE5\u4F5C\u533A\uFF0C\u6216\u6307\u5B9A\u57FA\u51C6\u5206\u652F\u3001\u63D0\u4EA4",
  cliFork: "\u4ECE\u5F53\u524D Codex \u7EBF\u7A0B\u521B\u5EFA\u5206\u652F\u5E76\u5207\u6362",
  cliTerminal: "\u539F\u751F\u7EC8\u7AEF",
  cliTerminalBack: "\u8FD4\u56DE\u804A\u5929",
  cliTerminalEnterTip: "\u5207\u6362\u5230\u539F\u751F\u7EC8\u7AEF\u5E76\u542F\u52A8 {cli}\uFF08\u8BB0\u4F4F\u9009\u62E9\uFF09",
  cliTerminalExitTip: "\u5207\u6362\u56DE\u5BF9\u8BDD\u89C6\u56FE\uFF08\u7EC8\u7AEF\u8FDB\u7A0B\u5728\u540E\u53F0\u4FDD\u6301\u8FD0\u884C\uFF09",
  cliTerminalRestart: "\u91CD\u542F CLI",
  cliTerminalRestartTip: "\u5173\u95ED\u5F53\u524D CLI \u7EC8\u7AEF\u5E76\u91CD\u65B0\u542F\u52A8 {cli}",
  cliTerminalNewShell: "\u65B0\u5EFA\u88F8 Shell",
  cliTerminalNewShellTip: "\u6253\u5F00\u4E00\u4E2A\u4E0D\u81EA\u52A8\u542F\u52A8 CLI \u7684\u5168\u65B0 Shell \u6807\u7B7E",
  cliTerminalShell: "Shell",
  cliTerminalCloseTab: "\u5173\u95ED\u6B64\u7EC8\u7AEF",
  cliTerminalReconnect: "\u91CD\u65B0\u8FDE\u63A5",
  cliTerminalConnecting: "\u6B63\u5728\u8FDE\u63A5\u7EC8\u7AEF\u2026",
  cliTerminalStarting: "\u6B63\u5728\u542F\u52A8\u7EC8\u7AEF\u2026",
  cliTerminalDisconnected: "\u7EC8\u7AEF\u8FDE\u63A5\u5DF2\u65AD\u5F00",
  cliTerminalExited: "\u7EC8\u7AEF\u8FDB\u7A0B\u5DF2\u9000\u51FA\uFF08\u9000\u51FA\u7801 {code}\uFF09",
  cliTerminalClosed: "\u7EC8\u7AEF\u5DF2\u5173\u95ED",
  cliTerminalFailed: "\u7EC8\u7AEF\u542F\u52A8\u5931\u8D25",
  cliTerminalUnavailable: "\u5F53\u524D\u73AF\u5883\u672A\u542F\u7528 DSH \u7EC8\u7AEF\u670D\u52A1",
  cliTerminalBusy: "\u6B63\u5728\u7B49\u5F85\u5F53\u524D\u56DE\u590D\u5B8C\u6210\uFF0C\u968F\u540E\u5C06\u6062\u590D\u539F\u751F\u4F1A\u8BDD\u2026",
  cliTerminalNoSession: "\u627E\u4E0D\u5230\u4E0E\u5F53\u524D\u5BF9\u8BDD\u5339\u914D\u7684\u539F\u751F\u4F1A\u8BDD\u3002\u8BF7\u8FD4\u56DE\u804A\u5929\uFF0C\u7528\u5F53\u524D CLI \u5B8C\u6210\u4E00\u8F6E\u5BF9\u8BDD\u540E\u518D\u8BD5\u3002",
  cliTerminalNoBinary: "\u627E\u4E0D\u5230\u5F53\u524D CLI \u7684\u53EF\u6267\u884C\u6587\u4EF6\uFF0C\u8BF7\u68C0\u67E5 CLI \u8FDE\u63A5\u8BBE\u7F6E\u3002",
  cliTerminalOldHost: "\u8BF7\u5B8C\u5168\u9000\u51FA\u5E76\u91CD\u65B0\u6253\u5F00 DSH\uFF0C\u4EE5\u52A0\u8F7D\u652F\u6301\u4F1A\u8BDD\u6062\u590D\u7684 CLI \u63D2\u4EF6\u3002",
  cliTerminalHint: "\u70B9\u51FB\u547D\u4EE4\u5728\u65B0\u7EC8\u7AEF\u9884\u586B\uFF0C\u6838\u5BF9\u73AF\u5883\u3001\u76EE\u5F55\u548C\u6743\u9650\u540E\u6309\u56DE\u8F66\u3002\u7EC8\u7AEF\u72EC\u7ACB\u8FD0\u884C\uFF0C\u4E0D\u540C\u6B65 DSH \u5BA1\u6279\u548C\u5BF9\u8BDD\u3002\u6062\u590D\u5FEB\u7167\u4F1A\u8986\u76D6\u6587\u4EF6\u3002",
  cliKeys: "\u8FDB\u5165 CLI \u540E\u4F7F\u7528\u4EE5\u4E0B\u547D\u4EE4\u6216\u5FEB\u6377\u952E\u3002\u70B9\u51FB\u590D\u5236\u6587\u5B57\uFF0C\u5FEB\u6377\u952E\u8BF7\u76F4\u63A5\u6309\u952E\u3002",
  cliSteer: "\u8FFD\u52A0\u6307\u4EE4",
  cliSteerHint: "\u4EC5\u53D1\u7ED9\u5F53\u524D Codex \u8F6E\u6B21\uFF0C\u4E0D\u8FDB\u5165 DSH \u961F\u5217",
  cliOther: "\u586B\u5199\u5176\u4ED6\u7B54\u6848",
  cliReply: "\u63D0\u4EA4\u7B54\u6848",
  cliCancel: "\u8DF3\u8FC7",
  cliLimit: "\u8BB0\u5F55\u8D85\u8FC7\u4E0A\u9650\uFF0C\u8F83\u65E9\u7684\u5185\u5BB9\u5DF2\u7701\u7565\u3002",
  cliEmpty: "\u5C1A\u65E0\u6267\u884C\u8BB0\u5F55\u3002\u8F93\u5165 / \u67E5\u770B\u672C\u4F1A\u8BDD\u7684\u53EF\u7528\u547D\u4EE4\u3002",
  steeringWaitingForStep: "\u63D2\u8BDD\u5DF2\u6536\u5230\uFF0C\u5C06\u5728\u4E0B\u4E00\u6B65\u5904\u7406\u3002",
  steeringWaitingForSession: "\u63D2\u8BDD\u5DF2\u6536\u5230\uFF0C\u7B49\u5F85\u4F1A\u8BDD\u7EE7\u7EED\u3002",
  sectionTitle: "CLI \u8FDE\u63A5",
  sectionDesc: "\u628A\u672C\u673A\u5DF2\u767B\u5F55\u7684 AI \u547D\u4EE4\u884C\u5DE5\u5177\u5F53\u4F5C\u6A21\u578B\u4F7F\u7528\u3002\u8FDE\u63A5\u540E\uFF0C\u5B83\u7684\u6A21\u578B\u4F1A\u51FA\u73B0\u5728\u8F93\u5165\u6846\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\u3002",
  capabilitiesHint: "\u6240\u6709 CLI \u90FD\u7528 /\u6280\u80FD\u540D\uFF0C\u53D1\u9001\u65F6\u81EA\u52A8\u8F6C\u6362\u3002CLI \u53EF\u4F7F\u7528\u81EA\u8EAB\u5DE5\u5177\uFF0C\u4E5F\u53EF\u4EE5\u8BF7\u6C42 DSH \u8C03\u7528\u672C\u8F6E\u53EF\u7528\u7684\u5DE5\u5177\u3001MCP \u548C\u5B50\u4EE3\u7406\u3002\u6743\u9650\u672A\u77E5\u65F6\u6309\u53EA\u8BFB\u5904\u7406\u3002\u63D2\u8BDD\u9ED8\u8BA4\u4E2D\u65AD\u5F53\u524D CLI \u6B65\u9AA4\uFF0C\u7531 DSH \u63A5\u7EED\u3002",
  detecting: "\u68C0\u6D4B\u4E2D\u2026",
  modelsReading: "\u6B63\u5728\u8BFB\u53D6\u6A21\u578B\u2026",
  extToggle: "\u6280\u80FD\u4E0E\u63D2\u4EF6",
  extLoading: "\u6B63\u5728\u8BFB\u53D6\u8BE5 CLI \u7684\u63D2\u4EF6\u4E0E\u6280\u80FD\u2026",
  extFailed: "\u8BFB\u53D6\u5931\u8D25\uFF1A{error}",
  extMissing: "\u8BE5 CLI \u5C1A\u672A\u5B89\u88C5\u3002",
  extPlugins: "\u63D2\u4EF6",
  extMcp: "MCP \u670D\u52A1\u5668",
  extSkills: "\u6280\u80FD",
  extNoPlugins: "\u672A\u5B89\u88C5\u63D2\u4EF6\u3002",
  extNoMcp: "\u672A\u914D\u7F6E MCP \u670D\u52A1\u5668\u3002",
  extNoSkills: "\u6CA1\u6709\u81EA\u5B9A\u4E49\u6280\u80FD\u3002",
  extBuiltinToggle: "\u663E\u793A\u5185\u7F6E\u6280\u80FD\uFF08{count}\uFF09",
  extBuiltinHide: "\u6536\u8D77\u5185\u7F6E\u6280\u80FD",
  extBuiltin: "\u5185\u7F6E",
  extDisabled: "\u5DF2\u505C\u7528",
  signedOut: "\u672A\u767B\u5F55",
  signInHint: "\u8BE5 CLI \u5C1A\u672A\u767B\u5F55\uFF0C\u5148\u5728\u7EC8\u7AEF\u8FD0\u884C {cmd} \u5B8C\u6210\u767B\u5F55\u540E\u624D\u80FD\u4F7F\u7528\u5B83\u7684\u6A21\u578B\u3002",
  modelsNeedSignIn: "\u5C1A\u672A\u767B\u5F55\uFF0C\u6A21\u578B\u4E0D\u53EF\u7528\u3002\u8BF7\u70B9\u51FB\u300C\u767B\u5F55\u300D\u6216\u5728\u7EC8\u7AEF\u8FD0\u884C {cmd}\u3002",
  login: "\u767B\u5F55",
  loggingIn: "\u6B63\u5728\u6253\u5F00\u2026",
  loginLaunched: "\u5DF2\u6253\u5F00\u7EC8\u7AEF\u7A97\u53E3\uFF0C\u8BF7\u5728\u7EC8\u7AEF\u4E2D\u5B8C\u6210 {name} \u767B\u5F55\uFF0C\u5B8C\u6210\u540E\u5C06\u81EA\u52A8\u68C0\u6D4B\u72B6\u6001\u3002",
  loginManual: "\u65E0\u6CD5\u81EA\u52A8\u6253\u5F00\u7EC8\u7AEF\u7A97\u53E3\uFF0C\u8BF7\u5728\u7EC8\u7AEF\u4E2D\u8FD0\u884C\u4E0B\u65B9\u547D\u4EE4\u5B8C\u6210 {name} \u767B\u5F55\uFF1A",
  loginSignedIn: "{name} \u767B\u5F55\u6210\u529F\uFF0C\u5DF2\u5C31\u7EEA\u3002",
  loginNotInstalled: "\u8BE5 CLI \u5C1A\u672A\u5B89\u88C5\u3002",
  loginFailed: "\u542F\u52A8\u767B\u5F55\u5931\u8D25\uFF1A{error}",
  loginWaiting: "\u6B63\u5728\u81EA\u52A8\u68C0\u6D4B\u767B\u5F55\u72B6\u6001\u2026",
  loginStillSignedOut: "\u6682\u672A\u68C0\u6D4B\u5230\u767B\u5F55\u72B6\u6001\uFF0C\u8BF7\u5148\u5728\u7EC8\u7AEF\u4E2D\u5B8C\u6210\u767B\u5F55\u540E\u518D\u68C0\u6D4B\u3002",
  loginCopyCmd: "\u590D\u5236\u547D\u4EE4",
  loginCopied: "\u5DF2\u590D\u5236",
  loginCheckNow: "\u7ACB\u5373\u68C0\u6D4B",
  loginChecking: "\u68C0\u6D4B\u4E2D\u2026",
  iconLabel: "CLI \u8FDE\u63A5",
  refresh: "\u91CD\u65B0\u68C0\u6D4B",
  refreshing: "\u68C0\u6D4B\u4E2D\u2026",
  connect: "\u8FDE\u63A5",
  disconnect: "\u65AD\u5F00",
  connecting: "\u8FDE\u63A5\u4E2D\u2026",
  disconnecting: "\u65AD\u5F00\u4E2D\u2026",
  install: "\u5B89\u88C5",
  installing: "\u5B89\u88C5\u4E2D\u2026",
  update: "\u66F4\u65B0",
  updating: "\u66F4\u65B0\u4E2D\u2026",
  upToDate: "\u5DF2\u7ECF\u662F\u6700\u65B0\u7248\u672C\u3002",
  upToDateVersion: "\u5DF2\u7ECF\u662F\u6700\u65B0\u7248\u672C\uFF08{version}\uFF09\u3002",
  updatedGeneric: "\u5DF2\u66F4\u65B0\u81F3\u6700\u65B0\u7248\u672C\u3002",
  updatedTo: "\u5DF2\u66F4\u65B0\u81F3 {after}\u3002",
  updatedFromTo: "\u5DF2\u66F4\u65B0\uFF1A{before} \u2192 {after}\u3002",
  installed: "\u5B89\u88C5\u5B8C\u6210\u3002",
  installedVersion: "\u5B89\u88C5\u5B8C\u6210\uFF08{version}\uFF09\u3002",
  installedSignIn: "\u5B89\u88C5\u5B8C\u6210\u3002\u5982\u9700\u767B\u5F55\uFF0C\u8BF7\u5728\u7EC8\u7AEF\u8FD0\u884C {cmd}\u3002",
  installedVersionSignIn: "\u5B89\u88C5\u5B8C\u6210\uFF08{version}\uFF09\u3002\u5982\u9700\u767B\u5F55\uFF0C\u8BF7\u5728\u7EC8\u7AEF\u8FD0\u884C {cmd}\u3002",
  alreadyInstalled: "\u8BE5 CLI \u5DF2\u5B89\u88C5\u3002",
  installedRestartNeeded: "\u5B89\u88C5\u5DF2\u5B8C\u6210\uFF0C\u4F46\u6682\u672A\u68C0\u6D4B\u5230\u53EF\u6267\u884C\u6587\u4EF6\uFF0C\u8BF7\u7A0D\u540E\u70B9\u51FB\u300C\u91CD\u65B0\u68C0\u6D4B\u300D\u6216\u91CD\u542F DSH\u3002",
  codexDesktopUpdateRestart: "Codex \u684C\u9762\u5E94\u7528\u5DF2\u66F4\u65B0\u3002\u91CD\u65B0\u6253\u5F00 Codex \u540E\uFF0C\u70B9\u51FB\u300C\u91CD\u65B0\u68C0\u6D4B\u300D\u67E5\u770B\u968F\u5E94\u7528\u5B89\u88C5\u7684 CLI \u7248\u672C\u3002",
  updateTerminalOpened: "\u8BF7\u5728\u5F39\u51FA\u7684\u7EC8\u7AEF\u4E2D\u5B8C\u6210\u7BA1\u7406\u5458\u9A8C\u8BC1\u3002\u66F4\u65B0\u7ED3\u675F\u540E\uFF0C\u70B9\u51FB\u300C\u91CD\u65B0\u68C0\u6D4B\u300D\u67E5\u770B\u7248\u672C\u3002",
  updateInProgress: "\u540E\u53F0\u66F4\u65B0\u6B63\u5728\u8FDB\u884C\u4E2D\uFF0C\u8BF7\u7A0D\u5019\u7247\u523B\u540E\u70B9\u51FB\u300C\u91CD\u65B0\u68C0\u6D4B\u300D\u67E5\u770B\u6700\u65B0\u7248\u672C\u53F7\u3002",
  updateNotInstalled: "\u8BE5 CLI \u5C1A\u672A\u5B89\u88C5\u3002",
  installFailed: "\u5B89\u88C5\u5931\u8D25\uFF1A{error}",
  updateFailed: "\u66F4\u65B0\u5931\u8D25\uFF1A{error}",
  dismiss: "\u5173\u95ED\u63D0\u793A",
  connected: "\u5DF2\u8FDE\u63A5",
  notConnected: "\u672A\u8FDE\u63A5",
  missing: "\u672A\u5B89\u88C5",
  found: "\u5DF2\u5B89\u88C5\uFF0C\u672A\u68C0\u6D4B\u5230\u767B\u5F55",
  ready: "\u5DF2\u5B89\u88C5\u5E76\u5DF2\u767B\u5F55",
  models: "\u6A21\u578B",
  modelsExpand: "\u6A21\u578B",
  modelsCollapse: "\u6536\u8D77",
  expandDetails: "\u5C55\u5F00\u8BE6\u60C5",
  collapseDetails: "\u6536\u8D77\u8BE6\u60C5",
  noModels: "\u8FD9\u4E2A CLI \u8FD8\u6CA1\u6709\u56DE\u62A5\u4EFB\u4F55\u6A21\u578B\u3002",
  modelsNotConnected: "\u8FDE\u63A5\u8FD9\u4E2A CLI \u540E\u5373\u53EF\u4F7F\u7528\u8FD9\u4E9B\u6A21\u578B\u3002",
  quotaUnlimited: "\u989D\u5EA6\u672A\u4F7F\u7528\uFF0C\u6682\u65E0\u5237\u65B0\u65F6\u95F4\u3002",
  quotaUnusedReset: "\u5F53\u524D\u989D\u5EA6\u5145\u8DB3\uFF0C\u5C06\u5728 {time}\u540E\u5237\u65B0\u3002",
  quotaExhausted: "\u989D\u5EA6\u5DF2\u7528\u5B8C\uFF0C\u5C06\u5728 {time}\u540E\u5237\u65B0\u3002",
  quotaUnknown: "\u5237\u65B0\u65F6\u95F4\u672A\u77E5\u3002",
  usedGeneric: "\u5DF2\u7528\u6389\u90E8\u5206\u989D\u5EA6\uFF0C\u5C06\u5728 {time}\u540E\u5B8C\u5168\u5237\u65B0\u3002",
  limitGeneric: "\u989D\u5EA6\u5269\u4F59",
  lessThanMinute: "\u4E0D\u5230 1 \u5206\u949F",
  unitDay: "{n} \u5929",
  unitHour: "{n} \u5C0F\u65F6",
  unitMinute: "{n} \u5206\u949F",
  unitSeparator: " ",
  loadFailed: "\u65E0\u6CD5\u8BFB\u53D6 CLI \u72B6\u6001\u3002",
  refreshFailed: "\u5237\u65B0 CLI \u72B6\u6001\u5931\u8D25\u3002",
  reloadHint: "\u8BF7\u5237\u65B0\u9875\u9762\u540E\u91CD\u65B0\u6253\u5F00\u8BBE\u7F6E\u3002",
  retry: "\u91CD\u8BD5",
  readingHost: "\u6B63\u5728\u8BFB\u53D6\u72B6\u6001\u2026",
  emptyHost: "\u6B64\u73AF\u5883\u672A\u542F\u7528 CLI \u8FDE\u63A5\u3002",
  saveFailed: "\u4FEE\u6539\u6CA1\u6709\u751F\u6548\u3002",
  needReload: "\u8BF7\u5237\u65B0\u9875\u9762\u540E\u518D\u8FDE\u63A5\u3002",
  modelsTitle: "CLI \u8FDE\u63A5",
  modelsDesc: "\u7531\u672C\u673A\u5DF2\u767B\u5F55\u7684 AI CLI \u63D0\u4F9B\u7684\u6A21\u578B\u3002\u5C55\u5F00\u5382\u5546\u53EF\u5355\u72EC\u5F00\u5173\u5404\u6A21\u578B\uFF0C\u4E5F\u652F\u6301\u4E00\u952E\u5168\u90E8\u5173\u95ED\u6216\u5F00\u542F\uFF0C\u5173\u95ED\u540E\u5C06\u4E0D\u5728\u4F1A\u8BDD\u91CC\u663E\u793A\u3002",
  modelsEmpty: "\u8FD8\u6CA1\u6709\u8FDE\u63A5\u4EFB\u4F55 CLI\u3002\u5230\u300C\u8BBE\u7F6E \u2192 CLI \u8FDE\u63A5\u300D\u4E2D\u8FDE\u63A5\u4E00\u4E2A\u3002",
  modelsCount: "{count} \u4E2A\u6A21\u578B",
  modelsVisibleCount: "{visible} / {total} \u4E2A\u6A21\u578B",
  modelToggleHide: "\u9690\u85CF\u6A21\u578B {name}\uFF08\u4E0D\u5728\u4F1A\u8BDD\u4E2D\u663E\u793A\uFF09",
  modelToggleShow: "\u663E\u793A\u6A21\u578B {name}\uFF08\u5728\u4F1A\u8BDD\u4E2D\u663E\u793A\uFF09",
  modelsHideAll: "\u5168\u90E8\u5173\u95ED",
  modelsShowAll: "\u5168\u90E8\u5F00\u542F",
  allCliModelsHideAll: "\u4E00\u952E\u5173\u95ED\u5168\u90E8 CLI \u6A21\u578B\uFF08\u4E0D\u5728\u4F1A\u8BDD\u4E2D\u663E\u793A\uFF09",
  allCliModelsShowAll: "\u4E00\u952E\u5F00\u542F\u5168\u90E8 CLI \u6A21\u578B\uFF08\u5728\u4F1A\u8BDD\u4E2D\u663E\u793A\uFF09",
  providerModelsHideAll: "\u5173\u95ED {name} \u7684\u5168\u90E8\u6A21\u578B",
  providerModelsShowAll: "\u5F00\u542F {name} \u7684\u5168\u90E8\u6A21\u578B",
  connectedCount: "{total} \u4E2A CLI \u4E2D\u5DF2\u8FDE\u63A5 {connected} \u4E2A",
  scopeGemini: "Gemini \u6A21\u578B",
  scopeClaude: "Claude \u4E0E GPT \u6A21\u578B",
  limitWeekly: "\u5468\u989D\u5EA6\u5269\u4F59",
  limitMonthly: "\u6708\u989D\u5EA6\u5269\u4F59",
  limitDaily: "\u65E5\u989D\u5EA6\u5269\u4F59",
  limitFiveHour: "5 \u5C0F\u65F6\u989D\u5EA6\u5269\u4F59",
  usedWeekly: "\u5DF2\u7528\u6389\u90E8\u5206\u5468\u989D\u5EA6\uFF0C\u5C06\u5728 {time}\u540E\u5B8C\u5168\u5237\u65B0\u3002",
  usedMonthly: "\u5DF2\u7528\u6389\u90E8\u5206\u6708\u989D\u5EA6\uFF0C\u5C06\u5728 {time}\u540E\u5B8C\u5168\u5237\u65B0\u3002",
  usedDaily: "\u5DF2\u7528\u6389\u90E8\u5206\u65E5\u989D\u5EA6\uFF0C\u5C06\u5728 {time}\u540E\u5B8C\u5168\u5237\u65B0\u3002",
  usedFiveHour: "\u5DF2\u7528\u6389\u90E8\u5206 5 \u5C0F\u65F6\u989D\u5EA6\uFF0C\u5C06\u5728 {time}\u540E\u5B8C\u5168\u5237\u65B0\u3002",
  quotaShortFiveHour: "5h",
  quotaShortDaily: "\u65E5",
  quotaShortWeekly: "\u5468",
  quotaShortMonthly: "\u6708",
  quotaShortGeneric: "\u989D\u5EA6",
  quotaNextRefresh: "\u4E0B\u6B21\u5237\u65B0\uFF1A{time}",
  quotaResetSoon: "\u5373\u5C06\u5237\u65B0",
  quotaToday: "\u4ECA\u5929 {time}",
  quotaTomorrow: "\u660E\u5929 {time}",
  quotaClickToRefresh: "\u70B9\u51FB\u5237\u65B0\u989D\u5EA6",
  quotaRefreshing: "\u6B63\u5728\u5237\u65B0\u2026",
  envLocalWin: "Windows \u672C\u673A",
  envLocal: "\u672C\u673A\u73AF\u5883",
  envWslTag: "WSL \xB7 {distro}",
  envWslDesc: "\u5F53\u524D\u663E\u793A WSL\u300C{distro}\u300D\u5185\u90E8\u539F\u751F\u5B89\u88C5\u7684 CLI\u3002\u8FDE\u63A5\u540E\u4F1A\u81EA\u52A8\u540C\u6B65\u5230\u8BE5\u53D1\u884C\u7248\u7684 Linux DSH Host\uFF0C\u540C\u65F6\u5728\u5F53\u524D\u7A97\u53E3\u4E5F\u53EF\u76F4\u63A5\u9009\u7528\u3002",
  envGuestDesc: "\u5F53\u524D\u539F\u751F\u8FD0\u884C\u4E8E WSL\u300C{distro}\u300D\u5185\uFF0C\u4EC5\u68C0\u6D4B\u5E76\u8FDE\u63A5\u6B64 WSL \u53D1\u884C\u7248\u5185\u90E8\u5B89\u88C5\u7684 Linux CLI\u3002",
  probingWsl: "\u6B63\u5728\u68C0\u6D4B WSL\u300C{distro}\u300D\u5185\u5B89\u88C5\u7684 CLI\u2026",
  capImages: "\u56FE\u7247\u8F93\u5165",
  capFastMode: "Fast \u6A21\u5F0F",
  capAcp: "\u5B9E\u65F6\u6B65\u9AA4",
  capStream: "\u6D41\u5F0F\u8F93\u51FA",
  capQuota: "\u989D\u5EA6",
  capPermission: "\u8DDF\u968F\u6743\u9650\u6A21\u5F0F",
  fastModeLabel: "Fast \u6A21\u5F0F",
  fastModeShort: "Fast",
  fastModeDesc: "\u66F4\u5FEB\u54CD\u5E94 \xB7 \u7528\u91CF\u66F4\u591A",
  fastModeSpeed: "{rate} \u500D\u901F\u5EA6",
  fastModeSpeedUsage: "{rate} \u500D\u901F\u5EA6 \xB7 \u7528\u91CF\u66F4\u591A",
  fastModeOnTip: "\u5DF2\u5F00\u542F Fast \u6A21\u5F0F\uFF08{desc}\uFF09\u2014 \u70B9\u51FB\u5173\u95ED",
  fastModeOffTip: "\u672A\u5F00\u542F Fast \u6A21\u5F0F\uFF08{desc}\uFF09\u2014 \u70B9\u51FB\u5F00\u542F",
  fastModeFailed: "\u65E0\u6CD5\u5207\u6362 Fast \u6A21\u5F0F\uFF1A{error}"
};

// plugins/cli-bridge/src/client/i18n/index.js
var { dictFor, makeTranslate, withTranslate } = createI18n({
  en: EN,
  zh: ZH,
  namespace: "dsh-workbench-cli-bridge"
});

// plugins/cli-bridge/src/client/styles/composer.css
var composer_default = `.clib-activity,
.clib-steering-status {
  box-sizing: border-box;
  width: calc(100% - 2 * var(--dsh-composer-side-clearance, 16px));
  max-width: var(--dsh-composer-card-max-width, 760px);
  margin: 0 auto;
  padding-inline: var(--dsh-composer-dock-inset, 12px);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.clib-activity .clib-tabs { display: flex; align-items: center; gap: 6px; }
.clib-activity .clib-tabs span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.clib-activity button, .clib-activity input:not([type=radio],[type=checkbox]) {
  font: inherit;
  color: inherit;
  border-radius: 6px;
  padding: 3px 7px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: transparent;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.clib-activity button, .clib-activity summary { cursor: pointer; }
.clib-activity button { margin-block: 2px; margin-inline-end: 4px; }
.clib-activity button:is(:hover,[aria-expanded=true],[aria-pressed=true]) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-brand-primary);
}
.clib-activity section, .clib-activity .clib-questions {
  max-height: min(38vh, 420px);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 8px;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.clib-activity .clib-tabs input { flex: 1; min-width: 0; }
.clib-activity fieldset { border: 0; min-width: 0; padding: 6px; }
.clib-activity legend { white-space: pre-wrap; max-width: 100%; }
.clib-activity label { display: block; padding-block: 4px; }
.clib-activity summary { padding: 5px; border-block-start: 1px solid var(--dsw-alias-border-l2); }
.clib-activity pre { white-space: pre-wrap; margin: 4px 0; user-select: text; }
.clib-activity img { max-width: 100%; }
.clib-activity .clib-before { background: color-mix(in srgb, var(--dsw-alias-color-error, currentColor) 12%, transparent); }
.clib-activity .clib-after { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); }
.clib-steering-status:empty {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
}

.clib-bolt { flex: none; display: block; color: var(--dsw-alias-label-tertiary); transition: color 120ms ease; }
.clib-bolt[data-active="true"] { color: var(--dsw-alias-brand-primary); }
.clib-fast-chip {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 28px;
  padding: 0 7px;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12.5px;
  line-height: 20px;
  font-weight: 400;
  white-space: nowrap;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
@media (hover: hover) {
  .clib-fast-chip:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.clib-fast-chip[data-active="true"] {
  color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  font-weight: 500;
}
@media (hover: hover) {
  .clib-fast-chip[data-active="true"]:hover:not(:disabled) {
    background: color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent);
    color: var(--dsw-alias-brand-primary);
  }
}
.clib-fast-chip:focus-visible {
  box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
}
.clib-fast-chip:disabled { opacity: .55; cursor: default; }
.clib-fast-menu-row {
  position: relative;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-height: 34px;
  padding: 4px 8px;
  border-radius: var(--dsw-radius-md, 8px);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 18px;
}
.clib-fast-menu-copy {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.clib-fast-menu-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.clib-fast-menu-label {
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  white-space: nowrap;
}
.clib-fast-menu-desc {
  font-size: 11px;
  line-height: 15px;
  color: var(--dsw-alias-label-tertiary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.clib-switch {
  position: static;
  flex: none;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  width: 30px;
  height: 18px;
  padding: 2px;
  border: none;
  border-radius: 999px;
  background: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.35));
  cursor: pointer;
  outline: none;
  transition: background 140ms ease;
}
.clib-switch[aria-checked="true"] {
  background: var(--dsw-alias-brand-primary);
}
.clib-switch:disabled { opacity: .55; cursor: default; }
.clib-switch::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
}
.clib-fast-menu-row .clib-switch::after {
  border-radius: var(--dsw-radius-md, 8px);
}
.clib-switch-thumb {
  display: block;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  transform: translateX(0);
  transition: transform 140ms ease;
}
.clib-switch[aria-checked="true"] .clib-switch-thumb {
  transform: translateX(12px);
}
.clib-fast-menu-row:has(.clib-switch:focus-visible) {
  background: var(--dsw-alias-interactive-bg-hover);
}
@media (hover: hover) {
  .clib-fast-menu-row:has(.clib-switch:not(:disabled)):hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.clib-quota-bar {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}
.clib-quota-chip {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 6px;
  border: none;
  border-radius: var(--dsw-radius-sm, 6px);
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease, opacity 120ms ease;
}
@media (hover: hover) {
  .clib-quota-chip:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.clib-quota-chip:focus-visible {
  box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
}
.clib-quota-chip[data-refreshing="true"] {
  opacity: .65;
}
.clib-quota-mini-ring {
  display: block;
  flex: none;
}
.clib-quota-mini-arc {
  transition: stroke-dasharray 220ms ease, stroke 220ms ease;
}
.clib-quota-chip-tag {
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary);
  font-weight: 400;
}
.clib-quota-chip-pct {
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
.clib-quota-chip-pct[data-tone="warn"] {
  color: var(--dsw-alias-state-warn-primary);
}
.clib-quota-chip-pct[data-tone="error"] {
  color: var(--dsw-alias-state-error-primary);
}
.clib-quota-tip {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  box-sizing: border-box;
  min-width: 196px;
  max-width: 280px;
  padding: 9px 11px;
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-1, #fff));
  border: 1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22)));
  box-shadow: var(--dsw-elevation-prominent, 0 8px 24px rgba(0, 0, 0, 0.16));
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 1.45;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.clib-quota-tip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.clib-quota-tip-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.clib-quota-tip-pct {
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-state-success-primary);
}
.clib-quota-tip-pct[data-tone="warn"] {
  color: var(--dsw-alias-state-warn-primary);
}
.clib-quota-tip-pct[data-tone="error"] {
  color: var(--dsw-alias-state-error-primary);
}
.clib-quota-tip-scope {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.clib-quota-tip-detail {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.clib-quota-tip-next {
  font-size: 11.5px;
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
}
.clib-quota-tip-foot {
  font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary);
  margin-top: 2px;
  padding-top: 4px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
}

/* Unified persistent top header button for Center Native Terminal mode */
.clib-header-blank-slot {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  -webkit-app-region: no-drag;
}
.clib-header-blank-slot + [data-conversation-header-corner] {
  margin-left: 8px !important;
}
.clib-header-term-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: var(--dsw-radius-md, 8px);
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12.5px;
  line-height: 18px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  -webkit-app-region: no-drag;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}
.clib-header-term-btn .clib-term-icon {
  flex: none;
  display: block;
}
@media (hover: hover) {
  .clib-header-term-btn:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.clib-header-term-btn[data-active="true"] {
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 13%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 34%, transparent);
}
@media (hover: hover) {
  .clib-header-term-btn[data-active="true"]:hover {
    background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 20%, transparent);
    color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  }
}
.clib-header-term-btn:focus-visible {
  box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));
}
@container (max-width: 420px) {
  .clib-header-term-label {
    display: none;
  }
  .clib-header-term-btn {
    padding: 0 7px;
  }
}

/* Conversation Hero Frame HOC wrapper: zero layout impact when inactive */
.clib-hero-frame {
  display: contents;
}
.clib-hero-chat-slot {
  display: contents;
}
.clib-hero-chat-hidden {
  display: none !important;
}
.clib-hero-frame-terminal {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  position: relative;
  z-index: 2;
  overflow: hidden;
  background: var(--dsw-alias-bg-base);
}

/* Center-area Native Terminal Pane */
.clib-term-pane {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
}
.clib-term-bar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 36px;
  padding: 4px 14px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));
  background: var(--dsw-alias-bg-l1, var(--dsw-alias-bg-base));
  font-size: 12px;
  user-select: none;
}
[data-content-phase="hero"] .clib-term-pane {
  margin-top: 8px;
}
[data-content-phase="hero"] .clib-term-bar {
  border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));
}
.clib-term-tabs {
  display: flex;
  flex: 1 1 90px;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}
.clib-term-tabs::-webkit-scrollbar {
  display: none;
}
.clib-term-tab {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}
@media (hover: hover) {
  .clib-term-tab:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.clib-term-tab-active {
  background: var(--dsw-alias-bg-base);
  border-color: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  color: var(--dsw-alias-label-primary);
}
.clib-term-tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: none;
  background: var(--dsw-alias-state-success-primary, #3fb950);
}
.clib-term-tab-dot[data-kind="shell"] {
  background: var(--dsw-alias-label-tertiary, #8c959f);
}
.clib-term-tab-label {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.clib-term-tab-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-right: -3px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
@media (hover: hover) {
  .clib-term-tab-close:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.clib-term-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.clib-term-cwd {
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11.5px;
  margin-right: 4px;
}
@media (max-width: 640px) {
  .clib-term-cwd {
    display: none;
  }
}
.clib-term-tool-btn,
.clib-term-action {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 9px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}
@media (hover: hover) {
  .clib-term-tool-btn:hover,
  .clib-term-action:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.clib-term-action-primary {
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 36%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)) 10%, transparent);
}
.clib-term-stage {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  position: relative;
  overflow: hidden;
  background: var(--dsw-alias-bg-base);
}
.clib-term-banner {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));
  background: var(--dsw-alias-bg-l2, rgba(128, 128, 128, 0.08));
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.clib-term-banner-msg {
  margin-right: auto;
}
.clib-term-screen {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  padding: 8px 12px;
  box-sizing: border-box;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  isolation: isolate;
}
.clib-term-screen .xterm {
  height: 100%;
}
.clib-term-screen .xterm-viewport {
  background: var(--dsw-alias-bg-base) !important;
}
.clib-term-placeholder,
.clib-term-empty {
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  gap: 12px;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 13px;
}
`;

// plugins/cli-bridge/src/client/index.js
var index_default = {
  inject: ["slots", "locale"],
  apply(context) {
    try {
      context.effect(
        () => context.locale.register("dsh-workbench-cli-bridge", { zh: ZH, en: EN }),
        "dsh-workbench: dictionary"
      );
    } catch {
    }
    const Page = withTranslate(context, BridgePage, {});
    const Footer = withTranslate(context, BridgeFooter, {});
    const Status = withTranslate(context, SteeringStatus);
    const t = makeTranslate(context);
    context.slots.inject("settings.section", () => context.slots.register({
      name: "settings.section",
      id: "dsh-workbench-cli-bridge",
      order: 25,
      label: () => makeTranslate(context)("sectionTitle")
    }, Page));
    context.slots.inject("settings.section.icon", () => context.slots.register({
      name: "settings.section.icon",
      id: "dsh-workbench-cli-bridge",
      order: 25,
      label: () => t("iconLabel")
    }, BridgeIcon));
    context.slots.inject("settings.models.footer", () => context.slots.register({
      name: "settings.models.footer",
      id: "dsh-workbench-cli-bridge",
      order: 40,
      label: () => t("modelsTitle")
    }, Footer));
    context.slots.inject("conversation.input.dock", () => context.slots.register({
      name: "conversation.input.dock",
      id: "dsh-workbench-steering-status",
      order: 10
    }, Status));
    try {
      context.effect(() => {
        if (typeof document === "undefined" || !document.head) return void 0;
        const styleId = "dsh-workbench-cli-bridge-composer-css";
        let el2 = document.getElementById(styleId);
        if (el2 === null) {
          el2 = document.createElement("style");
          el2.id = styleId;
          document.head.appendChild(el2);
        }
        el2.textContent = xterm_default + "\n" + composer_default;
        return () => {
          try {
            el2.remove();
          } catch {
          }
        };
      }, "dsh-workbench: composer styles");
    } catch {
    }
    installModelEnvironmentFilter(context);
    try {
      let modelDirectoriesService;
      const modelDirListeners = /* @__PURE__ */ new Set();
      const notifyModelDir = () => {
        for (const listener of modelDirListeners) {
          try {
            listener();
          } catch {
          }
        }
      };
      const subscribeModelDir = (listener) => {
        modelDirListeners.add(listener);
        return () => {
          modelDirListeners.delete(listener);
        };
      };
      try {
        context.inject(["modelDirectories"], (mdScope) => {
          const resolver = mdScope.get("modelDirectories");
          modelDirectoriesService = resolver;
          notifyModelDir();
          mdScope.effect(() => () => {
            if (modelDirectoriesService === resolver) {
              modelDirectoriesService = void 0;
              notifyModelDir();
            }
          });
        });
      } catch {
      }
      const getDirectory = (sessionId) => {
        try {
          return modelDirectoriesService?.directoryFor?.(sessionId) ?? null;
        } catch {
          return null;
        }
      };
      const FastComposerBtn = withTranslate(context, CodexFastComposerButton, { subscribeModelDir, getDirectory });
      const FastMenuRow = withTranslate(context, CodexFastMenuOption, { subscribeModelDir, getDirectory });
      const QuotaComposerBtn = withTranslate(context, ComposerQuotaButton, { subscribeModelDir, getDirectory });
      const menus = /* @__PURE__ */ new Map();
      const Activity = withTranslate(context, CliActivity, { subscribeModelDir, getDirectory, menus, ctx: context });
      context.slots.inject("conversation.input.dock", () => context.slots.register({
        name: "conversation.input.dock",
        id: "dsh-workbench-cli-activity",
        order: 15
      }, Activity));
      context.inject?.(["inputTriggers"], (scope) => {
        scope.effect(() => scope.get("inputTriggers").registerSource(cliSource(menus)), "cli-bridge: slash commands");
      });
      const terminalRuntime = createCenterTerminalRuntime();
      try {
        context.inject(["remote", "remote.terminal"], (termScope) => {
          const gateway = termScope.get("remote");
          const termRemote = termScope.get("remote.terminal") ?? gateway?.terminal;
          terminalRuntime.attachServices(gateway, termRemote);
          termScope.effect(() => () => {
            terminalRuntime.detachServices();
          }, "dsh-workbench: native terminal runtime");
        });
      } catch {
      }
      const HeaderTerminalBtn = withTranslate(context, NativeTerminalHeaderButton, {
        subscribeModelDir,
        getDirectory,
        ctx: context,
        placement: "utilities"
      });
      const HeroTerminalFrame = withTranslate(context, NativeTerminalFrame, {
        subscribeModelDir,
        getDirectory,
        runtime: terminalRuntime,
        ctx: context
      });
      context.slots.inject("conversation.session.header.utilities", () => context.slots.register({
        name: "conversation.session.header.utilities",
        id: "dsh-workbench-cli-terminal-toggle",
        order: 5
      }, HeaderTerminalBtn));
      context.slots.inject("conversation.hero.frame", () => context.slots.register({
        name: "conversation.hero.frame",
        id: "dsh-workbench-cli-terminal-frame",
        order: 10
      }, HeroTerminalFrame));
      context.slots.inject("conversation.input.right", () => context.slots.register({
        name: "conversation.input.right",
        id: "dsh-workbench-codex-fast",
        order: 20
      }, FastComposerBtn));
      context.slots.inject("conversation.input.right", () => context.slots.register({
        name: "conversation.input.right",
        id: "dsh-workbench-cli-quota",
        order: 30
      }, QuotaComposerBtn));
      context.slots.inject("conversation.input.model.options", () => context.slots.register({
        name: "conversation.input.model.options",
        id: "dsh-workbench-codex-fast",
        order: 10
      }, FastMenuRow));
    } catch {
    }
  }
};
/*! Bundled license information:

@xterm/xterm/lib/xterm.mjs:
@xterm/addon-fit/lib/addon-fit.mjs:
  (**
   * Copyright (c) 2014-2024 The xterm.js authors. All rights reserved.
   * @license MIT
   *
   * Copyright (c) 2012-2013, Christopher Jeffrey (MIT License)
   * @license MIT
   *
   * Originally forked from (with the author's permission):
   *   Fabrice Bellard's javascript vt100 for jslinux:
   *   http://bellard.org/jslinux/
   *   Copyright (c) 2011 Fabrice Bellard
   *)
*/
    return module.exports.default ?? module.exports;
  },
});
