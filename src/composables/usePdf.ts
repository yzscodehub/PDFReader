/**
 * PDF 操作组合式函数
 */
import { ref, watch, type Ref } from 'vue'
import { loadPdf, type PDFDocument } from '@/core/pdf/pdfWrapper'
import { useDocumentStore, useReaderStore } from '@/stores'

export interface UsePdfOptions {
  onPageRendered?: (canvas: HTMLCanvasElement, pageNum: number) => void
}

export const usePdf = (options: UsePdfOptions = {}) => {
  const documentStore = useDocumentStore()
  const readerStore = useReaderStore()
  
  const pdfDoc = ref<PDFDocument | null>(null)
  const canvasRef = ref<HTMLCanvasElement | null>(null)
  const containerRef = ref<HTMLDivElement | null>(null)
  const isRendering = ref(false)
  
  // 加载文档
  const load = async (url: string) => {
    documentStore.setLoading(true)
    documentStore.setError(null)
    
    try {
      pdfDoc.value = await loadPdf(url)
      documentStore.setTotalPages(pdfDoc.value.numPages)
      documentStore.openDocument(url)
      readerStore.resetState()
      
      // 自动适应宽度
      await fitWidth()
      
      return true
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load PDF'
      documentStore.setError(message)
      console.error('[PDF] Load error:', error)
      return false
    } finally {
      documentStore.setLoading(false)
    }
  }
  
  // 渲染页面
  const renderPage = async (pageNum?: number) => {
    if (!pdfDoc.value || !canvasRef.value || isRendering.value) return
    
    const targetPage = pageNum ?? readerStore.currentPage
    if (targetPage < 1 || targetPage > documentStore.totalPages) return
    
    isRendering.value = true
    
    try {
      const page = await pdfDoc.value.getPage(targetPage)
      
      // 应用旋转
      const rotation = readerStore.rotation
      const viewport = page.getViewport({ 
        scale: readerStore.scale,
        rotation 
      })
      
      const canvas = canvasRef.value
      const context = canvas.getContext('2d')
      
      if (!context) {
        throw new Error('Failed to get canvas context')
      }
      
      canvas.width = viewport.width
      canvas.height = viewport.height
      
      const renderContext = {
        canvasContext: context,
        viewport
      }
      
      await page.render(renderContext).promise
      
      // 回调
      options.onPageRendered?.(canvas, targetPage)
      
    } catch (error) {
      console.error('[PDF] Render error:', error)
    } finally {
      isRendering.value = false
    }
  }
  
  // 适应宽度
  const fitWidth = async () => {
    if (!pdfDoc.value || !containerRef.value) return
    
    const page = await pdfDoc.value.getPage(readerStore.currentPage)
    const containerWidth = containerRef.value.clientWidth - 80 // padding
    const viewport = page.getViewport({ scale: 1 })
    const scale = containerWidth / viewport.width
    
    readerStore.setScale(Math.min(scale, 3.0))
    readerStore.setFitMode('width')
    await renderPage()
  }
  
  // 适应页面
  const fitPage = async () => {
    if (!pdfDoc.value || !containerRef.value) return
    
    const page = await pdfDoc.value.getPage(readerStore.currentPage)
    const containerHeight = containerRef.value.clientHeight - 80
    const containerWidth = containerRef.value.clientWidth - 80
    const viewport = page.getViewport({ scale: 1 })
    
    const scaleHeight = containerHeight / viewport.height
    const scaleWidth = containerWidth / viewport.width
    const scale = Math.min(scaleHeight, scaleWidth)
    
    readerStore.setScale(scale)
    readerStore.setFitMode('page')
    await renderPage()
  }
  
  // 导航
  const goToPage = async (page: number) => {
    readerStore.setPage(page, documentStore.totalPages)
    await renderPage()
  }
  
  const nextPage = async () => {
    readerStore.nextPage(documentStore.totalPages)
    await renderPage()
  }
  
  const prevPage = async () => {
    readerStore.prevPage()
    await renderPage()
  }
  
  // 缩放
  const zoomIn = async () => {
    readerStore.zoomIn()
    await renderPage()
  }
  
  const zoomOut = async () => {
    readerStore.zoomOut()
    await renderPage()
  }
  
  const setScale = async (scale: number) => {
    readerStore.setScale(scale)
    await renderPage()
  }
  
  // 旋转
  const rotateLeft = async () => {
    readerStore.rotateLeft()
    await renderPage()
  }
  
  const rotateRight = async () => {
    readerStore.rotateRight()
    await renderPage()
  }
  
  // 关闭文档
  const close = () => {
    pdfDoc.value = null
    documentStore.closeDocument()
    readerStore.resetState()
  }
  
  return {
    // Refs
    pdfDoc,
    canvasRef,
    containerRef,
    isRendering,
    // 方法
    load,
    renderPage,
    fitWidth,
    fitPage,
    goToPage,
    nextPage,
    prevPage,
    zoomIn,
    zoomOut,
    setScale,
    rotateLeft,
    rotateRight,
    close,
  }
}

