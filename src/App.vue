<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { App as Cap } from '@capacitor/app'
import { LocalNotifications } from '@capacitor/local-notifications'
import { registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { native, state, load, reschedule, exportAs, importFrom } from './core/store'
import { todayKey } from './core/days'
import { nav, go, back, home, say, toast, TABS } from './core/nav'
import { lock, onActive, unlock } from './core/lock'
import Today from './views/Today.vue'
import Overview from './views/Overview.vue'
import Diary from './views/Diary.vue'
import Write from './views/Write.vue'
import Compare from './views/Compare.vue'
import PhotoView from './views/PhotoView.vue'
import { refresh } from './core/photos'
import { t, lang } from './core/i18n'
import Settings from './views/Settings.vue'
import Icon from './ui/Icon.vue'
import Heart from './ui/Heart.vue'
import Sheet from './ui/Sheet.vue'
import { update, autoCheck, accept } from './core/update'
const today = ref(todayKey()), splash = ref(true), sys = matchMedia('(prefers-color-scheme: dark)'), sysDark = ref(sys.matches)
const dark = computed(() => (state.settings.theme === 'system' ? sysDark.value : state.settings.theme === 'dark'))
const covered = computed(() => splash.value || lock.on || lock.cover)
sys.addEventListener('change', (e) => (sysDark.value = e.matches))
const WindowTint = registerPlugin<{ set(o: { color: string }): Promise<void> }>('WindowTint')
const black = computed(() => nav.stack[nav.stack.length - 1]?.name === 'photo') // 看照片時整頁是黑的
watch([dark, () => state.settings.size, covered, lang, black], () => {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
  document.documentElement.dataset.size = state.settings.size
  document.documentElement.lang = { zh: 'zh-Hant', en: 'en', ja: 'ja' }[lang.value]
  document.title = t('app')
  if (native) {
    const night = (dark.value || black.value) && !covered.value
    SystemBars.setStyle({ style: night ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})
    WindowTint.set({ color: covered.value ? '#f6c344' : black.value ? '#0c0b11' : dark.value ? '#16151d' : '#f5f5f8' }).catch(() => {})
  }
}, { immediate: true })
const tick = () => { const d = todayKey(); if (d !== today.value) today.value = d }
onMounted(async () => {
  await load()
  refresh()
  if (state.settings.lock) lock.on = true
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
  setTimeout(() => { splash.value = false; if (lock.on) unlock() }, quiet ? 300 : 1800)
  reschedule()
  setInterval(tick, 30_000)
  if (native) {
    Cap.addListener('backButton', () => { if (lock.on || lock.cover || !back()) Cap.minimizeApp() })
    LocalNotifications.addListener('localNotificationActionPerformed', () => { tick(); home() })
    Cap.addListener('appStateChange', ({ isActive }) => { onActive(isActive); if (isActive) { tick(); reschedule(); refresh() } })
  }
})
// 等開場動畫和解鎖都過了才檢查新版；正在別頁（例如寫日記）就等回來再跳
const once = watch(covered, (c) => { if (!c) { once(); autoCheck() } })
const asking = computed(() => !!update.ask && !covered.value && (!nav.stack.length || nav.stack[nav.stack.length - 1].name === 'settings'))
const kind = ref<'new' | 'ready'>('new')
watch(() => update.ask, (a) => { if (a) kind.value = a }) // 收起來的動畫途中字不要變
async function restore(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  try { say(t('restored', { n: await importFrom(f) })) } catch { say(t('badFile')) }
}
const bg = computed(() => { const e = state.entries[today.value]; return nav.tab === 'today' && e ? `var(--t${e.m})` : 'var(--bg)' })
</script>
<template>
  <div id="shell" :inert="covered || undefined">
    <template v-if="state.ready && !state.broken">
      <main :inert="nav.stack.length > 0 || undefined">
        <Transition :name="nav.dir"><Today v-if="nav.tab === 'today'" key="t" :day="today" /><Overview v-else-if="nav.tab === 'overview'" key="o" :today="today" /><Diary v-else key="d" /></Transition>
        <nav :style="{ background: bg }" :class="{ line: nav.tab !== 'today' }"><button v-for="x in TABS" :key="x" :aria-current="nav.tab === x ? 'page' : undefined" @click="go(x)"><Icon :n="x" />{{ t(x) }}</button></nav>
      </main>
      <TransitionGroup name="push">
        <div v-for="(p, i) in nav.stack" :key="p.id" class="layer" :inert="i < nav.stack.length - 1 || undefined">
          <Write v-if="p.name === 'write'" :day="p.day!" /><Today v-else-if="p.name === 'pick'" :day="p.day!" past /><Compare v-else-if="p.name === 'compare'" :mood="p.mood!" :today="today" /><PhotoView v-else-if="p.name === 'photo'" :day="p.day!" :at="p.at!" /><Settings v-else />
        </div>
      </TransitionGroup>
      <div v-if="state.saveFailed" class="fail" role="alert"><span>{{ t('saveFail') }}</span><button @click="exportAs('json')">{{ t('exportNow') }}</button></div>
    </template>
    <div v-else-if="state.broken" class="page broken"><h1 class="h1">{{ t('broken') }}</h1><p>{{ t('brokenP') }}</p><label class="primary restore">{{ t('pickBackup') }}<input type="file" accept=".json,application/json" @change="restore"></label></div>
  </div>
  <Sheet :open="asking" :title="t(kind === 'ready' ? 'upReady' : 'upNew')" @close="update.ask = ''"><p class="sub">{{ t(kind === 'ready' ? 'upReadyP' : 'upNewP') }}</p><button class="primary" @click="accept().catch(() => say(t('upFail')))">{{ t(kind === 'ready' ? 'upRestart' : 'upGo') }}</button><button class="plain" @click="update.ask = ''">{{ t('upLater') }}</button></Sheet>
  <div class="live" aria-live="polite"><Transition name="fade"><div v-if="toast" class="toast">{{ toast }}</div></Transition></div>
  <Transition name="fade"><div v-if="covered" class="splash"><Heart :size="280" :draw="splash" /><h1>{{ t('app') }}</h1><button v-if="lock.on && !splash" class="primary ul" @click="unlock">{{ t('unlock') }}</button></div></Transition>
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
