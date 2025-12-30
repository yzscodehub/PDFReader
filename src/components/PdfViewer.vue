<script setup lang="ts">
import { ref, onMounted, watch, onUnmounted, computed, nextTick } from 'vue'
import { loadPdf, renderThumbnail, type PDFDocument, type RenderTask } from '@/core/pdf/pdfWrapper'
import { NButton, NButtonGroup, NIcon, NSpace, NText, NSpin, NTooltip } from 'naive-ui'
import { useDocumentStore, useReaderStore } from '@/stores'
import { useZoomSelection, type SelectionRect } from '@/composables/useZoomSelection'
import { useWheelZoom } from '@/composables/useWheelZoom'
import { 
  ZoomInIcon as IconZoomIn, 
  ZoomOutIcon as IconZoomOut, 
  ArrowLeftIcon as IconArrowLeft, 
  ArrowRightIcon as IconArrowRight,
  FitWidthIcon as IconFitWidth,
  FitPageIcon as IconFitPage
} from '@/components/icons'

// ============================================================================
// Props & Emits
// ============================================================================

const props = defineProps<{
  fileUrl: string
}>()

const emit = defineEmits<{
  (e: 'page-rendered', canvas: HTMLCanvasElement, pageNum: number): void
  (e: 'document-loaded', doc: PDFDocument): void
}>()

// ============================================================================
// Stores
// ============================================================================

const documentStore = useDocumentStore()
const readerStore = useReaderStore()

// ============================================================================
// State
// ============================================================================

const canvasRef = ref<HTMLCanvasElement | null>(null)
const scrollContainerRef = ref<HTMLDivElement | null>(null)
const canvasWrapperRef = ref<HTMLDivElement | null>(null)
const isLoading = ref(false)
let pdfDoc: PDFDocument | null = null
let renderTask: RenderTask | null = null

// 多页渲染支持（用于滚动模式和双页模式）
const canvasRefs = ref<Map<number, HTMLCanvasElement>>(new Map())
const renderingPages = ref<Set<number>>(new Set())
const renderedPages = ref<Set<number>>(new Set()) // 记录已经渲染过的页面

// 滚动模式：预加载范围（当前页面前后各加载多少页）
const SCROLL_PRELOAD_RANGE = 2

// 计算当前视图模式下需要显示的页面
const visiblePages = computed(() => {
  const currentPage = readerStore.currentPage
  const totalPages = documentStore.totalPages
  const viewMode = readerStore.viewMode
  
  if (viewMode === 'single') {
    return [currentPage]
  } else if (viewMode === 'double') {
    // 双页模式：显示当前页和下一页（如果存在）
    const pages = [currentPage]
    if (currentPage < totalPages) {
      pages.push(currentPage + 1)
    }
    return pages
  } else {
    // 滚动模式：只渲染当前页面附近的页面（懒加载）
    const start = Math.max(1, currentPage - SCROLL_PRELOAD_RANGE)
    const end = Math.min(totalPages, currentPage + SCROLL_PRELOAD_RANGE)
    return Array.from({ length: end - start + 1 }, (_, i) => start + i)
  }
})

// 滚动模式：所有页面列表（用于占位）
const allPages = computed(() => {
  return Array.from({ length: documentStore.totalPages }, (_, i) => i + 1)
})

// 检查页面是否应该被渲染
const shouldRenderPage = (pageNum: number) => {
  if (readerStore.viewMode !== 'scroll') return true
  return visiblePages.value.includes(pageNum)
}

// 设置canvas引用（用于双页和滚动模式）
const setCanvasRef = (pageNum: number, el: HTMLCanvasElement | null) => {
  if (el) {
    canvasRefs.value.set(pageNum, el)
  } else {
    canvasRefs.value.delete(pageNum)
  }
}

// ============================================================================
// 框选缩放
// ============================================================================

