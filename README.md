# 📄 AI PDF Reader

一款专业的智能 PDF 阅读器，集成强大的 OCR 文字识别功能，让扫描版 PDF 变得可搜索、可复制、可交互。

## 🌟 项目亮点

- 🎁 **开箱即用** - 自带便携式 Python，无需安装额外依赖
- 🚀 **GPU 加速** - 支持 CUDA 加速，OCR 识别速度提升 5-10 倍
- 💡 **智能优化** - 懒加载、缓存机制，流畅处理大型 PDF
- 🎨 **现代化 UI** - 基于 Vue 3 + Naive UI，界面美观流畅
- 🔧 **易于开发** - TypeScript + Vite，完整的类型支持和热更新

## ✨ 核心特性

### 📖 多种阅读模式
- **单页模式** - 专注阅读单个页面，滚轮翻页
- **双页模式** - 并排显示两页，模拟真实书籍阅读体验
- **连续滚动** - 流畅浏览整个文档，懒加载优化性能

### 🔍 智能 OCR 识别
- **高精度识别** - 基于 PaddleOCR，支持中英文混合识别
- **GPU 加速** - 支持 CUDA 加速，识别速度提升数倍
- **文字叠加层** - OCR 文字精准覆盖在页面上，可直接选择复制
- **调试模式** - 可视化显示识别边界框，便于调试

### 🎯 交互功能
- **滚轮翻页** - 单页/双页模式下，自然的滚轮翻页体验
- **Ctrl + 滚轮缩放** - 精确控制缩放级别
- **框选缩放** - Ctrl + 鼠标拖拽选择区域快速缩放
- **拖拽上传** - 直接拖拽 PDF 文件到窗口打开
- **可调整布局** - 侧边栏宽度可自由拖拽调整

### 🔎 强大搜索
- **全文搜索** - 实时搜索 OCR 识别的所有文本
- **结果高亮** - 搜索结果在文档中高亮显示
- **快速导航** - 点击搜索结果直接跳转到对应页面

### 📑 智能侧边栏
- **页面缩略图** - 懒加载缩略图，点击快速跳转
- **文档目录** - 树形结构显示 PDF 大纲，支持展开/折叠
- **搜索面板** - 独立抽屉式搜索界面，不遮挡内容

### 🎨 现代化 UI
- **深色主题** - 护眼的深色配色方案
- **完整菜单栏** - 文件、编辑、视图、工具、帮助
- **工具栏** - 页面导航、缩放控制、视图切换、旋转等
- **流畅动画** - 精心设计的过渡效果

### ⌨️ 丰富快捷键
- 完整的键盘快捷键支持，提升操作效率

## 🛠️ 技术栈

| 组件 | 技术 |
|------|------|
| 前端框架 | Vue 3 + TypeScript |
| UI 组件库 | Naive UI |
| 状态管理 | Pinia |
| 桌面框架 | Electron |
| 构建工具 | Vite + vite-plugin-electron |
| PDF 渲染 | PDF.js |
| OCR 引擎 | PaddleOCR (Python) |
| Python 环境 | 便携式 Python 3.12（Windows）|

### 为什么使用便携式 Python？

✅ **开箱即用** - 无需安装系统 Python，降低环境配置难度  
✅ **版本统一** - 所有开发者使用相同版本，避免兼容性问题  
✅ **独立隔离** - 不影响系统 Python 环境  
✅ **便于打包** - 更容易构建独立的可执行程序

## 📦 安装

### 前端依赖

```bash
npm install
```

### Python OCR 服务

#### 下载便携式 Python（Windows 用户）

> 注：为了减小仓库体积，便携式 Python 未包含在仓库中，请手动下载。

