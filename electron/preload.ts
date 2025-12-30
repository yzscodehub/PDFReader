/**
 * Preload Script - 安全的 IPC 桥接
 * 只暴露必要的 API 给渲染进程
 */
import { contextBridge, ipcRenderer } from 'electron'

// 定义暴露给渲染进程的 API
const electronAPI = {
  // 文件操作
  openFileDialog: (): Promise<{ canceled: boolean; filePaths: string[] }> => {
    return ipcRenderer.invoke('dialog:openFile')
  },
  
  // 读取本地文件
  readFile: (filePath: string): Promise<{ success: boolean; data?: ArrayBuffer; error?: string }> => {
    return ipcRenderer.invoke('file:read', filePath)
  },
  
  // 监听文件打开事件（从菜单）
  onFileOpened: (callback: (filePath: string) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, filePath: string) => {
      callback(filePath)
    }
    ipcRenderer.on('file-opened', handler)
    // 返回清理函数
    return () => {
      ipcRenderer.removeListener('file-opened', handler)
    }
  },
  
  // OCR 相关
  getOcrServiceUrl: (): Promise<string> => {
    return ipcRenderer.invoke('ocr:getServiceUrl')
  },
  
  // 应用信息
  getAppInfo: (): Promise<{ version: string; platform: string }> => {
    return ipcRenderer.invoke('app:getInfo')
  },
  
  // 窗口控制
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
}

// 使用 contextBridge 安全地暴露 API
contextBridge.exposeInMainWorld('electronAPI', electronAPI)

// 导出类型供 TypeScript 使用
export type ElectronAPI = typeof electronAPI