const handleZoom = (rect: SelectionRect, containerWidth: number, containerHeight: number) => {
  if (!canvasRef.value) return
  
  const { startX, startY, endX, endY } = rect
  const left = Math.min(startX, endX)
  const top = Math.min(startY, endY)
  const width = Math.abs(endX - startX)
  const height = Math.abs(endY - startY)
  
  // 计算选择区域在 canvas 上的实际尺寸
  const canvas = canvasRef.value
  const canvasWidth = canvas.width
  const canvasHeight = canvas.height
  
  // 计算选择区域占 canvas 的比例
  const widthRatio = width / containerWidth
  const heightRatio = height / containerHeight
  
  // 计算新的缩放比例（选择框的最小边为基准）
  const newScale = readerStore.scale / Math.min(widthRatio, heightRatio)
  
  // 限制缩放范围
  const clampedScale = Math.max(
    readerStore.MIN_SCALE,
    Math.min(readerStore.MAX_SCALE, newScale)
  )
  
  readerStore.setScale(clampedScale)
  readerStore.setFitMode('custom')
  
  // 渲染页面
  renderPage()
  
  console.log('[ZoomSelection] Zoom to selection:', {
    rect,
    oldScale: readerStore.scale,
    newScale: clampedScale
  })
}

const {
  isSelecting,
  selectionStyle,
  ctrlPressed,
  handleMouseDown: onSelectionMouseDown,
  register: registerZoomSelection,
  unregister: unregisterZoomSelection
} = useZoomSelection({
  onZoom: handleZoom,
  minSize: 50
})

const handleCanvasMouseDown = (e: MouseEvent) => {
  if (canvasWrapperRef.value) {
    onSelectionMouseDown(e, canvasWrapperRef.value)
  }
}

// ============================================================================
// 滚轮缩放
// ============================================================================

const handleWheelZoom = (delta: number, event: WheelEvent) => {
  const currentScale = readerStore.scale
  const newScale = currentScale + delta
  
  // 限制缩放范围
  const clampedScale = Math.max(
    readerStore.MIN_SCALE,
    Math.min(readerStore.MAX_SCALE, newScale)
  )
  
  if (clampedScale !== currentScale) {
    readerStore.setScale(clampedScale)
    readerStore.setFitMode('custom')
    renderPage()
    
    console.log('[WheelZoom] Scale changed:', {
      oldScale: currentScale,
      newScale: clampedScale
    })
  }
}

const {
  register: registerWheelZoom,
  unregister: unregisterWheelZoom
} = useWheelZoom({
  zoomStep: 0.1,
  minScale: readerStore.MIN_SCALE,
  maxScale: readerStore.MAX_SCALE,
  onZoom: handleWheelZoom
})

// ============================================================================
// 滚轮翻页（单页和双页模式）
// ============================================================================

let wheelPageTimeout: number | null = null
let wheelAccumulator = 0

const handleWheelPageTurn = (e: WheelEvent) => {
  // 只在单页或双页模式下生效
  if (readerStore.viewMode === 'scroll') return
  
  // 如果按下 Ctrl 键，使用缩放功能（由 useWheelZoom 处理）
  if (e.ctrlKey || e.metaKey) return
  
  e.preventDefault()
  
  // 累积滚动量
  wheelAccumulator += e.deltaY
  
  // 防抖：避免连续快速滚动
  if (wheelPageTimeout) {
    clearTimeout(wheelPageTimeout)
  }
  
  wheelPageTimeout = window.setTimeout(() => {
    const threshold = 50 // 滚动阈值
    
    if (Math.abs(wheelAccumulator) > threshold) {
      if (wheelAccumulator > 0) {
        // 向下滚动：下一页
        nextPage()
      } else {
        // 向上滚动：上一页
        prevPage()
      }
    }
    
    wheelAccumulator = 0
    wheelPageTimeout = null
  }, 150) // 150ms 防抖
}

// ============================================================================
// Computed
// ============================================================================

const canGoPrev = computed(() => readerStore.currentPage > 1)
const canGoNext = computed(() => readerStore.currentPage < documentStore.totalPages)

// ============================================================================
// Methods
// ============================================================================

