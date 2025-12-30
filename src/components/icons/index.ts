/**
 * 统一图标管理模块
 * 使用 Vue 3 的 h 函数定义图标组件
 */
import { h, defineComponent, type Component } from 'vue'

// 创建 SVG 图标组件的工厂函数
const createIcon = (pathD: string, viewBox = '0 0 24 24'): Component => {
  return defineComponent({
    name: 'SvgIcon',
    render() {
      return h('svg', {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox,
        fill: 'currentColor',
        width: '1em',
        height: '1em',
      }, [
        h('path', { d: pathD })
      ])
    }
  })
}

// ============================================================================
// 导航图标
// ============================================================================

export const ArrowLeftIcon = createIcon(
  'M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6l6 6l1.41-1.41z'
)

export const ArrowRightIcon = createIcon(
  'M8.59 16.59L13.17 12L8.59 7.41L10 6l6 6l-6 6l-1.41-1.41z'
)

export const ChevronDownIcon = createIcon(
  'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6l-6-6l1.41-1.41z'
)

export const ChevronRightIcon = createIcon(
  'M8.59 16.59L13.17 12L8.59 7.41L10 6l6 6l-6 6l-1.41-1.41z'
)

// ============================================================================
// 操作图标
// ============================================================================

export const UploadIcon = createIcon(
  'M9 16h6v-6h4l-7-7l-7 7h4v6zm-4 2h14v2H5v-2z'
)

export const SearchIcon = createIcon(
  'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5A6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5S14 7.01 14 9.5S11.99 14 9.5 14z'
)

export const MenuIcon = createIcon(
  'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z'
)

// ============================================================================
// 缩放图标
// ============================================================================

export const ZoomInIcon = createIcon(
  'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5A6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5S14 7.01 14 9.5S11.99 14 9.5 14zM12 10h-2v2H9v-2H7V9h2V7h1v2h2v1z'
)

export const ZoomOutIcon = createIcon(
  'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5A6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5S14 7.01 14 9.5S11.99 14 9.5 14zM7 9h5v1H7z'
)

// ============================================================================
// 旋转图标
// ============================================================================

export const RotateLeftIcon = createIcon(
  'M7.11 8.53L5.7 7.11C4.8 8.27 4.24 9.61 4.07 11h2.02c.14-.87.49-1.72 1.02-2.47zM6.09 13H4.07c.17 1.39.72 2.73 1.62 3.89l1.41-1.42c-.52-.75-.87-1.59-1.01-2.47zm1.01 5.32c1.16.9 2.51 1.44 3.9 1.61V17.9c-.87-.15-1.71-.49-2.46-1.03L7.1 18.32zM13 4.07V1L8.45 5.55L13 10V6.09c2.84.48 5 2.94 5 5.91s-2.16 5.43-5 5.91v2.02c3.95-.49 7-3.85 7-7.93s-3.05-7.44-7-7.93z'
)

export const RotateRightIcon = createIcon(
  'M15.55 5.55L11 1v3.07C7.06 4.56 4 7.92 4 12s3.05 7.44 7 7.93v-2.02c-2.84-.48-5-2.94-5-5.91s2.16-5.43 5-5.91V10l4.55-4.45zM19.93 11c-.17-1.39-.72-2.73-1.62-3.89l-1.42 1.42c.54.75.88 1.6 1.02 2.47h2.02zM13 17.9v2.02c1.39-.17 2.74-.71 3.9-1.61l-1.42-1.42c-.75.54-1.58.88-2.48 1.01zM17.91 13c.14-.87.48-1.72 1.02-2.47l1.42 1.42c-.9 1.16-1.45 2.5-1.62 3.89h-2.02c.14-.88.49-1.72 1.02-2.47l.18-.37z'
)

// ============================================================================
// 适应模式图标
// ============================================================================

export const FitWidthIcon = createIcon(
  'M4 15h16v-2H4v2zm0 4h16v-2H4v2zm0-8h16V9H4v2zm0-6v2h16V5H4z'
)

export const FitPageIcon = createIcon(
  'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z'
)

// ============================================================================
// 功能图标
// ============================================================================

export const DebugIcon = createIcon(
  'M19 8h-1V4.5a.5.5 0 0 0-.5-.5H14a.5.5 0 0 0-.5.5V8H11V4.5a.5.5 0 0 0-.5-.5H7a.5.5 0 0 0-.5.5V8H6a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-8a3 3 0 0 0-3-3zM9 14a1 1 0 1 1-2 0a1 1 0 0 1 2 0zm6 0a1 1 0 1 1-2 0a1 1 0 0 1 2 0z'
)

