/**
 * Electron API 类型定义
 * 用于渲染进程中访问 window.electronAPI
 */

export interface ElectronAPI {
  // 文件操作
  openFileDialog: () => Promise<{ canceled: boolean; filePaths: string[] }>
  
  // 读取本地文件
  readFile: (filePath: string) => Promise<{ success: boolean; data?: ArrayBuffer; error?: string }>
  
  // 监听文件打开事件（返回清理函数）
  onFileOpened: (callback: (filePath: string) => void) => () => void
  
  // OCR 服务
  getOcrServiceUrl: () => Promise<string>
  
  // 应用信息
  getAppInfo: () => Promise<{ version: string; platform: string }>
  
  // 窗口控制
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export {}

