/**
 * 檢查新版。同一版只問一次；檢查失敗（沒網路、不是從商店裝的）就安靜略過，不影響寫日記。
 * Android：Google Play 自己的更新視窗，背景下載好再請使用者重開。
 * iPhone：問 App Store 現在是哪一版，用我們自己的面板提示，按了帶去 App Store。
 */
import { reactive } from 'vue'
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
export interface Info { version: string; available?: boolean; downloaded?: boolean; current?: string; needs?: string; system?: string }
interface AppUpdate {
  info(): Promise<Info>
  start(): Promise<void>
  complete(): Promise<void>
  addListener(e: 'downloaded', f: () => void): Promise<PluginListenerHandle>
}
const A = registerPlugin<AppUpdate>('AppUpdate')
/** 要不要跳面板。new：有新版（iPhone）；ready：下載好了，等重開（Android） */
export const update = reactive({ ask: '' as '' | 'new' | 'ready' })
/** a 是不是比 b 新：1.10 比 1.9 新，1.0 和 1.0.0 一樣 */
export function newer(a: string, b: string) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number)
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 }
  return false
}
/** 有沒有這支手機裝得上的新版 */
export const has = (i: Info) => i.available ?? (!!i.current && newer(i.version, i.current) && !newer(i.needs || '0', i.system || '0'))
const ios = () => Capacitor.getPlatform() === 'ios'
const KEY = 'asked-version'
/** 打開 App 時自己看一次 */
export async function autoCheck() {
  if (!Capacitor.isNativePlatform()) return
  try {
    if (!ios()) await A.addListener('downloaded', () => { update.ask = 'ready' })
    const i = await A.info()
    if (i.downloaded) { update.ask = 'ready'; return }
    if (!has(i) || localStorage.getItem(KEY) === i.version) return
    localStorage.setItem(KEY, i.version)
    if (ios()) update.ask = 'new'; else await A.start()
  } catch { /* 查不到就算了 */ }
}
/** 設定頁按的：問過的版本也照樣給 */
export async function check(): Promise<'latest' | 'fail' | 'shown'> {
  try {
    const i = await A.info()
    if (i.downloaded) { update.ask = 'ready'; return 'shown' }
    if (!has(i)) return 'latest'
    if (ios()) update.ask = 'new'; else await A.start()
    return 'shown'
  } catch { return 'fail' }
}
export async function accept() {
  const ready = update.ask === 'ready'
  update.ask = ''
  await (ready ? A.complete() : A.start())
}
