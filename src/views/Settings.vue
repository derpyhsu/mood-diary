<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from '../ui/Icon.vue'
import Sheet from '../ui/Sheet.vue'
import { native, state, askNotify, reschedule, exportAs, importFrom, backup } from '../core/store'
import { canLock, verify, during } from '../core/lock'
import { platform } from '../core/platform'
import { regain } from '../core/photos'
import { check } from '../core/update'
import { pop, say } from '../core/nav'
import { t, when, setting, lang } from '../core/i18n'
import { App as Cap } from '@capacitor/app'
import { version } from '../../package.json'
const build = ref(''), asking = ref(false)
if (native) Cap.getInfo().then((i) => (build.value = ` (${i.build})`)).catch(() => {})
async function ask() { asking.value = true; const r = await check(); asking.value = false; if (r !== 'shown') say(t(r === 'latest' ? 'upLatest' : 'upFail')) }
const s = state.settings, sheet = ref(''), file = ref<HTMLInputElement>()
const THEME = { system: 'sys', light: 'light', dark: 'dark' }, SIZE = { m: 'szm', l: 'szl', xl: 'szxl' }, LANG = { zh: '繁體中文', en: 'English', ja: '日本語' }
const at = computed(() => {
  if (!s.backup) return t('bOff')
  if (state.backupFailed) return t('bFail')
  if (!state.backupAt) return t('bNone')
  return t('bAt', { t: when(state.backupAt) })
})
async function remind() { if (!s.remind && !(await (platform.ios ? during(askNotify) : askNotify()))) return say(t('needNotify')); s.remind = !s.remind; reschedule() }
// iPhone 的時間滾輪有「重置」，按了會變空白
function timeSet() { if (!s.remindAt) s.remindAt = '22:30'; reschedule() }
async function lockIt() {
  if (!s.lock && !(await canLock())) return say(t('needLock'))
  if (await verify(t(s.lock ? 'lockOff' : 'lockOn'))) s.lock = !s.lock
}
function bk() { s.backup = !s.backup; if (s.backup) backup() }
function setLang(l: typeof s.lang) { s.lang = l; setting.value = l; sheet.value = ''; reschedule() }
async function doExport(k: 'json' | 'txt') { sheet.value = ''; try { await exportAs(k) } catch { say(t('xFail')) } }
async function doImport(e: Event) {
  const i = e.target as HTMLInputElement, f = i.files?.[0]; i.value = ''
  if (!f) return
  try { const n = await importFrom(f); await regain(); say(n ? t('restored', { n }) : t('already')); reschedule() } catch { say(t('badFile')) }
}
</script>
<template>
  <div class="page s">
    <div><button class="backbtn top" @click="pop"><Icon n="back" :size="20" />{{ t('back') }}</button></div><h1 class="h1">{{ t('settings') }}</h1>
    <section><h2>{{ t('gDaily') }}</h2><div class="box"><button role="switch" :aria-checked="s.remind" @click="remind"><span>{{ t('remind') }}</span><i class="sw" /></button>
      <label :class="{ off: !s.remind }"><span>{{ t('time') }}</span><input v-model="s.remindAt" type="time" required :disabled="!s.remind" @change="timeSet"></label></div><p>{{ t('remindP') }}</p></section>
    <section><h2>{{ t('gLook') }}</h2><div class="box"><button @click="sheet = 'theme'"><span>{{ t('theme') }}</span><em>{{ t(THEME[s.theme]) }}</em><Icon n="next" :size="16" /></button><button @click="sheet = 'size'"><span>{{ t('size') }}</span><em>{{ t(SIZE[s.size]) }}</em><Icon n="next" :size="16" /></button><button @click="sheet = 'lang'"><span>{{ t('lang') }}</span><em>{{ s.lang === 'system' ? t('sys') : LANG[s.lang] }}</em><Icon n="next" :size="16" /></button></div></section>
    <section><h2>{{ t('gKeep') }}</h2><div class="box"><button role="switch" :aria-checked="s.lock" @click="lockIt"><span>{{ t('lock') }}</span><i class="sw" /></button><button v-if="!platform.ios" role="switch" :aria-checked="s.backup" @click="bk"><span>{{ t('backup') }}</span><i class="sw" /></button>
      <button @click="sheet = 'out'"><span>{{ t('export') }}</span><Icon n="next" :size="16" /></button><button @click="file?.click()"><span>{{ t('restore') }}</span><Icon n="next" :size="16" /></button></div><p v-if="!platform.ios">{{ at }}</p><p>{{ t('bWhere') }}</p></section>
    <section><h2>{{ t('gAbout') }}</h2><div class="box"><a :href="`https://derpystudio.github.io/mood-diary/privacy${platform.ios ? '-ios' : ''}.html?lang=${lang}`" target="_blank" rel="noopener"><span>{{ t('privacy') }}</span><Icon n="next" :size="16" /></a>
      <div><span>{{ t('version') }}</span><em>{{ version }}{{ build }}</em></div><button :disabled="asking" @click="ask"><span>{{ t('upCheck') }}</span><em v-if="asking">{{ t('upNow') }}</em><Icon v-else n="next" :size="16" /></button></div></section>
    <input ref="file" type="file" accept=".json,application/json" hidden @change="doImport">
    <Sheet :open="sheet === 'theme'" :title="t('theme')" @close="sheet = ''"><div class="opts" role="radiogroup"><button v-for="(n, k) in THEME" :key="k" role="radio" :aria-checked="s.theme === k" :class="{ on: s.theme === k }" @click="s.theme = k; sheet = ''">{{ t(n) }}</button></div></Sheet>
    <Sheet :open="sheet === 'size'" :title="t('size')" @close="sheet = ''"><div class="opts" role="radiogroup"><button v-for="(n, k) in SIZE" :key="k" role="radio" :aria-checked="s.size === k" :class="{ on: s.size === k }" @click="s.size = k; sheet = ''">{{ t(n) }}</button></div></Sheet>
    <Sheet :open="sheet === 'lang'" :title="t('lang')" @close="sheet = ''"><div class="opts" role="radiogroup"><button role="radio" :aria-checked="s.lang === 'system'" :class="{ on: s.lang === 'system' }" @click="setLang('system')">{{ t('sys') }}</button><button v-for="(n, k) in LANG" :key="k" role="radio" :lang="k" :aria-checked="s.lang === k" :class="{ on: s.lang === k }" @click="setLang(k)">{{ n }}</button></div></Sheet>
    <Sheet :open="sheet === 'out'" :title="t('export')" @close="sheet = ''"><button class="primary" @click="doExport('json')">{{ t('xJson') }}</button><button class="plain" @click="doExport('txt')">{{ t('xTxt') }}</button></Sheet>
  </div>