// 渲染单个页面到指定canvas
const renderSinglePage = async (pageNum: number, canvas: HTMLCanvasElement) => {
  if (!pdfDoc || renderingPages.value.has(pageNum)) {
    console.log('[PdfViewer] Skipping page', pageNum, '- already rendering or no doc')
    return
  }
  
  // 滚动模式：如果已经渲染过，跳过
  if (readerStore.viewMode === 'scroll' && renderedPages.value.has(pageNum)) {
    console.log('[PdfViewer] Page', pageNum, 'already rendered in scroll mode, skipping')
    return
  }
  
  console.log('[PdfViewer] Starting to render page', pageNum, 'in', readerStore.viewMode, 'mode')
  renderingPages.value.add(pageNum)
  
  try {
    const page = await pdfDoc.getPage(pageNum)
    const viewport = page.getViewport({ 
      scale: readerStore.scale,
      rotation: readerStore.rotation 
    })
    
    const context = canvas.getContext('2d')
    if (!context) return
    
    canvas.height = viewport.height
    canvas.width = viewport.width

    const renderContext = {
      canvasContext: context,
      viewport: viewport
    }
    
    const task = page.render(renderContext)
    await task.promise
    
    // 标记为已渲染（滚动模式）
    if (readerStore.viewMode === 'scroll') {
      renderedPages.value.add(pageNum)
    }
    
    console.log('[PdfViewer] Emitting page-rendered event for page', pageNum)
    emit('page-rendered', canvas, pageNum)
  } catch (err: any) {
    if (err?.name !== 'RenderingCancelled') {
      console.error('[PdfViewer] Render error:', err)
    }
  } finally {
    renderingPages.value.delete(pageNum)
  }
}

// 主渲染函数：根据视图模式渲染页面
const renderPage = async (pageNum?: number) => {
  if (!pdfDoc) return

  const viewMode = readerStore.viewMode
  
  // 非滚动模式或显式调用时，清空已渲染记录（缩放/旋转时需要重新渲染）
  if (viewMode !== 'scroll' || pageNum !== undefined) {
    renderedPages.value.clear()
  }
  
  isLoading.value = true
  
  try {
    if (viewMode === 'single') {
      // 单页模式：使用传统渲染方式
      if (!canvasRef.value) return
      
      const targetPage = pageNum ?? readerStore.currentPage
      if (targetPage < 1 || targetPage > documentStore.totalPages) return
      
      // Cancel previous render
      if (renderTask) {
        try {
          renderTask.cancel()
        } catch {
          // Ignore cancel errors
        }
      }
      
      const page = await pdfDoc.getPage(targetPage)
      const viewport = page.getViewport({ 
        scale: readerStore.scale,
        rotation: readerStore.rotation 
      })
      
      const canvas = canvasRef.value
      const context = canvas.getContext('2d')
      
      if (!context) return
      
      canvas.height = viewport.height
      canvas.width = viewport.width

      const renderContext = {
        canvasContext: context,
        viewport: viewport
      }
      
      renderTask = page.render(renderContext)
      await renderTask.promise
      
      emit('page-rendered', canvas, targetPage)
    } else {
      // 双页模式和滚动模式：渲染visiblePages中的所有页面
      const pages = visiblePages.value
      console.log('[PdfViewer] Rendering pages in', viewMode, 'mode:', pages)
      
      // 等待 Vue 更新 DOM，确保新的 canvas 元素已经创建
      await nextTick()
      
      // 双页模式：等待所有canvas都准备好（最多等待500ms）
      if (viewMode === 'double') {
        let retries = 0
        const maxRetries = 10
        while (retries < maxRetries) {
          const allCanvasReady = pages.every(page => canvasRefs.value.has(page))
          if (allCanvasReady) {
            console.log('[PdfViewer] All canvases ready for double mode')
            break
          }
          console.log('[PdfViewer] Waiting for canvases... retry', retries, 'available:', Array.from(canvasRefs.value.keys()))
          await new Promise(resolve => setTimeout(resolve, 50))
          retries++
        }
      }
      
      console.log('[PdfViewer] Canvas refs available:', Array.from(canvasRefs.value.keys()))
      
      for (const page of pages) {
        const canvas = canvasRefs.value.get(page)
        if (canvas) {
          console.log('[PdfViewer] Found canvas for page', page, ', will render')
          await renderSinglePage(page, canvas)
        } else {
          console.warn('[PdfViewer] Canvas not found for page', page, 'in', viewMode, 'mode')
        }
      }
    }
  } catch (err: any) {
    if (err?.name !== 'RenderingCancelled') {
      console.error('[PdfViewer] Render error:', err)
    }
  } finally {
    isLoading.value = false
    renderTask = null
  }
}

