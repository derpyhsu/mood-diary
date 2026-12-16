// 日期一律用手機當地時間的 YYYY-MM-DD。凌晨 4 點前還算前一天，睡前寫才不會跑到隔天。
export const DAY_START_HOUR = 4
const p = (n: number) => String(n).padStart(2, '0')
export const key = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
export function todayKey(now = new Date()) {
  const d = new Date(now)
  if (d.getHours() < DAY_START_HOUR) d.setDate(d.getDate() - 1)
  return key(d)
}
export const parse = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const WEEK = '日一二三四五六'
export const label = (k: string) => { const d = parse(k); return `${d.getMonth() + 1} 月 ${d.getDate()} 日 星期${WEEK[d.getDay()]}` }
export const short = (k: string) => { const d = parse(k); return `${d.getMonth() + 1} 月 ${d.getDate()} 日` }
export const monthOf = (k: string) => k.slice(0, 7)
export function shiftMonth(m: string, n: number) { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + n, 1, 12); return `${d.getFullYear()}-${p(d.getMonth() + 1)}` }
export const monthName = (m: string) => `${Number(m.slice(5))} 月`
export const daysIn = (m: string) => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate() }
export const firstWeekday = (m: string) => parse(m + '-01').getDay()
