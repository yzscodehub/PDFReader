/**
 * Electron API 组合式函数
 * 提供类型安全的 Electron IPC 访问
 */
import { ref, onMounted, onUnmounted } from 'vue'

/**
 * 检查是否在 Electron 环境中运行
 */
export const isElectron = (): boolean => {
  return typeof window !== 'undefined' && !!window.electronAPI
}

/**
 * 使用 Electron 文件对话框
 */
export const useFileDialog = () => {
  const openPdfDialog = async (): Promise<string | null> => {
    if (!isElectron()) {
      console.warn('[Electron] Not in Electron environment')
      return null
    }
    
    try {
      const result = await window.electronAPI.openFileDialog()
      if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0] ?? null
      }
    } catch (error) {
      console.error('[Electron] Failed to open file dialog:', error)
    }
    return null
  }
  
  return { openPdfDialog }
}

/**
 * 监听文件打开事件（从菜单）
 */
export const useFileOpenListener = (callback: (filePath: string) => void) => {
  let cleanup: (() => void) | null = null
  
  onMounted(() => {
    if (isElectron()) {
      cleanup = window.electronAPI.onFileOpened(callback)
    }
  })
  
  onUnmounted(() => {
    cleanup?.()
  })
}

/**
 * 使用 OCR 服务连接
 */
export const useOcrService = () => {
  const serviceUrl = ref<string>('ws://localhost:9000/ws')
  
  const getOcrServiceUrl = async (): Promise<string> => {
    if (isElectron()) {
      try {
        serviceUrl.value = await window.electronAPI.getOcrServiceUrl()
      } catch {
        // 使用默认值
      }
    }
    return serviceUrl.value
  }
  
  return { serviceUrl, getOcrServiceUrl }
}

/**
 * 获取应用信息
 */
export const useAppInfo = () => {
  const version = ref('')
  const platform = ref('')
  
  onMounted(async () => {
    if (isElectron()) {
      try {
        const info = await window.electronAPI.getAppInfo()
        version.value = info.version
        platform.value = info.platform
      } catch {
        // 忽略错误
      }
    }
  })
  
  return { version, platform }
}

