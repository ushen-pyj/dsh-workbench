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
  const fallbackTier = tier ?? Object.values(entry?.models ?? {}).find((v) => v !== null && typeof v === "object") ?? null;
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
    if (typeof useSession === "function" && useSession((s) => s?.subagent !== null)) isSubagent = true;
    if (typeof useSessions === "function" && useSessions((s) => s?.byId?.[sessionId]?.origin === "subagent")) isSubagent = true;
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
    if (typeof useSession === "function" && useSession((s) => s?.subagent !== null)) isSubagent = true;
    if (typeof useSessions === "function" && useSessions((s) => s?.byId?.[sessionId]?.origin === "subagent")) isSubagent = true;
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
  return [...rows].sort((a, b) => {
    const oa = QUOTA_KIND_ORDER[quotaKind(a.label)] ?? 9;
    const ob = QUOTA_KIND_ORDER[quotaKind(b.label)] ?? 9;
    return oa - ob;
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
      const s = String(g.scope ?? "").trim().toLowerCase();
      return s !== "" && (s === id || id.includes(s) || s.includes(id));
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
  const ts = Date.parse(resetAtIso);
  if (!Number.isFinite(ts)) return null;
  const date = new Date(ts);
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
      if (useSession((s) => s?.subagent !== null)) isSubagent = true;
    } catch {
    }
    try {
      if (useSession((s) => s?.running === true)) isRunning = true;
    } catch {
    }
  }
  if (typeof useSessions === "function") {
    try {
      if (useSessions((s) => s?.byId?.[sessionId]?.origin === "subagent")) isSubagent = true;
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
      const ts = Date.parse(row.resetAt);
      return Number.isFinite(ts) && ts <= now;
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
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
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
    const st = body?.state ?? {};
    setView({
      phase: "ready",
      env: st.env ?? null,
      providers: st.providers ?? [],
      wslDistros: st.wslDistros ?? [],
      wslProviders: st.wslProviders ?? {},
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
      const ts = Date.now();
      for (const [route, info] of entries) {
        if (ts - info.startedAt > LOGIN_WATCH_TTL_MS) {
          stopWatchingLogin(route);
          continue;
        }
        const meta = loginCheckMetaRef.current[route];
        if (meta?.inFlight) continue;
        if (forceImmediate && meta !== void 0 && ts - meta.lastAt < 1500) continue;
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
      const ws = items.find((item) => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId));
      if (typeof ws?.path === "string" && ws.path.trim() !== "") return ws.path.trim();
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
function sameSelection(a, b) {
  if (a === null || a === void 0 || b === null || b === void 0) return false;
  return a.provider === b.provider && a.model === b.model && (a.reasoningEffort ?? void 0) === (b.reasoningEffort ?? void 0);
}
function loadWorkspaceModelPrefs() {
  const empty = { byWorkspace: {}, byEnv: {} };
  try {
    const raw = globalThis.localStorage?.getItem(WORKSPACE_MODELS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object") return empty;
    const byWorkspace = {};
    const byEnv = {};
    if (parsed.byWorkspace !== null && typeof parsed.byWorkspace === "object") {
      for (const [k, v] of Object.entries(parsed.byWorkspace)) {
        const clean = sanitizeSelection(v);
        if (clean !== null) byWorkspace[k] = clean;
      }
    }
    if (parsed.byEnv !== null && typeof parsed.byEnv === "object") {
      for (const [k, v] of Object.entries(parsed.byEnv)) {
        const clean = sanitizeSelection(v);
        if (clean !== null) byEnv[k] = clean;
      }
    }
    return { byWorkspace, byEnv };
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
    const entries = Object.values(byId).filter((item) => item !== null && typeof item === "object" && typeof item.cwd === "string" && item.cwd.trim() !== "").sort((a, b) => Number(b.updatedAt ?? b.createdAt ?? 0) - Number(a.updatedAt ?? a.createdAt ?? 0));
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
        const result = await originalSelect(selection);
        const clean = sanitizeSelection(selection);
        if (clean !== null && result?.ok !== false && version > (acceptedManualChoice?.version ?? 0)) {
          acceptedManualChoice = { version, selection: clean, remembered: false, projected: false };
        }
        return result;
      } finally {
        manualSelectionsInFlight -= 1;
        scheduleWorkspaceModelSync();
      }
    };
    try {
      Object.defineProperty(directory, "__dshWorkbenchSelectWrapped", { value: true, enumerable: false });
    } catch {
    }
  }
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
          const ws = wsScope.get("workspaces");
          workspacesService = ws;
          notifyMetaWatchers();
          let unsubWs;
          try {
            unsubWs = ws?.list?.subscribe?.(notifyMetaWatchers);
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
            if (workspacesService === ws) workspacesService = void 0;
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
        if (!envFilterEnabled) {
          scope.effect(() => () => {
            unsubVisibilitySync();
            trackedRefs.clear();
          });
          return;
        }
        seedPrefsFromSessionList(sessions);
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
            if (!already) {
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

// plugins/cli-bridge/src/client/i18n/en.js
var EN = {
  steeringWaitingForStep: "Follow-up received. Waiting for the current step to finish.",
  steeringWaitingForSession: "Follow-up received. Waiting for the conversation to resume.",
  sectionTitle: "CLI connections",
  sectionDesc: "Use the AI CLIs already signed in on this machine as models. A connected CLI appears in the composer model picker.",
  capabilitiesHint: "CLI models run their own tools, plugins and MCP servers. Custom CLI and workspace skills (including WSL symlinks) are surfaced in the composer `/` menu; the composer permission mode is forwarded to each CLI's sandbox switches.",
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
  steeringWaitingForStep: "\u63D2\u8BDD\u5DF2\u6536\u5230\uFF0C\u7B49\u5F85\u5F53\u524D\u6B65\u9AA4\u7ED3\u675F\u3002",
  steeringWaitingForSession: "\u63D2\u8BDD\u5DF2\u6536\u5230\uFF0C\u7B49\u5F85\u4F1A\u8BDD\u7EE7\u7EED\u3002",
  sectionTitle: "CLI \u8FDE\u63A5",
  sectionDesc: "\u628A\u672C\u673A\u5DF2\u767B\u5F55\u7684 AI \u547D\u4EE4\u884C\u5DE5\u5177\u5F53\u4F5C\u6A21\u578B\u4F7F\u7528\u3002\u8FDE\u63A5\u540E\uFF0C\u5B83\u7684\u6A21\u578B\u4F1A\u51FA\u73B0\u5728\u8F93\u5165\u6846\u7684\u6A21\u578B\u9009\u62E9\u5668\u91CC\u3002",
  capabilitiesHint: "CLI \u6A21\u578B\u4F7F\u7528\u81EA\u8EAB\u7684\u5DE5\u5177\u3001\u63D2\u4EF6\u4E0E MCP\uFF1B\u5404 CLI \u53CA\u5DE5\u4F5C\u533A\u4E2D\u7684\u81EA\u5B9A\u4E49\u6280\u80FD\uFF08\u542B WSL \u8F6F\u94FE\u63A5\u76EE\u5F55\uFF09\u4E5F\u4F1A\u540C\u6B65\u663E\u793A\u5728\u8F93\u5165\u6846 `/` \u6280\u80FD\u83DC\u5355\u91CC\uFF1B\u8F93\u5165\u6846\u7684\u6743\u9650\u6A21\u5F0F\u4F1A\u8F6C\u6210\u5BF9\u5E94 CLI \u7684\u6C99\u7BB1\u53C2\u6570\u3002",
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
var composer_default = `.clib-steering-status {
  box-sizing: border-box;
  width: calc(100% - 2 * var(--dsh-composer-side-clearance, 16px));
  max-width: var(--dsh-composer-card-max-width, 760px);
  margin: 0 auto;
  padding-inline: var(--dsh-composer-dock-inset, 12px);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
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
        let el = document.getElementById(styleId);
        if (el === null) {
          el = document.createElement("style");
          el.id = styleId;
          document.head.appendChild(el);
        }
        el.textContent = composer_default;
        return () => {
          try {
            el.remove();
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
    return module.exports.default ?? module.exports;
  },
});
