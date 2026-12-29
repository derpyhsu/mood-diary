import { reactive } from 'vue'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { native, state } from './store.ts'
import { during } from './lock.ts'
import type { Photo } from './stats.ts'
interface Gallery {
  /** none：iPhone 只開放部分照片時，這次沒有勾新的 */
  pick(): Promise<{ photos: Photo[]; none?: boolean }>
  /** 只有 iPhone 有 */
  access(): Promise<void>
  thumb(o: Photo & { size: number }): Promise<{ path: string }>
}
const G = registerPlugin<Gallery>('Gallery')
const ios = Capacitor.getPlatform() === 'ios'
// 瀏覽器測試用的假相簿
const fake = () => ((window as any).__gallery ?? { photos: [] }) as { photos: (Photo & { src: string })[] }
export const MAX = 20
/** gone：相簿裡已經沒有。只是不顯示，日記裡的紀錄留著，照片還原後會再出現。 */
export const photos = reactive({ gone: {} as Record<string, true> })
export async function pick(): Promise<{ photos: Photo[]; none?: boolean }> { if (native) { const r = await during(() => G.pick()); if (Object.keys(photos.gone).length) retry(); return r } return { photos: fake().photos.slice(0, 2).map(({ src, ...p }) => p) } }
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
  } catch (e: any) { if (e?.code === 'GONE' || e?.code === 'DENIED') photos.gone[p.id] = true; return null }
}
/** 回到 App 時相簿可能變了：清掉快取重新確認。 */
export const epoch = reactive({ n: 0 })
export function refresh() { cache.clear(); epoch.n++ }
/** iPhone：剛拿到相簿權限，之前讀不到的照片再試一次。 */
function retry() { if (ios) { photos.gone = {}; refresh() } }
/** iPhone 放回備份後，把相簿權限要回來，照片才看得到。沒有照片就不問。 */
export async function regain() {
  if (!ios || !Object.values(state.entries).some((e) => e.p?.length)) return
  await during(() => G.access()).catch(() => {})
  retry()
}
/** 還在相簿裡、讀得到的。 */
export const alive = (p?: Photo[]) => (p ?? []).filter((x) => !photos.gone[x.id])
