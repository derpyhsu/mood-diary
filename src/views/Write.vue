<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import Mood from '../ui/Mood.vue'
import Icon from '../ui/Icon.vue'
import Sheet from '../ui/Sheet.vue'
import { MOODS, type Mood as M } from '../core/moods'
import { state, setMood, setText, remove } from '../core/store'
import { short } from '../core/days'
import { pop, say } from '../core/nav'
const props = defineProps<{ day: string }>()
const e = computed(() => state.entries[props.day])
const mood = computed(() => MOODS[(e.value?.m ?? 3) - 1])
const text = ref(e.value?.t ?? ''), box = ref<HTMLTextAreaElement>()
const change = ref(false), drop = ref(false), del = ref(false)
let t = 0, gone = false
function typed() { clearTimeout(t); t = window.setTimeout(flush, 400) }
function flush() { clearTimeout(t); if (!gone) return setText(props.day, text.value) }
const hide = () => { if (document.hidden) flush() }
onMounted(() => { document.addEventListener('visibilitychange', hide); if (!text.value) setTimeout(() => box.value?.focus(), 320) })
onUnmounted(() => { document.removeEventListener('visibilitychange', hide); flush() })
async function done() { await flush(); if (state.saveFailed) return; pop(); say('存好了') }
async function dropText() { text.value = ''; await flush(); drop.value = false; pop(); say('文字沒有留下來') }
async function removeDay() { gone = true; clearTimeout(t); await remove(props.day); del.value = false; pop(); say('刪掉了') }
async function pick(m: M) { await setMood(props.day, m); change.value = false }
</script>
<template>
  <div class="page w" :style="{ background: `var(--t${mood.id})` }">
    <header><button class="backbtn" @click="pop"><Icon n="back" :size="20" />返回</button><button class="save" @click="done">存起來</button></header>
    <div class="ask">
      <button :aria-label="`${mood.name}，換一個狀態`" @click="change = true"><Mood :m="mood.id" :size="72" /></button>
      <div><div class="sub2">{{ short(day) }}，{{ mood.name }}</div><h1>{{ mood.hint }}</h1></div>
    </div>
    <textarea ref="box" v-model="text" aria-label="日記內容" placeholder="想到什麼就寫什麼" @input="typed" @blur="flush" />
    <footer><button v-if="mood.id === 2 && text.trim()" class="plain" @click="drop = true">倒完了，不留文字</button><span v-else class="sub">邊寫邊存</span><button class="plain" @click="del = true">刪掉這天</button></footer>
    <Sheet :open="change" title="換一個狀態" @close="change = false"><div class="row"><button v-for="m in MOODS" :key="m.id" :aria-pressed="m.id === mood.id" :class="{ on: m.id === mood.id }" @click="pick(m.id)"><Mood :m="m.id" :size="52" />{{ m.name }}</button></div></Sheet>
    <Sheet :open="drop" title="不留文字？" @close="drop = false"><p class="sub">這天寫的字會清掉，找不回來。還是會記得這天是「煩」。</p><button class="primary danger" @click="dropText">清掉文字</button><button class="plain" @click="drop = false">先留著</button></Sheet>
    <Sheet :open="del" :title="`刪掉 ${short(day)}？`" @close="del = false"><p class="sub">這天的狀態和寫的字都會刪掉。</p><button class="primary danger" @click="removeDay">刪掉</button><button class="plain" @click="del = false">取消</button></Sheet>
  </div>
</template>
<style scoped>
.w{transition:background-color .3s;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:center;padding:8px 16px 0 8px;flex:none}
.save{height:44px;padding:0 24px;border-radius:22px;background:var(--pr);color:var(--on);font-weight:700}
.ask{display:flex;align-items:center;gap:16px;padding:12px 24px 0;flex:none}.sub2{font-size:.9375rem;color:var(--tm)}.ask h1{font-size:1.25rem;line-height:1.4;margin-top:2px}
textarea{flex:1;min-height:0;margin-top:20px;width:100%;border:0;border-radius:28px 28px 0 0;background:var(--sf);padding:24px;font-size:1.1875rem;line-height:1.8;resize:none;outline:none;user-select:text;-webkit-user-select:text}
textarea::placeholder{color:var(--mt);opacity:1}
footer{display:flex;justify-content:space-between;align-items:center;background:var(--sf);padding:0 8px calc(4px + var(--bot));flex:none;font-size:.9375rem}footer .sub{padding-left:16px}
.row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.row button{border-radius:20px;padding:8px 0;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:.9375rem}.row .on{background:var(--sf2)}
</style>
<style>.danger{background:var(--err)!important;color:#fff!important}html[data-theme=dark] .danger{color:#3b0906!important}</style>
