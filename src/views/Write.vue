<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import Mood from '../ui/Mood.vue'
import Icon from '../ui/Icon.vue'
import Sheet from '../ui/Sheet.vue'
import PickSheet from '../ui/PickSheet.vue'
import PhotoBox from '../ui/Photo.vue'
import { MOODS, type Mood as M } from '../core/moods'
import { state, setMood, setText, setPhotos, remove } from '../core/store'
import type { Photo } from '../core/stats'
import { photos, alive, can, list, request, pick as sysPick, epoch, MAX } from '../core/photos'
import { t as tr, short, moodName, moodHint } from '../core/i18n'
import { pop, push, say } from '../core/nav'
const props = defineProps<{ day: string }>()
const e = computed(() => state.entries[props.day])
const mood = computed(() => e.value?.m ?? 3)
const text = ref(e.value?.t ?? ''), box = ref<HTMLTextAreaElement>()
const change = ref(false), drop = ref(false), del = ref(false)
let timer = 0, gone = false
function typed() { clearTimeout(timer); timer = window.setTimeout(flush, 400) }
function flush() { clearTimeout(timer); if (!gone) return setText(props.day, text.value) }
const hide = () => { if (document.hidden) flush() }
onMounted(() => { document.addEventListener('visibilitychange', hide) })
onUnmounted(() => { document.removeEventListener('visibilitychange', hide); flush() })
async function done() { await flush(); if (state.saveFailed) return; pop(); say(tr('saved')) }
async function dropText() { text.value = ''; await flush(); drop.value = false; pop(); say(tr('dropped')) }
async function removeDay() { gone = true; clearTimeout(timer); await remove(props.day); del.value = false; pop(); say(tr('deleted')) }
async function pick(m: M) { await setMood(props.day, m); change.value = false }
// ── 照片：只記相簿裡是哪一張 ──
const picking = ref(false), near = ref<Photo[]>([]), found = ref(0)
const mine = computed(() => alive(e.value?.p))
async function look() { if (!can.value) return; try { const r = await list(props.day, 0, 3); near.value = r.photos; found.value = r.total } catch { found.value = 0 } }
onMounted(look); watch(() => [photos.access, epoch.n], look)
async function addPhotos() {
  box.value?.blur()
  if (!can.value) await request()
  if (can.value) { picking.value = true; return }
  // 不給相簿權限也能用：改由系統的選照片畫面挑。
  try { const got = await sysPick(), old = e.value?.p ?? []; if (got.length) await setPhotos(props.day, [...old, ...got.filter((g) => !old.some((o) => o.id === g.id))].slice(0, MAX)) } catch { say(tr('pFail')) }
}
function picked(sel: Photo[]) { picking.value = false; const hidden = (e.value?.p ?? []).filter((x) => !mine.value.some((m) => m.id === x.id)); setPhotos(props.day, [...sel, ...hidden]) }
</script>
<template>
  <div class="page w" :style="{ background: `var(--t${mood})` }">
    <header><button class="backbtn" @click="pop"><Icon n="back" :size="20" />{{ tr('back') }}</button><button class="save" @click="done">{{ tr('save') }}</button></header>
    <div class="ask">
      <button :aria-label="tr('moodTap', { m: moodName(mood) })" @click="change = true"><Mood :m="mood" :size="72" /></button>
      <div><div class="sub2">{{ short(day) }}{{ tr('comma') }}{{ moodName(mood) }}</div><h1>{{ moodHint(mood) }}</h1></div>
    </div>
    <div class="sheet">
      <div v-if="mine.length" class="strip"><button v-for="(p, i) in mine" :key="p.id" :aria-label="tr('pOpen', { n: i + 1 })" @click="push({ name: 'photo', day, at: i })"><PhotoBox :p="p" :size="320" /></button><button class="add" :aria-label="tr('pAdd')" @click="addPhotos"><Icon n="plus" /></button></div>
      <button v-else-if="can && found" class="bar" @click="addPhotos"><span class="mini"><PhotoBox v-for="p in near" :key="p.id" :p="p" :size="320" /></span><span class="say">{{ tr('pBar', { n: found }) }}</span><Icon n="next" :size="20" /></button>
      <textarea ref="box" v-model="text" :aria-label="tr('entry')" :placeholder="tr('placeholder')" @input="typed" @blur="flush" />
      <footer><button class="icb" :aria-label="tr('pAdd')" @click="addPhotos"><Icon n="photo" /></button><button v-if="mood === 2 && text.trim()" class="plain" @click="drop = true">{{ tr('drop') }}</button><button class="icb" :aria-label="tr('delDay')" @click="del = true"><Icon n="trash" /></button></footer>
    </div>
    <PickSheet :open="picking" :day="day" :now="mine" @close="picking = false" @done="picked" />
    <Sheet :open="change" :title="tr('changeMood')" @close="change = false"><div class="row"><button v-for="m in MOODS" :key="m" :aria-pressed="m === mood" :class="{ on: m === mood }" @click="pick(m)"><Mood :m="m" :size="52" />{{ moodName(m) }}</button></div></Sheet>
    <Sheet :open="drop" :title="tr('dropQ')" @close="drop = false"><p class="sub">{{ tr('dropP') }}</p><button class="primary danger" @click="dropText">{{ tr('dropY') }}</button><button class="plain" @click="drop = false">{{ tr('dropN') }}</button></Sheet>
    <Sheet :open="del" :title="tr('delQ', { d: short(day) })" @close="del = false"><p class="sub">{{ tr('delP') }}</p><button class="primary danger" @click="removeDay">{{ tr('del') }}</button><button class="plain" @click="del = false">{{ tr('cancel') }}</button></Sheet>
  </div>