1. 下载 [Python 3.12 Embedded](https://www.python.org/ftp/python/3.12.0/python-3.12.0-embed-amd64.zip)
2. 解压到 `sidecar/python312/` 目录
3. 下载 [get-pip.py](https://bootstrap.pypa.io/get-pip.py)
4. 运行 `python312\python.exe get-pip.py` 安装 pip

或者，如果您已经有系统 Python 3.12，可以直接使用。

#### 创建虚拟环境并安装依赖

**Windows（使用便携式 Python）:**
```bash
cd sidecar
# 使用便携式 Python 创建虚拟环境
python312\python.exe -m venv venv
# 激活虚拟环境
venv\Scripts\activate
# 安装依赖（CPU 版本）
pip install -r requirements.txt
```

**macOS/Linux:**
> 注：便携式 Python 仅适用于 Windows。macOS/Linux 用户需要安装系统 Python 3.12。
```bash
cd sidecar
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

#### GPU 加速（可选，推荐）

如果您的电脑有 NVIDIA 显卡，强烈推荐使用 GPU 版本，识别速度可提升 **5-10 倍**：

```bash
# 在虚拟环境中，先卸载 CPU 版本
pip uninstall paddlepaddle
# 安装 GPU 版本（根据您的 CUDA 版本选择）
pip install paddlepaddle-gpu
```

**GPU 要求：**
- NVIDIA 显卡（支持 CUDA 11.2+ 或 CUDA 12.0+）
- 已安装 CUDA Toolkit 和 cuDNN
- 推荐显存 ≥ 4GB

**CUDA 版本检查：**
```bash
nvcc --version  # 查看 CUDA 版本
nvidia-smi      # 查看显卡信息
```

## 🚀 启动开发环境

### 1. 启动 OCR 服务（终端 1）

```bash
cd sidecar
venv\Scripts\activate  # Windows
# source venv/bin/activate  # macOS/Linux
python main.py
```

OCR 服务将在 `ws://localhost:9000/ws` 启动。

**首次启动：** PaddleOCR 会自动下载模型文件（约 10MB），请耐心等待。

**GPU 检测：** 启动时会自动检测 GPU，如果检测到 CUDA，将使用 GPU 加速。

### 2. 启动 Electron 应用（终端 2）

```bash
npm run dev
```

应用启动后会自动连接 OCR 服务。

## 💡 使用技巧

### 阅读模式选择
- **单页模式** - 适合精读文档，专注于单个页面
- **双页模式** - 适合阅读书籍，左右对照
- **连续滚动** - 适合快速浏览长文档

### OCR 优化
- 首次打开 PDF 时，会自动对当前页进行 OCR 识别
- 滚动浏览时，只对可见页面进行 OCR（懒加载）
- 已识别的页面会缓存，不会重复处理
- 如需查看识别效果，可开启 OCR 调试模式

### 性能优化
- **单页/双页模式** - 只渲染当前可见页面，内存占用低
- **滚动模式** - 懒加载渲染，只渲染当前页前后各 2 页
- **缩略图** - 滚动式懒加载，按需生成

### 快速导航
1. 使用左侧缩略图快速跳转到任意页面
2. 使用文档目录（如果有）快速定位章节
3. 使用搜索功能精确定位内容

## ⌨️ 快捷键

### 文件操作
| 快捷键 | 功能 |
|--------|------|
| `Ctrl + O` | 打开 PDF 文件 |
| `Ctrl + P` | 打印 |
| `Ctrl + W` | 关闭文件 |

### 页面导航
| 快捷键 | 功能 |
|--------|------|
| `←` / `→` | 上一页 / 下一页 |
| `Home` / `End` | 第一页 / 最后一页 |
| `滚轮` | 单页/双页模式下翻页 |

### 视图控制
| 快捷键 | 功能 |
|--------|------|
| `Ctrl + =` / `Ctrl + +` | 放大 |
| `Ctrl + -` | 缩小 |
| `Ctrl + 0` | 适应宽度 |
| `Ctrl + 滚轮` | 精确缩放 |
| `Ctrl + 鼠标拖拽` | 框选区域缩放 |
| `Ctrl + B` | 切换侧边栏 |
| `F11` | 全屏 |

### 搜索功能
| 快捷键 | 功能 |
|--------|------|
| `Ctrl + F` | 打开搜索面板 |
| `Esc` | 关闭搜索/对话框 |

## 📁 项目结构

```
PDFReader/
├── electron/              # Electron 主进程
│   ├── main.ts           # 主进程入口
│   └── preload.ts        # 预加载脚本 (安全桥接)
├── src/                   # Vue 渲染进程
│   ├── components/       # Vue 组件
│   ├── composables/      # 组合式函数
│   ├── stores/           # Pinia 状态管理
│   ├── services/         # 服务层
│   ├── types/            # TypeScript 类型
│   └── core/             # 核心功能 (PDF)
├── sidecar/              # Python OCR 服务
│   ├── main.py           # FastAPI 入口
│   └── requirements.txt  # Python 依赖
└── public/               # 静态资源
```

## 🔨 构建发布

```bash
npm run build:electron
```

构建产物将输出到 `release/` 目录。

## 🎯 功能对比

| 功能 | 传统 PDF 阅读器 | AI PDF Reader |
|------|---------------|---------------|
| PDF 渲染 | ✅ | ✅ |
| 缩放、旋转 | ✅ | ✅ |
| 文字复制 | ✅ 仅矢量 PDF | ✅ 包含扫描版 |
| 文字搜索 | ✅ 仅矢量 PDF | ✅ 包含扫描版 |
| OCR 识别 | ❌ | ✅ 高精度 |
| GPU 加速 | ❌ | ✅ CUDA 支持 |
| 三种阅读模式 | ⚠️ 部分支持 | ✅ 单页/双页/滚动 |
| 框选缩放 | ❌ | ✅ |
| 懒加载优化 | ❌ | ✅ |
| 侧边栏调整 | ❌ | ✅ 可拖拽 |

## ❓ 常见问题

### Q: 为什么项目自带 Python？需要安装系统 Python 吗？
**A:** 
- 项目自带**便携式 Python 3.12**（Windows），无需安装系统 Python
- 这确保所有开发者使用相同版本的 Python，避免环境问题
- macOS/Linux 用户需要自行安装 Python 3.12

### Q: OCR 识别速度慢怎么办？
**A:** 
1. 检查是否使用了 GPU 版本的 PaddlePaddle（识别速度可提升 5-10 倍）
2. 首次识别需要下载和加载模型（约 10MB），后续会更快
3. 确保使用便携式 Python 创建的虚拟环境，而不是系统 Python

### Q: 如何切换到 GPU 版本？
**A:**
```bash
# 在虚拟环境中
pip uninstall paddlepaddle
pip install paddlepaddle-gpu
```
重启 OCR 服务后，会自动检测并使用 GPU。

### Q: 为什么有的文字识别不准确？
**A:**
1. 确保 PDF 图片清晰度足够（推荐 ≥ 300 DPI）
2. 避免图片倾斜、模糊、光线不足
3. 复杂排版（如多栏、表格）可能影响识别效果
4. 可以尝试调整缩放级别后重新识别

### Q: 如何只对特定页面进行 OCR？
**A:** 
- **单页/双页模式** - 只对当前显示的页面进行 OCR
- **滚动模式** - 只对可见页面及前后 2 页进行 OCR（懒加载）
- 已识别的页面会缓存，切换回来不会重复识别

### Q: 支持哪些语言的 OCR？
**A:** 
- 目前支持**中文和英文**混合识别
- PaddleOCR 支持 80+ 种语言，可以通过配置添加更多语言模型

### Q: 虚拟环境创建失败怎么办？
**A:**
1. 确认使用项目自带的 Python：`sidecar\python312\python.exe`
2. 删除 `sidecar\venv` 文件夹后重新创建
3. 检查磁盘空间是否充足（需要约 2GB）

## 🚧 待开发功能

- [ ] PDF 注释和高亮
- [ ] 书签管理
- [ ] 多标签页支持
- [ ] OCR 结果导出（TXT/Word）
- [ ] 自定义快捷键
- [ ] 阅读进度保存
- [ ] 更多语言支持

## 📄 许可证

MIT

## 🙏 致谢

- [PDF.js](https://mozilla.github.io/pdf.js/) - PDF 渲染引擎
- [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) - OCR 识别引擎
- [Electron](https://www.electronjs.org/) - 跨平台桌面框架
- [Vue 3](https://vuejs.org/) - 渐进式前端框架
- [Naive UI](https://www.naiveui.com/) - Vue 3 UI 组件库