const loadDocument = async (url: string) => {
  isLoading.value = true
  documentStore.setLoading(true)
  
  try {
    pdfDoc = await loadPdf(url)
    documentStore.setTotalPages(pdfDoc.numPages)
    readerStore.resetState()
    
    // 自动适应宽度
    await fitWidth()
    
    // 通知文档加载完成
    emit('document-loaded', pdfDoc)
  } catch (err) {
    console.error('[PdfViewer] Load error:', err)
    documentStore.setError(err instanceof Error ? err.message : 'Failed to load PDF')
  } finally {
    isLoading.value = false
    documentStore.setLoading(false)
  }
}

const prevPage = () => {
  if (!canGoPrev.value) return
  
  if (readerStore.viewMode === 'double') {
    // 双页模式：向前跳2页
    const newPage = Math.max(1, readerStore.currentPage - 2)
    readerStore.setPage(newPage, documentStore.totalPages)
  } else {
    readerStore.prevPage()
  }
  renderPage()
}

const nextPage = () => {
  if (!canGoNext.value) return
  
  if (readerStore.viewMode === 'double') {
    // 双页模式：向后跳2页
    const newPage = Math.min(documentStore.totalPages, readerStore.currentPage + 2)
    readerStore.setPage(newPage, documentStore.totalPages)
  } else {
    readerStore.nextPage(documentStore.totalPages)
  }
  renderPage()
}

const goToPage = (page: number) => {
  readerStore.setPage(page, documentStore.totalPages)
  renderPage()
}

const zoomIn = () => {
  readerStore.zoomIn()
  renderPage()
}

const zoomOut = () => {
  readerStore.zoomOut()
  renderPage()
}

const fitWidth = async () => {
  if (!pdfDoc || !scrollContainerRef.value) return
  
  const page = await pdfDoc.getPage(readerStore.currentPage)
  const containerWidth = scrollContainerRef.value.clientWidth - 80
  const viewport = page.getViewport({ scale: 1, rotation: readerStore.rotation })
  const scale = containerWidth / viewport.width
  
  readerStore.setScale(Math.min(scale, 3.0))
  readerStore.setFitMode('width')
  await renderPage()
}

const fitPage = async () => {
  if (!pdfDoc || !scrollContainerRef.value) return
  
  const page = await pdfDoc.getPage(readerStore.currentPage)
  const containerHeight = scrollContainerRef.value.clientHeight - 80
  const containerWidth = scrollContainerRef.value.clientWidth - 80
  const viewport = page.getViewport({ scale: 1, rotation: readerStore.rotation })
  
  const scaleH = containerHeight / viewport.height
  const scaleW = containerWidth / viewport.width
  
  readerStore.setScale(Math.min(scaleH, scaleW))
  readerStore.setFitMode('page')
  await renderPage()
}

const rotateLeft = () => {
  readerStore.rotateLeft()
  renderPage()
}

const rotateRight = () => {
  readerStore.rotateRight()
  renderPage()
}

// ============================================================================
// Watchers
// ============================================================================

watch(() => props.fileUrl, (newUrl) => {
  if (newUrl) loadDocument(newUrl)
})

watch(() => readerStore.currentPage, async () => {
  console.log('[PdfViewer] Current page changed to', readerStore.currentPage, 'in', readerStore.viewMode, 'mode')
  // 在双页和滚动模式下，等待 Vue 更新 DOM
  if (readerStore.viewMode !== 'single') {
    await nextTick()
  }
  renderPage()
})

watch(() => readerStore.viewMode, () => {
  // 视图模式切换时重新渲染
  renderedPages.value.clear() // 清空已渲染记录
  setTimeout(() => renderPage(), 100)
})

