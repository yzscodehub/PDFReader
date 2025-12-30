<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { 
  NConfigProvider, NGlobalStyle, NButton, NMessageProvider, NEmpty, NIcon
} from 'naive-ui'
import { darkTheme } from 'naive-ui'

// Stores
import { useDocumentStore, useReaderStore, useOcrStore } from '@/stores'

// Composables
import { useFileDialog, useFileOpenListener } from '@/composables/useElectron'
import { useKeyboard } from '@/composables/useKeyboard'
import { useDragDrop } from '@/composables/useDragDrop'
import { useOcrConnection } from '@/composables/useOcr'

// Components
import PdfViewer from './components/PdfViewer.vue'
import Sidebar from './components/Sidebar.vue'
import AppHeader from './components/AppHeader.vue'
import OcrOverlay from './components/OcrOverlay.vue'
import MenuBar from './components/MenuBar.vue'
import SearchPanel from './components/SearchPanel.vue'

// PDF utilities
import { getOutline, type PDFDocument } from '@/core/pdf/pdfWrapper'

// Icons
import { UploadIcon } from '@/components/icons'

// ============================================================================
// Stores
// ============================================================================

const documentStore = useDocumentStore()
const readerStore = useReaderStore()
const ocrStore = useOcrStore()

// ============================================================================
// Composables
// ============================================================================

const { openPdfDialog } = useFileDialog()
const { processPage } = useOcrConnection()

// 拖拽上传
const { isDragging } = useDragDrop({
  accept: ['application/pdf'],
  onDropPath: (path) => loadPdf(path),
  onDrop: (file) => {
    const url = URL.createObjectURL(file)
    loadPdf(url)
  }
})

// ============================================================================
// Refs
// ============================================================================

const fileInput = ref<HTMLInputElement | null>(null)
const pdfViewerRef = ref<InstanceType<typeof PdfViewer> | null>(null)
const headerRef = ref<InstanceType<typeof AppHeader> | null>(null)
const showSearch = ref(false)
const sidebarWidth = ref(240) // 侧边栏宽度
const isResizingSidebar = ref(false)

// OCR 处理跟踪：记录已经处理过的页面，避免重复触发
const processedPages = ref<Set<number>>(new Set())

// ============================================================================
// Methods
// ============================================================================

const handleOpenFile = async () => {
  const filePath = await openPdfDialog()
  if (filePath) {
    loadPdf(filePath)
  } else {
    fileInput.value?.click()
  }
}

const loadPdf = (path: string) => {
  documentStore.openDocument(path)
  ocrStore.clearResults()
  processedPages.value.clear() // 清空已处理页面记录
}

const handleDocumentLoaded = async (doc: PDFDocument) => {
  console.log('[App] Document loaded, pages:', doc.numPages)
  
  // 加载目录
  documentStore.setOutlineLoading(true)
  try {
    const outline = await getOutline(doc)
    documentStore.setOutline(outline)
    console.log('[App] Outline loaded, items:', outline.length)
  } catch (e) {
    console.error('[App] Failed to load outline:', e)
  } finally {
    documentStore.setOutlineLoading(false)
  }
  
  // 预加载前几页缩略图
  loadThumbnailsForVisiblePages([1, 2, 3])
}

const loadThumbnailsForVisiblePages = async (pages: number[]) => {
  for (const pageNum of pages) {
    if (pageNum < 1 || pageNum > documentStore.totalPages) continue
    if (documentStore.getThumbnail(pageNum)) continue
    if (documentStore.isThumbnailLoading(pageNum)) continue
    
    documentStore.setThumbnailLoading(pageNum, true)
    
    try {
      const thumbnail = await pdfViewerRef.value?.getThumbnail(pageNum)
      if (thumbnail) {
        documentStore.setThumbnail(pageNum, thumbnail)
      }
    } catch (e) {
      console.error(`[App] Failed to load thumbnail for page ${pageNum}:`, e)
    } finally {
      documentStore.setThumbnailLoading(pageNum, false)
    }
  }
}

const handleLoadThumbnail = (pageNum: number) => {
  loadThumbnailsForVisiblePages([pageNum])
}

const handleFile = (file: File) => {
  if (file.type !== 'application/pdf') {
    console.warn('Not a PDF file')
    return
  }
  const url = URL.createObjectURL(file)
  loadPdf(url)
}

const onFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    handleFile(file)
  }
}

const handlePageRendered = (canvas: HTMLCanvasElement, pageNum: number) => {
  console.log('[App] Page rendered:', pageNum, 'Size:', canvas.width, 'x', canvas.height)
  
  // 检查是否已经处理过此页面，避免重复触发OCR
  if (processedPages.value.has(pageNum)) {
    console.log('[App] Page', pageNum, 'already processed, skipping OCR')
    return
  }
  
  // 标记为已处理
  processedPages.value.add(pageNum)
  
  // 处理OCR
  processPage(canvas, pageNum)
}

// 菜单栏事件处理
const handleCloseFile = () => {
  documentStore.closeDocument()
  ocrStore.clearResults()
  processedPages.value.clear() // 清空已处理页面记录
}

