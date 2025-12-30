/**
 * OCR 服务
 * 处理与 Python OCR 后端的通信
 */
import type { OcrResult } from '@/stores/ocr'

export interface OcrServiceConfig {
  url: string
  reconnectAttempts?: number
  reconnectDelay?: number
}

export interface DeviceInfo {
  device: 'gpu' | 'cpu'
  use_gpu: boolean
  lang: string
}

export type OcrCallback = (results: OcrResult[]) => void
export type ErrorCallback = (error: string) => void
export type StatusCallback = (connected: boolean) => void
export type DeviceInfoCallback = (info: DeviceInfo) => void

export class OcrService {
  private ws: WebSocket | null = null
  private config: Required<OcrServiceConfig>
  private reconnectCount = 0
  private callbacks: {
    onResult: OcrCallback[]
    onError: ErrorCallback[]
    onStatus: StatusCallback[]
    onDeviceInfo: ((info: DeviceInfo) => void)[]
  } = {
    onResult: [],
    onError: [],
    onStatus: [],
    onDeviceInfo: []
  }
  
  // 设备信息
  private deviceInfo: DeviceInfo | null = null
  
  constructor(config: OcrServiceConfig) {
    this.config = {
      url: config.url,
      reconnectAttempts: config.reconnectAttempts ?? 5,
      reconnectDelay: config.reconnectDelay ?? 3000
    }
  }
  
  /**
   * 连接到 OCR 服务
   */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        resolve()
        return
      }
      
      console.log('[OCR Service] Connecting to:', this.config.url)
      
      try {
        this.ws = new WebSocket(this.config.url)
      } catch (error) {
        reject(error)
        return
      }
      
      this.ws.onopen = () => {
        console.log('[OCR Service] Connected')
        this.reconnectCount = 0
        this.notifyStatus(true)
        resolve()
      }
      
      this.ws.onmessage = (event) => {
        this.handleMessage(event.data)
      }
      
      this.ws.onclose = () => {
        console.log('[OCR Service] Disconnected')
        this.notifyStatus(false)
        this.tryReconnect()
      }
      
      this.ws.onerror = (error) => {
        console.error('[OCR Service] Error:', error)
        this.notifyError('WebSocket connection error')
        reject(error)
      }
    })
  }
  
  /**
   * 断开连接
   */
  disconnect(): void {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }
  
  /**
   * 发送图像进行 OCR
   */
  processImage(base64Data: string): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.warn('[OCR Service] Not connected')
      return false
    }
    
    this.ws.send(base64Data)
    return true
  }
  
  /**
   * 注册结果回调
   */
  onResult(callback: OcrCallback): () => void {
    this.callbacks.onResult.push(callback)
    return () => {
      const index = this.callbacks.onResult.indexOf(callback)
      if (index > -1) this.callbacks.onResult.splice(index, 1)
    }
  }
  
  /**
   * 注册错误回调
   */
  onError(callback: ErrorCallback): () => void {
    this.callbacks.onError.push(callback)
    return () => {
      const index = this.callbacks.onError.indexOf(callback)
      if (index > -1) this.callbacks.onError.splice(index, 1)
    }
  }
  
  /**
   * 注册状态回调
   */
  onStatusChange(callback: StatusCallback): () => void {
    this.callbacks.onStatus.push(callback)
    return () => {
      const index = this.callbacks.onStatus.indexOf(callback)
      if (index > -1) this.callbacks.onStatus.splice(index, 1)
    }
  }
  
  /**
   * 注册设备信息回调
   */
  onDeviceInfo(callback: DeviceInfoCallback): () => void {
    this.callbacks.onDeviceInfo.push(callback)
    // 如果已有设备信息，立即回调
    if (this.deviceInfo) {
      callback(this.deviceInfo)
    }
    return () => {
      const index = this.callbacks.onDeviceInfo.indexOf(callback)
      if (index > -1) this.callbacks.onDeviceInfo.splice(index, 1)
    }
  }
  
  /**
   * 获取当前设备信息
   */
  getDeviceInfo(): DeviceInfo | null {
    return this.deviceInfo
  }
  
  /**
   * 是否已连接
   */
  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN
  }
  
  // ============================================================================
  // 私有方法
  // ============================================================================
  
  private handleMessage(data: string): void {
    try {
      const parsed = JSON.parse(data)
      
      if (Array.isArray(parsed)) {
        // OCR 结果
        this.callbacks.onResult.forEach(cb => cb(parsed))
      } else if (parsed.type === 'device_info') {
        // 设备信息
        this.deviceInfo = {
          device: parsed.device,
          use_gpu: parsed.use_gpu,
          lang: parsed.lang
        }
        console.log(`[OCR Service] Using ${this.deviceInfo.device.toUpperCase()}`)
        this.callbacks.onDeviceInfo.forEach(cb => cb(this.deviceInfo!))
      } else if (parsed.error) {
        this.notifyError(parsed.error)
      }
    } catch (e) {
      console.error('[OCR Service] Failed to parse message:', e)
      this.notifyError('Failed to parse OCR response')
    }
  }
  
  private notifyStatus(connected: boolean): void {
    this.callbacks.onStatus.forEach(cb => cb(connected))
  }
  
  private notifyError(error: string): void {
    this.callbacks.onError.forEach(cb => cb(error))
  }
  
  private tryReconnect(): void {
    if (this.reconnectCount >= this.config.reconnectAttempts) {
      console.error('[OCR Service] Max reconnect attempts reached')
      return
    }
    
    this.reconnectCount++
    const delay = this.config.reconnectDelay * this.reconnectCount
    
    console.log(`[OCR Service] Reconnecting in ${delay}ms (attempt ${this.reconnectCount})`)
    
    setTimeout(() => {
      this.connect().catch(() => {
        // 重连失败，会在 onclose 中继续尝试
      })
    }, delay)
  }
}

// 创建单例
let ocrServiceInstance: OcrService | null = null

export const getOcrService = (url?: string): OcrService => {
  if (!ocrServiceInstance && url) {
    ocrServiceInstance = new OcrService({ url })
  }
  return ocrServiceInstance!
}

export const initOcrService = (url: string): OcrService => {
  ocrServiceInstance = new OcrService({ url })
  return ocrServiceInstance
}