// 监听缩放和旋转，清空已渲染记录
watch([() => readerStore.scale, () => readerStore.rotation], () => {
  if (readerStore.viewMode === 'scroll') {
    renderedPages.value.clear()
  }
})

// 监听 visiblePages 变化，渲染新进入视口的页面（滚动模式懒加载）
watch(visiblePages, async (newPages, oldPages) => {
  if (readerStore.viewMode !== 'scroll' || !pdfDoc) return
  
  // 找出新增的页面
  const oldSet = new Set(oldPages || [])
  const newPagesToRender = newPages.filter(page => !oldSet.has(page) && !renderedPages.value.has(page))
  
  // 渲染新页面
  for (const pageNum of newPagesToRender) {
    const canvas = canvasRefs.value.get(pageNum)
    if (canvas) {
      await renderSinglePage(pageNum, canvas)
      renderedPages.value.add(pageNum)
    }
  }
})

// 滚动模式下监听滚动位置更新当前页码
let scrollTimeout: number | null = null
const handleScrollInScrollMode = () => {
  if (readerStore.viewMode !== 'scroll' || !scrollContainerRef.value) return
  
  // 节流：避免频繁更新
  if (scrollTimeout) return
  
  scrollTimeout = window.setTimeout(() => {
    scrollTimeout = null
    
    const container = scrollContainerRef.value
    if (!container) return
    
    const scrollTop = container.scrollTop
    const containerHeight = container.clientHeight
    
    // 找到当前可见区域中心对应的页面
    const scrollCenter = scrollTop + containerHeight / 2
    
    // 使用页面容器来计算（而不是canvas，因为canvas可能还没渲染）
    const pageContainers = container.querySelectorAll('.page-container')
    
    for (const pageContainer of Array.from(pageContainers)) {
      const pageNum = parseInt((pageContainer as HTMLElement).dataset.page || '0')
      if (pageNum === 0) continue
      
      const rect = pageContainer.getBoundingClientRect()
      const containerRect = container.getBoundingClientRect()
      const relativeTop = rect.top - containerRect.top + scrollTop
      const relativeBottom = relativeTop + rect.height
      
      if (scrollCenter >= relativeTop && scrollCenter <= relativeBottom) {
        if (readerStore.currentPage !== pageNum) {
          readerStore.setPage(pageNum, documentStore.totalPages)
        }
        break
      }
    }
  }, 100) // 100ms 节流
}

// ============================================================================
// Lifecycle
// ============================================================================

onMounted(() => {
  if (props.fileUrl) {
    loadDocument(props.fileUrl)
  }
  // 注册框选缩放
  registerZoomSelection()
  // 注册滚轮缩放
  registerWheelZoom()
  // 注册滚动监听（用于滚动模式）
  if (scrollContainerRef.value) {
    scrollContainerRef.value.addEventListener('scroll', handleScrollInScrollMode)
    // 注册滚轮翻页（单页/双页模式）
    scrollContainerRef.value.addEventListener('wheel', handleWheelPageTurn, { passive: false })
  }
})

onUnmounted(() => {
  if (pdfDoc) {
    pdfDoc.destroy()
  }

  // 清理滚动节流定时器
  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
    scrollTimeout = null
  }
  
  // 清理滚轮翻页定时器
  if (wheelPageTimeout) {
    clearTimeout(wheelPageTimeout)
    wheelPageTimeout = null
  }
  
  // 注销框选缩放
  unregisterZoomSelection()
  // 注销滚轮缩放
  unregisterWheelZoom()
  // 移除滚动监听
  if (scrollContainerRef.value) {
    scrollContainerRef.value.removeEventListener('scroll', handleScrollInScrollMode)
    scrollContainerRef.value.removeEventListener('wheel', handleWheelPageTurn)
  }
})

// ============================================================================
// Expose Methods
// ============================================================================

// 生成页面缩略图
const getThumbnail = async (pageNum: number): Promise<string | null> => {
  if (!pdfDoc) return null
  try {
    return await renderThumbnail(pdfDoc, pageNum, 120)
  } catch (e) {
    console.error('[PdfViewer] Thumbnail error:', e)
    return null
  }
}

