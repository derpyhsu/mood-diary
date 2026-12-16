<script setup lang="ts">defineProps<{ draw?: boolean; size: number }>()</script>
<template>
  <svg :class="{ draw }" :width="size" :height="size" viewBox="0 0 512 512" aria-hidden="true"><g transform="translate(14 -20)" fill="none" stroke="#1f1d2b" stroke-width="46" stroke-linecap="round" stroke-linejoin="round">
    <path class="s1" pathLength="1" d="M112 292L96 344" /><path class="s2" pathLength="1" d="M172 246C168 342 214 392 292 392C356 392 388 366 384 312" />
    <g class="bl" fill="#1f1d2b" stroke="none"><ellipse class="e1" cx="252" cy="186" rx="25" ry="38" /><ellipse class="e2" cx="366" cy="200" rx="25" ry="38" /></g></g></svg>
</template>
<style scoped>
.draw path{stroke-dasharray:1 2;animation:d .2s .1s linear both}.draw .s2{animation:d .5s .36s ease-in-out both}
.draw ellipse,.bl{transform-box:fill-box;transform-origin:center}
.draw .e1{animation:p .18s .9s ease-out both}.draw .e2{animation:p .18s 1.06s ease-out both}.draw .bl{animation:b .22s 1.5s linear}
@keyframes d{0%{stroke-dashoffset:1;opacity:0}5%{opacity:1}100%{stroke-dashoffset:0}}
@keyframes p{from{transform:scale(0)}}@keyframes b{50%{transform:scaleY(.1)}}
</style>
