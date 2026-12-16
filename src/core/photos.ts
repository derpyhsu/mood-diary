import { computed, reactive } from 'vue'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { native } from './store.ts'
import { during } from './lock.ts'
import { span } from './days.ts'
import type { Photo } from './stats.ts'
export type Access = 'all' | 'some' | 'none'
interface Gallery {
  access(): Promise<{ access: Access }>
  request(): Promise<{ access: Access }>
  list(o: { from?: number; to?: number; offset: number; limit: number }): Promise<{ photos: Photo[]; total: number }>
  pick(): Promise<{ photos: Photo[] }>
  thumb(o: Photo & { size: number }): Promise<{ path: string }>
}
const G = registerPlugin<Gallery>('Gallery')
// 瀏覽器測試用的假相簿
const fake = () => ((window as any).__gallery ?? { access: 'none', photos: [] }) as { access: Access; photos: (Photo & { src: string })[] }
export const MAX = 20
/** gone：相簿裡已經沒有。只是不顯示，日記裡的紀錄留著，照片還原後會再出現。 */
export const photos = reactive({ access: 'none' as Access, gone: {} as Record<string, true> })
export async function checkAccess() { photos.access = native ? (await G.access().catch(() => ({ access: 'none' as Access }))).access : fake().access }
export async function request() { photos.access = native ? (await during(() => G.request())).access : ((window as any).__gallery && (fake().access = 'all'), fake().access); return photos.access }
export async function list(day: string | null, offset = 0, limit = 60) {
  const r = day ? span(day) : {}
  if (native) return G.list({ ...r, offset, limit })
  const all = fake().photos.filter((p) => !day || (p.d >= (r as any).from && p.d < (r as any).to))
  return { photos: all.slice(offset, offset + limit).map(({ src, ...p }) => p), total: all.length }
}
export async function pick() { return native ? (await during(() => G.pick())).photos : [] }
const cache = new Map<string, string>()
export async function thumb(p: Photo, size: number): Promise<string | null> {
  const k = `${p.id}@${size}`
  if (cache.has(k)) return cache.get(k)!
  try {
    let src: string
    if (native) src = Capacitor.convertFileSrc((await G.thumb({ id: p.id, d: p.d, n: p.n, s: p.s, size })).path)
    else { const f = fake().photos.find((x) => x.id === p.id); if (!f) throw { code: 'GONE' }; src = f.src }
    cache.set(k, src); delete photos.gone[p.id]
    return src
  } catch (e: any) { if (e?.code === 'GONE') photos.gone[p.id] = true; return null }
}
/** 回到 App 時相簿可能變了：清掉快取重新確認。 */
export const epoch = reactive({ n: 0 })
export async function refresh() { cache.clear(); await checkAccess(); epoch.n++ }
export const can = computed(() => photos.access !== 'none')
/** 現在看得到的：還在相簿裡，而且有權限（用系統畫面挑的不需要相簿權限）。 */
export const alive = (p?: Photo[]) => (p ?? []).filter((x) => !photos.gone[x.id] && (can.value || !x.id.startsWith('content://media/external/images/')))
