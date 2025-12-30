<script setup lang="ts">
import { computed } from 'vue'
import { useReaderStore, useOcrStore } from '@/stores'

// ============================================================================
// Props
// ============================================================================

defineProps<{
  pageNum: number
}>()

// ============================================================================
// Stores
// ============================================================================

const readerStore = useReaderStore()
const ocrStore = useOcrStore()

// ============================================================================
// Computed
// ============================================================================

const results = computed(() => ocrStore.currentPageResults(readerStore.currentPage))

// ============================================================================
// Methods
// ============================================================================

/**
 * 计算 OCR 文字框样式，考虑缩放差异
 */
const getBoxStyle = (box: number[][]) => {
  if (!box || box.length < 4) {
    return { display: 'none' }
  }
  
  // 获取当前页面的 OCR 数据
  const pageData = ocrStore.getPageData(readerStore.currentPage)
  const ocrScale = pageData?.scale || 1
  const currentScale = readerStore.scale
  
  // 计算缩放比例差异
  const scaleRatio = currentScale / ocrScale
  
  // 直接使用原始坐标，如果缩放变化了需要调整
  const xCoords = box.map(p => (p?.[0] ?? 0) * scaleRatio)
  const yCoords = box.map(p => (p?.[1] ?? 0) * scaleRatio)
  
  const minX = Math.min(...xCoords)
  const minY = Math.min(...yCoords)
  const maxX = Math.max(...xCoords)
  const maxY = Math.max(...yCoords)
  
  const width = maxX - minX
  const height = maxY - minY
  
  return {
    left: `${minX}px`,
    top: `${minY}px`,
    width: `${width}px`,
    height: `${height}px`,
    fontSize: `${Math.max(height * 0.7, 8)}px`,
    lineHeight: `${height}px`
  }
}
</script>

<template>
  <div class="ocr-layer">
    <span 
      v-for="(item, index) in results" 
      :key="index"
      class="ocr-text"
      :class="{ 'debug-visible': ocrStore.showDebugBoxes }"
      :style="getBoxStyle(item.box)"
      :title="item.text"
    >
      {{ item.text }}
    </span>
  </div>
</template>

<style scoped>
.ocr-layer {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 10;
  overflow: hidden;
}

.ocr-text {
  position: absolute;
  color: transparent; 
  background: transparent;
  cursor: text;
  user-select: text; 
  white-space: nowrap;
  pointer-events: auto; 
  line-height: 1;
  transform-origin: top left;
  border-radius: 2px;
  transition: background-color 0.2s, color 0.2s;
}

.ocr-text::selection {
  background: rgba(99, 226, 183, 0.4); 
  color: transparent;
}

.ocr-text.debug-visible {
  border: 1px solid rgba(99, 226, 183, 0.6);
  background: rgba(99, 226, 183, 0.15);
  color: rgba(255, 255, 255, 0.9);
  font-size: 10px !important;
  overflow: hidden;
}

.ocr-text.debug-visible:hover {
  background: rgba(99, 226, 183, 0.25);
  z-index: 20;
}
</style>

