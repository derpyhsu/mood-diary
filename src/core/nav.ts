import { reactive, ref } from 'vue'
export type Tab = 'today' | 'overview' | 'diary'
export type Page = { id: number; name: 'write' | 'compare' | 'settings' | 'pick' | 'photo'; day?: string; mood?: number; at?: number }
export const TABS: Tab[] = ['today', 'overview', 'diary']
export const nav = reactive({ tab: 'today' as Tab, dir: 'left', stack: [] as Page[] })
let id = 0
export function go(tab: Tab) { if (tab === nav.tab) return; nav.dir = TABS.indexOf(tab) > TABS.indexOf(nav.tab) ? 'left' : 'right'; nav.tab = tab }
export function push(p: Omit<Page, 'id'>) { nav.stack.push({ ...p, id: ++id }) }
export function pop() { nav.stack.pop() }
export function replace(p: Omit<Page, 'id'>) { nav.stack.splice(-1, 1, { ...p, id: ++id }) }
// 面板打開時登記關閉動作，返回鍵先關最上層。
const layers: (() => void)[] = []
export function layer(close: () => void) { layers.push(close); return () => { const i = layers.indexOf(close); if (i >= 0) layers.splice(i, 1) } }
export const canPop = () => layers.length > 0 || nav.stack.length > 0
export function back() {
  if (layers.length) { layers[layers.length - 1](); return true }
  if (nav.stack.length) { pop(); return true }
  if (nav.tab !== 'today') { go('today'); return true }
  return false
}
/** 點提醒進來：不管停在哪，都回到「今天」。寫到一半的字離開那頁時會自己存。 */
export function home() { for (const close of [...layers].reverse()) close(); nav.stack.splice(0); go('today') }
export const toast = ref('')
let t = 0
export function say(s: string) { toast.value = s; clearTimeout(t); t = window.setTimeout(() => (toast.value = ''), 2400) }
