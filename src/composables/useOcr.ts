/**
 * OCR 处理 composable
 * 封装 OCR 服务连接和页面处理逻辑
 */
import { onMounted, onUnmounted } from 'vue'
import { useOcrStore, useReaderStore } from '@/stores'
import { initOcrService, getOcrService } from '@/services/ocrService'
import { useOcrService as useOcrServiceUrl } from './useElectron'

export interface UseOcrOptions {
  /**
   * 是否自动连接
   */
  autoConnect?: boolean
}

export const useOcrConnection = (options: UseOcrOptions = {}) => {
  const { autoConnect = true } = options
  
  const ocrStore = useOcrStore()
  const readerStore = useReaderStore()
  const { getOcrServiceUrl } = useOcrServiceUrl()
  
  /**
   * 初始化 OCR 服务连接
   */
  const connect = async () => {
    try {
      const url = await getOcrServiceUrl()
      const ocrService = initOcrService(url)
      
      // 注册结果回调
      ocrService.onResult((results) => {
        if (ocrStore.processingPage !== null) {
          ocrStore.addPageResults(ocrStore.processingPage, results, readerStore.scale)
          console.log('[OCR] Received results for page:', ocrStore.processingPage, 'items:', results.length)
        }
        ocrStore.isProcessing = false
        ocrStore.processingPage = null
      })
      
      // 注册错误回调
      ocrService.onError((error) => {
        console.error('[OCR] Error:', error)
        ocrStore.isProcessing = false
        ocrStore.processingPage = null
      })
      
      // 注册状态回调
      ocrService.onStatusChange((connected) => {
        ocrStore.wsConnected = connected
        if (!connected) {
          ocrStore.isProcessing = false
          ocrStore.processingPage = null
        }
      })
      
      // 注册设备信息回调
      ocrService.onDeviceInfo((info) => {
        ocrStore.deviceInfo = info
        console.log(`[OCR] Device: ${info.device?.toUpperCase()}, GPU: ${info.use_gpu}`)
      })
      
      // 连接
      await ocrService.connect()
      
      return true
    } catch (error) {
      console.error('[OCR] Failed to connect:', error)
      return false
    }
  }
  
  /**
   * 断开连接
   */
  const disconnect = () => {
    getOcrService()?.disconnect()
  }
  
  /**
   * 处理页面 OCR
   */
  const processPage = (canvas: HTMLCanvasElement, pageNum: number) => {
    const ocrService = getOcrService()
    
    if (!ocrService?.isConnected) {
      console.log('[OCR] Service not connected, skipping OCR')
      return false
    }
    
    // 如果已经有缓存结果，不重复处理
    if (ocrStore.pages.has(pageNum)) {
      console.log('[OCR] Page already processed, using cache')
      return false
    }
    
    ocrStore.processingPage = pageNum
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    
    if (ocrService.processImage(dataUrl)) {
      ocrStore.isProcessing = true
      console.log('[OCR] Processing page:', pageNum)
      return true
    }
    
    return false
  }
  
  // 自动连接
  if (autoConnect) {
    onMounted(() => {
      connect()
    })
  }
  
  onUnmounted(() => {
    disconnect()
  })
  
  return {
    connect,
    disconnect,
    processPage,
    // 状态从 store 获取
    get isConnected() { return ocrStore.wsConnected },
    get isProcessing() { return ocrStore.isProcessing }
  }
}