const handleRefresh = () => {
  if (documentStore.filePath) {
    processedPages.value.clear() // 清空已处理页面记录
    ocrStore.clearResults() // 清空OCR结果
    loadPdf(documentStore.filePath)
  }
}

const handlePrint = () => {
  if (window.electronAPI) {
    // 调用 Electron 打印对话框
    window.print()
  } else {
    window.print()
  }
}

const handleQuit = () => {
  if (window.electronAPI) {
    window.close()
  }
}

const handleCopyText = () => {
  // 复制选中的文本（浏览器原生功能）
  document.execCommand('copy')
}

const handleToggleFullscreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    document.exitFullscreen()
  }
}

const handleShowInfo = () => {
  // TODO: 显示关于对话框
  console.log('[App] Show info')
}

const handleShowSettings = () => {
  // TODO: 显示设置对话框
  console.log('[App] Show settings')
}

const handleGoHome = () => {
  // TODO: 打开主页
  console.log('[App] Go home')
}

const handleGotoPage = (page: number) => {
  pdfViewerRef.value?.goToPage(page)
}

const handleChangeViewMode = (mode: 'single' | 'double' | 'scroll') => {
  readerStore.setViewMode(mode)
}

// 侧边栏调整大小
const MIN_SIDEBAR_WIDTH = 180
const MAX_SIDEBAR_WIDTH = 500

const startResizeSidebar = (e: MouseEvent) => {
  isResizingSidebar.value = true
  e.preventDefault()
  
  const startX = e.clientX
  const startWidth = sidebarWidth.value
  
  const onMouseMove = (moveEvent: MouseEvent) => {
    if (!isResizingSidebar.value) return
    
    const deltaX = moveEvent.clientX - startX
    const newWidth = Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, startWidth + deltaX))
    sidebarWidth.value = newWidth
  }
  
  const onMouseUp = () => {
    isResizingSidebar.value = false
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }
  
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'
}

// Header 事件处理
const toggleSearch = () => {
  showSearch.value = !showSearch.value
}

const handleSearch = (query: string) => {
  ocrStore.search(query)
}

// ============================================================================
// Keyboard Shortcuts
// ============================================================================

useKeyboard({
  prevPage: () => pdfViewerRef.value?.prevPage(),
  nextPage: () => pdfViewerRef.value?.nextPage(),
  firstPage: () => pdfViewerRef.value?.goToPage(1),
  lastPage: () => pdfViewerRef.value?.goToPage(documentStore.totalPages),
  zoomIn: () => pdfViewerRef.value?.zoomIn(),
  zoomOut: () => pdfViewerRef.value?.zoomOut(),
  fitWidth: () => pdfViewerRef.value?.fitWidth(),
  openFile: handleOpenFile,
  search: toggleSearch,
  toggleSidebar: () => readerStore.toggleSidebar(),
  escape: () => { showSearch.value = false }
})

// ============================================================================
// File Open Listener (from menu)
// ============================================================================

useFileOpenListener((filePath) => {
  console.log('File opened from menu:', filePath)
  loadPdf(filePath)
})

// ============================================================================
// Lifecycle
// ============================================================================

onMounted(() => {
  documentStore.loadRecentFiles()
})
</script>

