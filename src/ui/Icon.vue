<script setup lang="ts">
defineProps<{ n: string; size?: number }>()
const P: Record<string, string> = {'today': '<path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M9 14q3 2.5 6 0M9.5 10v.5M14.5 10v.5"/>', 'overview': '<path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/>', 'diary': '<path d="M6 4h12v16H6zM9.5 9h5M9.5 13h5"/>', 'gear': '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>', 'back': '<path d="M15 5l-7 7 7 7"/>', 'next': '<path d="M9 5l7 7-7 7"/>'}
</script>
<template><svg aria-hidden="true" :width="size ?? 24" :height="size ?? 24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none" v-html="P[n]" /></template>
