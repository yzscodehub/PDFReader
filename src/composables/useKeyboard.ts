/**
 * 键盘快捷键组合式函数
 */
import { onMounted, onUnmounted } from 'vue'

export interface KeyboardShortcuts {
  // 导航
  prevPage?: () => void
  nextPage?: () => void
  firstPage?: () => void
  lastPage?: () => void
  // 缩放
  zoomIn?: () => void
  zoomOut?: () => void
  resetZoom?: () => void
  fitWidth?: () => void
  // 其他
  openFile?: () => void
  search?: () => void
  toggleSidebar?: () => void
  toggleFullscreen?: () => void
  escape?: () => void
}

export const useKeyboard = (shortcuts: KeyboardShortcuts) => {
  const handleKeydown = (e: KeyboardEvent) => {
    // 忽略输入框中的按键
    const target = e.target as HTMLElement
    if (['INPUT', 'TEXTAREA'].includes(target.tagName)) {
      // 只处理 Escape
      if (e.key === 'Escape') {
        shortcuts.escape?.()
        target.blur()
      }
      return
    }
    
    const ctrl = e.ctrlKey || e.metaKey
    const shift = e.shiftKey
    
    // 导航快捷键
    if (!ctrl && !shift) {
      switch (e.key) {
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault()
          shortcuts.prevPage?.()
          return
        case 'ArrowRight':
        case 'PageDown':
          e.preventDefault()
          shortcuts.nextPage?.()
          return
        case 'Home':
          e.preventDefault()
          shortcuts.firstPage?.()
          return
        case 'End':
          e.preventDefault()
          shortcuts.lastPage?.()
          return
        case 'Escape':
          shortcuts.escape?.()
          return
      }
    }
    
    // Ctrl 组合键
    if (ctrl && !shift) {
      switch (e.key) {
        case '=':
        case '+':
          e.preventDefault()
          shortcuts.zoomIn?.()
          return
        case '-':
        case '_':
          e.preventDefault()
          shortcuts.zoomOut?.()
          return
        case '0':
          e.preventDefault()
          shortcuts.fitWidth?.()
          return
        case '1':
          e.preventDefault()
          shortcuts.resetZoom?.()
          return
        case 'o':
        case 'O':
          e.preventDefault()
          shortcuts.openFile?.()
          return
        case 'f':
        case 'F':
          e.preventDefault()
          shortcuts.search?.()
          return
        case 'b':
        case 'B':
          e.preventDefault()
          shortcuts.toggleSidebar?.()
          return
      }
    }
    
    // F11 全屏
    if (e.key === 'F11') {
      e.preventDefault()
      shortcuts.toggleFullscreen?.()
    }
  }
  
  onMounted(() => {
    window.addEventListener('keydown', handleKeydown)
  })
  
  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown)
  })
  
  return { handleKeydown }
}

