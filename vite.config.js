import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({ plugins: [vue()], build: { target: 'chrome87', cssTarget: ['chrome87', 'ios16'], chunkSizeWarningLimit: 900 } })
