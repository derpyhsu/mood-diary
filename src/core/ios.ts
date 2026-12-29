/**
 * 只有 iPhone 需要的調整，Android 和瀏覽器完全不受影響。
 * 鍵盤縮放、左滑返回的手勢在原生端（ios/App/App/MainViewController.swift）。
 */
import { watch } from 'vue'
import { Capacitor } from '@capacitor/core'
import '../ios.css'
import { platform } from './platform'
import { back, canPop } from './nav'
import { DeviceLock, lock } from './lock'
import { state } from './store'

export function installIos() {
  if (Capacitor.getPlatform() !== 'ios') return
  platform.ios = true
  const root = document.documentElement.classList
  root.add('ios', 'touch')
  window.addEventListener('touchstart', () => root.add('touch'), { passive: true, capture: true })
  window.addEventListener('keydown', (e) => { if (e.key === 'Tab') root.remove('touch') }, true)
  // 左邊緣右滑：關面板、回上一頁。在三個分頁上不動作，iPhone 沒有滑一下換分頁的習慣
  ;(window as any).__nativeBack = () => !lock.on && !lock.cover && canPop() && back()
  // 離開 App 的瞬間系統會拍一張縮圖給「App 切換畫面」用；網頁來不及遮，交給原生端蓋
  watch(() => state.settings.lock, (on) => { DeviceLock.arm({ on }).catch(() => {}) }, { immediate: true })
  // 打字時收起次要的區塊（見 ios.css）。收鍵盤後晚一點才放回來：馬上放的話，正要按的按鈕會被推走、按空
  let restore: ReturnType<typeof setTimeout>
  document.addEventListener('focusin', (e) => { if ((e.target as HTMLElement).matches('textarea')) { clearTimeout(restore); root.add('typing') } })
  document.addEventListener('focusout', (e) => { if ((e.target as HTMLElement).matches('textarea')) { clearTimeout(restore); restore = setTimeout(() => root.remove('typing'), 350) } })
  // 按完按鈕，Safari 會自己把焦點塞給輸入框（關面板時鍵盤閃一下）。不是使用者點的就退掉
  let pressed = -1e9
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('button, a')) pressed = e.timeStamp }, true)
  document.addEventListener('focusin', (e) => {
    const t = e.target as HTMLElement
    if (e.timeStamp - pressed < 400 && t.matches('input, textarea')) t.blur()
  }, true)
}
