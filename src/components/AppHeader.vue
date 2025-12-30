<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  NLayoutHeader, NButton, NSpace, NTag, NSpin, NTooltip,
  NIcon, NText, NDivider, NInputNumber, NButtonGroup
} from 'naive-ui'
import { useDocumentStore, useReaderStore, useOcrStore } from '@/stores'
import {
  MenuIcon, SearchIcon, RotateLeftIcon, RotateRightIcon,
  DebugIcon, UploadIcon, PrintIcon, FullscreenIcon,
  ArrowLeftIcon, ArrowRightIcon, ZoomInIcon, ZoomOutIcon,
  FitWidthIcon, FitPageIcon, ViewSingleIcon, ViewDoubleIcon, ViewScrollIcon
} from '@/components/icons'

// ============================================================================
// Emits
// ============================================================================

const emit = defineEmits<{
  (e: 'toggle-sidebar'): void
  (e: 'open-file'): void
  (e: 'rotate-left'): void
  (e: 'rotate-right'): void
  (e: 'print'): void
  (e: 'toggle-fullscreen'): void
  (e: 'toggle-search'): void
  (e: 'goto-page', page: number): void
  (e: 'prev-page'): void
  (e: 'next-page'): void
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'fit-width'): void
  (e: 'fit-page'): void
  (e: 'change-view-mode', mode: 'single' | 'double' | 'scroll'): void
}>()

// ============================================================================
// Stores
// ============================================================================

const documentStore = useDocumentStore()
const readerStore = useReaderStore()
const ocrStore = useOcrStore()

// ============================================================================
// State
// ============================================================================

const pageInputValue = ref<number | null>(null)

// ============================================================================
// Computed
// ============================================================================

const statusType = computed(() => {
  if (ocrStore.isProcessing) return 'warning'
  if (ocrStore.wsConnected) return 'success'
  return 'error'
})

const statusText = computed(() => {
  if (ocrStore.isProcessing) return 'OCR 处理中...'
  if (ocrStore.wsConnected) {
    const device = ocrStore.deviceInfo?.device || ''
    return device ? `就绪 (${device.toUpperCase()})` : '就绪'
  }
  return '未连接'
})

const canGoPrev = computed(() => readerStore.currentPage > 1)
const canGoNext = computed(() => readerStore.currentPage < documentStore.totalPages)

// ============================================================================
// Methods
// ============================================================================

const handlePageInput = () => {
  if (pageInputValue.value !== null && 
      pageInputValue.value >= 1 && 
      pageInputValue.value <= documentStore.totalPages) {
    emit('goto-page', pageInputValue.value)
    pageInputValue.value = null
  }
}
</script>

