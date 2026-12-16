<script setup lang="ts">
import { computed } from 'vue'
import Mood from '../ui/Mood.vue'
import { nameOf } from '../core/moods'
import { state } from '../core/store'
import { monthOf, monthName, parse, WEEK } from '../core/days'
import { go, push } from '../core/nav'
const groups = computed(() => {
  const g: { m: string; ks: string[] }[] = []
  for (const k of Object.keys(state.entries).sort().reverse()) { const m = monthOf(k); if (g.at(-1)?.m !== m) g.push({ m, ks: [] }); g.at(-1)!.ks.push(k) }
  return g
})
</script>
<template>
  <div class="page d">
    <div v-if="!groups.length" class="empty"><Mood :m="3" :size="120" /><h1>還沒有日記</h1><button class="primary" @click="go('today')">記今天</button></div>
    <section v-for="g in groups" :key="g.m"><header class="head"><div class="sub">{{ g.m.slice(0, 4) }} 年</div><h1 class="h1">{{ monthName(g.m) }}</h1></header>
      <div class="list"><button v-for="k in g.ks" :key="k" :class="{ card: state.entries[k].t.trim() }" @click="push({ name: 'write', day: k })"><span class="ic"><Mood :m="state.entries[k].m" :size="state.entries[k].t.trim() ? 52 : 40" /></span>
        <span class="b"><span class="sub">{{ parse(k).getDate() }} 日 星期{{ WEEK[parse(k).getDay()] }}，{{ nameOf(state.entries[k].m) }}</span><span v-if="state.entries[k].t.trim()" class="t">{{ state.entries[k].t }}</span></span></button></div></section>
  </div>
</template>
<style scoped>
.d{padding-bottom:calc(var(--tabs) + 16px)}.d>*{flex:none}
.list{display:flex;flex-direction:column;gap:12px;padding:16px 16px 0}.list button{display:flex;gap:16px;align-items:center;text-align:left;padding:0 16px 0 12px;min-height:48px}.list .card{border-radius:24px;padding:14px 16px 14px 12px;align-items:flex-start}
.ic{width:52px;display:flex;justify-content:center;flex:none}.b{flex:1;min-width:0}.sub{display:block}.t{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line;overflow-wrap:anywhere;margin-top:2px}
.empty{margin:auto;width:100%;padding:24px;display:flex;flex-direction:column;align-items:center;gap:20px}.empty h1{font-size:1.5rem}.empty .primary{width:auto;padding:0 32px}
</style>
