import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  cleanOutput,
  parseWslUncPath,
  toWslLinuxPath,
  toWslUncPath,
  WSL_CLEAN_PATH_SH,
} from '../../../../shared/wsl.js'
import { acpToolOutput, createAcpSession, createThoughtTailer, mapAcpUsage, messageUsageFor } from './acp.js'
import { CURRENT_WSL_DISTRO } from './constants.js'
import {
  describeAcpToolCall,
  describeFileChanges,
  describeShellCommand,
  describeToolOutput,
  describeToolStep,
  formatToolBlock,
  shortValue,
} from './tool-summary.js'
import { installCommandFor, isDefaultModel, pathDirs, runCli, shSingleQuote, whichSync } from './process.js'
import { buildDeltaPrompt, buildPrompt, estimateMessagesChars, hashText, selectCliMessages } from './prompt.js'
import { headlessInput, nativeSkillCatalog } from './native-input.js'
import { beginHarnessTurn, createToolChannel, harnessTools, toolCallEvents } from './harness.js'
import { codexTurn } from './codex-turn.js'
import { nativeCommand, observeOutput } from './activity.js'
import { quickDetect } from './providers.js'

// agy sends this warning as assistant text and still returns ACP end_turn.
const AGY_NETWORK_WARNING = /(?:^|\r?\n)[ \t]*⚠\uFE0F?[ \t]+(There was a network issue connecting to the server, please try again\.)\s*$/i

