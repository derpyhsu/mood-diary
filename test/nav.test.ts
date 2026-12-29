import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nav, go, push, layer, home, canPop } from '../src/core/nav.ts'

test('點提醒：關掉面板和所有頁面，回到今天', () => {
  go('diary')
  push({ name: 'settings' })
  push({ name: 'write', day: '2026-12-01' })
  let closed = 0
  const off = layer(() => { closed++; off() })
  home()
  assert.equal(closed, 1)
  assert.equal(nav.stack.length, 0)
  assert.equal(nav.tab, 'today')
  assert.equal(canPop(), false)
})

test('點提醒：本來就在今天，什麼都不變', () => {
  home()
  assert.equal(nav.tab, 'today')
  assert.equal(nav.stack.length, 0)
})
