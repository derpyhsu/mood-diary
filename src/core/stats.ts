import type { Mood } from './moods.ts'
/** 相簿裡的一張：id 是相簿位置，d 拍攝時間、n 檔名、s 大小用來在換手機後找回同一張。 */
// Android 是 content://…，iPhone 是 ph://…。換到另一種手機就對不回來，只是不顯示，紀錄留著。
export interface Photo { id: string; d: number; n: string; s: number }
export interface Entry { m: Mood; t: string; u: number; p?: Photo[] }
/** 文案交給 i18n：只回傳要說哪一句。 */
export interface Line { k: string; m?: Mood; n?: number }
export type Entries = Record<string, Entry>
export const MIN_DAYS = 7
export function counts(e: Entries, month: string) {
  const c = [0, 0, 0, 0, 0]
  for (const k in e) if (k.startsWith(month)) c[e[k].m - 1]++
  return c
}
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export function headline(c: number[]): Line {
  const n = sum(c)
  if (!n) return { k: 'hNone' }
  if (n < MIN_DAYS) return { k: 'hFew', n }
  const max = Math.max(...c), top = c.flatMap((x, i) => (x === max ? [i + 1] : [])) as Mood[]
  if (top.length > 1) return { k: 'hMix' }
  return { k: max / n >= 0.5 ? 'hMost' : 'hTop', m: top[0] }
}
// 兩個月都至少 7 天才比較；差不到 10 個百分點就算差不多，「持平」也是正常的結果。
export function compareLine(cur: number[], prev: number[]): Line {
  if (sum(cur) < MIN_DAYS) return { k: 'cWait' }
  if (sum(prev) < MIN_DAYS) return { k: 'cNoPrev' }
  const low = (c: number[]) => (c[0] + c[1]) / sum(c), hi = (c: number[]) => (c[3] + c[4]) / sum(c)
  const dl = low(cur) - low(prev), dh = hi(cur) - hi(prev)
  if (Math.abs(dl) >= 0.1) return { k: dl < 0 ? 'cLowLess' : 'cLowMore' }
  if (Math.abs(dh) >= 0.1) return { k: dh > 0 ? 'cHiMore' : 'cHiLess' }
  return { k: 'cSame' }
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
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && [1, 2, 3, 4, 5].includes(v.m)) {
      out[k] = { m: v.m, t: typeof v.t === 'string' ? v.t : '', u: Number(v.u) || 0 }
      const p = Array.isArray(v.p) ? v.p.filter((x: any) => typeof x?.id === 'string' && /^(content|ph):\/\//.test(x.id)).map((x: any) => ({ id: x.id, d: Number(x.d) || 0, n: String(x.n ?? ''), s: Number(x.s) || 0 })) : []
      if (p.length) out[k].p = p
    }
  }
  return out
}
