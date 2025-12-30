/**
 * PDF.js 封装模块
 */
import * as pdfjsLib from 'pdfjs-dist'

// 设置 Worker 路径
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'

// ============================================================================
// 类型定义
// ============================================================================

export interface PDFDocument {
  numPages: number
  getPage: (pageNumber: number) => Promise<PDFPage>
  getOutline: () => Promise<PDFOutline[] | null>
  destroy: () => void
}

export interface PDFPage {
  getViewport: (params: ViewportParams) => PDFViewport
  render: (params: RenderParameters) => RenderTask
  getTextContent: () => Promise<PDFTextContent>
}

export interface ViewportParams {
  scale: number
  rotation?: number
}

export interface PDFViewport {
  width: number
  height: number
  rotation: number
  clone: (params: ViewportParams) => PDFViewport
}

export interface RenderParameters {
  canvasContext: CanvasRenderingContext2D | null
  viewport: PDFViewport
}

export interface RenderTask {
  promise: Promise<void>
  cancel: () => void
}

export interface PDFTextContent {
  items: PDFTextItem[]
}

export interface PDFTextItem {
  str: string
  dir: string
  width: number
  height: number
  transform: number[]
}

export interface PDFOutline {
  title: string
  dest: string | null
  items: PDFOutline[]
}

// ============================================================================
// 缓存
// ============================================================================

interface PageCacheEntry {
  imageData: ImageData
  scale: number
  rotation: number
  timestamp: number
}

class PageCache {
  private cache = new Map<number, PageCacheEntry>()
  private readonly maxSize: number
  
  constructor(maxSize = 10) {
    this.maxSize = maxSize
  }
  
  get(pageNum: number, scale: number, rotation: number): ImageData | null {
    const entry = this.cache.get(pageNum)
    if (entry && entry.scale === scale && entry.rotation === rotation) {
      return entry.imageData
    }
    return null
  }
  
  set(pageNum: number, imageData: ImageData, scale: number, rotation: number): void {
    // LRU 淘汰
    if (this.cache.size >= this.maxSize) {
      let oldest: number | null = null
      let oldestTime = Infinity
      
      this.cache.forEach((entry, key) => {
        if (entry.timestamp < oldestTime) {
          oldestTime = entry.timestamp
          oldest = key
        }
      })
      
      if (oldest !== null) {
        this.cache.delete(oldest)
      }
    }
    
    this.cache.set(pageNum, {
      imageData,
      scale,
      rotation,
      timestamp: Date.now()
    })
  }
  
  clear(): void {
    this.cache.clear()
  }
}

// 全局页面缓存
export const pageCache = new PageCache(10)

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 检查是否在 Electron 环境
 */
const isElectron = (): boolean => {
  return typeof window !== 'undefined' && !!window.electronAPI
}

/**
 * 判断是否是本地文件路径
 */
const isLocalFilePath = (url: string): boolean => {
  // Windows 绝对路径: C:\path or C:/path
  if (/^[a-zA-Z]:[/\\]/.test(url)) {
    return true
  }
  // Unix 绝对路径 (非 URL)
  if (url.startsWith('/') && !url.startsWith('//')) {
    // 排除相对路径如 /sample.pdf
    return url.length > 1 && url[1] !== '/'
  }
  return false
}

/**
 * 通过 Electron IPC 读取本地文件
 */
const readLocalFile = async (filePath: string): Promise<ArrayBuffer> => {
  if (!isElectron()) {
    throw new Error('Not in Electron environment')
  }
  
  const result = await window.electronAPI.readFile(filePath)
  
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Failed to read file')
  }
  
  return result.data
}

// ============================================================================
// 主函数
// ============================================================================

/**
 * 加载 PDF 文档
 */
export const loadPdf = async (url: string): Promise<PDFDocument> => {
  // 清理旧缓存
  pageCache.clear()
  
  console.log('[PDF] Loading:', url)
  
  let source: string | { data: ArrayBuffer }
  
  // 如果是本地文件路径，通过 IPC 读取
  if (isLocalFilePath(url) && isElectron()) {
    console.log('[PDF] Reading local file via IPC')
    const data = await readLocalFile(url)
    source = { data }
  } else {
    // URL 或相对路径，直接加载
    source = url
  }
  
  const loadingTask = pdfjsLib.getDocument(source)
  const doc = await loadingTask.promise
  
  return doc as unknown as PDFDocument
}

/**
 * 将 Canvas 转换为 Base64
 */
export const canvasToBase64 = (
  canvas: HTMLCanvasElement, 
  format: 'jpeg' | 'png' = 'jpeg',
  quality = 0.8
): string => {
  return canvas.toDataURL(`image/${format}`, quality)
}

/**
 * 生成页面缩略图
 */
export const renderThumbnail = async (
  doc: PDFDocument,
  pageNum: number,
  maxWidth = 150
): Promise<string> => {
  const page = await doc.getPage(pageNum)
  const viewport = page.getViewport({ scale: 1 })
  
  // 计算缩放比例，使宽度不超过 maxWidth
  const scale = maxWidth / viewport.width
  const scaledViewport = page.getViewport({ scale })
  
  // 创建离屏 canvas
  const canvas = document.createElement('canvas')
  canvas.width = scaledViewport.width
  canvas.height = scaledViewport.height
  
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Failed to get canvas context')
  }
  
  // 渲染页面
  await page.render({
    canvasContext: context,
    viewport: scaledViewport
  }).promise
  
  // 返回 base64 图像
  return canvas.toDataURL('image/jpeg', 0.7)
}

/**
 * 目录项类型
 */
export interface OutlineItem {
  title: string
  pageIndex: number | null
  dest: any
  items: OutlineItem[]
  level: number
}

/**
 * 获取 PDF 目录/大纲
 */
export const getOutline = async (doc: PDFDocument): Promise<OutlineItem[]> => {
  try {
    const outline = await doc.getOutline()
    if (!outline) {
      return []
    }
    
    const pdfDoc = doc as any
    
    const processItems = async (items: PDFOutline[], level = 0): Promise<OutlineItem[]> => {
      const result: OutlineItem[] = []
      
      for (const item of items) {
        let pageIndex: number | null = null
        
        // 尝试解析目标页面
        if (item.dest) {
          try {
            let destRef = item.dest
            
            // 如果是字符串引用，需要解析
            if (typeof destRef === 'string') {
              destRef = await pdfDoc.getDestination(destRef)
            }
            
            if (Array.isArray(destRef) && destRef.length > 0) {
              const ref = destRef[0]
              if (ref && typeof ref === 'object' && 'num' in ref) {
                pageIndex = await pdfDoc.getPageIndex(ref)
              }
            }
          } catch (e) {
            // 忽略解析错误
          }
        }
        
        const outlineItem: OutlineItem = {
          title: item.title || '(无标题)',
          pageIndex,
          dest: item.dest,
          items: item.items ? await processItems(item.items, level + 1) : [],
          level
        }
        
        result.push(outlineItem)
      }
      
      return result
    }
    
    return await processItems(outline)
  } catch (e) {
    console.error('[PDF] Failed to get outline:', e)
    return []
  }
}
