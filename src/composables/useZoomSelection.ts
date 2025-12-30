/**
 * 框选缩放 composable
 * 支持 Ctrl + 鼠标左键拖动选择区域进行缩放
 */
import { ref, computed } from 'vue'

export interface SelectionRect {
  startX: number
  startY: number
  endX: number
  endY: number
}

export interface UseZoomSelectionOptions {
  /**
   * 缩放回调
   */
  onZoom?: (rect: SelectionRect, containerWidth: number, containerHeight: number) => void
  /**
   * 最小选择区域大小（像素）
   */
  minSize?: number
}

export const useZoomSelection = (options: UseZoomSelectionOptions = {}) => {
  const { onZoom, minSize = 50 } = options
  
  const isSelecting = ref(false)
  const selection = ref<SelectionRect | null>(null)
  const ctrlPressed = ref(false)
  
  // 计算选择框的样式
  const selectionStyle = computed(() => {
    if (!selection.value) return null
    
    const { startX, startY, endX, endY } = selection.value
    const left = Math.min(startX, endX)
    const top = Math.min(startY, endY)
    const width = Math.abs(endX - startX)
    const height = Math.abs(endY - startY)
    
    return {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`
    }
  })
  
  /**
   * 鼠标按下开始选择
   */
  const handleMouseDown = (e: MouseEvent, container: HTMLElement) => {
    // 只在按住 Ctrl 键时启用
    if (!e.ctrlKey) return
    
    e.preventDefault()
    
    const rect = container.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    
    isSelecting.value = true
    selection.value = {
      startX: x,
      startY: y,
      endX: x,
      endY: y
    }
    
    // 添加全局监听器
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }
  
  /**
   * 鼠标移动更新选择框
   */
  const handleMouseMove = (e: MouseEvent) => {
    if (!isSelecting.value || !selection.value) return
    
    e.preventDefault()
    
    // 获取容器以计算相对坐标
    const container = document.querySelector('.canvas-wrapper') as HTMLElement
    if (!container) return
    
    const rect = container.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    
    selection.value = {
      ...selection.value,
      endX: x,
      endY: y
    }
  }
  
  /**
   * 鼠标释放完成选择
   */
  const handleMouseUp = (e: MouseEvent) => {
    // 移除全局监听器
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
    
    if (!isSelecting.value || !selection.value) {
      isSelecting.value = false
      selection.value = null
      return
    }
    
    const { startX, startY, endX, endY } = selection.value
    const width = Math.abs(endX - startX)
    const height = Math.abs(endY - startY)
    
    // 检查选择区域是否足够大
    if (width < minSize || height < minSize) {
      console.log('[ZoomSelection] Selection too small, ignoring')
      isSelecting.value = false
      selection.value = null
      return
    }
    
    // 获取容器尺寸
    const container = document.querySelector('.canvas-wrapper') as HTMLElement
    if (container && onZoom) {
      const containerRect = container.getBoundingClientRect()
      onZoom(selection.value, containerRect.width, containerRect.height)
    }
    
    // 重置状态
    isSelecting.value = false
    selection.value = null
  }
  
  /**
   * 键盘事件处理
   */
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Control') {
      ctrlPressed.value = true
      // 改变光标样式
      document.body.style.cursor = 'crosshair'
    }
  }
  
  const handleKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'Control') {
      ctrlPressed.value = false
      document.body.style.cursor = ''
      
      // 如果正在选择，取消选择
      if (isSelecting.value) {
        isSelecting.value = false
        selection.value = null
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }
  
  /**
   * 注册事件监听
   */
  const register = () => {
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('keyup', handleKeyUp)
  }
  
  /**
   * 注销事件监听
   */
  const unregister = () => {
    document.removeEventListener('keydown', handleKeyDown)
    document.removeEventListener('keyup', handleKeyUp)
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
    document.body.style.cursor = ''
  }
  
  return {
    isSelecting,
    selection,
    selectionStyle,
    ctrlPressed,
    handleMouseDown,
    register,
    unregister
  }
}

