<script setup lang="ts">
import { computed, watch, onMounted, onUnmounted, ref, nextTick } from 'vue'
import { NTabs, NTabPane, NScrollbar, NList, NListItem, NText, NEmpty, NIcon, NSpace, NSpin } from 'naive-ui'
import { useDocumentStore, useReaderStore, useOcrStore } from '@/stores'
import OutlineItem from './OutlineItem.vue'
import { ThumbnailIcon, OutlineIcon, SearchIcon } from '@/components/icons'

const documentStore = useDocumentStore()
const readerStore = useReaderStore()
const ocrStore = useOcrStore()

const emit = defineEmits<{
  (e: 'load-thumbnail', pageNum: number): void
}>()

// ============================================================================
// 缩略图
// ============================================================================

const thumbnailScrollRef = ref<InstanceType<typeof NScrollbar> | null>(null)
const thumbnailGridRef = ref<HTMLDivElement | null>(null)

// 每个缩略图项的高度（包括 gap）
const THUMBNAIL_ITEM_HEIGHT = 96 + 8 // 80px height + 8px padding*2 + 8px gap

// 页面缩略图数据
const thumbnails = computed(() => {
  const pages: { num: number; hasOcr: boolean; thumbnail: string | undefined; loading: boolean }[] = []
  for (let i = 1; i <= documentStore.totalPages; i++) {
    pages.push({
      num: i,
      hasOcr: ocrStore.pages.has(i),
      thumbnail: documentStore.getThumbnail(i),
      loading: documentStore.isThumbnailLoading(i)
    })
  }
  return pages
})

const goToPage = (page: number) => {
  readerStore.setPage(page, documentStore.totalPages)
}

// 计算可见区域的页面范围
const calculateVisiblePages = (): number[] => {
  const scrollContainer = thumbnailScrollRef.value?.scrollbarInstRef?.containerRef
  if (!scrollContainer) return []
  
  const scrollTop = scrollContainer.scrollTop
  const containerHeight = scrollContainer.clientHeight
  
  // 计算可见范围内的页面索引
  const startIndex = Math.floor(scrollTop / THUMBNAIL_ITEM_HEIGHT)
  const endIndex = Math.ceil((scrollTop + containerHeight) / THUMBNAIL_ITEM_HEIGHT)
  
  // 添加预加载缓冲区（前后各3页）
  const buffer = 3
  const start = Math.max(1, startIndex - buffer + 1)
  const end = Math.min(documentStore.totalPages, endIndex + buffer)
  
  const pages: number[] = []
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  return pages
}

// 加载可见区域的缩略图
const loadVisibleThumbnails = () => {
  const visiblePages = calculateVisiblePages()
  
  // 如果无法计算可见页面，使用当前页附近的页面
  if (visiblePages.length === 0) {
    const current = readerStore.currentPage
    const range = 5
    for (let i = Math.max(1, current - range); i <= Math.min(documentStore.totalPages, current + range); i++) {
      if (!documentStore.getThumbnail(i) && !documentStore.isThumbnailLoading(i)) {
        emit('load-thumbnail', i)
      }
    }
    return
  }
  
  // 加载可见区域的缩略图
  for (const pageNum of visiblePages) {
    if (!documentStore.getThumbnail(pageNum) && !documentStore.isThumbnailLoading(pageNum)) {
      emit('load-thumbnail', pageNum)
    }
  }
}

// 滚动事件处理（防抖）
let scrollTimeout: ReturnType<typeof setTimeout> | null = null
const handleScroll = () => {
  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
  }
  scrollTimeout = setTimeout(() => {
    loadVisibleThumbnails()
  }, 100)
}

// 设置滚动监听
const setupScrollListener = () => {
  nextTick(() => {
    const scrollContainer = thumbnailScrollRef.value?.scrollbarInstRef?.containerRef
    if (scrollContainer) {
      scrollContainer.addEventListener('scroll', handleScroll, { passive: true })
    }
  })
}

// 清理滚动监听
const cleanupScrollListener = () => {
  const scrollContainer = thumbnailScrollRef.value?.scrollbarInstRef?.containerRef
  if (scrollContainer) {
    scrollContainer.removeEventListener('scroll', handleScroll)
  }
  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
  }
}

