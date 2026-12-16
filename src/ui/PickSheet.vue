<script setup lang="ts">
import { ref, watch } from 'vue'
import Sheet from './Sheet.vue'
import PhotoBox from './Photo.vue'
import type { Photo } from '../core/stats'
import { list, request, photos, MAX } from '../core/photos'
import { t, short } from '../core/i18n'
import { say } from '../core/nav'
const props = defineProps<{ open: boolean; day: string; now: Photo[] }>()
const emit = defineEmits<{ close: []; done: [Photo[]] }>()
const all = ref(false), items = ref<Photo[]>([]), total = ref(0), sel = ref<Photo[]>([]), ready = ref(false), busy = ref(false)
let run = 0
async function more(reset = false) {
  if (reset) { run++; items.value = []; total.value = 0; ready.value = false; busy.value = false }
  if (busy.value || (ready.value && items.value.length >= total.value)) return
  const me = run; busy.value = true
  try { const r = await list(all.value ? null : props.day, items.value.length); if (me !== run) return; items.value.push(...r.photos); total.value = r.total } catch { if (me === run) say(t('pFail')) } finally { if (me === run) { ready.value = true; busy.value = false } }
}
watch(() => props.open, (o) => { if (o) { sel.value = [...props.now]; all.value = false; more(true).then(() => { if (!items.value.length) { all.value = true; more(true) } }) } })
function tab(v: boolean) { if (all.value !== v) { all.value = v; more(true) } }
function toggle(p: Photo) { const i = sel.value.findIndex((x) => x.id === p.id); if (i >= 0) sel.value.splice(i, 1); else if (sel.value.length >= MAX) say(t('pMax', { n: MAX })); else sel.value.push(p) }
const at = (p: Photo) => sel.value.findIndex((x) => x.id === p.id) + 1
function scroll(e: Event) { const x = e.target as HTMLElement; if (x.scrollTop + x.clientHeight > x.scrollHeight - 600) more() }
async function widen() { await request(); more(true) }
</script>
<template>
  <Sheet :open="open" :title="t('pTitle')" @close="emit('close')">
    <div class="tabs" role="radiogroup"><button role="radio" :aria-checked="!all" :class="{ on: !all }" @click="tab(false)">{{ short(day) }}</button><button role="radio" :aria-checked="all" :class="{ on: all }" @click="tab(true)">{{ t('pAll') }}</button></div>
    <p v-if="photos.access === 'some'" class="sub some">{{ t('pSome') }}<button @click="widen">{{ t('pMore') }}</button></p>
    <div class="grid" @scroll.passive="scroll">
      <button v-for="p in items" :key="p.id" class="cell" :aria-pressed="at(p) > 0" :aria-label="t('pOpen', { n: items.indexOf(p) + 1 })" :class="{ on: at(p) }" @click="toggle(p)"><PhotoBox :p="p" :size="320" /><i>{{ at(p) || '' }}</i></button>
      <p v-if="ready && !items.length" class="none sub">{{ t(all ? 'pNoneAll' : 'pNone') }}</p>
    </div>
    <button class="primary" @click="emit('done', sel)">{{ t('pPut', { n: sel.length }) }}</button>
  </Sheet>
</template>
<style scoped>
.tabs{display:flex;gap:8px}.tabs button{height:44px;padding:0 18px;border-radius:22px;background:var(--sf2);font-size:.9375rem;font-weight:500}.tabs .on{background:var(--pr);color:var(--on)}
.some{display:flex;align-items:center;gap:8px;justify-content:space-between}.some button{min-height:44px;padding:0 12px;font-weight:700;color:var(--tx);flex:none}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;height:48vh;overflow-y:auto;overscroll-behavior:contain;align-content:start;margin:0 -8px}
.cell{position:relative;aspect-ratio:1}.cell .ph{width:100%;height:100%;border-radius:16px}.cell.on .ph{box-shadow:0 0 0 3px #f6c344}.grid{padding:3px}
.cell i{position:absolute;right:8px;top:8px;width:28px;height:28px;border-radius:14px;border:2px solid #fff;background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:.9375rem;font-weight:700}.cell.on i{background:#f6c344;border-color:#f6c344;color:#3a2a00}
.none{grid-column:1/-1;text-align:center;padding:48px 0}
</style>
