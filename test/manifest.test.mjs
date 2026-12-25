import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const clientSource = readFileSync(join(root, 'client.js'), 'utf8')

test('client row stays out of the stage-one prefetch', () => {
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.equal(
    Object.hasOwn(manifest.dsh.client, 'immediately'),
    false,
    'only the React provider may opt into immediately; a consumer in stage one can require React before ui-react registers its package-local chunks on DSH 0.3.0-rc.4',
  )
  assert.deepEqual(manifest.dsh.client.inject, ['@deepseek-ai/dsh-client-ui-conversation'])
  assert.equal(manifest.exports['./client'], './client.js')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
})

test('client bundle only registers its factory at load time and reads React inside the factory', () => {
  const loadAt = clientSource.indexOf('window.__ModuleLoader__.load(')
  const factoryAt = clientSource.indexOf('factory (require)')
  const reactAt = clientSource.indexOf("require('react')")
  assert.ok(loadAt >= 0, 'client bundle registers through the module loader')
  assert.ok(factoryAt > loadAt, 'registration exposes a factory')
  assert.ok(reactAt > factoryAt, 'React is required inside the factory, not while the stage-one script executes')
})
