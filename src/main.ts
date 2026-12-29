import { createApp } from 'vue'
import './app.css'
import App from './App.vue'
import { installIos } from './core/ios'
installIos()
createApp(App).mount('#app')