export function createStreamService(rt) {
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
    resolveRoute,
  } = rt

  let wslAdapterHandle = null

  async function* stream(provider, options, explicitWslDistro = null) {
    const turn = beginHarnessTurn(rt, options, provider)
    try {
      const route = explicitWslDistro ? wslRouteFor(explicitWslDistro, provider.id) : provider.route
      turn.activity = services.activity?.begin(options.sessionId, route)
      yield* runTurn(provider, options, explicitWslDistro, turn)
    } finally {
      turn.activity?.close()
      turn.close()
    }
  }

  async function* runTurn(provider, options, explicitWslDistro, turn) {
    const hostCwd = sessionCwd(options)
    const uncWorkspace = process.platform === 'win32' ? parseWslUncPath(hostCwd) : null
    let wslDistro = explicitWslDistro

    // Enforce workspace environment isolation on Windows:
    // - Windows workspaces run in Windows; WSL workspaces run inside their WSL distro.
    if (process.platform === 'win32') {
      if (uncWorkspace !== null) {
        const wsDistro = uncWorkspace.distro
        if (wslDistro === null) {
          let cachedDistro = wslProbeCache.get(wsDistro)
          if (cachedDistro === undefined) {
            await services.wslEnv.probeWslDistro(wsDistro).catch(() => {})
            cachedDistro = wslProbeCache.get(wsDistro)
          }
          const matchingWsl = cachedDistro?.providers?.[provider.id]
          if (matchingWsl?.binPath && !matchingWsl.broken && matchingWsl.signedIn !== false) {
            wslDistro = wsDistro
          } else if (strictWorkspaceIsolation) {
            const availableNames = providers
              .filter((p) => {
                const info = cachedDistro?.providers?.[p.id]
                return info?.binPath && !info.broken
              })
              .map((p) => `${p.name} (WSL: ${wsDistro})`)
            const hint = availableNames.length > 0
              ? `该 WSL 发行版已检测到：${availableNames.join('、')}。请在输入框模型选择器中切换到对应 WSL 模型（需先在「设置 → CLI 连接 → WSL · ${wsDistro}」连接）。`
              : `请先在「设置 → CLI 连接 → WSL · ${wsDistro}」安装并连接该发行版内的 CLI，或使用 DeepSeek 官方模型（Shell/终端会自动在 WSL 中执行）。`
            yield {
              type: 'finish',
              reason: {
                kind: 'error',
                failure: {
                  message: `当前工作区位于 WSL「${wsDistro}」（${uncWorkspace.linuxPath}），不会使用 Windows 本机的 ${provider.name} CLI 执行。${hint}`,
                  code: 'WSL_WORKSPACE_ISOLATION',
                },
              },
            }
            return
          }
        } else if (wslDistro.toLowerCase() !== wsDistro.toLowerCase() && strictWorkspaceIsolation) {
          yield {
            type: 'finish',
            reason: {
              kind: 'error',
              failure: {
                message: `当前工作区位于 WSL「${wsDistro}」，但选中的模型属于 WSL「${wslDistro}」。请切换到 WSL「${wsDistro}」的模型以保证在对应发行版内工作。`,
                code: 'WSL_DISTRO_MISMATCH',
              },
            },
          }
          return
        }
      } else if (wslDistro !== null && strictWorkspaceIsolation) {
        yield {
          type: 'finish',
          reason: {
            kind: 'error',
            failure: {
              message: `当前工作区是 Windows 本地目录（${hostCwd}），但选中的模型属于 WSL「${wslDistro}」。Windows 工作区应在 Windows 中工作，请切换到 Windows 本机模型。`,
              code: 'WINDOWS_WORKSPACE_ISOLATION',
            },
          },
        }
        return
      }
    }

    let resolvedBinPath = null
    if (wslDistro !== null) {
      let cachedDistro = wslProbeCache.get(wslDistro)
      if (cachedDistro === undefined) {
        await services.wslEnv.probeWslDistro(wslDistro)
        cachedDistro = wslProbeCache.get(wslDistro)
      }
      resolvedBinPath = cachedDistro?.providers?.[provider.id]?.binPath ?? null
      if (resolvedBinPath === null) {
        yield {
          type: 'finish',
          reason: {
            kind: 'error',
            failure: {
              message: `${provider.vendor} was not found in WSL "${wslDistro}". Install it inside WSL (${provider.installUnix ?? provider.install}).`,
              code: 'CLI_NOT_FOUND',
            },
          },
        }
        return
      }
    } else {
      const binPath = typeof services.detection?.resolveLocalBinary === 'function'
        ? await services.detection.resolveLocalBinary(provider)
        : quickDetect(provider).binPath
      if (binPath === null) {
        yield {
          type: 'finish',
          reason: {
            kind: 'error',
            failure: {
              message: `${provider.vendor} was not found on this machine. Install it (${installCommandFor(provider) ?? provider.install}) or set config.providers.${provider.id}.bin.`,
              code: 'CLI_NOT_FOUND',
            },
          },
        }
        return
      }
      resolvedBinPath = binPath
    }

    const cwd = wslDistro !== null ? toWslLinuxPath(wslDistro, hostCwd) : hostCwd
    const acceptsImages = provider.supportsImages === true
    const { permissionMode } = turn
    const offered = harnessTools(options, turn.plan, harnessToolsEnabled)
    const dshSessionId = typeof options?.sessionId === 'string' && options.sessionId.trim() !== ''
      ? options.sessionId.trim()
      : null
    const allowNative = nativeSessionsEnabled && provider.nativeSession === true && dshSessionId !== null
    // Changing DSH snapshots must not invalidate a native CLI session or count
    // toward the CLI's estimated context when they aren't sent.
    const messages = selectCliMessages(options?.messages, includeSystemPrompt, sessionInstructions)
    const skillCatalog = !includeSystemPrompt && rt.includeSkillCatalog
      ? nativeSkillCatalog(options.messages) : ''
    // Grok reads effort on process startup. A pooled process cannot inherit
    // a changed value. Likewise don't reuse a plan or a revoked tool catalog.
    const systemHash = hashText(JSON.stringify([
      includeSystemPrompt ? options.system : skillCatalog, turn.plan, [...offered.values()],
      provider.id === 'grok' ? options.reasoningEffort : null, turn.codexServer, turn.writableRoots,
    ]))
    const fullContextChars = estimateMessagesChars({ system: options.system, messages }, includeSystemPrompt) + skillCatalog.length
    const vendorKey = sessionStore.vendorKeyOf(provider.id, wslDistro)
    const translatePath = wslDistro !== null ? (file) => toWslLinuxPath(wslDistro, file) : null
    const activeThoughtRoot = provider.thoughtSummaries === true
      ? (wslDistro !== null
        ? (wslProbeCache.get(wslDistro)?.home ? toWslUncPath(wslDistro, `${wslProbeCache.get(wslDistro).home}/.gemini/antigravity-cli/brain`) : null)
        : thoughtRoot)
      : null

    let effectiveModel = resolveCliModelId(provider, options.model, options.reasoningEffort, wslDistro)

    let plan = sessionStore.planTurn({
      dshSessionId,
      provider,
      model: effectiveModel,
      wslDistro,
      cwd,
      permissionMode,
      systemHash,
      messages,
      allowNative,
    })

    let command
    let oneTurnText
    try {
      command = nativeCommand(messages, provider, turn, plan)
      if (command?.model) {
        const models = wslDistro ? wslModelsOf(wslDistro, provider) : modelsOf(provider)
        if (!models.some(m => m.id === command.model) || isDefaultModel(command.model)) throw Error('请选择列表中的模型 ID。')
        effectiveModel = resolveCliModelId(provider, command.model, options.reasoningEffort, wslDistro)
        oneTurnText = command.text
        command = undefined
      }
    } catch (error) {
      yield { type: 'finish', reason: { kind: 'error', failure: { message: error.message, code: 'CLI_COMMAND' } } }
      return
    }
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const attemptPlan = plan
      const isDeltaAttempt = attemptPlan.mode === 'delta'
      const tempDir = join(tmpdir(), 'dsh-cli-bridge', randomBytes(12).toString('hex'))

      /**
       * Blocks take the next free index in arrival order and exactly one is open at
       * a time: every CLI step closes the previous block and starts its own, so the
       * conversation lists the steps one under another instead of growing a single
       * row whose summary keeps being replaced.
       */
      let nextIndex = 0
      /** The block currently receiving deltas, if any. */
      let open = null
      /** Tool call whose own row is the open block, so its result joins that row. */
      let openTool = null
      /**
       * Notes (thought summaries, transport notices) that arrived while a Tool row
       * was still waiting for its result. The CLI writes its transcript and emits
       * ACP updates on independent clocks, so a thought can land mid-tool; holding
       * it keeps the Tool row whole and then lists the thought under it.
       */
      let deferredNotes = []
      let emittedAnyOutput = false
      let text = ''
      let cliUsage
      let failure
      let aborted = false
      let buffer = ''
      let streamConversationId = null
      let capturedNativeSessionId = isDeltaAttempt ? (attemptPlan.resumeEntry?.nativeSessionId ?? null) : null
      let thoughtTailer = null
      let lastThoughtPoll = 0
      let activeAcpSession = null
      let usedTransport = null
      let retryFullAfterFinally = false
      const cliController = {}
      let channel

      function* endBlock() {
        if (open === null) return
        const block = open.type === 'text'
          ? { type: 'text', text: open.text }
          : { type: 'reasoning', text: open.text }
        emittedAnyOutput = true
        yield { type: 'block-end', index: open.index, block }
        open = null
        openTool = null
      }

      function* beginBlock(type) {
        open = { type, index: nextIndex++, text: '' }
        openTool = null
        emittedAnyOutput = true
        yield { type: 'block-start', index: open.index, blockType: type }
      }

      function* appendOpen(chunk) {
        if (chunk === '' || open === null) return
        open.text += chunk
        emittedAnyOutput = true
        yield { type: open.type === 'text' ? 'text-delta' : 'reasoning-delta', index: open.index, text: chunk }
      }

      /** One self-contained process row: its own block, opened and closed at once. */
      function* emitNote(chunk) {
        if (chunk === '') return
        for (const event of endBlock()) yield event
        for (const event of beginBlock('reasoning')) yield event
        for (const event of appendOpen(chunk)) yield event
        for (const event of endBlock()) yield event
      }

      function* flushNotes() {
        if (deferredNotes.length === 0) return
        const notes = deferredNotes
        deferredNotes = []
        for (const note of notes) {
          for (const event of emitNote(note)) yield event
        }
      }

      /** Process text: a row of its own, unless a Tool row is still settling. */
      function* emitProcess(chunk) {
        if (chunk === '') return
        if (openTool !== null) {
          deferredNotes.push(chunk)
          return
        }
        for (const event of emitNote(chunk)) yield event
      }

      /** Close whatever row is open, then list the notes that were waiting for it. */
      function* closeRows() {
        for (const event of endBlock()) yield event
        for (const event of flushNotes()) yield event
      }

      /**
       * A Tool row (one CLI step) stays open from its call until its result arrives,
       * so the starting line and the outcome share one row instead of two.
       */
      function* beginTool(id, chunk) {
        if (chunk === '') return
        for (const event of closeRows()) yield event
        for (const event of beginBlock('reasoning')) yield event
        openTool = id
        for (const event of appendOpen(chunk)) yield event
      }

      function* endTool(id, chunk) {
        if (open !== null && open.type === 'reasoning' && openTool === id) {
          for (const event of appendOpen(chunk)) yield event
          for (const event of closeRows()) yield event
          return
        }
        for (const event of emitProcess(chunk)) yield event
      }

      function* emitText(chunk, trusted = true) {
        text += chunk
        yield* answer(channel ? channel.filter(chunk, trusted) : chunk)
      }

      function* answer(chunk) {
        if (chunk === '') return
        if (open === null || open.type !== 'text') {
          for (const event of closeRows()) yield event
          for (const event of beginBlock('text')) yield event
        }
        for (const event of appendOpen(chunk)) yield event
      }

      /**
       * Consume one NDJSON line from `--output-format stream-json`.
       *
       * The CLI reports its intermediate work as `step_update` events: an
       * `agent_response` step carries answer text, a `tool` step carries the tool
       * it decided to run. Those tool steps become the visible process log,
       * because the CLI does not expose its own reasoning text.
       */
      function* consumeLine(line) {
        const trimmed = line.trim()
        if (trimmed === '') return
        let payload
        try {
          payload = JSON.parse(trimmed)
        } catch {
          // A CLI that mixes human-readable logs into stdout still reaches the user.
          for (const event of emitText(cleanOutput(line), false)) yield event
          return
        }
        observeOutput(turn.activity, payload)
        if (typeof payload?.session_id === 'string' && payload.session_id !== '') {
          capturedNativeSessionId = payload.session_id
        }
        if (payload?.event === 'init') {
          if (typeof payload.conversation_id === 'string' && payload.conversation_id !== '') {
            streamConversationId = payload.conversation_id
            capturedNativeSessionId = payload.conversation_id
          }
          return
        }
        if (payload?.event === 'step_update' && payload.step_update !== null && typeof payload.step_update === 'object') {
          const step = payload.step_update
          if (step.step_type === 'agent_response' && typeof step.text_delta === 'string' && step.text_delta !== '') {
            for (const event of emitText(cleanOutput(step.text_delta))) yield event
            return
          }
          const toolName = step.tool_name ?? step.tool_info?.name
          const stepKey = Number.isFinite(step.step_index) ? `step:${step.step_index}` : 'step'
          if (step.step_type === 'tool' && step.state === 'ACTIVE' && toolName !== undefined) {
            const stepLabel = Number.isFinite(step.step_index) ? `[${step.step_index}] ` : ''
            const lineText = describeToolStep(toolName, step.tool_info?.parameters, stepLabel)
            for (const event of beginTool(stepKey, lineText)) yield event
            return
          }
          if (step.step_type === 'tool' && step.state === 'DONE') {
            const detail = describeToolOutput(step.tool_info?.output)
            const duration = Number.isFinite(step.duration_seconds) ? `✓ ${step.duration_seconds.toFixed(1)}s` : '✓'
            for (const event of endTool(stepKey, detail === '' ? `\n${duration}` : `\n${duration} · ${detail}`)) yield event
            return
          }
          return
        }
        if (payload?.event === 'result' && payload.result !== null && typeof payload.result === 'object') {
          const result = payload.result
          cliUsage = mapUsage(result.usage) ?? cliUsage
          if (typeof result.status === 'string' && result.status !== 'SUCCESS' && failure === undefined) {
            failure = {
              message: `${provider.vendor} reported ${result.status}.${typeof result.error === 'string' && result.error !== '' ? ` ${result.error}` : ''}`,
              code: 'CLI_FAILED',
            }
          }
          return
        }
        // Claude Code `--output-format stream-json --verbose` NDJSON events.
        if (payload?.type === 'stream_event' && payload.event !== null && typeof payload.event === 'object') {
          const delta = payload.event?.delta
          if (delta?.type === 'text_delta' && typeof delta.text === 'string' && delta.text !== '') {
            for (const event of emitText(cleanOutput(delta.text))) yield event
          } else if (delta?.type === 'thinking_delta' && typeof delta.thinking === 'string' && delta.thinking !== '') {
            for (const event of emitProcess(`✻ ${cleanOutput(delta.thinking)}`)) yield event
          }
          return
        }
        if (payload?.type === 'assistant' && Array.isArray(payload.message?.content)) {
          for (const block of payload.message.content) {
            if (block?.type === 'thinking' && typeof block.thinking === 'string' && block.thinking.trim() !== '') {
              for (const event of emitProcess(`✻ ${cleanOutput(block.thinking.trim())}`)) yield event
            } else if (block?.type === 'tool_use') {
              const toolId = typeof block.id === 'string' && block.id !== '' ? block.id : `tool:${nextIndex}`
              const lineText = describeToolStep(block.name, block.input)
              for (const event of beginTool(toolId, lineText)) yield event
            } else if (block?.type === 'text' && typeof block.text === 'string' && block.text !== '') {
              for (const event of emitText(cleanOutput(block.text))) yield event
            }
          }
          if (payload.message?.usage !== undefined) {
            cliUsage = mapUsage(payload.message.usage) ?? cliUsage
          }
          return
        }
        if (payload?.type === 'user' && Array.isArray(payload.message?.content)) {
          for (const block of payload.message.content) {
            if (block?.type === 'tool_result') {
              const toolId = typeof block.tool_use_id === 'string' ? block.tool_use_id : 'tool'
              const rawContent = typeof block.content === 'string'
                ? block.content
                : Array.isArray(block.content)
                  ? block.content.map((c) => (typeof c?.text === 'string' ? c.text : '')).join(' ')
                  : ''
              const detail = describeToolOutput(rawContent)
              const mark = block.is_error ? '✗' : '✓'
              for (const event of endTool(toolId, detail === '' ? `\n${mark}` : `\n${mark} · ${detail}`)) yield event
            }
          }
          return
        }
        if (payload?.type === 'result') {
          if (payload.usage !== undefined) {
            const u = payload.usage
            const mapped = mapUsage({
              input_tokens: Number(u.input_tokens ?? 0) + Number(u.cache_read_input_tokens ?? 0),
              output_tokens: Number(u.output_tokens ?? 0),
              cache_read_tokens: Number(u.cache_read_input_tokens ?? 0),
            })
            if (mapped !== undefined) cliUsage = mapped
          }
          if (payload.is_error === true && failure === undefined) {
            failure = {
              message: typeof payload.result === 'string' && payload.result !== ''
                ? payload.result
                : `${provider.vendor} reported an error.`,
              code: 'CLI_FAILED',
            }
          } else if (text.trim() === '' && typeof payload.result === 'string' && payload.result !== '') {
            for (const event of emitText(cleanOutput(payload.result))) yield event
          }
          return
        }
        // Codex CLI (`codex exec --json`) JSONL events.
        if (payload?.type === 'bridge.notice') {
          yield* emitProcess('⋯ ' + payload.text)
          return
        }
        if (payload?.type === 'thread.started') {
          if (typeof payload.thread_id === 'string' && payload.thread_id !== '') {
            capturedNativeSessionId = payload.thread_id
          }
          return
        }
        if (payload?.type === 'turn.started') {
          return
        }
        if (payload?.type === 'item.started' && payload.item !== null && typeof payload.item === 'object') {
          const item = payload.item
          const itemId = typeof item.id === 'string' && item.id !== '' ? item.id : `item:${nextIndex}`
          if (item.type === 'command_execution') {
            const { summary, detail } = describeShellCommand(item.command)
            for (const event of beginTool(itemId, formatToolBlock(summary, detail))) yield event
          } else if (item.type === 'mcp_tool_call') {
            const toolName = item.server ? `${item.server}/${item.tool ?? 'tool'}` : (item.tool ?? 'mcp')
            for (const event of beginTool(itemId, describeToolStep(toolName, item.arguments))) yield event
          } else if (item.type === 'file_change') {
            const changes = describeFileChanges(item.changes)
            for (const event of beginTool(itemId, formatToolBlock(changes ? `修改文件 · ${changes}` : '修改文件'))) yield event
          } else if (item.type === 'web_search') {
            const q = shortValue(item.query, 80)
            for (const event of beginTool(itemId, formatToolBlock(q ? `联网搜索 "${q}"` : '联网搜索'))) yield event
          }
          return
        }
        if (payload?.type === 'item.updated') {
          return
        }
        if (payload?.type === 'item.completed' && payload.item !== null && typeof payload.item === 'object') {
          const item = payload.item
          const itemId = typeof item.id === 'string' && item.id !== '' ? item.id : `item:${nextIndex}`
          if (item.type === 'agent_message' && typeof item.text === 'string' && item.text !== '') {
            const chunk = cleanOutput(item.text)
            const prefix = text !== '' && !text.endsWith('\n') && !chunk.startsWith('\n') ? '\n\n' : ''
            for (const event of emitText(prefix + chunk)) yield event
            return
          }
          if (item.type === 'reasoning' && typeof item.text === 'string' && item.text.trim() !== '') {
            for (const event of emitProcess(`✻ ${cleanOutput(item.text.trim())}`)) yield event
            return
          }
          if (item.type === 'command_execution') {
            const failed = Number.isFinite(item.exit_code) && item.exit_code !== 0
            const mark = failed ? `✗ (exit ${item.exit_code})` : '✓'
            const detail = describeToolOutput(item.aggregated_output)
            for (const event of endTool(itemId, detail === '' ? `\n${mark}` : `\n${mark} · ${detail}`)) yield event
            return
          }
          if (item.type === 'mcp_tool_call') {
            const failed = item.status === 'failed' || (item.error !== undefined && item.error !== null)
            const mark = failed ? '✗' : '✓'
            const rawOut = typeof item.error?.message === 'string'
              ? item.error.message
              : (typeof item.result === 'string' ? item.result : (item.result ? JSON.stringify(item.result) : ''))
            const detail = describeToolOutput(rawOut)
            for (const event of endTool(itemId, detail === '' ? `\n${mark}` : `\n${mark} · ${detail}`)) yield event
            return
          }
          if (item.type === 'file_change') {
            const changes = describeFileChanges(item.changes)
            const detail = describeToolOutput(changes)
            for (const event of endTool(itemId, detail === '' ? '\n✓' : `\n✓ · ${detail}`)) yield event
            return
          }
          if (item.type === 'web_search') {
            for (const event of endTool(itemId, '\n✓')) yield event
            return
          }
          // `item.type === 'error'` inside `item.completed` carries non-fatal config warnings
          // (e.g. unrecognized config.toml keys); do not fail a healthy turn on them.
          return
        }
        if (payload?.type === 'turn.completed') {
          if (payload.usage !== undefined) {
            cliUsage = mapUsage(payload.usage) ?? cliUsage
          }
          cliController.finishSoon?.(1500)
          return
        }
        if (payload?.type === 'turn.failed') {
          if (failure === undefined) {
            const msg = typeof payload.error?.message === 'string' && payload.error.message !== ''
              ? payload.error.message
              : `${provider.vendor} turn failed.`
            failure = { message: msg, code: 'CLI_FAILED' }
          }
          cliController.finishSoon?.(1000)
          return
        }
        // Grok Build `--output-format streaming-json` NDJSON events.
        if (payload?.type === 'text' || payload?.type === 'text_delta' || payload?.type === 'content') {
          const chunk = typeof payload.text === 'string'
            ? payload.text
            : (typeof payload.delta === 'string' ? payload.delta : (typeof payload.content === 'string' ? payload.content : ''))
          if (chunk !== '') {
            for (const event of emitText(cleanOutput(chunk))) yield event
          }
          return
        }
        if (payload?.type === 'thought' || payload?.type === 'thinking' || payload?.type === 'reasoning') {
          const thought = typeof payload.text === 'string'
            ? payload.text
            : (typeof payload.thought === 'string' ? payload.thought : (typeof payload.thinking === 'string' ? payload.thinking : ''))
          if (thought.trim() !== '') {
            for (const event of emitProcess(`✻ ${cleanOutput(thought.trim())}`)) yield event
          }
          return
        }
        if (payload?.type === 'tool_call' || payload?.type === 'tool_use') {
          const toolId = String(payload.id ?? payload.toolCallId ?? payload.tool_call_id ?? `tool:${nextIndex}`)
          const toolName = payload.name ?? payload.tool ?? payload.function?.name ?? 'tool'
          const toolParams = payload.args ?? payload.input ?? payload.parameters ?? payload.function?.arguments
          const lineText = describeAcpToolCall({
            title: payload.title,
            kind: payload.kind,
            locations: payload.locations,
            name: toolName,
            args: toolParams,
          })
          for (const event of beginTool(toolId, lineText)) yield event
          return
        }
        if (payload?.type === 'tool_call_update' || payload?.type === 'tool_result') {
          const toolId = String(payload.id ?? payload.toolCallId ?? payload.tool_call_id ?? 'tool')
          const status = payload.status
          if (status === undefined || status === 'completed' || status === 'failed' || payload.type === 'tool_result') {
            const failed = status === 'failed' || payload.is_error === true || Boolean(payload.error)
            const mark = failed ? '✗' : '✓'
            const rawOut = typeof payload.output === 'string'
              ? payload.output
              : (typeof payload.content === 'string'
                ? payload.content
                : (typeof payload.error === 'string' ? payload.error : acpToolOutput(payload.rawOutput)))
            const detail = describeToolOutput(rawOut)
            for (const event of endTool(toolId, detail === '' ? `\n${mark}` : `\n${mark} · ${detail}`)) yield event
          }
          return
        }
        if (payload?.type === 'usage' || payload?.type === 'end' || payload?.type === 'done' || payload?.type === 'step_finish') {
          const rawUsage = payload.usage ?? (payload.type === 'usage' ? payload : undefined)
          if (rawUsage !== undefined) cliUsage = mapUsage(rawUsage) ?? cliUsage
          if (typeof payload.text === 'string' && payload.text !== '' && text.trim() === '') {
            for (const event of emitText(cleanOutput(payload.text))) yield event
          }
          return
        }
        if (payload?.type === 'error' && failure === undefined) {
          const msg = typeof payload.message === 'string'
            ? payload.message
            : (typeof payload.error === 'string' ? payload.error : (typeof payload.error?.message === 'string' ? payload.error.message : ''))
          if (msg !== '') failure = { message: msg, code: 'CLI_FAILED' }
          return
        }
      }

      let retainedAcpSession = false
      try {
        const native = { provider: provider.id, images: [], files: [] }
        let prompt
        try {
          mkdirSync(tempDir, { recursive: true, mode: 0o700 })
          const config = {
            cwd, includeSystemPrompt, sessionInstructions, skillCatalog, maxPromptChars, native,
            attachments: attachmentsService(), images: acceptsImages,
            tempDir, translatePath, permissionMode, preserveToolLedger, handoff: attemptPlan.handoff,
          }
          if (harnessToolsEnabled) {
            channel = createToolChannel(offered, turn.plan, config)
            config.toolInstructions = channel.instructions
          }
          // Only replace the outgoing request. Continuity hashes use the original DSH message.
          const input = isDeltaAttempt ? attemptPlan.deltaMessages : options.messages
          const outgoing = oneTurnText ? [...input.slice(0, -1), { ...input.at(-1), content: oneTurnText }] : input
          prompt = isDeltaAttempt
            ? await buildDeltaPrompt(outgoing, config)
            : await buildPrompt({ ...options, messages: outgoing }, config)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          yield { type: 'finish', reason: { kind: 'error', failure: { message: `Could not build the prompt: ${message}`, code: 'PROMPT_FAILED' } } }
          return
        }

        const resumeCliOnly = isDeltaAttempt && attemptPlan.resumeEntry?.transport === 'cli'
        const useAcp = !turn.signal.aborted && provider.acp === true && !resumeCliOnly

        // A silent step is not a frozen one: the open row keeps shimmering and the
        // Harness shows the Turn's elapsed time, so no heartbeat row is added.
        let acpSubmitted = false
        let acpProduced = false
        if (useAcp) {
          const acpArgv = typeof provider.acpArgs === 'function'
            ? [...provider.extraArgs, ...provider.acpArgs({ permissionMode, model: effectiveModel, effort: options.reasoningEffort })]
            : [...provider.extraArgs, 'acp']
          const reusedAcp = isDeltaAttempt && attemptPlan.resumeEntry?.transport === 'acp' && attemptPlan.resumeEntry.acpSession?.isAlive()
            ? attemptPlan.resumeEntry.acpSession
            : null
          activeAcpSession = reusedAcp ?? createAcpSession({
            binPath: resolvedBinPath,
            acpArgv,
            acpAuth: provider.acpAuth === true,
            wslDistro,
            cwd,
            env: spawnEnv(provider),
            thoughtRoot: activeThoughtRoot ?? undefined,
            onClosed: (closedSession) => acpPool.release(closedSession),
          })
          if (reusedAcp === null && allowNative) {
            acpPool.register(activeAcpSession)
          }
          usedTransport = 'acp'

          // ACP first (both Windows local and WSL): token-level text, live tool calls,
          // model/mode switching, permission answers and cached-read usage all come from one session.
          // If the CLI finishes an ACP turn cleanly after executing tool/thinking steps without
          // emitting a final text reply (e.g. an internal step-cap pause), automatically nudge the
          // still-alive session so the turn completes seamlessly instead of discarding progress.
          const MAX_EMPTY_REPLY_CONTINUES = 2
          const CONTINUE_PROMPT = 'Continue and complete any remaining work, then provide your final reply to the user.'
          let acpPrompt = command?.acp ?? prompt
          let emptyReplyContinues = 0
          while (true) {
            for await (const event of activeAcpSession.runTurn({
              prompt: acpPrompt,
              native: emptyReplyContinues === 0 ? native : undefined,
              model: effectiveModel,
              timeoutMs,
              signal: turn.signal,
              permissionMode,
              approve: turn.approve,
              activity: turn.activity,
              ask: turn.web ? turn.activity?.ask : undefined,
              nativeCommand: command?.acp,
              onSubmitted: () => { acpSubmitted = true },
              keepAlive: true,
            })) {
              if (event.kind === 'acp-session') {
                if (typeof event.sessionId === 'string' && event.sessionId !== '') {
                  capturedNativeSessionId = event.sessionId
                }
                continue
              }
              if (event.kind === 'acp-text') {
                acpProduced = true
                for (const chunk of emitText(cleanOutput(event.text))) yield chunk
                continue
              }
              if (event.kind === 'acp-tool-start') {
                acpProduced = true
                for (const chunk of beginTool(event.id, event.text)) yield chunk
                continue
              }
              if (event.kind === 'acp-tool-end') {
                acpProduced = true
                for (const chunk of endTool(event.id, event.text)) yield chunk
                continue
              }
              if (event.kind === 'acp-note') {
                acpProduced = true
                for (const chunk of emitProcess(event.text)) yield chunk
                continue
              }
              if (event.kind === 'acp-usage') {
                cliUsage = event.usage ?? cliUsage
                continue
              }
              if (event.kind === 'idle') continue
              if (event.kind === 'abort') {
                aborted = true
                continue
              }
              if (event.kind === 'timeout') {
                failure = {
                  message: `${provider.vendor} did not finish within ${Math.round(timeoutMs / 1000)}s and was stopped. It may already have changed files in the workspace; raise config.timeoutMs to give it longer.`,
                  code: 'CLI_TIMEOUT',
                }
                continue
              }
              if (event.kind === 'error') {
                const message = event.error instanceof Error ? event.error.message : String(event.error)
                failure = { message: `Could not start ${provider.vendor}: ${message}`, code: 'CLI_START_FAILED' }
                continue
              }
              if (event.kind === 'exit') {
                if (typeof event.sessionId === 'string' && event.sessionId !== '') {
                  capturedNativeSessionId = event.sessionId
                }
                if (event.failure !== undefined) {
                  failure = event.failure
                } else if (!aborted && event.code !== 0) {
                  const stderrText = cleanOutput(event.stderr ?? '').trim()
                  failure = {
                    message: `${provider.vendor} ACP session exited with ${event.signalName ?? `code ${event.code}`}.${stderrText === '' ? '' : `\n${stderrText.slice(-1500)}`}`,
                    code: 'CLI_FAILED',
                  }
                }
                continue
              }
            }

            if (failure === undefined && provider.id === 'antigravity') {
              const networkWarning = AGY_NETWORK_WARNING.exec(text)
              if (networkWarning !== null) {
                failure = { message: networkWarning[1], code: 'CLI_NETWORK_ERROR' }
              }
            }

            if (
              !aborted
              && failure === undefined
              && acpProduced
              && !command
              && text.trim() === ''
              && activeAcpSession.isAlive()
              && emptyReplyContinues < MAX_EMPTY_REPLY_CONTINUES
            ) {
              emptyReplyContinues += 1
              for (const chunk of emitProcess(`⋯ ${provider.vendor} paused before replying, continuing (${emptyReplyContinues}/${MAX_EMPTY_REPLY_CONTINUES})...`)) yield chunk
              acpPrompt = CONTINUE_PROMPT
              continue
            }
            break
          }
          if (!allowNative && activeAcpSession !== null) {
            acpPool.release(activeAcpSession)
            activeAcpSession = null
          }

          // Reused ACP session died or rejected model switch before emitting anything:
          // invalidate it and retry cleanly once with a fresh ACP session + full handoff.
          if (!command && isDeltaAttempt && !acpSubmitted && !emittedAnyOutput && !aborted && (failure !== undefined || text.trim() === '')) {
            acpPool.release(activeAcpSession)
            activeAcpSession = null
            retryFullAfterFinally = true
          } else {
            // Nothing came out on a fresh ACP start and ACP itself refused: retry once on
            // the headless fallback transport, which older CLIs without ACP still support.
            const acpRefused = !isDeltaAttempt && !acpSubmitted
              && !acpProduced
              && failure !== undefined
              && (failure.code === 'ACP_FAILED' || failure.code === 'CLI_START_FAILED')
              && !aborted
              && failure.code !== 'CLI_TIMEOUT'
            if (acpRefused) {
              acpPool.release(activeAcpSession)
              activeAcpSession = null
              failure = undefined
              usedTransport = null
              for (const chunk of emitProcess(`⋯ ACP unavailable, falling back to headless mode`)) yield chunk
            }
          }
        }

        // Once a prompt reached ACP, even a silent exit may have changed files.
        const useLegacy = !turn.signal.aborted && !aborted && !retryFullAfterFinally &&
          (!useAcp || (!command && !acpSubmitted && !acpProduced && failure === undefined))

        if (useLegacy) {
          usedTransport = 'cli'
          const printTimeout = provider.printTimeout === true && timeoutMs > 2000
            ? `${Math.max(1, Math.round((timeoutMs - 2000) / 1000))}s`
            : undefined
          const serviceTier = resolveServiceTier(provider, options.model, wslDistro)
          const resumeSessionId = resumeCliOnly ? attemptPlan.resumeEntry?.nativeSessionId : undefined
          const persistSession = allowNative && resumeSessionId === undefined
          let input
          try {
            input = headlessInput(provider, command?.claude ?? prompt, native, tempDir, translatePath)
          } catch (error) {
            yield { type: 'finish', reason: { kind: 'error', failure: { message: String(error), code: 'PROMPT_FAILED' } } }
            return
          }
          const protocol = turn.codexServer ? codexTurn({
            activity: turn.activity, ask: turn.web ? turn.activity?.ask : undefined, permissionMode, command,
            cwd, model: effectiveModel, prompt, effort: options.reasoningEffort, serviceTier,
            imageFiles: native.images.map((image) => image.path), resumeSessionId, persistSession,
            approve: turn.approve, writableRoots: turn.writableRoots.map(path => translatePath ? translatePath(path) : path),
          }) : undefined
          const argv = protocol ? [...provider.extraArgs, 'app-server', '--listen', 'stdio://'] : [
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
              persistSession,
            }),
          ]
          // A prompt on stdin keeps argv short no matter how long the transcript is.
          const stdinText = protocol?.initial ?? input.stdinText
          const cliExecTarget = wslDistro !== null
            ? {
              binPath: 'wsl.exe',
              argv: [
                '-d',
                wslDistro,
                ...(cwd && cwd !== '~' ? ['--cd', cwd] : []),
                '--',
                resolvedBinPath,
                ...argv,
              ],
              cwd: process.cwd(),
              env: { ...spawnEnv(provider), WSL_UTF8: '1' },
            }
            : {
              binPath: resolvedBinPath,
              argv,
              cwd,
              env: spawnEnv(provider),
            }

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
            ask: turn.web ? turn.activity?.ask : undefined,
            approve: input.streamInput && turn.approvalStdio ? turn.approve : undefined,
          })) {
            if (event.kind === 'data') {
              if (provider.streamJson === true) {
                buffer += event.text
                const lines = buffer.split('\n')
                buffer = lines.pop() ?? ''
                for (const line of lines) {
                  for (const chunk of consumeLine(line)) yield chunk
                }
              } else {
                const clean = cleanOutput(event.text)
                for (const chunk of emitText(clean, false)) yield chunk
              }
              // Same thought summaries as ACP: they only exist on disk.
              if (thoughtTailer === null && streamConversationId !== null && typeof activeThoughtRoot === 'string') {
                thoughtTailer = createThoughtTailer(streamConversationId, activeThoughtRoot)
              }
              if (thoughtTailer !== null && Date.now() - lastThoughtPoll >= 1000) {
                lastThoughtPoll = Date.now()
                const thoughts = thoughtTailer.read()
                if (thoughts === null) {
                  thoughtTailer = null
                } else {
                  for (const thought of thoughts) {
                    for (const chunk of emitProcess(`✻ ${thought}`)) yield chunk
                  }
                }
              }
              continue
            }
            if (event.kind === 'idle') continue
            if (event.kind === 'abort') {
              aborted = true
              continue
            }
            if (event.kind === 'timeout') {
              failure = {
                message: `${provider.vendor} did not finish within ${Math.round(timeoutMs / 1000)}s and was stopped. It may already have changed files in the workspace; raise config.timeoutMs to give it longer.`,
                code: 'CLI_TIMEOUT',
              }
              continue
            }
            if (event.kind === 'error') {
              const message = event.error instanceof Error ? event.error.message : String(event.error)
              failure = { message: `Could not start ${provider.vendor}: ${message}`, code: 'CLI_START_FAILED' }
              continue
            }
            if (event.kind === 'exit' && !aborted && protocol && !protocol.done && event.code === 0) {
              failure = { message: 'Codex app-server closed before the turn completed.', code: 'CLI_FAILED' }
            }
            if (event.kind === 'exit' && !aborted && event.code !== 0) {
              const stderr = cleanOutput(event.stderr ?? '').trim()
              failure = {
                message: `${provider.vendor} exited with ${event.signalName ?? `code ${event.code}`}.${stderr === '' ? '' : `\n${stderr.slice(-1500)}`}`,
                code: 'CLI_FAILED',
              }
            }
          }

          if (buffer.trim() !== '' && provider.streamJson === true) {
            for (const chunk of consumeLine(buffer)) yield chunk
            buffer = ''
          }

          // Resumed CLI session failed before producing any visible output (e.g. session
          // expired or removed on disk): invalidate and retry once with full handoff.
          if (!command && isDeltaAttempt && !turn.asked && !protocol?.submitted && !emittedAnyOutput && !aborted && (failure !== undefined || text.trim() === '')) {
            retryFullAfterFinally = true
          }
        }

        if (turn.signal.aborted) aborted = true
        if (turn.steered) {
          sessionStore.invalidateVendor(dshSessionId, vendorKey)
          yield* closeRows()
          yield* emitNote('⋯ 已收到插话，当前 CLI 步骤已中断。已完成的操作可能仍然生效。')
          yield { type: 'finish', reason: { kind: 'stop' } }
          return
        }

        if (!aborted && retryFullAfterFinally && attempt === 0) {
          sessionStore.invalidateVendor(dshSessionId, vendorKey)
          plan = sessionStore.planTurn({
            dshSessionId,
            provider,
            model: effectiveModel,
            wslDistro,
            cwd,
            permissionMode,
            systemHash,
            messages,
            allowNative: false,
          })
          continue
        }

        if (command?.acp && acpSubmitted && !failure && !aborted && !text.trim()) yield* emitText('CLI 命令已完成。', false)
        const call = !command && !aborted && !failure && !turn.signal.aborted ? channel?.call() : undefined
        if (!call && channel?.pending && !failure && !aborted) yield* answer(channel.pending)
        yield* closeRows()
        if (call) yield* toolCallEvents(call, nextIndex++)

        if (!aborted) {
          // The CLI's counters are summed over its own internal steps, so they are
          // mapped onto the conversation context size; a CLI that prints no
          // counters at all gets the character estimate.
          const estimatedPromptChars = Math.max(prompt.length, Math.min(fullContextChars, maxPromptChars))
          const estimatedPromptTokens = Math.max(1, Math.ceil(estimatedPromptChars / 4))
          const usage = cliUsage !== undefined
            ? messageUsageFor(cliUsage, estimatedPromptTokens)
            : (estimateUsage
              ? {
                inputTokens: estimatedPromptTokens,
                outputTokens: Math.ceil(text.length / 4),
                totalTokens: estimatedPromptTokens + Math.ceil(text.length / 4),
              }
              : undefined)
          if (usage !== undefined) yield { type: 'usage', usage }
        }

        if (aborted) {
          if (activeAcpSession !== null) acpPool.release(activeAcpSession)
          if (isDeltaAttempt) sessionStore.invalidateVendor(dshSessionId, vendorKey)
          yield { type: 'finish', reason: { kind: 'aborted', failure: { message: 'Request aborted.', code: 'ABORTED' } } }
          return
        }
        if (failure !== undefined) {
          if (activeAcpSession !== null) acpPool.release(activeAcpSession)
          if (isDeltaAttempt) sessionStore.invalidateVendor(dshSessionId, vendorKey)
          yield { type: 'finish', reason: { kind: 'error', failure } }
          return
        }
        if (text.trim() === '') {
          if (activeAcpSession !== null) acpPool.release(activeAcpSession)
          if (isDeltaAttempt) sessionStore.invalidateVendor(dshSessionId, vendorKey)
          yield {
            type: 'finish',
            reason: {
              kind: 'error',
              failure: emittedAnyOutput
                ? {
                  message: `${provider.vendor} finished the turn without a final text reply.`,
                  code: 'CLI_EMPTY_REPLY',
                }
                : {
                  message: `${provider.vendor} returned no output. Check that the CLI is signed in (${provider.loginHint}).`,
                  code: 'CLI_NO_OUTPUT',
                },
            },
          }
          return
        }

        if (call) {
          // Rebuild from the committed DSH tool call + result. Never resume
          // the vendor's private copy of the wire response or the old nonce.
          sessionStore.invalidateVendor(dshSessionId, vendorKey)
          yield { type: 'finish', reason: { kind: 'tool-calls' } }
          return
        }
        if (dshSessionId !== null) {
          if (allowNative) {
            const route = explicitWslDistro ? wslRouteFor(explicitWslDistro, provider.id) : provider.route
            turn.activity?.update({ nativeId: capturedNativeSessionId })
            rt.terminalBindings.save(dshSessionId, route, hostCwd, text, capturedNativeSessionId)
          }
          const keepAcp = allowNative && usedTransport === 'acp' && !(oneTurnText && isDefaultModel(options.model))
            ? activeAcpSession : null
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
            acpSession: keepAcp,
          })
          retainedAcpSession = keepAcp !== null
        } else if (activeAcpSession !== null) {
          acpPool.release(activeAcpSession)
          activeAcpSession = null
        }

        if (services.detection.providerSupportsQuota(provider)) {
          const completedRoute = wslDistro !== null ? wslRouteFor(wslDistro, provider.id) : provider.route
          void services.detection.refreshProviderQuota(completedRoute, wslDistro, { force: true }).catch(() => {})
        }

        yield { type: 'finish', reason: { kind: 'stop' } }
        return
      } finally {
        if (activeAcpSession !== null && !retainedAcpSession) {
          acpPool.release(activeAcpSession)
        }
        removeTempDir(tempDir)
      }
    }
  }

  /**
   * Plain-object adapter. Every method the runtime may call is implemented
   * here; nothing is inherited from the abstract base class.
   */
  const adapter = {
    providerInfo(route) {
      const target = resolveRoute(route)
      if (target === null) return { id: route, name: route }
      if (target.distro !== null) {
        return { id: route, name: `${target.provider.name} (WSL: ${target.distro})` }
      }
      const suffix = CURRENT_WSL_DISTRO !== null ? `WSL: ${CURRENT_WSL_DISTRO}` : 'CLI'
      return { id: route, name: `${target.provider.name} (${suffix})` }
    },
    providerRetryPolicy() {
      return undefined
    },
    imageRequestPricing() {
      return undefined
    },
    imageRequestTarget(_route, _model, image) {
      return { width: image.width, height: image.height, maxBytes: 4 * 1024 * 1024 }
    },
    async listModels(route) {
      const target = resolveRoute(route)
      if (target === null) return []
      return target.distro !== null
        ? wslModelsOf(target.distro, target.provider)
        : modelsOf(target.provider)
    },
    async resolveModel(route, modelId) {
      const target = resolveRoute(route)
      if (target === null) throw new Error(`CLI Bridge does not serve the provider route "${route}".`)
      return target.distro !== null
        ? wslModelInfo(target.distro, target.provider, modelId)
        : modelInfo(target.provider, modelId)
    },
    async prepareCall(route, modelId) {
      const target = resolveRoute(route)
      if (target === null) throw new Error(`CLI Bridge does not serve the provider route "${route}".`)
      const model = target.distro !== null
        ? wslModelInfo(target.distro, target.provider, modelId)
        : modelInfo(target.provider, modelId)
      return { model, stream: (options) => stream(target.provider, options, target.distro) }
    },
    stream(options) {
      const target = resolveRoute(options.provider)
      if (target === null) {
        return (async function* unknownRoute() {
          yield {
            type: 'finish',
            reason: {
              kind: 'error',
              failure: { message: `Unknown provider route "${options.provider}".`, code: 'NO_ADAPTER' },
            },
          }
        })()
      }
      return stream(target.provider, options, target.distro)
    },
  }

  /**
   * Publish the current WSL route set.
   *
   * `replace()` swaps routes in one synchronous section, so no observer ever
   * sees a provider list without the WSL routes. Disposing and re-registering,
   * as this used to do, left that window open (and a failed re-register stayed
   * swallowed) — exactly long enough for a model picker to reject a click.
   */
  function registerWslRoutes() {
    if (process.platform !== 'win32') return
    wslRouteMap.clear()
    const distroNames = new Set([
      ...rt.getCachedWslDistros().map((d) => d.name),
      ...Object.keys(state.wslConnected ?? {}),
    ])
    const routes = []
    for (const distro of distroNames) {
      for (const provider of providers) {
        const route = wslRouteFor(distro, provider.id)
        if (wslRouteMap.has(route)) continue
        wslRouteMap.set(route, { distro, provider })
        routes.push(route)
      }
    }
    if (wslAdapterHandle === null) {
      if (routes.length === 0) return
      try {
        wslAdapterHandle = ctx.llm.registerAdapter(routes, adapter)
      } catch {
        wslAdapterHandle = null
      }
      return
    }
    try {
      wslAdapterHandle.replace(routes)
    } catch {
      // A disposed registration must not wedge every later update: start over.
      try { wslAdapterHandle() } catch { /* already released */ }
      wslAdapterHandle = null
      if (routes.length > 0) {
        try {
          wslAdapterHandle = ctx.llm.registerAdapter(routes, adapter)
        } catch {
          wslAdapterHandle = null
        }
      }
    }
  }

  ctx.effect(() => {
    const disposeLocal = ctx.llm.registerAdapter(providers.map((provider) => provider.route), adapter)
    registerWslRoutes()
    return () => {
      if (wslAdapterHandle !== null) {
        try { wslAdapterHandle() } catch { /* ignore */ }
        wslAdapterHandle = null
      }
      try { disposeLocal() } catch { /* ignore */ }
    }
  }, 'dsh-workbench: adapter')

  return {
    stream,
    adapter,
    registerWslRoutes,
  }
}
