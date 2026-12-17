<script setup lang="ts">
import { computed } from 'vue'
import Mood from '../ui/Mood.vue'
import PhotoBox from '../ui/Photo.vue'
import { state } from '../core/store'
import { alive } from '../core/photos'
import { monthOf } from '../core/days'
import { t, monthName, year, dayLine, moodName } from '../core/i18n'
import { go, push } from '../core/nav'
const groups = computed(() => {
  const g: { m: string; ks: string[] }[] = []
  for (const k of Object.keys(state.entries).sort().reverse()) { const m = monthOf(k); if (g[g.length - 1]?.m !== m) g.push({ m, ks: [] }); g[g.length - 1].ks.push(k) }
  return g
})
const pics = (k: string) => alive(state.entries[k].p)
const rich = (k: string) => !!state.entries[k].t.trim() || pics(k).length > 0
</script>
<template>
  <div class="page d">
    <div v-if="!groups.length" class="empty"><Mood :m="3" :size="120" /><h1>{{ t('empty') }}</h1><button class="primary" @click="go('today')">{{ t('addToday') }}</button></div>
    <section v-for="g in groups" :key="g.m"><header class="head"><div class="sub">{{ year(g.m) }}</div><h1 class="h1">{{ monthName(g.m) }}</h1></header>
      <div class="list"><article v-for="k in g.ks" :key="k" :class="{ card: rich(k) }">
        <div v-if="pics(k).length" class="pics" :class="'n' + Math.min(3, pics(k).length)"><button v-for="(p, i) in pics(k).slice(0, 3)" :key="p.id" :aria-label="t('pOpen', { n: i + 1 })" @click="push({ name: 'photo', day: k, at: i })"><PhotoBox :p="p" :size="pics(k).length === 1 ? 1080 : i ? 560 : 800" /><b v-if="i === 2 && pics(k).length > 3">+{{ pics(k).length - 3 }}</b></button></div>
        <button class="e" @click="push({ name: 'write', day: k })"><span class="ic"><Mood :m="state.entries[k].m" :size="rich(k) ? 52 : 40" /></span>
          <span class="b"><span class="sub">{{ dayLine(k) }}{{ t('comma') }}{{ moodName(state.entries[k].m) }}</span><span v-if="state.entries[k].t.trim()" class="t">{{ state.entries[k].t }}</span></span></button></article></div></section>
  </div>
</template>
<style scoped>
.d{padding-bottom:calc(var(--tabs) + 16px)}.d>*{flex:none}
.list{display:flex;flex-direction:column;gap:12px;padding:16px 16px 0}.e{width:100%;display:flex;gap:16px;align-items:center;text-align:left;padding:0 16px 0 12px;min-height:48px}.card{border-radius:24px;overflow:hidden}.card .e{padding:14px 16px 14px 12px;align-items:flex-start}
.pics{display:grid;gap:4px;height:196px}.pics.n1{height:220px}.pics.n2{grid-template-columns:1fr 1fr}.pics.n3{grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr}.pics.n3 button:first-child{grid-row:1/3}.pics button{position:relative;min-height:0;overflow:hidden}.pics .ph{position:absolute;inset:0}.pics b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,9,16,.5);color:#fff;font-size:1.25rem}
.ic{width:52px;display:flex;justify-content:center;flex:none}.b{flex:1;min-width:0}.card .b{align-self:center}.sub{display:block}.t{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line;overflow-wrap:anywhere;margin-top:2px}
.empty{margin:auto;width:100%;padding:24px;display:flex;flex-direction:column;align-items:center;gap:20px}.empty h1{font-size:1.5rem}.empty .primary{width:auto;padding:0 32px}
</style>