export const ThumbnailIcon = createIcon(
  'M4 5h3V4H4c-.55 0-1 .45-1 1v3h1V5zm0 11h3v-1H4v1zm0 4h3v-1H4v1zm4 0h12v-1H8v1zm0-4h12v-1H8v1zM4 9h3V8H4v1zm0 4h3v-1H4v1zM8 5h12V4H8v1zm0 4h12V8H8v1zm0 4h12v-1H8v1z'
)

export const OutlineIcon = createIcon(
  'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z'
)

// 新增图标
export const PrintIcon = createIcon('M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1s1 .45 1 1s-.45 1-1 1zm-1-9H6v4h12V3z')
export const FullscreenIcon = createIcon('M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z')
export const FullscreenExitIcon = createIcon('M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z')
export const CopyIcon = createIcon('M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z')
export const BookmarkIcon = createIcon('M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3l7 3V5c0-1.1-.9-2-2-2z')
export const BookmarkBorderIcon = createIcon('M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3l7 3V5c0-1.1-.9-2-2-2zm0 15l-5-2.18L7 18V5h10v13z')
export const HomeIcon = createIcon('M10 20v-6h4v6h5v-8h3L12 3L2 12h3v8z')
export const InfoIcon = createIcon('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10s10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z')
export const SettingsIcon = createIcon('M19.14 12.94c.04-.3.06-.61.06-.94c0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94L14.4 2.81a.488.488 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6s3.6 1.62 3.6 3.6s-1.62 3.6-3.6 3.6z')
export const CloseIcon = createIcon('M19 6.41L17.59 5L12 10.59L6.41 5L5 6.41L10.59 12L5 17.59L6.41 19L12 13.41L17.59 19L19 17.59L13.41 12z')
export const MinimizeIcon = createIcon('M6 19h12v2H6v-2z')
export const MaximizeIcon = createIcon('M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z')
export const FileIcon = createIcon('M6 2c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6H6zm7 7V3.5L18.5 9H13z')
export const RefreshIcon = createIcon('M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z')
export const MoreVertIcon = createIcon('M12 8c1.1 0 2-.9 2-2s-.9-2-2-2s-2 .9-2 2s.9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2s2-.9 2-2s-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2s2-.9 2-2s-.9-2-2-2z')

// 视图模式图标
export const ViewSingleIcon = createIcon('M5 5v14h14V5H5zm12 12H7V7h10v10z')
export const ViewDoubleIcon = createIcon('M3 5v14h8V5H3zm6 12H5V7h4v10zM13 5v14h8V5h-8zm6 12h-4V7h4v10z')
export const ViewScrollIcon = createIcon('M3 3v2h18V3H3zm0 4v2h18V7H3zm0 4v2h18v-2H3zm0 4v2h18v-2H3zm0 4v2h18v-2H3z')

// ============================================================================
// 导出所有图标
// ============================================================================

export const Icons = {
  ArrowLeft: ArrowLeftIcon,
  ArrowRight: ArrowRightIcon,
  ChevronDown: ChevronDownIcon,
  ChevronRight: ChevronRightIcon,
  Upload: UploadIcon,
  Search: SearchIcon,
  Menu: MenuIcon,
  ZoomIn: ZoomInIcon,
  ZoomOut: ZoomOutIcon,
  RotateLeft: RotateLeftIcon,
  RotateRight: RotateRightIcon,
  FitWidth: FitWidthIcon,
  FitPage: FitPageIcon,
  Debug: DebugIcon,
  Thumbnail: ThumbnailIcon,
  Outline: OutlineIcon,
  Print: PrintIcon,
  Fullscreen: FullscreenIcon,
  FullscreenExit: FullscreenExitIcon,
  Copy: CopyIcon,
  Bookmark: BookmarkIcon,
  BookmarkBorder: BookmarkBorderIcon,
  Home: HomeIcon,
  Info: InfoIcon,
  Settings: SettingsIcon,
  Close: CloseIcon,
  Minimize: MinimizeIcon,
  Maximize: MaximizeIcon,
  File: FileIcon,
  Refresh: RefreshIcon,
  MoreVert: MoreVertIcon,
  ViewSingle: ViewSingleIcon,
  ViewDouble: ViewDoubleIcon,
  ViewScroll: ViewScrollIcon,
}

export default Icons