</template>
<style scoped>
.s{background:var(--bg);padding-bottom:calc(24px + var(--bot))}.s>*{flex:none}.top{margin:8px}.h1{padding:0 24px}
section{padding:20px 16px 0}h2{font-size:.9375rem;font-weight:500;color:var(--mt);padding:0 8px 8px}section p{font-size:.8125rem;line-height:1.55;color:var(--mt);padding:8px 8px 0}
.box{background:var(--sf);border-radius:24px;overflow:hidden}.box>*{width:100%;min-height:56px;padding:4px 16px;display:flex;align-items:center;gap:8px;text-align:left}.box>a{color:inherit;text-decoration:none}.box>button:active,.box>a:active{transform:none;background:var(--sf2)}.box span{flex:1}.box em{font-style:normal;color:var(--mt)}.box svg{color:var(--mt)}
.off{opacity:.45}input[type=time]{border:0;background:var(--sf2);border-radius:12px;height:44px;padding:0 12px;outline-offset:-2px}input::-webkit-calendar-picker-indicator{display:none}
.sw{width:52px;height:32px;border-radius:16px;background:var(--mt);position:relative;flex:none;transition:background-color .2s}.sw::after{content:'';position:absolute;left:4px;top:4px;width:24px;height:24px;border-radius:12px;background:#fff;transition:transform .2s}[aria-checked=true] .sw{background:#2f8a69}[aria-checked=true] .sw::after{transform:translateX(20px)}
.opts{display:flex;flex-direction:column;gap:8px}.opts button{min-height:52px;border-radius:16px;background:var(--sf2);font-weight:500}.opts .on{background:var(--pr);color:var(--on)}
</style>