</template>
<style scoped>
.w{transition:background-color .3s;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:center;padding:8px 16px 0 8px;flex:none}
.save{height:44px;padding:0 24px;border-radius:22px;background:var(--pr);color:var(--on);font-weight:700}
.ask{display:flex;align-items:center;gap:16px;padding:12px 24px 0;flex:none}.sub2{font-size:.9375rem;color:var(--tm)}.ask h1{font-size:1.25rem;line-height:1.4;margin-top:2px}
.sheet{flex:1;min-height:0;margin-top:20px;border-radius:28px 28px 0 0;background:var(--sf);display:flex;flex-direction:column;overflow:hidden}
textarea{flex:1;min-height:0;width:100%;border:0;background:transparent;padding:20px 24px;font-size:1.1875rem;line-height:1.8;resize:none;outline:none;user-select:text;-webkit-user-select:text}
textarea::placeholder{color:var(--mt);opacity:1}
.strip{display:flex;gap:8px;padding:16px 16px 0;overflow-x:auto;flex:none}.strip::-webkit-scrollbar{display:none}.strip button{width:83px;height:83px;flex:none;border-radius:16px;overflow:hidden}.strip .ph{width:100%;height:100%}.add{background:var(--sf2);display:flex;align-items:center;justify-content:center}
.bar{margin:16px 16px 0;padding:12px;border-radius:20px;background:var(--sf2);display:flex;align-items:center;gap:12px;text-align:left;flex:none}.mini{display:flex;gap:4px}.mini .ph{width:56px;height:56px;border-radius:12px;background:var(--ln)}.say{flex:1;white-space:pre-line;font-weight:500;line-height:1.4}
footer{display:flex;justify-content:space-between;align-items:center;padding:0 8px calc(4px + var(--bot));flex:none;font-size:.9375rem;color:var(--tm)}.icb{width:48px;height:48px;display:flex;align-items:center;justify-content:center}
.row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.row button{border-radius:20px;padding:8px 0;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:min(.9375rem,3.6vw)}.row .on{background:var(--sf2)}
</style>
<style>.danger{background:var(--err)!important;color:#fff!important}html[data-theme=dark] .danger{color:#3b0906!important}</style>
