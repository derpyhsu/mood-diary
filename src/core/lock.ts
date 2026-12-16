import { reactive } from 'vue'
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth'
import { native, state } from './store.ts'
export const lock = reactive({ on: false, cover: false, busy: false })
export async function verify(reason: string) {
  if (!native) return true
  lock.busy = true
  try {
    await BiometricAuth.authenticate({ reason, androidTitle: '心情日記', cancelTitle: '取消', allowDeviceCredential: true })
    return true
  } catch { return false } finally { setTimeout(() => (lock.busy = false), 600) }
}
export async function canLock() {
  if (!native) return true
  try { const r = await BiometricAuth.checkBiometry(); return r.isAvailable || r.deviceIsSecure } catch { return false }
}
export async function unlock() {
  if (lock.busy) return
  // 手機已經拿掉螢幕鎖：沒有東西可以驗證，別把自己關在外面。
  if (!(await canLock())) { state.settings.lock = false; lock.on = false; return }
  if (await verify('打開你的日記')) lock.on = false
}
let away = 0
export function onActive(active: boolean) {
  if (!state.settings.lock || lock.busy) return
  if (!active) { away = Date.now(); lock.cover = true; return }
  lock.cover = false
  if (away && Date.now() - away > 30_000) { lock.on = true; unlock() }
  away = 0
}
