/**
 * dsh-workbench · CLI bridge — Host entry.
 */
import { createAcpSession, createAcpSessionPool } from './acp.js'
import { createActivityStore } from './activity.js'
import { createStateController } from './controller.js'
import { createDetectionService } from './detection.js'
import { registerHttpRoute } from './http.js'
import {
  blocksToText,
  buildDeltaPrompt,
  buildPrompt,
  extractAssistantPlainText,
  extractCliActionLine,
  hashMessages,
  hashText,
  trimTranscriptEntries,
} from './prompt.js'
import { BUILTIN, buildProviders } from './providers.js'
import { createRuntimeContext } from './runtime-context.js'
import { createSessionContinuityStore } from './session-continuity.js'
import { createSkillsService } from './skills.js'
import { createStreamService } from './stream.js'
import { describeAcpToolCall, describeFileChanges, describeShellCommand, describeToolStep } from './tool-summary.js'
import { createWslEnvService } from './wsl-env.js'

export const inject = ['llm']

export function apply(ctx, config) {
  const rt = createRuntimeContext(ctx, config)
  rt.services.activity = createActivityStore()

  const stream = createStreamService(rt)
  const detection = createDetectionService(rt)
  const wslEnv = createWslEnvService(rt)
  const skills = createSkillsService(rt)
  const controller = createStateController(rt)

  rt.services.stream = stream
  rt.services.detection = detection
  rt.services.wslEnv = wslEnv
  rt.services.skills = skills
  rt.services.controller = controller

  registerHttpRoute(rt)

  // Warm the version/model cache once, so the first settings visit is populated
  // and discovery-only routes (Antigravity) advertise their real model list.
  ctx.effect(() => {
    void detection.refreshVersions().catch(() => {})
    if (process.platform === 'win32') {
      void (async () => {
        const distros = await wslEnv.refreshWslDistros()
        const targets = distros.filter((item) => item.running || rt.state.wslConnected?.[item.name] !== undefined)
        await Promise.all(targets.map((item) => wslEnv.probeWslDistro(item.name).catch(() => {})))
        controller.announceModels()
        skills.invalidateSkillCatalog()
      })().catch(() => {})
    }
    return () => {
      rt.sessionStore.clear()
      rt.services.activity.clear()
      rt.probeCache.clear()
      rt.wslProbeCache.clear()
    }
  }, 'dsh-workbench: warmup')
}

export const __internals = {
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
  describeFileChanges,
}
