/**
 * IPC 通道定义
 * 用于主进程和渲染进程之间的类型安全通信
 */

// IPC Invoke 通道（请求-响应）
export interface IpcInvokeChannels {
  'dialog:openFile': {
    args: []
    return: { canceled: boolean; filePaths: string[] }
  }
  'ocr:getServiceUrl': {
    args: []
    return: string
  }
  'app:getInfo': {
    args: []
    return: { version: string; platform: string }
  }
}

// IPC Send 通道（单向，渲染 -> 主）
export interface IpcSendChannels {
  'window:minimize': []
  'window:maximize': []
  'window:close': []
}

// IPC On 通道（单向，主 -> 渲染）
export interface IpcOnChannels {
  'file-opened': [filePath: string]
  'ocr:result': [result: OcrPageResult]
  'ocr:error': [error: string]
}

// OCR 结果类型
export interface OcrResult {
  text: string
  box: number[][] // [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
  confidence: number
}

export interface OcrPageResult {
  pageNum: number
  results: OcrResult[]
  processedAt: number
}

