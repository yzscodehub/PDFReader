<script setup lang="ts">
import { ref, computed } from 'vue'
import { NDropdown, NIcon } from 'naive-ui'
import type { DropdownOption } from 'naive-ui'
import {
  FileIcon, UploadIcon, RefreshIcon, CloseIcon,
  CopyIcon, SearchIcon,
  MenuIcon, ZoomInIcon, ZoomOutIcon, FitWidthIcon, FitPageIcon, FullscreenIcon,
  RotateLeftIcon, RotateRightIcon, DebugIcon,
  PrintIcon, InfoIcon, SettingsIcon, HomeIcon
} from '@/components/icons'
import { useDocumentStore } from '@/stores'

// ============================================================================
// Emits
// ============================================================================

const emit = defineEmits<{
  (e: 'open-file'): void
  (e: 'close-file'): void
  (e: 'refresh'): void
  (e: 'print'): void
  (e: 'quit'): void
  (e: 'copy-text'): void
  (e: 'search'): void
  (e: 'toggle-sidebar'): void
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'fit-width'): void
  (e: 'fit-page'): void
  (e: 'fullscreen'): void
  (e: 'rotate-left'): void
  (e: 'rotate-right'): void
  (e: 'toggle-debug'): void
  (e: 'show-info'): void
  (e: 'show-settings'): void
  (e: 'go-home'): void
}>()

// ============================================================================
// Stores
// ============================================================================

const documentStore = useDocumentStore()

// ============================================================================
// State
// ============================================================================

const hasDocument = computed(() => documentStore.hasDocument)

// ============================================================================
// 菜单选项
// ============================================================================

const fileMenu = computed<DropdownOption[]>(() => [
  {
    label: '打开文件',
    key: 'open',
    icon: () => h(NIcon, { component: UploadIcon }),
    props: {
      onClick: () => emit('open-file')
    }
  },
  {
    label: '关闭文件',
    key: 'close',
    icon: () => h(NIcon, { component: CloseIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('close-file')
    }
  },
  {
    type: 'divider',
    key: 'd1'
  },
  {
    label: '刷新',
    key: 'refresh',
    icon: () => h(NIcon, { component: RefreshIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('refresh')
    }
  },
  {
    label: '打印',
    key: 'print',
    icon: () => h(NIcon, { component: PrintIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('print')
    }
  },
  {
    type: 'divider',
    key: 'd2'
  },
  {
    label: '退出',
    key: 'quit',
    props: {
      onClick: () => emit('quit')
    }
  }
])

const editMenu = computed<DropdownOption[]>(() => [
  {
    label: '复制文本',
    key: 'copy',
    icon: () => h(NIcon, { component: CopyIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('copy-text')
    }
  },
  {
    type: 'divider',
    key: 'd1'
  },
  {
    label: '查找',
    key: 'search',
    icon: () => h(NIcon, { component: SearchIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('search')
    }
  }
])

const viewMenu = computed<DropdownOption[]>(() => [
  {
    label: '侧边栏',
    key: 'sidebar',
    icon: () => h(NIcon, { component: MenuIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('toggle-sidebar')
    }
  },
  {
    type: 'divider',
    key: 'd1'
  },
  {
    label: '放大',
    key: 'zoom-in',
    icon: () => h(NIcon, { component: ZoomInIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('zoom-in')
    }
  },
  {
    label: '缩小',
    key: 'zoom-out',
    icon: () => h(NIcon, { component: ZoomOutIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('zoom-out')
    }
  },
  {
    type: 'divider',
    key: 'd2'
  },
  {
    label: '适应宽度',
    key: 'fit-width',
    icon: () => h(NIcon, { component: FitWidthIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('fit-width')
    }
  },
  {
    label: '适应页面',
    key: 'fit-page',
    icon: () => h(NIcon, { component: FitPageIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('fit-page')
    }
  },
  {
    type: 'divider',
    key: 'd3'
  },
  {
    label: '全屏',
    key: 'fullscreen',
    icon: () => h(NIcon, { component: FullscreenIcon }),
    props: {
      onClick: () => emit('fullscreen')
    }
  }
])

const toolsMenu = computed<DropdownOption[]>(() => [
  {
    label: '向左旋转',
    key: 'rotate-left',
    icon: () => h(NIcon, { component: RotateLeftIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('rotate-left')
    }
  },
  {
    label: '向右旋转',
    key: 'rotate-right',
    icon: () => h(NIcon, { component: RotateRightIcon }),
    disabled: !hasDocument.value,
    props: {
      onClick: () => emit('rotate-right')
    }
  },
  {
    type: 'divider',
    key: 'd1'
  },
  {
    label: 'OCR 调试',
    key: 'debug',
    icon: () => h(NIcon, { component: DebugIcon }),
    props: {
      onClick: () => emit('toggle-debug')
    }
  },
  {
    type: 'divider',
    key: 'd2'
  },
  {
    label: '设置',
    key: 'settings',
    icon: () => h(NIcon, { component: SettingsIcon }),
    props: {
      onClick: () => emit('show-settings')
    }
  }
])

const helpMenu: DropdownOption[] = [
  {
    label: '关于',
    key: 'about',
    icon: () => h(NIcon, { component: InfoIcon }),
    props: {
      onClick: () => emit('show-info')
    }
  },
  {
    label: '主页',
    key: 'home',
    icon: () => h(NIcon, { component: HomeIcon }),
    props: {
      onClick: () => emit('go-home')
    }
  }
]

// 导入 h 函数
import { h } from 'vue'
</script>

<template>
  <div class="menu-bar">
    <NDropdown trigger="hover" :options="fileMenu" placement="bottom-start">
      <div class="menu-item">文件</div>
    </NDropdown>
    
    <NDropdown trigger="hover" :options="editMenu" placement="bottom-start">
      <div class="menu-item">编辑</div>
    </NDropdown>
    
    <NDropdown trigger="hover" :options="viewMenu" placement="bottom-start">
      <div class="menu-item">视图</div>
    </NDropdown>
    
    <NDropdown trigger="hover" :options="toolsMenu" placement="bottom-start">
      <div class="menu-item">工具</div>
    </NDropdown>
    
    <NDropdown trigger="hover" :options="helpMenu" placement="bottom-start">
      <div class="menu-item">帮助</div>
    </NDropdown>
  </div>
</template>

<style scoped>
.menu-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 8px;
  background: rgba(18, 18, 20, 0.95);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  user-select: none;
}

.menu-item {
  padding: 4px 12px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s;
}

.menu-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.95);
}
</style>

