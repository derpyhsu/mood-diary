<script setup lang="ts">
import { computed } from 'vue'
import Mood from '../ui/Mood.vue'
import Icon from '../ui/Icon.vue'
import { MOODS, type Mood as M } from '../core/moods'
import { state, setMood, reschedule } from '../core/store'
import { t, label, moodName, moodHint } from '../core/i18n'
import { go, pop, push, replace } from '../core/nav'
const props = defineProps<{ day: string; past?: boolean }>()
const e = computed(() => state.entries[props.day])
const cur = computed(() => e.value?.m ?? null)
async function pick(m: M) { await setMood(props.day, m); reschedule() }
function write() { (props.past ? replace : push)({ name: 'write', day: props.day }) }
function done() { props.past ? pop() : go('overview') }
</script>
<template>
  <div class="page today" :class="{ past }" :style="{ background: cur ? `var(--t${cur})` : 'var(--bg)' }">
    <header>
      <button v-if="past" class="backbtn" @click="pop"><Icon n="back" :size="20" />{{ t('back') }}</button>
      <span v-else class="date">{{ label(day) }}</span>
      <button v-if="!past" class="gear" :aria-label="t('settings')" @click="push({ name: 'settings' })"><Icon n="gear" /></button>
    </header>
    <div class="mid">
      <div class="big">
        <div v-if="cur" :key="cur" class="pop"><Mood :m="cur" :size="232" label /></div>
        <div v-else class="none" aria-hidden="true" />
      </div>
      <h1>{{ cur ? moodName(cur) : t(past ? 'askThen' : 'askToday') }}</h1>
      <p class="hint" aria-live="polite">{{ cur ? moodHint(cur) : past ? label(day) : t('askHint') }}</p>
    </div>
    <div class="pick" role="radiogroup" :aria-label="t('state')">
      <button v-for="m in MOODS" :key="m" role="radio" :aria-checked="cur === m" :class="{ on: cur === m }" @click="pick(m)"><Mood :m="m" :size="52" />{{ moodName(m) }}</button>
    </div>
    <div class="act">
      <button class="primary" :disabled="!cur" @click="write">{{ t(e?.t.trim() ? 'writeMore' : 'write') }}</button>
      <button class="plain" :disabled="!cur" @click="done">{{ t('enough') }}</button>
    </div>
  </div>
</template>
<style scoped>
.today{transition:background-color .3s ease;padding-bottom:var(--tabs)}.past{padding-bottom:var(--bot)}
header{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 0 24px;flex:none}.past header{padding-left:8px}
.date{font-weight:500;color:var(--tm)}.gear{width:48px;height:48px;display:flex;align-items:center;justify-content:center}
.mid{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:0}
.big{--s:min(232px,29vh);width:var(--s);height:var(--s);display:flex;align-items:center;justify-content:center}.big :deep(svg){width:var(--s);height:var(--s)}.none{width:84%;height:84%;border-radius:50%;border:3px dashed var(--mt);opacity:.5}
h1{font-size:2.5rem;line-height:1.2;margin-top:16px;text-align:center;padding:0 16px}html:lang(en) h1{font-size:2.125rem}.hint{margin-top:4px;color:var(--tm);text-align:center;padding:0 24px}
.pick{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:16px 12px 0;flex:none}
.pick button{border-radius:20px;padding:8px 0;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:min(.9375rem,3.9vw);line-height:1.35;font-weight:500}.pick .on{background:var(--sel)}
.act{display:flex;flex-direction:column;gap:4px;padding:20px 24px 8px;flex:none}
</style>