defineExpose({
  prevPage,
  nextPage,
  goToPage,
  zoomIn,
  zoomOut,
  fitWidth,
  fitPage,
  rotateLeft,
  rotateRight,
  renderPage,
  getThumbnail
})
</script>

<template>
  <div class="pdf-viewer-container">
    <!-- PDF 渲染区域 -->
    <div class="scroll-container" ref="scrollContainerRef">
      <NSpin v-if="isLoading" size="large" class="loading-overlay-global" />
      
      <!-- 单页模式 -->
      <div v-if="readerStore.viewMode === 'single'" class="center-wrapper">
        <div 
          ref="canvasWrapperRef"
          class="canvas-wrapper"
          :class="{ 'selecting': isSelecting, 'ctrl-pressed': ctrlPressed }"
          @mousedown="handleCanvasMouseDown"
        >
          <canvas ref="canvasRef"></canvas>
          <slot name="overlay"></slot>
          
          <!-- 框选区域 -->
          <div 
            v-if="isSelecting && selectionStyle" 
            class="selection-box"
            :style="selectionStyle"
          ></div>
        </div>
      </div>
      
      <!-- 双页模式 -->
      <div v-else-if="readerStore.viewMode === 'double'" class="center-wrapper">
        <div class="double-page-container">
          <div 
            v-for="pageNum in visiblePages"
            :key="pageNum"
            class="canvas-wrapper double-page"
            :class="{ 'selecting': isSelecting, 'ctrl-pressed': ctrlPressed }"
          >
            <canvas :ref="el => setCanvasRef(pageNum, el as HTMLCanvasElement)"></canvas>
          </div>
        </div>
      </div>
      
      <!-- 连续滚动模式 -->
      <div v-else class="scroll-wrapper">
        <div 
          v-for="pageNum in allPages"
          :key="pageNum"
          class="page-container"
          :data-page="pageNum"
        >
          <div 
            v-if="shouldRenderPage(pageNum)" 
            class="canvas-wrapper scroll-page"
          >
            <canvas :ref="el => setCanvasRef(pageNum, el as HTMLCanvasElement)"></canvas>
          </div>
          <div 
            v-else 
            class="canvas-placeholder"
            :style="{ 
              width: '800px', 
              height: '1132px' 
            }"
          >
            <div class="placeholder-text">第 {{ pageNum }} 页</div>
          </div>
          <div class="page-number">{{ pageNum }} / {{ documentStore.totalPages }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pdf-viewer-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: #18181c;
}

.scroll-container {
  flex: 1;
  overflow: auto;
  background: linear-gradient(180deg, #101014 0%, #0a0a0c 100%);
}

.center-wrapper {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  overflow: hidden; /* 单页和双页模式下隐藏滚动条 */
}

.canvas-wrapper {
  position: relative;
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.6);
  background-color: #fff;
  line-height: 0;
  border-radius: 2px;
  user-select: none;
}

.canvas-wrapper.ctrl-pressed {
  cursor: crosshair !important;
}

.canvas-wrapper.selecting {
  cursor: crosshair !important;
}

.selection-box {
  position: absolute;
  border: 2px solid #63e2b7;
  background: rgba(99, 226, 183, 0.2);
  pointer-events: none;
  z-index: 100;
  box-shadow: 0 0 10px rgba(99, 226, 183, 0.5);
}

.loading-overlay-global {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 1000;
}

/* 双页模式布局 */
.double-page-container {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.canvas-wrapper.double-page {
  flex-shrink: 0;
}

/* 滚动模式布局 */
.scroll-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
  gap: 40px;
}

.page-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.canvas-wrapper.scroll-page {
  flex-shrink: 0;
}

/* 页面占位符（滚动模式懒加载） */
.canvas-placeholder {
  background: rgba(255, 255, 255, 0.03);
  border: 1px dashed rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}

.placeholder-text {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.4);
  font-weight: 500;
}

.page-number {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  font-weight: 500;
}

canvas {
  display: block;
}
</style>
