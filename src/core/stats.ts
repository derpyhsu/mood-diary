import type { Mood } from './moods.ts'
import { nameOf } from './moods.ts'
import { monthName } from './days.ts'
export interface Entry { m: Mood; t: string; u: number }
export type Entries = Record<string, Entry>
export const MIN_DAYS = 7
export function counts(e: Entries, month: string) {
  const c = [0, 0, 0, 0, 0]
  for (const k in e) if (k.startsWith(month)) c[e[k].m - 1]++
  return c
}
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export function headline(c: number[], name: string) {
  const n = sum(c)
  if (!n) return `${name}還沒有紀錄`
  if (n < MIN_DAYS) return `記了 ${n} 天`
  const max = Math.max(...c), top = c.flatMap((x, i) => (x === max ? [i + 1] : [])) as Mood[]
  if (top.length > 1) return '各種日子都有'
  return max / n >= 0.5 ? `多半是${nameOf(top[0])}的日子` : `最常是${nameOf(top[0])}的日子`
}
// 兩個月都至少 7 天才比較；差不到 10 個百分點就算差不多，「持平」也是正常的結果。
export function compareLine(cur: number[], prev: number[], month: string, prevMonth: string) {
  const a = sum(cur), b = sum(prev)
  if (a < MIN_DAYS) return '滿 7 天之後，就會跟上個月比比看'
  if (b < MIN_DAYS) return `${monthName(prevMonth)}的紀錄不夠多，先不比較`
  const low = (c: number[]) => (c[0] + c[1]) / sum(c), hi = (c: number[]) => (c[3] + c[4]) / sum(c)
  const dl = low(cur) - low(prev), dh = hi(cur) - hi(prev), pm = monthName(prevMonth)
  if (Math.abs(dl) >= 0.1) return `低落和煩的日子，比例比 ${pm}${dl < 0 ? '少' : '多'}`
  if (Math.abs(dh) >= 0.1) return `滿足和開心的日子，比例比 ${pm}${dh > 0 ? '多' : '少'}`
  return `跟 ${pm}差不多，穩穩的`
}
export function byMood(e: Entries, m: Mood) {
  return Object.keys(e).filter((k) => e[k].m === m).sort().reverse()
}
// 最近一篇有字的，和至少隔 14 天的最早一篇。
export function pair(e: Entries, m: Mood) {
  const ks = byMood(e, m).filter((k) => e[k].t.trim())
  if (!ks.length) return null
  const now = ks[0], then = ks[ks.length - 1]
  const gap = (Date.parse(now) - Date.parse(then)) / 864e5
  return { now, then: gap >= 14 ? then : null }
}
export function merge(a: Entries, b: Entries) {
  const out = { ...a }; let n = 0
  for (const k in b) if (!out[k] || b[k].u > out[k].u) { out[k] = b[k]; n++ }
  return { out, n }
}
export function clean(x: unknown): Entries {
  const src = (x as any)?.entries
  if (!src || typeof src !== 'object' || Array.isArray(src)) throw new Error('not a diary')
  const out: Entries = {}
  for (const k of Object.keys(src)) {
    const v = src[k]
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && [1, 2, 3, 4, 5].includes(v.m)) out[k] = { m: v.m, t: typeof v.t === 'string' ? v.t : '', u: Number(v.u) || 0 }
  }
  return out
}
