<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { App as Cap } from '@capacitor/app'
import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import { native, state, load, reschedule, exportAs, importFrom } from './core/store'
import { todayKey } from './core/days'
import { nav, go, back, say, toast, TABS } from './core/nav'
import { lock, onActive, unlock } from './core/lock'
import Today from './views/Today.vue'
import Overview from './views/Overview.vue'
import Diary from './views/Diary.vue'
import Write from './views/Write.vue'
import Compare from './views/Compare.vue'
import Settings from './views/Settings.vue'
import Icon from './ui/Icon.vue'
import Heart from './ui/Heart.vue'
const today = ref(todayKey()), splash = ref(true), sys = matchMedia('(prefers-color-scheme: dark)'), sysDark = ref(sys.matches)
const NAMES = { today: '今天', overview: '綜觀', diary: '日記' }
const dark = computed(() => (state.settings.theme === 'system' ? sysDark.value : state.settings.theme === 'dark'))
const covered = computed(() => splash.value || lock.on || lock.cover)
sys.addEventListener('change', (e) => (sysDark.value = e.matches))
watch([dark, () => state.settings.size, covered], () => {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
  document.documentElement.dataset.size = state.settings.size
  if (native) SystemBars.setStyle({ style: dark.value && !covered.value ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})
}, { immediate: true })
const tick = () => { const t = todayKey(); if (t !== today.value) today.value = t }
onMounted(async () => {
  await load()
  if (state.settings.lock) lock.on = true
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
  setTimeout(() => { splash.value = false; if (lock.on) unlock() }, quiet ? 300 : 1800)
  reschedule()
  setInterval(tick, 30_000)
  if (native) {
    Cap.addListener('backButton', () => { if (lock.on || lock.cover || !back()) Cap.minimizeApp() })
    Cap.addListener('appStateChange', ({ isActive }) => { onActive(isActive); if (isActive) { tick(); reschedule() } })
  }
})
async function restore(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  try { say(`放回 ${await importFrom(f)} 天`) } catch { say('這個檔案不是心情日記的備份') }
}
const bg = computed(() => { const e = state.entries[today.value]; return nav.tab === 'today' && e ? `var(--t${e.m})` : 'var(--bg)' })
</script>
<template>
  <div id="shell" :inert="covered || undefined">
    <template v-if="state.ready && !state.broken">
      <main :inert="nav.stack.length > 0 || undefined">
        <Transition :name="nav.dir"><Today v-if="nav.tab === 'today'" key="t" :day="today" /><Overview v-else-if="nav.tab === 'overview'" key="o" :today="today" /><Diary v-else key="d" /></Transition>
        <nav :style="{ background: bg }" :class="{ line: nav.tab !== 'today' }"><button v-for="t in TABS" :key="t" :aria-current="nav.tab === t ? 'page' : undefined" @click="go(t)"><Icon :n="t" />{{ NAMES[t] }}</button></nav>
      </main>
      <TransitionGroup name="push">
        <div v-for="(p, i) in nav.stack" :key="p.id" class="layer" :inert="i < nav.stack.length - 1 || undefined">
          <Write v-if="p.name === 'write'" :day="p.day!" /><Today v-else-if="p.name === 'pick'" :day="p.day!" past /><Compare v-else-if="p.name === 'compare'" :mood="p.mood!" :today="today" /><Settings v-else />
        </div>
      </TransitionGroup>
      <div v-if="state.saveFailed" class="fail" role="alert"><span>剛剛寫的沒存進去，手機空間可能滿了。</span><button @click="exportAs('json')">先匯出</button></div>
    </template>
    <div v-else-if="state.broken" class="page broken"><h1 class="h1">日記檔案讀不出來</h1><p>原本的檔案還在，沒有被動過。手機的「文件／心情日記」裡有每天的備份，選最新的一份放回來就好。</p><label class="primary restore">選備份檔<input type="file" accept=".json,application/json" @change="restore"></label></div>
  </div>
  <div class="live" aria-live="polite"><Transition name="fade"><div v-if="toast" class="toast">{{ toast }}</div></Transition></div>
  <Transition name="fade"><div v-if="covered" class="splash"><Heart :size="280" :draw="splash" /><h1>心情日記</h1><button v-if="lock.on && !splash" class="primary ul" @click="unlock">解鎖</button></div></Transition>
</template>
<style>
:root{--tabs:calc(68px + var(--bot))}
#shell,main{position:absolute;inset:0;overflow:hidden}
main nav{position:absolute;left:0;right:0;bottom:0;height:var(--tabs);padding:6px 16px var(--bot);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid transparent;transition:background-color .3s;z-index:2}main nav.line{border-color:var(--ln)}
main nav button{height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:13px;line-height:18px;font-weight:500;color:var(--tm)}main nav [aria-current]{color:var(--tx);font-weight:700}
.layer{position:absolute;inset:0;z-index:5;background:var(--bg)}
.live{position:fixed;left:24px;right:24px;bottom:calc(var(--tabs) + 16px);display:flex;justify-content:center;pointer-events:none;z-index:30}.toast{background:var(--pr);color:var(--on);border-radius:22px;padding:10px 20px;font-weight:500}
.splash{position:fixed;inset:0;z-index:50;background:#f6c344;color:#1f1d2b;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}.splash h1{font-size:30px}.splash .ul{position:absolute;left:24px;right:24px;width:auto;bottom:calc(32px + var(--bot));background:#1f1d2b;color:#fff}
.fail{position:absolute;z-index:20;left:16px;right:16px;top:calc(var(--top) + 8px);background:var(--err);color:var(--sf);border-radius:20px;padding:8px 8px 8px 16px;display:flex;align-items:center;gap:8px;font-size:.9375rem}.fail span{flex:1}.fail button{min-height:44px;padding:0 12px;font-weight:700}
.restore{display:flex;align-items:center;justify-content:center;margin-top:12px;flex:none;position:relative}.restore input{position:absolute;inset:0;opacity:0}
.broken{padding:calc(var(--top) + 48px) 24px;gap:12px;background:var(--bg)}
</style>
