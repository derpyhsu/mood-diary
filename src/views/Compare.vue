<script setup lang="ts">
import { computed, ref } from 'vue'
import Mood from '../ui/Mood.vue'
import Icon from '../ui/Icon.vue'
import { MOODS, type Mood as M } from '../core/moods'
import { state } from '../core/store'
import { byMood, counts, pair } from '../core/stats'
import { monthOf, shiftMonth } from '../core/days'
import { t, monthName, short, moodName } from '../core/i18n'
import PhotoBox from '../ui/Photo.vue'
import { alive } from '../core/photos'
import { pop, push } from '../core/nav'
const props = defineProps<{ mood: number; today: string }>()
const m = ref(props.mood as M)
const two = computed(() => pair(state.entries, m.value))
const rest = computed(() => byMood(state.entries, m.value).filter((k) => state.entries[k].t.trim() && k !== two.value?.now && k !== two.value?.then))
const line = computed(() => { const a = monthOf(props.today), b = shiftMonth(a, -1); return t('cmpLine', { a: monthName(b), x: counts(state.entries, b)[m.value - 1], b: monthName(a), y: counts(state.entries, a)[m.value - 1] }) })
</script>
<template>
  <div class="page c" :style="{ background: `var(--t${m})` }">
    <div><button class="backbtn top" @click="pop"><Icon n="back" :size="20" />{{ t('back') }}</button></div>
    <h1 class="h1">{{ t('same', { m: moodName(m) }) }}</h1><p class="sub line">{{ line }}</p>
    <div class="pick" role="radiogroup" :aria-label="t('otherMood')"><button v-for="x in MOODS" :key="x" role="radio" :aria-label="moodName(x)" :aria-checked="x === m" :class="{ on: x === m }" @click="m = x"><Mood :m="x" :size="48" /></button></div>
    <div class="list">
      <template v-if="two">
        <button v-if="two.then" class="card e" @click="push({ name: 'write', day: two.then })"><span class="sub"><b>{{ short(two.then) }}</b><b>{{ t('before') }}</b></span>{{ state.entries[two.then].t }}<span v-if="alive(state.entries[two.then].p).length" class="th"><PhotoBox v-for="p in alive(state.entries[two.then].p).slice(0, 4)" :key="p.id" :p="p" :size="320" /></span></button>
        <button class="card e" @click="push({ name: 'write', day: two.now })"><span class="sub"><b>{{ short(two.now) }}</b><b>{{ t('recent') }}</b></span>{{ state.entries[two.now].t }}<span v-if="alive(state.entries[two.now].p).length" class="th"><PhotoBox v-for="p in alive(state.entries[two.now].p).slice(0, 4)" :key="p.id" :p="p" :size="320" /></span></button>
        <p v-if="two.then" class="q">{{ t('diff', { m: moodName(m) }) }}</p><p v-else class="q">{{ t('later') }}</p>
        <template v-if="rest.length"><h2>{{ t('others', { m: moodName(m) }) }}</h2><button v-for="k in rest" :key="k" class="card e" @click="push({ name: 'write', day: k })"><span class="sub"><b>{{ short(k) }}</b></span>{{ state.entries[k].t }}<span v-if="alive(state.entries[k].p).length" class="th"><PhotoBox v-for="p in alive(state.entries[k].p).slice(0, 4)" :key="p.id" :p="p" :size="320" /></span></button></template>
      </template>
      <p v-else class="q">{{ t('noWords', { m: moodName(m) }) }}</p>
    </div>
  </div>
</template>
<style scoped>
.c{transition:background-color .3s;padding-bottom:calc(24px + var(--bot))}.c>*{flex:none}.top{margin:8px}.h1{padding:0 24px}.line{padding:4px 24px 0;color:var(--tm)}
.pick{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:16px 16px 0}.pick button{height:60px;border-radius:20px;display:flex;align-items:center;justify-content:center}.on{background:var(--sel)}
.list{display:flex;flex-direction:column;gap:12px;padding:16px 16px 0}.e{padding:20px;text-align:left;font-size:1.1875rem;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}.e .sub{display:flex;justify-content:space-between;margin-bottom:8px}.e b{font-weight:400}
.th{display:flex;gap:8px;margin-top:12px}.th .ph{width:64px;height:64px;border-radius:14px}
.q{padding:8px;color:var(--tx)}h2{font-size:1.0625rem;padding:12px 8px 0}
</style>