// 监听页面变化，加载附近缩略图并滚动到当前页
watch(() => readerStore.currentPage, (newPage) => {
  loadVisibleThumbnails()
  
  // 滚动到当前页的缩略图
  nextTick(() => {
    const scrollContainer = thumbnailScrollRef.value?.scrollbarInstRef?.containerRef
    if (scrollContainer && readerStore.sidebarTab === 'thumbnails') {
      const targetTop = (newPage - 1) * THUMBNAIL_ITEM_HEIGHT
      const containerHeight = scrollContainer.clientHeight
      const currentScroll = scrollContainer.scrollTop
      
      // 如果目标不在可见区域内，滚动到目标位置
      if (targetTop < currentScroll || targetTop > currentScroll + containerHeight - THUMBNAIL_ITEM_HEIGHT) {
        scrollContainer.scrollTo({
          top: Math.max(0, targetTop - containerHeight / 2 + THUMBNAIL_ITEM_HEIGHT / 2),
          behavior: 'smooth'
        })
      }
    }
  })
})

// 监听文档加载
watch(() => documentStore.totalPages, (total) => {
  if (total > 0) {
    nextTick(() => {
      setupScrollListener()
      loadVisibleThumbnails()
    })
  }
})

// 监听 Tab 切换
watch(() => readerStore.sidebarTab, (tab) => {
  if (tab === 'thumbnails') {
    nextTick(() => {
      setupScrollListener()
      loadVisibleThumbnails()
    })
  }
})

onMounted(() => {
  if (documentStore.totalPages > 0) {
    setupScrollListener()
    loadVisibleThumbnails()
  }
})

onUnmounted(() => {
  cleanupScrollListener()
})

// ============================================================================
// 目录 - 树形结构
// ============================================================================

// 展开状态
const expandedKeys = ref<Set<string>>(new Set())

// 切换展开/折叠
const toggleExpand = (key: string) => {
  const newSet = new Set(expandedKeys.value)
  if (newSet.has(key)) {
    newSet.delete(key)
  } else {
    newSet.add(key)
  }
  expandedKeys.value = newSet
}

// 导航到目录项
const navigateToOutline = (pageIndex: number | null) => {
  if (pageIndex !== null && pageIndex >= 0) {
    readerStore.setPage(pageIndex + 1, documentStore.totalPages)
  }
}

// ============================================================================
// 搜索
// ============================================================================

const goToSearchResult = (result: { pageNum: number; text: string; context: string }, index: number) => {
  ocrStore.currentSearchIndex = index
  readerStore.setPage(result.pageNum, documentStore.totalPages)
}
</script>

