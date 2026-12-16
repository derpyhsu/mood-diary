import { reactive, watch } from 'vue'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { LocalNotifications } from '@capacitor/local-notifications'
import { clean, merge, type Entries } from './stats.ts'
import { key, label, todayKey } from './days.ts'
import { nameOf, type Mood } from './moods.ts'

export const native = Capacitor.isNativePlatform()
const MAIN = 'diary.json', SPARE = 'diary.bak.json', FOLDER = '心情日記', KEEP = 14
const defaults = { theme: 'system' as 'system' | 'light' | 'dark', size: 'm' as 'm' | 'l' | 'xl', lock: false, remind: false, remindAt: '22:30', backup: true }
export const state = reactive({ ready: false, broken: false, saveFailed: false, backupAt: 0, backupFailed: false, entries: {} as Entries, settings: { ...defaults } })

// ── 讀寫 ──
async function read(name: string): Promise<string | null> {
  if (!native) return localStorage.getItem(name)
  const { files } = await Filesystem.readdir({ path: '', directory: Directory.Data })
  if (!files.some((f) => f.name === name)) return null
  return (await Filesystem.readFile({ path: name, directory: Directory.Data, encoding: Encoding.UTF8 })).data as string
}
async function write(name: string, data: string) {
  if (!native) return localStorage.setItem(name, data)
  await Filesystem.writeFile({ path: name, directory: Directory.Data, data, encoding: Encoding.UTF8 })
}
const dump = () => JSON.stringify({ app: '心情日記', v: 1, backupAt: state.backupAt, settings: state.settings, entries: state.entries })

export async function load() {
  let found = false
  for (const name of [MAIN, SPARE]) {
    try {
      const raw = await read(name)
      if (raw === null) continue
      found = true
      const j = JSON.parse(raw)
      state.entries = clean(j)
      Object.assign(state.settings, defaults, j.settings)
      state.backupAt = j.backupAt || 0
      found = false
      break
    } catch { found = true }
  }
  // 兩份都壞掉：停在錯誤畫面，絕不拿空白資料蓋過去。
  state.broken = found
  state.ready = true
  watch(() => state.settings, () => save(), { deep: true })
}

let queue: Promise<void> = Promise.resolve()
let backupTimer = 0
export function save() {
  if (state.broken) return queue
  queue = queue.then(async () => {
    try {
      // 先寫主檔再寫備份檔，任何一刻當掉都至少有一份完整的。
      await write(MAIN, dump()); await write(SPARE, dump())
      state.saveFailed = false
    } catch { state.saveFailed = true }
  })
  clearTimeout(backupTimer)
  backupTimer = window.setTimeout(backup, 1500)
  return queue
}
export function setMood(day: string, m: Mood) {
  const old = state.entries[day]
  state.entries[day] = { m, t: old?.t ?? '', u: Date.now() }
  return save()
}
export function setText(day: string, t: string) {
  const e = state.entries[day]
  if (!e || e.t === t) return queue
  e.t = t; e.u = Date.now()
  return save()
}
export function remove(day: string) { delete state.entries[day]; return save() }

// ── 每天一份備份，放在手機的「文件／心情日記」，移除 App 也還在 ──
export async function backup() {
  if (!native || !state.settings.backup || state.broken || !Object.keys(state.entries).length) return
  const put = (path: string) => Filesystem.writeFile({ path, directory: Directory.Documents, data: dump(), encoding: Encoding.UTF8, recursive: true })
  const base = `${FOLDER}/心情日記-${key(new Date())}`
  try {
    try { await put(`${base}.json`) } catch { await put(`${base}-${Date.now()}.json`) } // 重新安裝後，舊檔不能覆寫
    state.backupAt = Date.now(); state.backupFailed = false
    const { files } = await Filesystem.readdir({ path: FOLDER, directory: Directory.Documents })
    const old = files.map((f) => f.name).filter((n) => /^心情日記-.*\.json$/.test(n)).sort().slice(0, -KEEP)
    for (const n of old) await Filesystem.deleteFile({ path: `${FOLDER}/${n}`, directory: Directory.Documents }).catch(() => {})
  } catch { state.backupFailed = true }
}
export function asText() {
  return Object.keys(state.entries).sort().map((k) => `${k.slice(0, 4)} 年 ${label(k)}　${nameOf(state.entries[k].m)}\n${state.entries[k].t.trim()}`.trim()).join('\n\n') + '\n'
}
export async function exportAs(kind: 'json' | 'txt') {
  const name = `心情日記-${key(new Date())}.${kind}`, data = kind === 'json' ? dump() : asText()
  if (!native) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); return
  }
  const { uri } = await Filesystem.writeFile({ path: name, directory: Directory.Cache, data, encoding: Encoding.UTF8 })
  await Share.share({ title: name, files: [uri] }).catch(() => {})
}
export async function importFrom(file: File) {
  const r = merge(state.entries, clean(JSON.parse(await file.text())))
  if (state.broken) {
    // 讀不出來的原檔另外留一份，再放回備份。
    const raw = await read(MAIN).catch(() => null)
    if (raw) await write('diary.broken.json', raw)
    state.broken = false
  }
  state.entries = r.out
  await save()
  return r.n
}

// ── 提醒：一次排 14 天，今天記過就跳過；很久沒打開就自己停 ──
export async function askNotify() {
  if (!native) return true
  return (await LocalNotifications.requestPermissions()).display === 'granted'
}
export async function reschedule() {
  if (!native) return
  try {
    await LocalNotifications.cancel({ notifications: Array.from({ length: 15 }, (_, i) => ({ id: i + 1 })) })
    if (!state.settings.remind) return
    const [h, m] = state.settings.remindAt.split(':').map(Number)
    const notifications = []
    for (let i = 0; i < 15; i++) {
      const at = new Date(); at.setDate(at.getDate() + i); at.setHours(h, m, 0, 0)
      if (at.getTime() <= Date.now() || state.entries[todayKey(at)]) continue
      notifications.push({ id: i + 1, title: '今天是哪一種？', body: '點一下就好，想寫再寫。', schedule: { at, allowWhileIdle: true } })
    }
    if (notifications.length) await LocalNotifications.schedule({ notifications })
  } catch { /* 沒有權限時不影響寫日記 */ }
}