<template>
  <NLayoutHeader bordered class="header">
    <!-- 左侧 -->
    <div class="header-left">
      <NTooltip trigger="hover">
        <template #trigger>
          <NButton quaternary circle @click="emit('toggle-sidebar')">
            <template #icon><NIcon :component="MenuIcon" /></template>
          </NButton>
        </template>
        切换侧边栏 (Ctrl+B)
      </NTooltip>
      
      <div class="logo">📄 AI PDF Reader</div>
      
      <NTag :type="statusType" round size="small">
        <template #icon>
          <NSpin v-if="ocrStore.isProcessing" size="small" />
        </template>
        {{ statusText }}
      </NTag>
    </div>
    
    <!-- 中间：页面控制和缩放 -->
    <div class="header-center" v-if="documentStore.hasDocument">
      <NSpace align="center" :size="16">
        <!-- 页面导航 -->
        <NButtonGroup size="small">
          <NTooltip>
            <template #trigger>
              <NButton @click="emit('prev-page')" :disabled="!canGoPrev">
                <template #icon><NIcon :component="ArrowLeftIcon" size="16" /></template>
              </NButton>
            </template>
            上一页 (←)
          </NTooltip>
          
          <NInputNumber
            v-model:value="pageInputValue"
            :placeholder="String(readerStore.currentPage)"
            :min="1"
            :max="documentStore.totalPages"
            size="small"
            style="width: 70px"
            @keydown.enter="handlePageInput"
          />
          
          <NButton disabled size="small" style="min-width: 60px">
            / {{ documentStore.totalPages }}
          </NButton>
          
          <NTooltip>
            <template #trigger>
              <NButton @click="emit('next-page')" :disabled="!canGoNext">
                <template #icon><NIcon :component="ArrowRightIcon" size="16" /></template>
              </NButton>
            </template>
            下一页 (→)
          </NTooltip>
        </NButtonGroup>
        
        <NDivider vertical />
        
        <!-- 缩放控制 -->
        <NButtonGroup size="small">
          <NTooltip>
            <template #trigger>
              <NButton @click="emit('zoom-out')" :disabled="!readerStore.canZoomOut">
                <template #icon><NIcon :component="ZoomOutIcon" size="16" /></template>
              </NButton>
            </template>
            缩小 (Ctrl+-)
          </NTooltip>
          
          <NButton disabled size="small" style="min-width: 70px">
            {{ readerStore.scalePercent }}%
          </NButton>
          
          <NTooltip>
            <template #trigger>
              <NButton @click="emit('zoom-in')" :disabled="!readerStore.canZoomIn">
                <template #icon><NIcon :component="ZoomInIcon" size="16" /></template>
              </NButton>
            </template>
            放大 (Ctrl++)
          </NTooltip>
        </NButtonGroup>
        
        <NDivider vertical />
        
        <!-- 适应模式 -->
        <NButtonGroup size="small">
          <NTooltip>
            <template #trigger>
              <NButton 
                @click="emit('fit-width')"
                :type="readerStore.fitMode === 'width' ? 'primary' : 'default'"
              >
                <template #icon><NIcon :component="FitWidthIcon" size="16" /></template>
              </NButton>
            </template>
            适应宽度
          </NTooltip>
          
          <NTooltip>
            <template #trigger>
              <NButton 
                @click="emit('fit-page')"
                :type="readerStore.fitMode === 'page' ? 'primary' : 'default'"
              >
                <template #icon><NIcon :component="FitPageIcon" size="16" /></template>
              </NButton>
            </template>
            适应页面
          </NTooltip>
        </NButtonGroup>
        
        <NDivider vertical />
        
        <!-- 视图模式 -->
        <NButtonGroup size="small">
          <NTooltip>
            <template #trigger>
              <NButton 
                @click="emit('change-view-mode', 'single')"
                :type="readerStore.viewMode === 'single' ? 'primary' : 'default'"
              >
                <template #icon><NIcon :component="ViewSingleIcon" size="16" /></template>
              </NButton>
            </template>
            单页模式
          </NTooltip>
          
          <NTooltip>
            <template #trigger>
              <NButton 
                @click="emit('change-view-mode', 'double')"
                :type="readerStore.viewMode === 'double' ? 'primary' : 'default'"
              >
                <template #icon><NIcon :component="ViewDoubleIcon" size="16" /></template>
              </NButton>
            </template>
            双页模式
          </NTooltip>
          
          <NTooltip>
            <template #trigger>
              <NButton 
                @click="emit('change-view-mode', 'scroll')"
                :type="readerStore.viewMode === 'scroll' ? 'primary' : 'default'"
              >
                <template #icon><NIcon :component="ViewScrollIcon" size="16" /></template>
              </NButton>
            </template>
            连续滚动
          </NTooltip>
        </NButtonGroup>
      </NSpace>
    </div>
    
    <!-- 右侧：工具按钮 -->
    <div class="header-right">
      <NSpace align="center" :size="4">
        <!-- 搜索 -->
        <NTooltip trigger="hover">
          <template #trigger>
            <NButton 
              quaternary 
              circle 
              :disabled="!documentStore.hasDocument"
              @click="emit('toggle-search')"
            >
              <template #icon><NIcon :component="SearchIcon" /></template>
            </NButton>
          </template>
          搜索 (Ctrl+F)
        </NTooltip>
        
        <NDivider vertical />
        
        <!-- 旋转 -->
        <NTooltip trigger="hover">
          <template #trigger>
            <NButton 
              quaternary 
              circle 
              :disabled="!documentStore.hasDocument"
              @click="emit('rotate-left')"
            >
              <template #icon><NIcon :component="RotateLeftIcon" /></template>
            </NButton>
          </template>
          向左旋转
        </NTooltip>
        <NTooltip trigger="hover">
          <template #trigger>
            <NButton 
              quaternary 
              circle 
              :disabled="!documentStore.hasDocument"
              @click="emit('rotate-right')"
            >
              <template #icon><NIcon :component="RotateRightIcon" /></template>
            </NButton>
          </template>
          向右旋转
        </NTooltip>
        
        <NDivider vertical />
        
        <!-- 打印 -->
        <NTooltip trigger="hover">
          <template #trigger>
            <NButton 
              quaternary 
              circle 
              :disabled="!documentStore.hasDocument"
              @click="emit('print')"
            >
              <template #icon><NIcon :component="PrintIcon" /></template>
            </NButton>
          </template>
          打印 (Ctrl+P)
        </NTooltip>
        
        <!-- 全屏 -->
        <NTooltip trigger="hover">
          <template #trigger>
            <NButton 
              quaternary 
              circle 
              @click="emit('toggle-fullscreen')"
            >
              <template #icon><NIcon :component="FullscreenIcon" /></template>
            </NButton>
          </template>
          全屏 (F11)
        </NTooltip>
        
        <NDivider vertical />
        
        <!-- 调试 -->
        <NTooltip trigger="hover">
          <template #trigger>
            <NSpace 
              align="center" 
              style="cursor: pointer; padding: 0 8px" 
              @click="ocrStore.toggleDebugBoxes()"
            >
              <NIcon 
                :component="DebugIcon" 
                :color="ocrStore.showDebugBoxes ? '#63e2b7' : undefined" 
              />
              <NText 
                :type="ocrStore.showDebugBoxes ? 'success' : 'default'" 
                depth="3"
                style="font-size: 13px"
              >
                调试
              </NText>
            </NSpace>
          </template>
          显示 OCR 边界框
        </NTooltip>
        
        <NButton type="primary" @click="emit('open-file')">
          <template #icon>
            <NIcon :component="UploadIcon" />
          </template>
          打开 PDF
        </NButton>
      </NSpace>
    </div>
  </NLayoutHeader>
</template>

<style scoped>
.header {
  height: 64px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: rgba(24, 24, 28, 0.95);
  backdrop-filter: blur(10px);
  gap: 16px;
  flex-shrink: 0;
}

.header-left, .header-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  max-width: 800px;
}

.logo {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.5px;
  background: linear-gradient(120deg, #63e2b7, #18a058);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  white-space: nowrap;
}
</style>
