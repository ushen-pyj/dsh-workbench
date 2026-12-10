import { homedir } from 'node:os'
import { join } from 'node:path'
import { detectCurrentWslDistro } from '../../../../shared/wsl.js'

export const CURRENT_WSL_DISTRO = detectCurrentWslDistro()

/** Every route this plugin owns is prefixed with the repository name, so it cannot collide with an adapter's own routes. */
export const ROUTE_PREFIX = 'dsh-workbench-'

/** Durable state (which CLIs the user connected) survives a plugin reload and a restart. */
export const STATE_FILE = join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'dsh-workbench', 'cli-bridge.json')

/** Persisted last-discovered model lists (local & WSL) so startup serves models immediately before background refresh completes. */
export const MODELS_CACHE_FILE = join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'dsh-workbench', 'cli-bridge-models-cache.json')

/** HTTP surface used by the Client half. An exact route wins over `/api` and the SPA fallback. */
export const ROUTE_PATH = '/plugin/dsh-workbench/cli-bridge'

/**
 * A vendor CLI is a full agent: a real coding request can run for an arbitrary
 * duration and dozens of steps, and the user can stop it at any time from DSH
 * (which aborts via `AbortSignal` and kills the subprocess). `0` disables any
 * per-turn hard timeout by default; users can still set a positive `config.timeoutMs`.
 */
export const DEFAULT_TIMEOUT_MS = 0
export const INSTALL_TIMEOUT_MS = 5 * 60_000
export const DEFAULT_CONTEXT_WINDOW = 200_000
export const DEFAULT_MAX_TOKENS = 32_000
export const DEFAULT_MAX_PROMPT_CHARS = 120_000
export const DEFAULT_ACP_IDLE_TTL_MS = 10 * 60_000
export const DEFAULT_MAX_ACP_POOL_SIZE = 8
export const MAX_TRACKED_SESSIONS = 64

/** The three sandbox modes a DSH permission preset can select. */
export const SANDBOX_MODES = new Set(['read-only', 'workspace-write', 'danger-full-access'])

/** Claude Code's `--permission-mode` for one DSH sandbox mode. */
export const CLAUDE_PERMISSION_MODE = {
  'read-only': 'plan',
  'workspace-write': 'acceptEdits',
  'danger-full-access': 'bypassPermissions',
}

export function effectiveSandboxMode(mode) {
  return SANDBOX_MODES.has(mode) ? mode : 'danger-full-access'
}