<template>
  <NConfigProvider :theme="darkTheme">
    <NGlobalStyle />
    <NMessageProvider>
      <div class="app-layout">
        <!-- 菜单栏 - 横跨全宽 -->
        <MenuBar
          @open-file="handleOpenFile"
          @close-file="handleCloseFile"
          @refresh="handleRefresh"
          @print="handlePrint"
          @quit="handleQuit"
          @copy-text="handleCopyText"
          @search="toggleSearch"
          @toggle-sidebar="readerStore.toggleSidebar()"
          @zoom-in="pdfViewerRef?.zoomIn()"
          @zoom-out="pdfViewerRef?.zoomOut()"
          @fit-width="pdfViewerRef?.fitWidth()"
          @fit-page="pdfViewerRef?.fitPage()"
          @fullscreen="handleToggleFullscreen"
          @rotate-left="pdfViewerRef?.rotateLeft()"
          @rotate-right="pdfViewerRef?.rotateRight()"
          @toggle-debug="ocrStore.toggleDebugBoxes()"
          @show-info="handleShowInfo"
          @show-settings="handleShowSettings"
          @go-home="handleGoHome"
          @change-view-mode="handleChangeViewMode"
        />
        
        <!-- 头部工具栏 - 横跨全宽 -->
        <AppHeader
          ref="headerRef"
          @toggle-sidebar="readerStore.toggleSidebar()"
          @open-file="handleOpenFile"
          @rotate-left="pdfViewerRef?.rotateLeft()"
          @rotate-right="pdfViewerRef?.rotateRight()"
          @print="handlePrint"
          @toggle-fullscreen="handleToggleFullscreen"
          @toggle-search="toggleSearch"
          @goto-page="handleGotoPage"
          @prev-page="pdfViewerRef?.prevPage()"
          @next-page="pdfViewerRef?.nextPage()"
          @zoom-in="pdfViewerRef?.zoomIn()"
          @zoom-out="pdfViewerRef?.zoomOut()"
          @fit-width="pdfViewerRef?.fitWidth()"
          @fit-page="pdfViewerRef?.fitPage()"
          @change-view-mode="handleChangeViewMode"
        />
        
        <!-- 下方：侧边栏 + 内容区 -->
        <div class="main-content-area">
          <!-- 侧边栏 -->
          <div
            v-if="readerStore.sidebarVisible && documentStore.hasDocument"
            class="app-sidebar"
            :style="{ width: `${sidebarWidth}px` }"
          >
            <Sidebar @load-thumbnail="handleLoadThumbnail" />
            
            <!-- 拖拽手柄 -->
            <div 
              class="sidebar-resize-handle"
              @mousedown="startResizeSidebar"
            ></div>
          </div>
          
          <!-- PDF 内容区 -->
          <div class="content">
            <input 
              type="file" 
              ref="fileInput" 
              accept=".pdf" 
              style="display: none" 
              @change="onFileChange"
            />
            
            <div class="viewer-area" :class="{ 'is-dragging': isDragging }">
              <!-- 拖拽提示 -->
              <div v-if="isDragging" class="drag-overlay">
                <div class="drag-content">
                  <NIcon size="48" :component="UploadIcon" />
                  <h2>将 PDF 拖放到此处</h2>
                </div>
              </div>

              <!-- 空状态 -->
              <div v-if="!documentStore.hasDocument" class="empty-state">
                <NEmpty description="未打开文件">
                  <template #extra>
                    <NButton type="primary" @click="handleOpenFile">
                      打开 PDF 文件
                    </NButton>
                  </template>
                </NEmpty>
              </div>

              <!-- PDF 阅读器 -->
              <PdfViewer 
                v-else
                ref="pdfViewerRef"
                :fileUrl="documentStore.filePath!" 
                @page-rendered="handlePageRendered"
                @document-loaded="handleDocumentLoaded"
              >
                <template #overlay>
                  <OcrOverlay :page-num="readerStore.currentPage" />
                </template>
              </PdfViewer>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 搜索面板 -->
      <SearchPanel
        v-model:show="showSearch"
        @goto-result="handleGotoPage"
      />
    </NMessageProvider>
  </NConfigProvider>
</template>

<style scoped>
.app-layout {
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.main-content-area {
  flex: 1;
  display: flex;
  flex-direction: row;
  overflow: hidden;
  min-height: 0; /* 重要：允许 flex 子元素正确收缩 */
  position: relative;
}

.app-sidebar {
  flex-shrink: 0;
  background-color: rgba(24, 24, 28, 0.98);
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  height: 100%;
  overflow: hidden; /* 限制溢出，内部由 NScrollbar 处理滚动 */
  position: relative;
  display: flex;
  flex-direction: column;
}

.sidebar-resize-handle {
  position: absolute;
  top: 0;
  right: 0;
  width: 4px;
  height: 100%;
  cursor: col-resize;
  background: transparent;
  z-index: 100;
  transition: background-color 0.2s ease;
}

.sidebar-resize-handle:hover {
  background-color: rgba(99, 226, 183, 0.3);
}

.sidebar-resize-handle:active {
  background-color: rgba(99, 226, 183, 0.6);
}

.content {
  flex: 1;
  position: relative;
  overflow: hidden;
  height: 100%;
  min-width: 0; /* 允许 flex 子元素收缩 */
}

.viewer-area {
  width: 100%;
  height: 100%;
  position: relative;
  transition: all 0.2s ease;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: linear-gradient(180deg, #18181c 0%, #101014 100%);
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.is-dragging::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(99, 226, 183, 0.1);
  border: 4px dashed #63e2b7;
  z-index: 1000;
  pointer-events: none;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 0.6;
  }
  50% {
    opacity: 1;
  }
}

.drag-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  animation: fadeIn 0.2s ease;
}

.drag-content {
  text-align: center;
  color: #fff;
  transform: scale(1);
  animation: scaleIn 0.3s ease;
}

@keyframes scaleIn {
  from {
    transform: scale(0.9);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

.drag-content h2 {
  margin-top: 16px;
  font-weight: 500;
  font-size: 24px;
  letter-spacing: -0.5px;
}

/* 滚动条样式 */
:deep(.n-scrollbar-rail) {
  background-color: transparent !important;
}

:deep(.n-scrollbar-rail__scrollbar) {
  background-color: rgba(255, 255, 255, 0.2) !important;
  transition: background-color 0.2s ease;
}

:deep(.n-scrollbar-rail__scrollbar:hover) {
  background-color: rgba(255, 255, 255, 0.3) !important;
}

/* 按钮悬停效果增强 */
:deep(.n-button) {
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
}

:deep(.n-button:hover) {
  transform: translateY(-1px);
}

:deep(.n-button:active) {
  transform: translateY(0);
}
</style>
