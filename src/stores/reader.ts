/**
 * 阅读器状态管理
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type ViewMode = 'single' | 'double' | 'scroll'
export type FitMode = 'width' | 'page' | 'custom'

export const useReaderStore = defineStore('reader', () => {
  // 状态
  const currentPage = ref(1)
  const scale = ref(1.0)
  const rotation = ref(0) // 0, 90, 180, 270
  const viewMode = ref<ViewMode>('single')
  const fitMode = ref<FitMode>('width')
  const sidebarVisible = ref(true)
  const sidebarTab = ref<'thumbnails' | 'outline' | 'search'>('thumbnails')
  
  // 缩放限制
  const MIN_SCALE = 0.25
  const MAX_SCALE = 4.0
  const SCALE_STEP = 0.25
  
  // 计算属性
  const scalePercent = computed(() => Math.round(scale.value * 100))
  const canZoomIn = computed(() => scale.value < MAX_SCALE)
  const canZoomOut = computed(() => scale.value > MIN_SCALE)
  
  // 动作
  const setPage = (page: number, totalPages: number) => {
    if (page >= 1 && page <= totalPages) {
      currentPage.value = page
    }
  }
  
  const nextPage = (totalPages: number) => {
    if (currentPage.value < totalPages) {
      currentPage.value++
    }
  }
  
  const prevPage = () => {
    if (currentPage.value > 1) {
      currentPage.value--
    }
  }
  
  const firstPage = () => {
    currentPage.value = 1
  }
  
  const lastPage = (totalPages: number) => {
    currentPage.value = totalPages
  }
  
  const setScale = (newScale: number) => {
    scale.value = Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale))
    fitMode.value = 'custom'
  }
  
  const zoomIn = () => {
    setScale(scale.value + SCALE_STEP)
  }
  
  const zoomOut = () => {
    setScale(scale.value - SCALE_STEP)
  }
  
  const resetZoom = () => {
    scale.value = 1.0
    fitMode.value = 'custom'
  }
  
  const setFitMode = (mode: FitMode) => {
    fitMode.value = mode
  }
  
  const rotate = (degrees: 90 | -90) => {
    rotation.value = (rotation.value + degrees + 360) % 360
  }
  
  const rotateLeft = () => rotate(-90)
  const rotateRight = () => rotate(90)
  
  const toggleSidebar = () => {
    sidebarVisible.value = !sidebarVisible.value
  }
  
  const setSidebarTab = (tab: 'thumbnails' | 'outline' | 'search') => {
    sidebarTab.value = tab
    if (!sidebarVisible.value) {
      sidebarVisible.value = true
    }
  }
  
  const setViewMode = (mode: ViewMode) => {
    viewMode.value = mode
  }
  
  const resetState = () => {
    currentPage.value = 1
    scale.value = 1.0
    rotation.value = 0
    fitMode.value = 'width'
    viewMode.value = 'single'
  }
  
  return {
    // 状态
    currentPage,
    scale,
    rotation,
    viewMode,
    fitMode,
    sidebarVisible,
    sidebarTab,
    // 计算属性
    scalePercent,
    canZoomIn,
    canZoomOut,
    // 常量
    MIN_SCALE,
    MAX_SCALE,
    // 动作
    setPage,
    nextPage,
    prevPage,
    firstPage,
    lastPage,
    setScale,
    zoomIn,
    zoomOut,
    resetZoom,
    setFitMode,
    setViewMode,
    rotate,
    rotateLeft,
    rotateRight,
    toggleSidebar,
    setSidebarTab,
    resetState,
  }
})

