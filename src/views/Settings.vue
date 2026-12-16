<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from '../ui/Icon.vue'
import Sheet from '../ui/Sheet.vue'
import { state, askNotify, reschedule, exportAs, importFrom, backup } from '../core/store'
import { canLock, verify } from '../core/lock'
import { pop, say } from '../core/nav'
const s = state.settings, sheet = ref(''), file = ref<HTMLInputElement>()
const THEME = { system: '跟隨系統', light: '淺色', dark: '深色' }, SIZE = { m: '標準', l: '大', xl: '特大' }
const at = computed(() => {
  if (!s.backup) return '自動備份關著。'
  if (state.backupFailed) return '剛剛沒備份成功，請先匯出一份放到別的地方。'
  if (!state.backupAt) return '記下第一天之後就會開始備份。'
  return `上次備份：${new Intl.DateTimeFormat('zh-TW', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(state.backupAt)}`
})
async function remind() { if (!s.remind && !(await askNotify())) return say('要先在手機設定允許通知'); s.remind = !s.remind; reschedule() }
async function lockIt() {
  if (!s.lock && !(await canLock())) return say('手機要先設好螢幕鎖')
  if (await verify(s.lock ? '關掉指紋鎖' : '打開指紋鎖')) s.lock = !s.lock
}
function bk() { s.backup = !s.backup; if (s.backup) backup() }
async function doExport(k: 'json' | 'txt') { sheet.value = ''; try { await exportAs(k) } catch { say('匯出失敗，再試一次') } }
async function doImport(e: Event) {
  const i = e.target as HTMLInputElement, f = i.files?.[0]; i.value = ''
  if (!f) return
  try { const n = await importFrom(f); say(n ? `放回 ${n} 天` : '都已經在裡面了'); reschedule() } catch { say('這個檔案不是心情日記的備份') }
}
</script>
<template>
  <div class="page s">
    <div><button class="backbtn top" @click="pop"><Icon n="back" :size="20" />返回</button></div><h1 class="h1">設定</h1>
    <section><h2>每天</h2><div class="box"><button role="switch" :aria-checked="s.remind" @click="remind"><span>晚上提醒我</span><i class="sw" /></button>
      <label :class="{ off: !s.remind }"><span>時間</span><input v-model="s.remindAt" type="time" required :disabled="!s.remind" @change="reschedule()"></label></div><p>今天記過就不會再提醒。</p></section>
    <section><h2>外觀</h2><div class="box"><button @click="sheet = 'theme'"><span>主題</span><em>{{ THEME[s.theme] }}</em><Icon n="next" :size="16" /></button><button @click="sheet = 'size'"><span>文字大小</span><em>{{ SIZE[s.size] }}</em><Icon n="next" :size="16" /></button></div></section>
    <section><h2>保管</h2><div class="box"><button role="switch" :aria-checked="s.lock" @click="lockIt"><span>指紋鎖</span><i class="sw" /></button><button role="switch" :aria-checked="s.backup" @click="bk"><span>自動備份</span><i class="sw" /></button>
      <button @click="sheet = 'out'"><span>匯出全部日記</span><Icon n="next" :size="16" /></button><button @click="file?.click()"><span>從備份放回來</span><Icon n="next" :size="16" /></button></div><p>{{ at }}</p><p>備份在手機的「文件／心情日記」，留最近 14 份，沒有加密。偶爾匯出一份到雲端硬碟，手機掉了也不怕。</p></section>
    <input ref="file" type="file" accept=".json,application/json" hidden @change="doImport">
    <Sheet :open="sheet === 'theme'" title="主題" @close="sheet = ''"><div class="opts" role="radiogroup"><button v-for="(n, k) in THEME" :key="k" role="radio" :aria-checked="s.theme === k" :class="{ on: s.theme === k }" @click="s.theme = k; sheet = ''">{{ n }}</button></div></Sheet>
    <Sheet :open="sheet === 'size'" title="文字大小" @close="sheet = ''"><div class="opts" role="radiogroup"><button v-for="(n, k) in SIZE" :key="k" role="radio" :aria-checked="s.size === k" :class="{ on: s.size === k }" @click="s.size = k; sheet = ''">{{ n }}</button></div></Sheet>
    <Sheet :open="sheet === 'out'" title="匯出全部日記" @close="sheet = ''"><button class="primary" @click="doExport('json')">備份檔，之後可以放回來</button><button class="plain" @click="doExport('txt')">文字檔，直接打開就能讀</button></Sheet>
  </div>
</template>
<style scoped>
.s{background:var(--bg);padding-bottom:calc(24px + var(--bot))}.s>*{flex:none}.top{margin:8px}.h1{padding:0 24px}
section{padding:20px 16px 0}h2{font-size:.9375rem;font-weight:500;color:var(--mt);padding:0 8px 8px}section p{font-size:.8125rem;line-height:1.55;color:var(--mt);padding:8px 8px 0}
.box{background:var(--sf);border-radius:24px;overflow:hidden}.box>*{width:100%;min-height:56px;padding:4px 16px;display:flex;align-items:center;gap:8px;text-align:left}.box>button:active{transform:none;background:var(--sf2)}.box span{flex:1}.box em{font-style:normal;color:var(--mt)}.box svg{color:var(--mt)}
.off{opacity:.45}input[type=time]{border:0;background:var(--sf2);border-radius:12px;height:44px;padding:0 12px;outline-offset:-2px}input::-webkit-calendar-picker-indicator{display:none}
.sw{width:52px;height:32px;border-radius:16px;background:var(--mt);position:relative;flex:none;transition:background-color .2s}.sw::after{content:'';position:absolute;left:4px;top:4px;width:24px;height:24px;border-radius:12px;background:#fff;transition:transform .2s}[aria-checked=true] .sw{background:#2f8a69}[aria-checked=true] .sw::after{transform:translateX(20px)}
.opts{display:flex;flex-direction:column;gap:8px}.opts button{min-height:52px;border-radius:16px;background:var(--sf2);font-weight:500}.opts .on{background:var(--pr);color:var(--on)}
</style>
