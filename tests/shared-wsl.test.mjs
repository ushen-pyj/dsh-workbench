import assert from 'node:assert/strict'
import test from 'node:test'
import {
  cleanOutput,
  decodeWslBuffer,
  isWindowsInteropDir,
  parseWslUncPath,
  toWslLinuxPath,
  toWslMountPath,
  toWslUncPath,
  wslDistroSlug,
} from '../shared/wsl.js'

test('parseWslUncPath handles localhost, wsl$, root and nested paths', () => {
  assert.deepEqual(parseWslUncPath('\\\\wsl.localhost\\Ubuntu\\home\\user\\repo'), {
    distro: 'Ubuntu',
    linuxPath: '/home/user/repo',
  })
  assert.deepEqual(parseWslUncPath('\\\\wsl$\\Debian'), {
    distro: 'Debian',
    linuxPath: '/',
  })
  assert.deepEqual(parseWslUncPath('//wsl.localhost/Ubuntu-24.04/srv/app/'), {
    distro: 'Ubuntu-24.04',
    linuxPath: '/srv/app',
  })
  assert.equal(parseWslUncPath('D:\\workspace\\dsh-workbench'), null)
  assert.equal(parseWslUncPath(''), null)
})

test('toWslUncPath and toWslLinuxPath round-trip', () => {
  assert.equal(toWslUncPath('Ubuntu', '/'), '\\\\wsl.localhost\\Ubuntu\\')
  assert.equal(toWslUncPath('Ubuntu', '/home/ushen/proj'), '\\\\wsl.localhost\\Ubuntu\\home\\ushen\\proj')
  assert.equal(toWslLinuxPath('Ubuntu', '\\\\wsl.localhost\\Ubuntu\\home\\ushen\\proj'), '/home/ushen/proj')
  assert.equal(toWslLinuxPath('Ubuntu', 'D:\\workspace\\app'), '/mnt/d/workspace/app')
  assert.equal(toWslMountPath('C:\\Users\\admn\\test'), '/mnt/c/Users/admn/test')
  assert.equal(toWslMountPath('/already/linux'), null)
})

test('wslDistroSlug & isWindowsInteropDir', () => {
  assert.equal(wslDistroSlug('Ubuntu-24.04'), 'ubuntu-24-04')
  assert.equal(wslDistroSlug('  '), 'wsl')
  assert.equal(isWindowsInteropDir('/mnt/c/Windows'), true)
  assert.equal(isWindowsInteropDir('/usr/local/bin'), false)
})

test('decodeWslBuffer handles UTF-8 and UTF-16LE buffers', () => {
  assert.equal(decodeWslBuffer(Buffer.from('Ubuntu Running 2\n', 'utf8')), 'Ubuntu Running 2\n')
  const utf16 = Buffer.from('\uFEFFUbuntu  Running  2\r\n', 'utf16le')
  assert.equal(decodeWslBuffer(utf16), 'Ubuntu  Running  2\r\n')
  assert.equal(cleanOutput('\u001B[32mOK\u001B[0m\r\nline2'), 'OK\nline2')
})
