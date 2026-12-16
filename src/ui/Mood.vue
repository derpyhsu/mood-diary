<script setup lang="ts">
import type { Mood } from '../core/moods'
import { moodName } from '../core/i18n'
defineProps<{ m: Mood; size: number; label?: boolean }>()
const C = ['#8f96dc', '#f0825f', '#b5c0ae', '#62b899', '#f6c344']
const INK = ['#14163c', '#3d1206', '#1f281b', '#06291e', '#3a2a00']
const SHAPE = ['<path d="M50 11C67 11 74 31 83 54C92 78 78 89 50 89C22 89 8 78 17 54C26 31 33 11 50 11Z"/>', '<path stroke-width="7" stroke-linejoin="round" d="M50.0 7.0L58.8 17.2L71.5 12.8L74.0 26.0L87.2 28.5L82.8 41.2L93.0 50.0L82.8 58.8L87.2 71.5L74.0 74.0L71.5 87.2L58.8 82.8L50.0 93.0L41.2 82.8L28.5 87.2L26.0 74.0L12.8 71.5L17.2 58.8L7.0 50.0L17.2 41.2L12.8 28.5L26.0 26.0L28.5 12.8L41.2 17.2Z"/>', '<rect x="11" y="15" width="78" height="72" rx="27"/>', '<ellipse cx="50" cy="52" rx="43" ry="38"/>', '<path d="M50.0 4.5L52.9 5.2L55.6 7.1L58.0 9.8L60.0 12.6L61.9 14.9L64.0 16.3L66.4 16.7L69.4 16.4L72.8 15.9L76.3 15.7L79.6 16.2L82.2 17.8L83.8 20.4L84.3 23.7L84.1 27.2L83.6 30.6L83.3 33.6L83.7 36.0L85.1 38.1L87.4 40.0L90.2 42.0L92.9 44.4L94.8 47.1L95.5 50.0L94.8 52.9L92.9 55.6L90.2 58.0L87.4 60.0L85.1 61.9L83.7 64.0L83.3 66.4L83.6 69.4L84.1 72.8L84.3 76.3L83.8 79.6L82.2 82.2L79.6 83.8L76.3 84.3L72.8 84.1L69.4 83.6L66.4 83.3L64.0 83.7L61.9 85.1L60.0 87.4L58.0 90.2L55.6 92.9L52.9 94.8L50.0 95.5L47.1 94.8L44.4 92.9L42.0 90.2L40.0 87.4L38.1 85.1L36.0 83.7L33.6 83.3L30.6 83.6L27.2 84.1L23.7 84.3L20.4 83.8L17.8 82.2L16.2 79.6L15.7 76.3L15.9 72.8L16.4 69.4L16.7 66.4L16.3 64.0L14.9 61.9L12.6 60.0L9.8 58.0L7.1 55.6L5.2 52.9L4.5 50.0L5.2 47.1L7.1 44.4L9.8 42.0L12.6 40.0L14.9 38.1L16.3 36.0L16.7 33.6L16.4 30.6L15.9 27.2L15.7 23.7L16.2 20.4L17.8 17.8L20.4 16.2L23.7 15.7L27.2 15.9L30.6 16.4L33.6 16.7L36.0 16.3L38.1 14.9L40.0 12.6L42.0 9.8L44.4 7.1L47.1 5.2Z"/>']
const FACE = ['<path d="M32 50h9M59 50h9M41 69q9-8 18 0"/>', '<path d="M32 42l10 5M68 42l-10 5M37 66l6.5-5 6.5 5 6.5-5 6.5 5"/>', '<path d="M38 45v4M62 45v4M41 64h18"/>', '<path d="M30 49q6 5 12 0M58 49q6 5 12 0M40 62q10 8 20 0"/>', '<path d="M30 48q6-9 12 0M58 48q6-9 12 0"/><path fill="#3a2a00" d="M37 59h26q-2 14-13 14t-13-14Z"/>']
</script>
<template>
  <svg class="mood" :width="size" :height="size" viewBox="0 0 100 100" :role="label ? 'img' : undefined" :aria-label="label ? moodName(m) : undefined" :aria-hidden="label ? undefined : 'true'">
    <g :fill="C[m - 1]" :stroke="C[m - 1]" stroke-width="0" v-html="SHAPE[m - 1]" />
    <g fill="none" :stroke="INK[m - 1]" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" v-html="FACE[m - 1]" />
  </svg>
</template>
<style>.mood{display:block;flex:none}</style>
