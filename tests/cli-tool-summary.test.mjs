import assert from 'node:assert/strict'
import test from 'node:test'
import { extractCliActionLine } from '../plugins/cli-bridge/src/host/prompt.js'
import {
  describeAcpToolCall,
  describeFileChanges,
  describeShellCommand,
  describeToolStep,
  formatToolBlock,
  shortPath,
  unwrapShellWrapper,
} from '../plugins/cli-bridge/src/host/tool-summary.js'

test('unwrapShellWrapper strips bash, sh, powershell, and cmd wrappers', () => {
  assert.equal(unwrapShellWrapper('/bin/bash -lc "pwd; ls -la docs"'), 'pwd; ls -la docs')
  assert.equal(unwrapShellWrapper("bash -c 'cat README.md'"), 'cat README.md')
  assert.equal(
    unwrapShellWrapper(`powershell.exe -NoProfile -NonInteractive -Command 'Get-ChildItem -LiteralPath "D:/repo/docs"'`),
    'Get-ChildItem -LiteralPath "D:/repo/docs"',
  )
  assert.equal(unwrapShellWrapper('cmd /c "dir src"'), 'dir src')
})

test('describeShellCommand turns Codex bash/python/rg/ls/svn commands into readable summaries', () => {
  const rgFiles = describeShellCommand(
    `/bin/bash -lc "pwd; rg --files --hidden -g 'AGENTS.md' -g '*巨兽*' -g '*Beast*' -g '\\"!/.svn/'"`,
  )
  assert.equal(rgFiles.summary, '查找文件 AGENTS.md、*巨兽*、*Beast*')
  assert.match(rgFiles.detail, /rg --files/)

  const pyRead = describeShellCommand(
    `/bin/bash -lc "python3 - <<'PY'\nfrom pathlib import Path\np=Path('GameLogic/AGENTS.md')\nprint(p.read_text())\nPY"`,
  )
  assert.equal(pyRead.summary, '读取 GameLogic/AGENTS.md')

  const pyWalk = describeShellCommand(
    `/bin/bash -lc "python3 - <<'PY'\nimport os\nfor root in ['GameLogic','docs/AI 策划案/策划案']:\n  for d,ds,fs in os.walk(root): pass\nPY"`,
  )
  assert.equal(pyWalk.summary, '浏览目录 AI 策划案/策划案')

  const pyMultiRead = describeShellCommand(
    `/bin/bash -lc "python3 - <<'PY'\nfrom pathlib import Path\nfor name in ['BeastTrialFight.lua','BeastTeam.lua','BeastTrialDef.lua']:\n  print(Path(name).read_text())\nPY"`,
  )
  assert.equal(pyMultiRead.summary, '读取 BeastTrialFight.lua、BeastTeam.lua、BeastTrialDef.lua')

  const pySearchKeys = describeShellCommand(
    `/bin/bash -lc "python3 - <<'PY'\nkeys=['MONSTER_TRIAL_TEAMMAX','MONSTER_TRIAL_PET','FORMATION_POS']\nprint(keys)\nPY"`,
  )
  assert.equal(pySearchKeys.summary, '搜索 "MONSTER_TRIAL_TEAMMAX" / "MONSTER_TRIAL_PET" / "FORMATION_POS"')

  const lsMulti = describeShellCommand(`/bin/bash -lc 'ls -la; ls -la docs; command -v svn; command -v powershell.exe'`)
  assert.equal(lsMulti.summary, '列出 docs')

  const compound = describeShellCommand(
    `/bin/bash -lc "ls -la Design; svn info --show-item repos-relative-url Design; python3 - <<'PY'\nfrom pathlib import Path\nprint(Path('GameLogic/Def.lua').read_text())\nPY"`,
  )
  assert.equal(compound.summary, '列出 Design；运行 svn info Design 等 3 步')

  const rgSearch = describeShellCommand(`rg -n "ReqFactionTrialChest|NtfRewardList" GameLogic/module/Role`)
  assert.equal(rgSearch.summary, '在 module/Role 中搜索 "ReqFactionTrialChest|NtfRewardList"')

  const sedRange = describeShellCommand(`sed -n '1,100p' GameLogic/module/Escort/EscortGather.lua`)
  assert.equal(sedRange.summary, '读取 Escort/EscortGather.lua:1-100')

  const catFiles = describeShellCommand(`cat GameLogic/AGENTS.md GameLogic/.agents/skills/protocol/SKILL.md`)
  assert.equal(catFiles.summary, '读取 GameLogic/AGENTS.md、protocol/SKILL.md')
})

