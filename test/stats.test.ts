import test from 'node:test'
import assert from 'node:assert/strict'
import { headline, compareLine, pair, merge, clean, counts } from '../src/core/stats.ts'
import { todayKey, shiftMonth, daysIn } from '../src/core/days.ts'
test('凌晨四點前算前一天', () => {
  assert.equal(todayKey(new Date(2027, 0, 1, 1, 30)), '2026-12-31')
  assert.equal(todayKey(new Date(2027, 0, 1, 4, 0)), '2027-01-01')
})
test('跨年月份', () => { assert.equal(shiftMonth('2026-12', 1), '2027-01'); assert.equal(shiftMonth('2027-01', -1), '2026-12'); assert.equal(daysIn('2028-02'), 29) })
test('標題', () => {
  assert.equal(headline([0, 2, 9, 3, 1], '12 月'), '多半是平常的日子')
  assert.equal(headline([0, 0, 3, 0, 0], '12 月'), '記了 3 天')
  assert.equal(headline([0, 0, 4, 4, 0], '12 月'), '各種日子都有')
})
test('比較', () => {
  const nov = [1, 8, 14, 4, 1]
  assert.match(compareLine([0, 2, 9, 3, 1], nov, '2026-12', '2026-11'), /比例比 11 月少/)
  assert.match(compareLine(nov, nov, '2026-12', '2026-11'), /差不多/)
  assert.match(compareLine([0, 1, 1, 0, 0], nov, '2026-12', '2026-11'), /滿 7 天/)
  assert.match(compareLine(nov, [0, 0, 2, 0, 0], '2026-12', '2026-11'), /不夠多/)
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
