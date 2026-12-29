import { reactive } from 'vue'
import { registerPlugin } from '@capacitor/core'
import { native, state } from './store.ts'
import { t } from './i18n.ts'
export const DeviceLock = registerPlugin<{ /** 只有 iPhone 有：離開 App 時由系統端蓋住畫面 */ arm(o: { on: boolean }): Promise<void>; isSecure(): Promise<{ secure: boolean }>; verify(o: { title: string; reason: string }): Promise<void> }>('DeviceLock')
export const lock = reactive({ on: false, cover: false, busy: false })
export async function verify(reason: string) {
  if (!native) return true
  lock.busy = true
  try {
    await DeviceLock.verify({ title: t('app'), reason })
    return true
  } catch { return false } finally { setTimeout(() => (lock.busy = false), 600) }
}
export async function canLock() {
  if (!native) return true
  try { return (await DeviceLock.isSecure()).secure } catch { return false }
}
export async function unlock() {
  if (lock.busy) return
  // 手機已經拿掉螢幕鎖：沒有東西可以驗證，別把自己關在外面。
  // 只有確定沒有螢幕鎖才放行；檢查本身出錯就維持上鎖。
  const secure = native ? await DeviceLock.isSecure().then((r) => r.secure, () => true) : true
  if (!secure) { state.settings.lock = false; lock.on = false; return }
  if (await verify(t('lockAsk'))) lock.on = false
}
/** 叫出系統的權限或選照片畫面時，別把自己鎖住。 */
export async function during<T>(f: () => Promise<T>) { lock.busy = true; try { return await f() } finally { setTimeout(() => (lock.busy = false), 600) } }
let away = 0
export function onActive(active: boolean) {
  if (!state.settings.lock || lock.busy) return
  if (!active) { away = Date.now(); lock.cover = true; return }
  lock.cover = false
  if (away && Date.now() - away > 30_000) { lock.on = true; unlock() }
  away = 0
}