test('describeShellCommand handles PowerShell cmdlets cleanly', () => {
  const gci = describeShellCommand(
    `powershell.exe -NoProfile -NonInteractive -Command 'Get-ChildItem -LiteralPath "D:/workspace/mercury/docs"'`,
  )
  assert.equal(gci.summary, '列出 mercury/docs')

  const sls = describeShellCommand(
    `pwsh -Command 'Select-String -Pattern "NtfRewardList" -Path "D:/workspace/mercury/Net.lua"'`,
  )
  assert.equal(sls.summary, '在 mercury/Net.lua 中搜索 "NtfRewardList"')

  const gc = describeShellCommand(`powershell.exe -Command 'Get-Content -LiteralPath "D:/repo/src/app.js"'`)
  assert.equal(gc.summary, '读取 src/app.js')
})

test('describeToolStep summarizes Antigravity, Claude Code, and MCP tool calls', () => {
  const read = describeToolStep('read_file', { Path: 'D:/workspace/proj/src/host/stream.js', StartLine: 10, EndLine: 80 })
  assert.ok(read.startsWith('▸ 读取 host/stream.js:10-80'))
  assert.ok(!read.includes('\n\n'), 'must not contain blank lines before endTool')

  const grep = describeToolStep('Grep', { pattern: 'beginTool', path: 'plugins/cli-bridge/src/host' })
  assert.equal(grep, '▸ 在 src/host 中搜索 "beginTool"\n')

  const edit = describeToolStep('Edit', { file_path: 'plugins/cli-bridge/src/host/acp.js' })
  assert.ok(edit.startsWith('▸ 编辑 host/acp.js'))

  const bash = describeToolStep('Bash', { command: 'pnpm test', description: 'Run unit tests' })
  assert.ok(bash.startsWith('▸ 运行 · Run unit tests'))

  const bashRead = describeToolStep('Bash', { command: 'cat package.json', description: 'Check package.json' })
  assert.ok(bashRead.startsWith('▸ 读取 package.json'))

  const web = describeToolStep('search_web', { query: 'ACP protocol tool_call' })
  assert.equal(web, '▸ 联网搜索 "ACP protocol tool_call"\n')

  const jsonArgs = describeToolStep('read_file', JSON.stringify({ path: 'README.md' }))
  assert.equal(jsonArgs, '▸ 读取 README.md\n')

  const mcp = describeToolStep('unity/get_scene', { scene: 'Main' })
  assert.equal(mcp, '▸ unity/get_scene Main\n')
})

test('describeAcpToolCall handles ACP kinds, locations, and shell commands', () => {
  const read = describeAcpToolCall({
    kind: 'read',
    title: 'Read file',
    locations: [{ path: 'D:/workspace/app/src/index.ts', line: 42 }],
  })
  assert.ok(read.startsWith('▸ 读取 src/index.ts:42'))

  const exec = describeAcpToolCall({
    kind: 'execute',
    title: 'Run shell',
    rawInput: { CommandLine: '/bin/bash -lc "rg TODO src"' },
  })
  assert.ok(exec.startsWith('▸ 在 src 中搜索 "TODO"'))

  const fallback = describeAcpToolCall({ title: 'Analyzed EscortGather.lua #L1-306' })
  assert.equal(fallback, '▸ Analyzed EscortGather.lua #L1-306\n')
})

test('formatToolBlock keeps first line clean for ReasoningRow and extractCliActionLine', () => {
  const block = formatToolBlock('读取 GameLogic/AGENTS.md', '/bin/bash -lc "cat GameLogic/AGENTS.md"')
  const firstLine = block.slice(0, block.indexOf('\n')).trim()
  assert.equal(firstLine, '▸ 读取 GameLogic/AGENTS.md')
  assert.ok(!block.includes('\n\n'))

  const settled = `${block}\n✓ · ok`
  const ledger = extractCliActionLine(settled)
  assert.ok(ledger !== null)
  assert.ok(ledger.startsWith('▸ 读取 GameLogic/AGENTS.md =>'))
  assert.match(ledger, /✓ · ok/)
})

test('describeFileChanges and shortPath format cleanly', () => {
  assert.equal(shortPath('D:\\workspace\\dsh-workbench\\plugins\\cli-bridge\\src\\host\\stream.js'), 'host/stream.js')
  assert.equal(
    describeFileChanges([
      { kind: 'update', path: 'src/host/stream.js' },
      { kind: 'add', path: 'src/host/tool-summary.js' },
      { kind: 'delete', path: 'src/host/old.js' },
    ]),
    '编辑 host/stream.js、新增 host/tool-summary.js、删除 host/old.js',
  )
})
