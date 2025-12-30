<script setup lang="ts">
import { computed } from 'vue'
import { NIcon } from 'naive-ui'
import type { OutlineItem } from '@/core/pdf/pdfWrapper'
import { ChevronDownIcon, ChevronRightIcon } from '@/components/icons'

const props = defineProps<{
  item: OutlineItem
  level: number
  currentPage: number
  expandedKeys: Set<string>
  itemKey: string
}>()

const emit = defineEmits<{
  (e: 'toggle', key: string): void
  (e: 'navigate', pageIndex: number | null): void
}>()

const hasChildren = computed(() => props.item.items && props.item.items.length > 0)
const isExpanded = computed(() => props.expandedKeys.has(props.itemKey))
const isActive = computed(() => 
  props.item.pageIndex !== null && props.item.pageIndex + 1 === props.currentPage
)

const paddingLeft = computed(() => `${12 + props.level * 16}px`)

const toggleExpand = () => {
  emit('toggle', props.itemKey)
}

const navigate = () => {
  emit('navigate', props.item.pageIndex)
}

const handleChildToggle = (key: string) => {
  emit('toggle', key)
}

const handleChildNavigate = (pageIndex: number | null) => {
  emit('navigate', pageIndex)
}
</script>

<template>
  <div class="outline-item-wrapper">
    <div 
      class="outline-item"
      :class="{ active: isActive }"
      :style="{ paddingLeft }"
      @click="navigate"
    >
      <button 
        v-if="hasChildren" 
        class="expand-btn"
        @click.stop="toggleExpand"
      >
        <NIcon :component="isExpanded ? ChevronDownIcon : ChevronRightIcon" size="14" />
      </button>
      <span v-else class="expand-placeholder"></span>
      
      <span class="outline-title">{{ item.title }}</span>
      
      <span v-if="item.pageIndex !== null" class="outline-page">
        {{ item.pageIndex + 1 }}
      </span>
    </div>
    
    <!-- 递归渲染子项 -->
    <template v-if="hasChildren && isExpanded">
      <OutlineItem
        v-for="(child, idx) in item.items"
        :key="`${itemKey}-${idx}`"
        :item="child"
        :level="level + 1"
        :current-page="currentPage"
        :expanded-keys="expandedKeys"
        :item-key="`${itemKey}-${idx}`"
        @toggle="handleChildToggle"
        @navigate="handleChildNavigate"
      />
    </template>
  </div>
</template>

<style scoped>
.outline-item-wrapper {
  display: flex;
  flex-direction: column;
}

.outline-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 8px;
  padding-right: 8px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.15s;
  min-height: 32px;
}

.outline-item:hover {
  background: rgba(255, 255, 255, 0.06);
}

.outline-item.active {
  background: rgba(99, 226, 183, 0.18);
}

.expand-btn {
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.5);
  padding: 0;
  flex-shrink: 0;
  border-radius: 3px;
  transition: all 0.15s;
}

.expand-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
}

.expand-placeholder {
  width: 18px;
  flex-shrink: 0;
}

.outline-title {
  flex: 1;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.outline-page {
  flex-shrink: 0;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  padding: 2px 6px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 3px;
  margin-left: 8px;
}
</style>

