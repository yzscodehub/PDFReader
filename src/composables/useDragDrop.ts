/**
 * 拖拽上传 composable
 */
import { ref, onMounted, onUnmounted } from 'vue'

export interface UseDragDropOptions {
  /**
   * 接受的文件类型
   */
  accept?: string[]
  /**
   * 文件拖放回调
   */
  onDrop?: (file: File) => void
  /**
   * Electron 环境下的路径回调
   */
  onDropPath?: (path: string) => void
}

export const useDragDrop = (options: UseDragDropOptions = {}) => {
  const {
    accept = ['application/pdf'],
    onDrop,
    onDropPath
  } = options
  
  const isDragging = ref(false)
  
  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
    isDragging.value = true
  }
  
  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault()
    isDragging.value = false
  }
  
  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    isDragging.value = false
    
    const file = e.dataTransfer?.files?.[0]
    if (!file) return
    
    // 检查文件类型
    if (accept.length > 0 && !accept.includes(file.type)) {
      console.warn(`[DragDrop] File type ${file.type} not accepted`)
      return
    }
    
    // Electron 环境下可以获取完整路径
    const filePath = (file as any).path
    if (filePath && onDropPath) {
      onDropPath(filePath)
    } else if (onDrop) {
      onDrop(file)
    }
  }
  
  // 注册/注销事件监听
  const register = (element?: HTMLElement) => {
    const target = element || document.body
    target.addEventListener('dragover', handleDragOver)
    target.addEventListener('dragleave', handleDragLeave)
    target.addEventListener('drop', handleDrop)
  }
  
  const unregister = (element?: HTMLElement) => {
    const target = element || document.body
    target.removeEventListener('dragover', handleDragOver)
    target.removeEventListener('dragleave', handleDragLeave)
    target.removeEventListener('drop', handleDrop)
  }
  
  // 自动注册到 document.body
  onMounted(() => {
    register()
  })
  
  onUnmounted(() => {
    unregister()
  })
  
  return {
    isDragging,
    register,
    unregister
  }
}

