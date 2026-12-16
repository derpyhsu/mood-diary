<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import Icon from '../ui/Icon.vue'
import PhotoBox from '../ui/Photo.vue'
import { state, setPhotos } from '../core/store'
import { alive } from '../core/photos'
import { t, when, short } from '../core/i18n'
import { pop, say } from '../core/nav'
const props = defineProps<{ day: string; at: number }>()
const ps = computed(() => alive(state.entries[props.day]?.p)), i = ref(props.at), row = ref<HTMLElement>()
onMounted(async () => { await nextTick(); if (row.value) row.value.scrollLeft = props.at * row.value.clientWidth })
function scroll() { const r = row.value!; i.value = Math.min(ps.value.length - 1, Math.round(r.scrollLeft / r.clientWidth)) }
async function removeIt() { const id = ps.value[i.value]?.id; await setPhotos(props.day, (state.entries[props.day].p ?? []).filter((x) => x.id !== id)); say(t('pRemoved')); if (!ps.value.length) pop(); else i.value = Math.min(i.value, ps.value.length - 1) }
</script>
<template>
  <div class="page v">
    <header><button class="backbtn" @click="pop"><Icon n="back" :size="20" />{{ t('back') }}</button><button class="plain" @click="removeIt">{{ t('pRemove') }}</button></header>
    <div ref="row" class="row" @scroll.passive="scroll"><div v-for="p in ps" :key="p.id"><PhotoBox :p="p" :size="1600" /></div></div>
    <div class="dots" aria-hidden="true"><i v-for="(p, n) in ps.length > 1 ? ps : []" :key="p.id" :class="{ on: n === i }" /></div>
    <p>{{ ps[i]?.d ? when(ps[i].d) : short(day) }}</p>
  </div>
</template>
<style scoped>
.v{background:#0c0b11;color:#fff;overflow:hidden;padding-bottom:calc(20px + var(--bot))}header{display:flex;justify-content:space-between;align-items:center;padding:8px;flex:none}
.row{flex:1;min-height:0;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior:contain}.row::-webkit-scrollbar{display:none}.row>div{flex:0 0 100%;scroll-snap-align:center}.row .ph{width:100%;height:100%;background:transparent;color:#aaa8b8}.row :deep(img){object-fit:contain}
.dots{display:flex;gap:8px;justify-content:center;height:8px;margin-top:16px;flex:none}.dots i{width:8px;height:8px;border-radius:4px;background:rgba(255,255,255,.4)}.dots .on{background:#fff}p{text-align:center;font-size:.9375rem;color:#d2d0dc;margin-top:12px;flex:none}
</style>
