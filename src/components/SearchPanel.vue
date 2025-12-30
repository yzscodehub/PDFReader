<script setup lang="ts">
import { ref, watch } from 'vue'
import { NDrawer, NInput, NList, NListItem, NText, NSpace, NButton, NIcon, NEmpty, NDivider } from 'naive-ui'
import { useOcrStore } from '@/stores'
import { SearchIcon, ArrowLeftIcon, ArrowRightIcon, CloseIcon } from '@/components/icons'

// ============================================================================
// Props & Emits
// ============================================================================

const props = defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
  (e: 'goto-result', pageNum: number): void
}>()

// ============================================================================
// Stores
// ============================================================================

const ocrStore = useOcrStore()

// ============================================================================
// State
// ============================================================================

const searchQuery = ref('')
const searchInputRef = ref<HTMLInputElement | null>(null)

// ============================================================================
// Methods
// ============================================================================

const handleSearch = (query: string) => {
  ocrStore.search(query)
}

const handleClose = () => {
  emit('update:show', false)
  searchQuery.value = ''
  ocrStore.searchResults = []
}

const handleGotoResult = (pageNum: number, index: number) => {
  ocrStore.currentSearchIndex = index
  emit('goto-result', pageNum)
}

const handlePrev = () => {
  ocrStore.prevSearchResult()
  if (ocrStore.searchResults.length > 0) {
    const result = ocrStore.searchResults[ocrStore.currentSearchIndex]
    emit('goto-result', result.pageNum)
  }
}

const handleNext = () => {
  ocrStore.nextSearchResult()
  if (ocrStore.searchResults.length > 0) {
    const result = ocrStore.searchResults[ocrStore.currentSearchIndex]
    emit('goto-result', result.pageNum)
  }
}

// ============================================================================
// Watch
// ============================================================================

watch(() => props.show, (show) => {
  if (show) {
    setTimeout(() => searchInputRef.value?.focus(), 100)
  }
})
</script>

<template>
  <NDrawer
    :show="show"
    :width="360"
    placement="right"
    @update:show="handleClose"
  >
    <div class="search-panel">
      <div class="search-header">
        <NText style="font-size: 16px; font-weight: 600">搜索</NText>
        <NButton quaternary circle @click="handleClose">
          <template #icon><NIcon :component="CloseIcon" /></template>
        </NButton>
      </div>
      
      <div class="search-input-wrapper">
        <NInput
          ref="searchInputRef"
          v-model:value="searchQuery"
          placeholder="在 OCR 文本中搜索..."
          clearable
          @update:value="handleSearch"
          @keydown.escape="handleClose"
        >
          <template #prefix>
            <NIcon :component="SearchIcon" />
          </template>
        </NInput>
        
        <NSpace v-if="ocrStore.searchMatchCount > 0" align="center" :size="8" style="margin-top: 12px">
          <NText depth="3" style="font-size: 13px">
            {{ ocrStore.currentSearchIndex + 1 }} / {{ ocrStore.searchMatchCount }} 个结果
          </NText>
          
          <NSpace :size="4">
            <NButton size="small" quaternary circle @click="handlePrev">
              <template #icon><NIcon :component="ArrowLeftIcon" /></template>
            </NButton>
            <NButton size="small" quaternary circle @click="handleNext">
              <template #icon><NIcon :component="ArrowRightIcon" /></template>
            </NButton>
          </NSpace>
        </NSpace>
      </div>
      
      <NDivider style="margin: 16px 0" />
      
      <div class="search-results">
        <div v-if="ocrStore.searchResults.length > 0">
          <NList hoverable clickable>
            <NListItem
              v-for="(result, index) in ocrStore.searchResults"
              :key="index"
              :class="{ active: index === ocrStore.currentSearchIndex }"
              @click="handleGotoResult(result.pageNum, index)"
            >
              <div class="search-result-item">
                <NText type="info" style="font-size: 11px; margin-bottom: 4px">
                  第 {{ result.pageNum }} 页
                </NText>
                <NText depth="2" style="font-size: 13px" v-html="result.context"></NText>
              </div>
            </NListItem>
          </NList>
        </div>
        
        <NEmpty
          v-else-if="searchQuery"
          description="未找到匹配结果"
          style="margin-top: 40px"
        />
        
        <NEmpty
          v-else
          description="输入关键词搜索 OCR 文本"
          style="margin-top: 40px"
        />
      </div>
    </div>
  </NDrawer>
</template>

<style scoped>
.search-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 20px;
}

.search-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.search-input-wrapper {
  flex-shrink: 0;
}

.search-results {
  flex: 1;
  overflow-y: auto;
}

.search-results :deep(.n-list-item.active) {
  background: rgba(99, 226, 183, 0.15);
}

.search-result-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.search-result-item :deep(em) {
  background: rgba(99, 226, 183, 0.3);
  font-style: normal;
  font-weight: 600;
  padding: 1px 2px;
  border-radius: 2px;
}
</style>

