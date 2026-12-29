import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newer, has } from '../src/core/update.ts'

const read = (p: string) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('版本比大小：一段一段比，不是比字串', () => {
  assert.equal(newer('1.0.10', '1.0.9'), true)
  assert.equal(newer('1.10', '1.9.9'), true)
  assert.equal(newer('1.0', '1.0.0'), false)
  assert.equal(newer('1.0.2', '1.0.3'), false)
})

test('有新版才提示；這支手機的系統裝不上就不提', () => {
  const i = { current: '1.0.3', version: '1.0.4', needs: '16.0', system: '17.4' }
  assert.equal(has(i), true)
  assert.equal(has({ ...i, needs: '18.0' }), false)
  assert.equal(has({ ...i, version: '1.0.3' }), false)
  assert.equal(has({ version: '523000', available: true }), true)
  assert.equal(has({ version: '523000', available: false }), false)
})

test('版本號只有一個：package.json、lock、iPhone、Android 都一樣', () => {
  const { version } = JSON.parse(read('package.json')), lock = JSON.parse(read('package-lock.json'))
  assert.deepEqual([lock.version, lock.packages[''].version], [version, version])
  const ios = [...read('ios/App/App.xcodeproj/project.pbxproj').matchAll(/MARKETING_VERSION = ([^;]+);/g)].map((m) => m[1])
  assert.ok(ios.length); assert.ok(ios.every((v) => v === version), ios.join())
  assert.match(read('android/app/build.gradle'), /versionName new JsonSlurper\(\)\.parse\(rootProject\.file\('\.\.\/package\.json'\)\)\.version/)
})
