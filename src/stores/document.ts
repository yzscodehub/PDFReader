/**
 * 文档状态管理
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { OutlineItem } from '@/core/pdf/pdfWrapper'

export const useDocumentStore = defineStore('document', () => {
  // 状态
  const filePath = ref<string | null>(null)
  const fileName = ref<string>('')
  const totalPages = ref(0)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  
  // 目录
  const outline = ref<OutlineItem[]>([])
  const outlineLoading = ref(false)
  
  // 缩略图缓存
  const thumbnails = ref<Map<number, string>>(new Map())
  const thumbnailsLoading = ref<Set<number>>(new Set())
  
  // 最近打开的文件
  const recentFiles = ref<string[]>([])
  const MAX_RECENT_FILES = 10
  
  // 计算属性
  const hasDocument = computed(() => filePath.value !== null)
  const displayName = computed(() => fileName.value || '未打开文件')
  
  // 动作
  const openDocument = (path: string) => {
    filePath.value = path
    // 从路径提取文件名
    const parts = path.replace(/\\/g, '/').split('/')
    fileName.value = parts[parts.length - 1] || ''
    error.value = null
    
    // 添加到最近文件
    addToRecentFiles(path)
  }
  
  const closeDocument = () => {
    filePath.value = null
    fileName.value = ''
    totalPages.value = 0
    error.value = null
    outline.value = []
    thumbnails.value.clear()
    thumbnailsLoading.value.clear()
  }
  
  const setTotalPages = (pages: number) => {
    totalPages.value = pages
  }
  
  const setLoading = (loading: boolean) => {
    isLoading.value = loading
  }
  
  const setError = (err: string | null) => {
    error.value = err
  }
  
  const addToRecentFiles = (path: string) => {
    // 移除已存在的相同路径
    const index = recentFiles.value.indexOf(path)
    if (index > -1) {
      recentFiles.value.splice(index, 1)
    }
    // 添加到开头
    recentFiles.value.unshift(path)
    // 限制数量
    if (recentFiles.value.length > MAX_RECENT_FILES) {
      recentFiles.value = recentFiles.value.slice(0, MAX_RECENT_FILES)
    }
    // 保存到本地存储
    localStorage.setItem('recentFiles', JSON.stringify(recentFiles.value))
  }
  
  const loadRecentFiles = () => {
    try {
      const saved = localStorage.getItem('recentFiles')
      if (saved) {
        recentFiles.value = JSON.parse(saved)
      }
    } catch {
      recentFiles.value = []
    }
  }
  
  // 目录相关
  const setOutline = (items: OutlineItem[]) => {
    outline.value = items
  }
  
  const setOutlineLoading = (loading: boolean) => {
    outlineLoading.value = loading
  }
  
  const hasOutline = computed(() => outline.value.length > 0)
  
  // 缩略图相关
  const getThumbnail = (pageNum: number) => thumbnails.value.get(pageNum)
  
  const setThumbnail = (pageNum: number, dataUrl: string) => {
    const newMap = new Map(thumbnails.value)
    newMap.set(pageNum, dataUrl)
    thumbnails.value = newMap
    thumbnailsLoading.value.delete(pageNum)
  }
  
  const isThumbnailLoading = (pageNum: number) => thumbnailsLoading.value.has(pageNum)
  
  const setThumbnailLoading = (pageNum: number, loading: boolean) => {
    if (loading) {
      thumbnailsLoading.value.add(pageNum)
    } else {
      thumbnailsLoading.value.delete(pageNum)
    }
  }
  
  return {
    // 状态
    filePath,
    fileName,
    totalPages,
    isLoading,
    error,
    recentFiles,
    outline,
    outlineLoading,
    thumbnails,
    // 计算属性
    hasDocument,
    displayName,
    hasOutline,
    // 动作
    openDocument,
    closeDocument,
    setTotalPages,
    setLoading,
    setError,
    loadRecentFiles,
    setOutline,
    setOutlineLoading,
    getThumbnail,
    setThumbnail,
    isThumbnailLoading,
    setThumbnailLoading,
  }
})

