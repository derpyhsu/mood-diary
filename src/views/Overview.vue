<script setup lang="ts">
import { computed, ref } from 'vue'
import Mood from '../ui/Mood.vue'
import Icon from '../ui/Icon.vue'
import type { Mood as M } from '../core/moods'
import { state } from '../core/store'
import { counts, sum, headline, compareLine, pair } from '../core/stats'
import { monthOf, shiftMonth, daysIn, firstWeekday } from '../core/days'
import { t, monthName, monthShort, yearMonth, week, short, moodName } from '../core/i18n'
import { push } from '../core/nav'
const props = defineProps<{ today: string }>()
const now = computed(() => monthOf(props.today)), month = ref(now.value)
const prev = computed(() => shiftMonth(month.value, -1))
const cur = computed(() => counts(state.entries, month.value)), old = computed(() => counts(state.entries, prev.value))
const COLORS = ['#8f96dc', '#f0825f', '#b5c0ae', '#62b899', '#f6c344'], INK = ['#14163c', '#3d1206', '#1f281b', '#06291e', '#3a2a00']
const bars = computed(() => [[prev.value, old.value], [month.value, cur.value]].filter((r) => sum(r[1] as number[])) as [string, number[]][])
const days = computed(() => Array.from({ length: daysIn(month.value) }, (_, i) => `${month.value}-${String(i + 1).padStart(2, '0')}`))
// 優先帶去看能「以前對現在」的狀態，低落和煩排前面。
const link = computed(() => ([2, 1, 3, 4, 5] as M[]).find((m) => pair(state.entries, m)?.then) ?? null)
const head = computed(() => { const h = headline(cur.value); return t(h.k, { n: h.n, m: h.m ? moodName(h.m) : monthName(month.value) }) })
const line = computed(() => t(compareLine(cur.value, old.value).k, { pm: monthName(prev.value) }))
function open(k: string) { if (k > props.today) return; push(state.entries[k] ? { name: 'write', day: k } : { name: 'pick', day: k }) }
</script>
<template>
  <div class="page ov">
    <header class="head"><div class="bar"><span class="sub">{{ month === now ? t('soFar', { m: yearMonth(month) }) : yearMonth(month) }}</span>
      <span><button :aria-label="t('prevMonth')" @click="month = prev"><Icon n="back" :size="20" /></button><button :aria-label="t('nextMonth')" :disabled="month >= now" @click="month = shiftMonth(month, 1)"><Icon n="next" :size="20" /></button></span></div>
      <h1 class="h1">{{ head }}</h1></header>
    <section class="card cal"><div class="g wk"><span v-for="(w, i) in week" :key="i">{{ w }}</span></div>
      <div class="g"><span v-for="i in firstWeekday(month)" :key="'x' + i" />
        <button v-for="(k, i) in days" :key="k" :disabled="k > today" :aria-label="short(k) + t('comma') + (state.entries[k] ? moodName(state.entries[k].m) : t(k > today ? 'notYet' : 'missing'))" @click="open(k)">
          <Mood v-if="state.entries[k]" :m="state.entries[k].m" :size="44" /><span v-else :class="{ miss: k <= today }">{{ i + 1 }}</span></button></div></section>
    <section class="cmp"><h2>{{ line }}</h2>
      <div v-for="[m, c] in bars" :key="m" class="line"><span>{{ monthShort(m) }}</span><div class="stack" role="img" :aria-label="c.map((n, i) => t('nDays', { m: moodName(i + 1), n })).join(t('comma'))"><template v-for="(n, i) in c" :key="i"><div v-if="n" :style="{ flexGrow: n, background: COLORS[i], color: INK[i] }">{{ n }}</div></template></div></div></section>
    <button v-if="link" class="go" :style="{ background: `var(--t${link})` }" @click="push({ name: 'compare', mood: link })"><Mood :m="link" :size="52" /><span>{{ t('goCompare', { m: moodName(link) }) }}</span><Icon n="next" :size="20" /></button>
  </div>
</template>
<style scoped>
.ov{padding-bottom:calc(var(--tabs) + 16px)}.ov>*{flex:none}
.bar{display:flex;justify-content:space-between;align-items:center;margin-right:-12px}.bar button{width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center}
.cal{margin:12px 16px 0;padding:16px 8px 8px}.g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));justify-items:center}.wk{font-size:.8125rem;color:var(--mt);margin-bottom:4px}
.g button{width:100%;height:48px;display:flex;align-items:center;justify-content:center;font-size:.9375rem;color:var(--mt)}.g button:disabled{opacity:1}
.miss{width:36px;height:36px;border-radius:13px;background:var(--sf2);color:var(--tx);display:flex;align-items:center;justify-content:center}
.cmp{margin:20px 24px 0}h2{font-size:1.0625rem;line-height:1.4;margin-bottom:12px}.line{display:flex;align-items:center;gap:8px;font-size:.9375rem;margin-top:8px}.line>span{width:3.2em;flex:none}
.stack{display:flex;gap:3px;flex:1}.stack div{flex-basis:0;min-width:18px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:.8125rem;font-weight:700}
.go{margin:20px 16px 0;min-height:72px;padding:8px 16px 8px 12px;border-radius:24px;display:flex;align-items:center;gap:12px;text-align:left;font-weight:500;line-height:1.4}.go span{flex:1}
</style>
