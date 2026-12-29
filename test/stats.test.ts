import test from 'node:test'
import assert from 'node:assert/strict'
import { headline, compareLine, pair, merge, clean, counts } from '../src/core/stats.ts'
import { _M, _I } from '../src/core/i18n.ts'
import { todayKey, shiftMonth, daysIn, span } from '../src/core/days.ts'
test('凌晨四點前算前一天', () => {
  assert.equal(todayKey(new Date(2027, 0, 1, 1, 30)), '2026-12-31')
  assert.equal(todayKey(new Date(2027, 0, 1, 4, 0)), '2027-01-01')
})
test('跨年月份', () => { assert.equal(shiftMonth('2026-12', 1), '2027-01'); assert.equal(shiftMonth('2027-01', -1), '2026-12'); assert.equal(daysIn('2028-02'), 29) })
test('標題', () => {
  assert.deepEqual(headline([0, 2, 9, 3, 1]), { k: 'hMost', m: 3 })
  assert.deepEqual(headline([0, 0, 3, 0, 0]), { k: 'hFew', n: 3 })
  assert.deepEqual(headline([0, 0, 4, 4, 0]), { k: 'hMix' })
})
test('比較', () => {
  const nov = [1, 8, 14, 4, 1]
  assert.equal(compareLine([0, 2, 9, 3, 1], nov).k, 'cLowLess')
  assert.equal(compareLine(nov, nov).k, 'cSame')
  assert.equal(compareLine([0, 1, 1, 0, 0], nov).k, 'cWait')
  assert.equal(compareLine(nov, [0, 0, 2, 0, 0]).k, 'cNoPrev')
})
test('對照要隔 14 天', () => {
  const e: any = { '2026-11-10': { m: 2, t: 'a', u: 1 }, '2026-12-08': { m: 2, t: '', u: 1 }, '2026-12-09': { m: 2, t: 'b', u: 1 }, '2026-12-01': { m: 5, t: 'c', u: 1 } }
  assert.deepEqual(pair(e, 2), { now: '2026-12-09', then: '2026-11-10' })
  assert.deepEqual(pair(e, 5), { now: '2026-12-01', then: null })
  assert.equal(pair(e, 1), null)
  assert.deepEqual(counts(e, '2026-12'), [0, 2, 0, 0, 1])
})
test('匯入只補較新的，壞資料丟掉', () => {
  const r = merge({ a: { m: 1, t: 'new', u: 9 } } as any, { a: { m: 2, t: 'old', u: 1 }, b: { m: 3, t: '', u: 1 } } as any)
  assert.equal(r.n, 1); assert.equal(r.out.a.t, 'new')
  assert.deepEqual(clean({ entries: { '2026-12-01': { m: 9 }, x: { m: 1 }, '2026-12-02': { m: 3 } } }), { '2026-12-02': { m: 3, t: '', u: 0 } })
  assert.throws(() => clean({ hello: 1 }))
})
test('照片紀錄留得住，來路不明的丟掉', () => {
  const r = clean({ entries: { '2026-12-01': { m: 5, t: '', u: 1, p: [{ id: 'content://media/external/images/media/7', d: 1, n: 'a.jpg', s: 2 }, { id: 'https://x/y.jpg' }, null] } } })
  assert.deepEqual(r['2026-12-01'].p, [{ id: 'content://media/external/images/media/7', d: 1, n: 'a.jpg', s: 2 }])
})
test('iPhone 的照片紀錄重開後還在', () => {
  const p = [{ id: 'ph://B84E8479-475C-4727-A4A4-B77AA9980897/L0/001', d: 1, n: 'IMG_1.HEIC', s: 0 }]
  assert.deepEqual(clean({ entries: { '2026-12-01': { m: 5, t: '', u: 1, p } } })['2026-12-01'].p, p)
})
test('iPhone 版的文案三語都有，不提 Android 的東西', () => {
  for (const k in _I) { assert.ok(_M[k], k); assert.equal(_I[k].length, 3, k) }
  const shown = { ..._M, ..._I } as Record<string, any[]>
  // 自動備份那幾句在 iPhone 版整個不顯示
  for (const k in shown) if (!['backup', 'bOff', 'bFail', 'bNone', 'bAt'].includes(k)) for (const v of shown[k]) { const x = typeof v === 'function' ? v({ m: 'M', d: 'D', n: 2, pm: 'P', a: 'A', b: 'B', x: 1, y: 2, t: 'T' }) : v; assert.ok(x && !/undefined|Android|Google|Play|MoodDiary|指紋|gallery/i.test(x), `${k}: ${x}`) }
})
test('當天照片從凌晨四點算到隔天四點', () => {
  const s = span('2026-12-31')
  assert.equal(new Date(s.from).getHours(), 4); assert.equal(todayKey(new Date(s.to - 1)), '2026-12-31'); assert.equal(todayKey(new Date(s.to)), '2027-01-01')
})
test('三種語言都有字、沒有漏參數', () => {
  for (const k in _M) { assert.equal(_M[k].length, 3, k); for (const v of _M[k]) { const x = typeof v === 'function' ? v({ m: 'M', d: 'D', n: 2, pm: 'P', a: 'A', b: 'B', x: 1, y: 2, t: 'T' }) : v; assert.ok(x && !/undefined|NaN/.test(x), k) } }
})
