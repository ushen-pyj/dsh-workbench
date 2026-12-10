import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import {
  buildSshArgs,
  createTarGzBuffer,
  parseSshConfig,
  parseSshTargetInput,
  sshHostSlug,
} from '../shared/ssh.js'

test('parseSshConfig parses hosts, skips wildcards/negations, and resolves Include files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ssh-cfg-'))
  try {
    mkdirSync(join(dir, 'conf.d'))
    writeFileSync(join(dir, 'conf.d', 'gpu.conf'), `
Host gpu-box
  HostName 10.20.30.40
  User ml
  Port 2222
  IdentityFile ~/.ssh/id_ml
  ProxyJump bastion
`, 'utf8')

    const mainCfg = `
# Global defaults
Include conf.d/*.conf

Host *
  ServerAliveInterval 30

Host dev-server !excluded *.internal
  HostName 192.168.1.50
  User ubuntu
  Port 2200

Host simple-box
  HostName simple.example.com
`
    const hosts = parseSshConfig(mainCfg, { baseDir: dir })
    assert.deepEqual(hosts.map((h) => h.id), ['gpu-box', 'dev-server', 'simple-box'])

    assert.equal(hosts[0].host, '10.20.30.40')
    assert.equal(hosts[0].user, 'ml')
    assert.equal(hosts[0].port, 2222)
    assert.equal(hosts[0].identityFile, '~/.ssh/id_ml')
    assert.equal(hosts[0].proxyJump, 'bastion')
    assert.equal(hosts[0].source, 'ssh-config')

    assert.equal(hosts[1].host, '192.168.1.50')
    assert.equal(hosts[1].user, 'ubuntu')
    assert.equal(hosts[1].port, 2200)

    assert.equal(hosts[2].host, 'simple.example.com')
    assert.equal(hosts[2].port, 22)
    assert.equal(hosts[2].user, null)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('parseSshTargetInput parses ssh commands, user@host:port, ssh:// URLs, and bare aliases', () => {
  const cmd = parseSshTargetInput('ssh -p 2222 -i ~/.ssh/dev_key -J bastion -o ForwardAgent=yes alice@10.0.0.8')
  assert.deepEqual(cmd, {
    host: '10.0.0.8',
    user: 'alice',
    port: 2222,
    identityFile: '~/.ssh/dev_key',
    proxyJump: 'bastion',
    extraArgs: '-o ForwardAgent=yes',
  })

  const colon = parseSshTargetInput('bob@dev.internal:2202')
  assert.equal(colon.user, 'bob')
  assert.equal(colon.host, 'dev.internal')
  assert.equal(colon.port, 2202)

  const url = parseSshTargetInput('ssh://charlie@192.168.1.99:2220')
  assert.equal(url.user, 'charlie')
  assert.equal(url.host, '192.168.1.99')
  assert.equal(url.port, 2220)

  const bare = parseSshTargetInput('my-server')
  assert.equal(bare.host, 'my-server')
  assert.equal(bare.port, 22)
  assert.equal(bare.user, null)
})

test('buildSshArgs builds distinct flags for ssh-config aliases vs manual hosts with -L forwarding', () => {
  const manualArgs = buildSshArgs(
    {
      id: 'gpu',
      host: '10.0.0.5',
      user: 'dev',
      port: 2222,
      identityFile: '~/.ssh/id_ed25519',
      proxyJump: 'jump',
      extraArgs: '-o ForwardAgent=yes',
      source: 'manual',
    },
    {
      strictHostKeyChecking: 'accept-new',
      forwardLocalPort: 17920,
      forwardRemotePort: 18000,
    },
  )
  assert.ok(manualArgs.includes('-L'))
  assert.ok(manualArgs.includes('127.0.0.1:17920:127.0.0.1:18000'))
  assert.ok(manualArgs.includes('ExitOnForwardFailure=yes'))
  assert.ok(manualArgs.includes('-p') && manualArgs.includes('2222'))
  assert.ok(manualArgs.includes('-i') && manualArgs.includes('~/.ssh/id_ed25519'))
  assert.ok(manualArgs.includes('-J') && manualArgs.includes('jump'))
  assert.equal(manualArgs[manualArgs.length - 1], 'dev@10.0.0.5')

  const cfgArgs = buildSshArgs(
    { id: 'corp-box', host: '10.1.2.3', user: 'u', port: 2222, source: 'ssh-config' },
    { strictHostKeyChecking: 'yes' },
  )
  assert.ok(!cfgArgs.includes('-p'), 'ssh-config alias lets OpenSSH resolve Port from config')
  assert.ok(cfgArgs.includes('StrictHostKeyChecking=yes'))
  assert.equal(cfgArgs[cfgArgs.length - 1], 'corp-box')
})

test('createTarGzBuffer produces a valid gzipped POSIX ustar archive with files and directories', () => {
  const root = mkdtempSync(join(tmpdir(), 'ssh-tar-'))
  try {
    mkdirSync(join(root, 'locale'))
    writeFileSync(join(root, 'package.json'), '{"name":"demo"}\n', 'utf8')
    writeFileSync(join(root, 'locale', 'zh.json'), '{"title":"测试"}\n', 'utf8')

    const gz = createTarGzBuffer(root, ['package.json', 'locale', 'missing-file.txt'])
    const tar = gunzipSync(gz)
    assert.equal(tar.length % 512, 0, 'tar buffer must be 512-byte aligned')

    const entries = []
    let offset = 0
    while (offset + 512 <= tar.length) {
      const header = tar.subarray(offset, offset + 512)
      if (header.every((b) => b === 0)) break
      const name = header.subarray(0, 100).toString('utf8').replace(/\0+$/, '')
      const size = Number.parseInt(header.subarray(124, 136).toString('ascii').replace(/\0+$/, '').trim(), 8) || 0
      const typeflag = String.fromCharCode(header[156])
      offset += 512
      const data = typeflag === '0' ? tar.subarray(offset, offset + size).toString('utf8') : ''
      entries.push({ name, typeflag, data })
      offset += Math.ceil(size / 512) * 512
    }

    assert.ok(entries.some((e) => e.name === 'package.json' && e.data.includes('"demo"')))
    assert.ok(entries.some((e) => e.name === 'locale/' && e.typeflag === '5'))
    assert.ok(entries.some((e) => e.name === 'locale/zh.json' && e.data.includes('测试')))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('sshHostSlug sanitizes host identifiers', () => {
  assert.equal(sshHostSlug('Dev GPU_01.prod'), 'dev-gpu-01-prod')
  assert.equal(sshHostSlug('***'), 'ssh')
})
