<script setup lang="ts">
import { nextTick, onUnmounted, ref, watch } from 'vue'
import { layer } from '../core/nav'
const props = defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ close: [] }>()
const box = ref<HTMLElement>()
let off: null | (() => void) = null, from: HTMLElement | null = null
watch(() => props.open, async (o) => {
  const app = document.getElementById('shell')
  if (o) {
    from = document.activeElement as HTMLElement; off = layer(() => emit('close'))
    app?.setAttribute('inert', ''); await nextTick(); box.value?.focus()
  } else { off?.(); off = null; app?.removeAttribute('inert'); from?.focus?.() }
})
onUnmounted(() => { off?.(); document.getElementById('shell')?.removeAttribute('inert') })
</script>
<template>
  <Teleport to="body">
    <Transition name="sheet">
      <div v-if="open" class="wrap" @click.self="emit('close')">
        <div ref="box" class="box" role="dialog" aria-modal="true" :aria-label="title" tabindex="-1">
          <h2>{{ title }}</h2><slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
<style scoped>
.wrap{position:fixed;inset:0;z-index:40;background:rgba(10,9,16,.45);display:flex;align-items:flex-end;transition:background-color .26s}
.box{width:100%;max-height:85%;overflow-y:auto;overscroll-behavior:contain;background:var(--sf);border-radius:28px 28px 0 0;padding:24px 24px calc(20px + var(--bot));outline:none;display:flex;flex-direction:column;gap:12px}
h2{font-size:1.25rem;line-height:1.4}
.sheet-enter-active .box{transition:transform .3s cubic-bezier(.32,.72,0,1)}.sheet-leave-active .box{transition:transform .22s ease-in}
.sheet-enter-active{transition:background-color .3s}.sheet-leave-active{transition:background-color .22s;pointer-events:none}
.sheet-enter-from,.sheet-leave-to{background:transparent}.sheet-enter-from .box,.sheet-leave-to .box{transform:translateY(100%)}
</style>
