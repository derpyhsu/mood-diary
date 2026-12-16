<script setup lang="ts">
import { computed, ref } from 'vue'
import Mood from '../ui/Mood.vue'
import Icon from '../ui/Icon.vue'
import { MOODS, nameOf, type Mood as M } from '../core/moods'
import { state } from '../core/store'
import { byMood, counts, pair } from '../core/stats'
import { monthOf, shiftMonth, monthName, short } from '../core/days'
import { pop, push } from '../core/nav'
const props = defineProps<{ mood: number; today: string }>()
const m = ref(props.mood as M)
const two = computed(() => pair(state.entries, m.value))
const rest = computed(() => byMood(state.entries, m.value).filter((k) => state.entries[k].t.trim() && k !== two.value?.now && k !== two.value?.then))
const line = computed(() => { const a = monthOf(props.today), b = shiftMonth(a, -1); return `${monthName(b)}有 ${counts(state.entries, b)[m.value - 1]} 天，${monthName(a)}到今天 ${counts(state.entries, a)[m.value - 1]} 天` })
</script>
<template>
  <div class="page c" :style="{ background: `var(--t${m})` }">
    <div><button class="backbtn top" @click="pop"><Icon n="back" :size="20" />返回</button></div>
    <h1 class="h1">同樣是{{ nameOf(m) }}的日子</h1><p class="sub line">{{ line }}</p>
    <div class="pick" role="radiogroup" aria-label="換一種狀態"><button v-for="x in MOODS" :key="x.id" role="radio" :aria-label="x.name" :aria-checked="x.id === m" :class="{ on: x.id === m }" @click="m = x.id"><Mood :m="x.id" :size="48" /></button></div>
    <div class="list">
      <template v-if="two">
        <button v-if="two.then" class="card e" @click="push({ name: 'write', day: two.then })"><span class="sub"><b>{{ short(two.then) }}</b><b>以前</b></span>{{ state.entries[two.then].t }}</button>
        <button class="card e" @click="push({ name: 'write', day: two.now })"><span class="sub"><b>{{ short(two.now) }}</b><b>最近</b></span>{{ state.entries[two.now].t }}</button>
        <p v-if="two.then" class="q">一樣是{{ nameOf(m) }}，有什麼不一樣嗎？</p><p v-else class="q">再過一陣子，這裡會多一篇以前的，讓你對照。</p>
        <template v-if="rest.length"><h2>其他{{ nameOf(m) }}的日子</h2><button v-for="k in rest" :key="k" class="card e" @click="push({ name: 'write', day: k })"><span class="sub"><b>{{ short(k) }}</b></span>{{ state.entries[k].t }}</button></template>
      </template>
      <p v-else class="q">{{ nameOf(m) }}的日子還沒寫過字。</p>
    </div>
  </div>
</template>
<style scoped>
.c{transition:background-color .3s;padding-bottom:calc(24px + var(--bot))}.c>*{flex:none}.top{margin:8px}.h1{padding:0 24px}.line{padding:4px 24px 0;color:var(--tm)}
.pick{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:16px 16px 0}.pick button{height:60px;border-radius:20px;display:flex;align-items:center;justify-content:center}.on{background:var(--sel)}
.list{display:flex;flex-direction:column;gap:12px;padding:16px 16px 0}.e{padding:20px;text-align:left;font-size:1.1875rem;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}.e .sub{display:flex;justify-content:space-between;margin-bottom:8px}.e b{font-weight:400}
.q{padding:8px;color:var(--tx)}h2{font-size:1.0625rem;padding:12px 8px 0}
</style>
