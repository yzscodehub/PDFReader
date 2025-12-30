/**
 * OCR 状态管理
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// OCR 结果类型
export interface OcrResult {
  text: string
  box: number[][] // [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
  confidence: number
}

export interface OcrPageData {
  pageNum: number
  results: OcrResult[]
  fullText: string
  processedAt: number
  scale: number  // 记录识别时的缩放比例
}

export interface SearchMatch {
  pageNum: number
  text: string
  context: string
  resultIndex: number
}

export const useOcrStore = defineStore('ocr', () => {
  // 状态
  const pages = ref<Map<number, OcrPageData>>(new Map())
  const isProcessing = ref(false)
  const processingPage = ref<number | null>(null)
  const wsConnected = ref(false)
  const showDebugBoxes = ref(false)
  const deviceInfo = ref<{ device: 'gpu' | 'cpu'; use_gpu: boolean } | null>(null)
  
  // 搜索相关
  const searchQuery = ref('')
  const searchResults = ref<SearchMatch[]>([])
  const currentSearchIndex = ref(0)
  
  // WebSocket
  const ws = ref<WebSocket | null>(null)
  const reconnectAttempts = ref(0)
  const MAX_RECONNECT_ATTEMPTS = 5
  
  // 计算属性
  const hasResults = computed(() => pages.value.size > 0)
  const processedPageCount = computed(() => pages.value.size)
  const currentPageResults = (pageNum: number) => pages.value.get(pageNum)?.results || []
  const searchMatchCount = computed(() => searchResults.value.length)
  
  // 添加页面 OCR 结果 (确保响应式更新)
  const addPageResults = (pageNum: number, results: OcrResult[], scale: number) => {
    const fullText = results.map(r => r.text).join(' ')
    const newMap = new Map(pages.value)
    newMap.set(pageNum, {
      pageNum,
      results,
      fullText,
      processedAt: Date.now(),
      scale
    })
    pages.value = newMap
  }
  
  // 获取页面结果（包含缩放信息）
  const getPageData = (pageNum: number) => pages.value.get(pageNum)
  
  // OCR 服务连接
  const connectOcrService = (url: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (ws.value?.readyState === WebSocket.OPEN) {
        resolve()
        return
      }
      
      console.log('[OCR] Connecting to:', url)
      ws.value = new WebSocket(url)
      
      ws.value.onopen = () => {
        console.log('[OCR] Connected')
        wsConnected.value = true
        reconnectAttempts.value = 0
        resolve()
      }
      
      ws.value.onmessage = (event) => {
        handleOcrMessage(event.data)
      }
      
      ws.value.onclose = () => {
        console.log('[OCR] Disconnected')
        wsConnected.value = false
        isProcessing.value = false
        
        // 自动重连
        if (reconnectAttempts.value < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttempts.value++
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.value), 30000)
          console.log(`[OCR] Reconnecting in ${delay}ms (attempt ${reconnectAttempts.value})`)
          setTimeout(() => connectOcrService(url), delay)
        }
      }
      
      ws.value.onerror = (error) => {
        console.error('[OCR] Error:', error)
        reject(error)
      }
    })
  }
  
  const handleOcrMessage = (data: string) => {
    try {
      const parsed = JSON.parse(data)
      
      if (Array.isArray(parsed)) {
        // OCR 结果
        const results: OcrResult[] = parsed
        if (processingPage.value !== null) {
          const fullText = results.map(r => r.text).join(' ')
          pages.value.set(processingPage.value, {
            pageNum: processingPage.value,
            results,
            fullText,
            processedAt: Date.now(),
            scale: 1.0 // 默认缩放比例，实际应通过 addPageResults 传入
          })
          console.log(`[OCR] Page ${processingPage.value}: ${results.length} items`)
        }
      } else if (parsed.error) {
        console.error('[OCR] Server error:', parsed.error)
      }
    } catch (e) {
      console.error('[OCR] Parse error:', e)
    } finally {
      isProcessing.value = false
      processingPage.value = null
    }
  }
  
  // 处理页面
  const processPage = (pageNum: number, imageData: string) => {
    if (!ws.value || ws.value.readyState !== WebSocket.OPEN) {
      console.warn('[OCR] Not connected')
      return false
    }
    
    if (isProcessing.value) {
      console.warn('[OCR] Already processing')
      return false
    }
    
    isProcessing.value = true
    processingPage.value = pageNum
    ws.value.send(imageData)
    return true
  }
  
  // 搜索功能
  const search = (query: string) => {
    searchQuery.value = query
    searchResults.value = []
    currentSearchIndex.value = 0
    
    if (!query.trim()) return
    
    const lowerQuery = query.toLowerCase()
    const results: SearchMatch[] = []
    
    pages.value.forEach((pageData, pageNum) => {
      pageData.results.forEach((item: OcrResult, index: number) => {
        if (item.text.toLowerCase().includes(lowerQuery)) {
          results.push({
            pageNum,
            text: item.text,
            context: getSearchContext(pageData.fullText, item.text, query),
            resultIndex: index
          })
        }
      })
    })
    
    searchResults.value = results.sort((a, b) => a.pageNum - b.pageNum)
  }
  
  const getSearchContext = (fullText: string, text: string, query: string): string => {
    const index = fullText.toLowerCase().indexOf(query.toLowerCase())
    if (index === -1) return text
    
    const start = Math.max(0, index - 20)
    const end = Math.min(fullText.length, index + query.length + 20)
    let context = fullText.substring(start, end)
    
    if (start > 0) context = '...' + context
    if (end < fullText.length) context = context + '...'
    
    return context
  }
  
  const nextSearchResult = () => {
    if (searchResults.value.length > 0) {
      currentSearchIndex.value = (currentSearchIndex.value + 1) % searchResults.value.length
    }
  }
  
  const prevSearchResult = () => {
    if (searchResults.value.length > 0) {
      currentSearchIndex.value = (currentSearchIndex.value - 1 + searchResults.value.length) % searchResults.value.length
    }
  }
  
  // 清理
  const clearResults = () => {
    pages.value.clear()
    searchQuery.value = ''
    searchResults.value = []
    currentSearchIndex.value = 0
  }
  
  const toggleDebugBoxes = () => {
    showDebugBoxes.value = !showDebugBoxes.value
  }
  
  const disconnect = () => {
    if (ws.value) {
      ws.value.close()
      ws.value = null
    }
    wsConnected.value = false
  }
  
  return {
    // 状态
    pages,
    isProcessing,
    processingPage,
    wsConnected,
    showDebugBoxes,
    deviceInfo,
    searchQuery,
    searchResults,
    currentSearchIndex,
    // 计算属性
    hasResults,
    processedPageCount,
    currentPageResults,
    searchMatchCount,
    // 动作
    addPageResults,
    getPageData,
    connectOcrService,
    processPage,
    search,
    nextSearchResult,
    prevSearchResult,
    clearResults,
    toggleDebugBoxes,
    disconnect,
  }
})

