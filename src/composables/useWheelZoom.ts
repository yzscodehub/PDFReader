/**
 * 鼠标滚轮缩放 composable
 * 支持 Ctrl + 鼠标滚轮进行缩放
 */
import { ref } from 'vue'

export interface UseWheelZoomOptions {
  /**
   * 缩放步长
   */
  zoomStep?: number
  /**
   * 最小缩放比例
   */
  minScale?: number
  /**
   * 最大缩放比例
   */
  maxScale?: number
  /**
   * 缩放回调
   */
  onZoom?: (delta: number, event: WheelEvent) => void
}

export const useWheelZoom = (options: UseWheelZoomOptions = {}) => {
  const {
    zoomStep = 0.1,
    minScale = 0.25,
    maxScale = 4.0,
    onZoom
  } = options
  
  const isZooming = ref(false)
  
  /**
   * 处理滚轮事件
   */
  const handleWheel = (e: WheelEvent) => {
    // 只在按住 Ctrl 键时处理
    if (!e.ctrlKey) return
    
    // 阻止默认行为（浏览器缩放）
    e.preventDefault()
    
    // 计算缩放方向
    // deltaY > 0 表示向下滚动（缩小），< 0 表示向上滚动（放大）
    const delta = e.deltaY > 0 ? -zoomStep : zoomStep
    
    isZooming.value = true
    
    if (onZoom) {
      onZoom(delta, e)
    }
    
    // 重置缩放状态
    setTimeout(() => {
      isZooming.value = false
    }, 100)
  }
  
  /**
   * 注册事件监听
   */
  const register = (element?: HTMLElement) => {
    const target = element || document
    // 使用 passive: false 以允许 preventDefault
    target.addEventListener('wheel', handleWheel as any, { passive: false })
  }
  
  /**
   * 注销事件监听
   */
  const unregister = (element?: HTMLElement) => {
    const target = element || document
    target.removeEventListener('wheel', handleWheel as any)
  }
  
  return {
    isZooming,
    handleWheel,
    register,
    unregister
  }
}

