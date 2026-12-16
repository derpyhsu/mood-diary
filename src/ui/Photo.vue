<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import type { Photo } from '../core/stats'
import { thumb, epoch } from '../core/photos'
import Icon from './Icon.vue'
const props = defineProps<{ p: Photo; size: number }>()
const src = ref<string | null>(null), el = ref<HTMLElement>(), tried = ref(false)
let io: IntersectionObserver | null = null
async function load() { const id = props.p.id, s = await thumb(props.p, props.size); if (id === props.p.id) { src.value = s; tried.value = true } }
onMounted(() => { io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io?.disconnect(); io = null; load() } }, { rootMargin: '600px' }); io.observe(el.value!) })
onUnmounted(() => io?.disconnect())
watch(() => [props.p.id, epoch.n], () => { if (!io) load() })
</script>
<template><span ref="el" class="ph"><img v-if="src" :src="src" alt="" decoding="async" @error="src = null"><Icon v-else-if="tried" n="photo" /></span></template>
<style>.ph{display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--sf2);color:var(--mt);position:relative}.ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}</style>