<template>
  <div class="sidebar-container">
    <NTabs 
      v-model:value="readerStore.sidebarTab" 
      type="line" 
      size="small"
      justify-content="space-around"
    >
      <!-- 页面缩略图 -->
      <NTabPane name="thumbnails">
        <template #tab>
          <NSpace align="center" :size="4">
            <NIcon :component="ThumbnailIcon" size="16" />
            <span>页面</span>
          </NSpace>
        </template>
        
        <NScrollbar ref="thumbnailScrollRef" class="sidebar-content" style="max-height: 100%">
          <div ref="thumbnailGridRef" class="thumbnail-grid">
            <div 
              v-for="page in thumbnails" 
              :key="page.num"
              class="thumbnail-item"
              :class="{ active: page.num === readerStore.currentPage }"
              @click="goToPage(page.num)"
            >
              <div class="thumbnail-preview">
                <img 
                  v-if="page.thumbnail" 
                  :src="page.thumbnail" 
                  :alt="`Page ${page.num}`"
                  class="thumbnail-image"
                />
                <NSpin v-else-if="page.loading" size="small" />
                <span v-else class="page-number">{{ page.num }}</span>
              </div>
              <div class="thumbnail-info">
                <NText depth="3" style="font-size: 12px">第 {{ page.num }} 页</NText>
                <NText v-if="page.hasOcr" type="success" style="font-size: 10px">已识别</NText>
              </div>
            </div>
          </div>
        </NScrollbar>
      </NTabPane>
      
      <!-- 目录 - 树形结构 -->
      <NTabPane name="outline">
        <template #tab>
          <NSpace align="center" :size="4">
            <NIcon :component="OutlineIcon" size="16" />
            <span>目录</span>
          </NSpace>
        </template>
        
        <NScrollbar class="sidebar-content" style="max-height: 100%">
          <div v-if="documentStore.outlineLoading" class="loading-state">
            <NSpin size="small" />
            <NText depth="3">加载目录...</NText>
          </div>
          
          <div v-else-if="documentStore.hasOutline" class="outline-tree">
            <OutlineItem
              v-for="(item, idx) in documentStore.outline"
              :key="idx"
              :item="item"
              :level="0"
              :current-page="readerStore.currentPage"
              :expanded-keys="expandedKeys"
              :item-key="String(idx)"
              @toggle="toggleExpand"
              @navigate="navigateToOutline"
            />
          </div>
          
          <NEmpty v-else description="此文档无目录" style="margin-top: 40px" />
        </NScrollbar>
      </NTabPane>
      
      <!-- 搜索 -->
      <NTabPane name="search">
        <template #tab>
          <NSpace align="center" :size="4">
            <NIcon :component="SearchIcon" size="16" />
            <span>搜索</span>
            <span v-if="ocrStore.searchMatchCount > 0" class="search-badge">
              {{ ocrStore.searchMatchCount }}
            </span>
          </NSpace>
        </template>
        
        <NScrollbar class="sidebar-content" style="max-height: 100%">
          <div v-if="ocrStore.searchResults.length > 0" class="search-results">
            <NList hoverable clickable>
              <NListItem 
                v-for="(result, index) in ocrStore.searchResults" 
                :key="index"
                :class="{ active: index === ocrStore.currentSearchIndex }"
                @click="goToSearchResult(result, index)"
              >
                <div class="search-result-item">
                  <NText type="info" style="font-size: 11px">第 {{ result.pageNum }} 页</NText>
                  <NText depth="2" style="font-size: 13px">{{ result.context }}</NText>
                </div>
              </NListItem>
            </NList>
          </div>
          <NEmpty 
            v-else-if="ocrStore.searchQuery" 
            description="未找到匹配结果" 
            style="margin-top: 40px" 
          />
          <NEmpty 
            v-else 
            description="输入关键词搜索 OCR 文本" 
            style="margin-top: 40px" 
          />
        </NScrollbar>
      </NTabPane>
    </NTabs>
  </div>
</template>

<style scoped>
.sidebar-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden; /* 隔离内部滚动 */
}

.sidebar-container :deep(.n-tabs) {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.sidebar-container :deep(.n-tabs-pane-wrapper) {
  flex: 1;
  overflow: hidden;
  min-height: 0; /* 允许 flex 子元素收缩 */
}

.sidebar-container :deep(.n-tab-pane) {
  height: 100%;
  padding: 0;
}

/* NScrollbar 作为 sidebar-content 需要占满整个 tab pane */
.sidebar-content {
  height: 100%;
}

/* 内容区域添加 padding */
.sidebar-content :deep(.n-scrollbar-content) {
  padding: 12px;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 40px 0;
}

/* ============================================================================
   缩略图样式
   ============================================================================ */

.thumbnail-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.thumbnail-item {
  display: flex;
  gap: 12px;
  padding: 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
}

.thumbnail-item:hover {
  background: rgba(255, 255, 255, 0.06);
}

.thumbnail-item.active {
  background: rgba(99, 226, 183, 0.12);
  border-color: rgba(99, 226, 183, 0.4);
}

.thumbnail-preview {
  width: 60px;
  height: 80px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
}

.thumbnail-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 3px;
}

.page-number {
  font-size: 18px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.25);
}

.thumbnail-info {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  min-width: 0;
}

/* ============================================================================
   目录树形样式
   ============================================================================ */

.outline-tree {
  display: flex;
  flex-direction: column;
}

/* ============================================================================
   搜索样式
   ============================================================================ */

.search-badge {
  background: #63e2b7;
  color: #18181c;
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 10px;
  font-weight: 600;
}

.search-results {
  display: flex;
  flex-direction: column;
}

.search-results :deep(.n-list-item.active) {
  background: rgba(99, 226, 183, 0.15);
}

.search-result-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
</style>
