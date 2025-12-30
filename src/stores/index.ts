/**
 * Pinia Store 入口
 */
import { createPinia } from 'pinia'

export const pinia = createPinia()

// 导出所有 stores
export * from './document'
export * from './reader'
export * from './ocr'

