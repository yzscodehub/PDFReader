import * as fs from 'fs'
import { app, BrowserWindow, Menu, MenuItemConstructorOptions, shell, dialog, ipcMain, protocol, net } from 'electron'
import { spawn, ChildProcess } from 'child_process'
import * as path from 'path'
import { pathToFileURL } from 'url'

// ============================================================================
// 配置常量
// ============================================================================

const PY_DIST_FOLDER = 'sidecar-dist'
const PY_SRC_FOLDER = 'sidecar'
const PY_MODULE = 'main.py'
const OCR_SERVICE_PORT = 9000
const OCR_SERVICE_URL = `ws://localhost:${OCR_SERVICE_PORT}/ws`

// 自定义协议名称
const LOCAL_FILE_PROTOCOL = 'local-file'

// 正确检测开发模式
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

// ============================================================================
// 全局变量
// ============================================================================

let pythonProcess: ChildProcess | null = null
let mainWindow: BrowserWindow | null = null

// ============================================================================
// 自定义协议 - 用于加载本地文件
// ============================================================================

const registerLocalFileProtocol = (): void => {
  protocol.handle(LOCAL_FILE_PROTOCOL, (request) => {
    // local-file://E:/path/to/file.pdf -> E:/path/to/file.pdf
    let filePath = request.url.replace(`${LOCAL_FILE_PROTOCOL}://`, '')
    
    // 解码 URL 编码的字符
    filePath = decodeURIComponent(filePath)
    
    // 使用 net.fetch 来加载本地文件
    const fileUrl = pathToFileURL(filePath).href
    return net.fetch(fileUrl)
  })
}

// ============================================================================
// Python Sidecar 管理
// ============================================================================

const getScriptPath = (): string => {
  if (!isDev) {
    // 生产模式：使用打包后的可执行文件
    return path.join(process.resourcesPath, PY_DIST_FOLDER, 'main')
  }
  return path.join(__dirname, '..', PY_SRC_FOLDER, PY_MODULE)
}

const getPythonPath = (): string => {
  if (!isDev) return '' // 生产模式直接执行二进制
  
  // 检查本地虚拟环境
  const venvPath = path.join(__dirname, '..', PY_SRC_FOLDER, 'venv', 'Scripts', 'python.exe')
  if (fs.existsSync(venvPath)) {
    return venvPath
  }
  
  // 回退到全局 Python
  return 'python'
}

const createPythonProcess = (): void => {
  const script = getScriptPath()
  
  if (isDev) {
    const pythonPath = getPythonPath()
    console.log(`[OCR] Starting Python process: ${pythonPath} ${script}`)
    pythonProcess = spawn(pythonPath, [script], {
      cwd: path.join(__dirname, '..', PY_SRC_FOLDER),
    })
  } else {
    console.log(`[OCR] Starting Python executable: ${script}`)
    pythonProcess = spawn(script)
  }

  if (pythonProcess) {
    pythonProcess.on('error', (err) => {
      console.error('[OCR] Failed to start:', err)
    })
    
    pythonProcess.stdout?.on('data', (data) => {
      console.log(`[OCR]: ${data.toString().trim()}`)
    })

    pythonProcess.stderr?.on('data', (data) => {
      console.error(`[OCR Error]: ${data.toString().trim()}`)
    })
    
    pythonProcess.on('close', (code) => {
      console.log(`[OCR] Process exited with code ${code}`)
      pythonProcess = null
    })
  }
}

const killPythonProcess = (): void => {
  if (pythonProcess) {
    console.log('[OCR] Terminating Python process...')
    pythonProcess.kill()
    pythonProcess = null
  }
}

// ============================================================================
// IPC Handlers
// ============================================================================

const setupIpcHandlers = (): void => {
  // 文件打开对话框
  ipcMain.handle('dialog:openFile', async () => {
    if (!mainWindow) return { canceled: true, filePaths: [] }
    
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
    })
    
    if (!result.canceled && result.filePaths.length > 0) {
      mainWindow.webContents.send('file-opened', result.filePaths[0])
    }
    
    return result
  })
  
  // 读取本地文件
  ipcMain.handle('file:read', async (_event, filePath: string) => {
    try {
      const data = await fs.promises.readFile(filePath)
      return { success: true, data: data.buffer }
    } catch (error) {
      console.error('[File] Read error:', error)
      return { success: false, error: String(error) }
    }
  })
  
  // OCR 服务 URL
  ipcMain.handle('ocr:getServiceUrl', () => {
    return OCR_SERVICE_URL
  })
  
  // 应用信息
  ipcMain.handle('app:getInfo', () => {
    return {
      version: app.getVersion(),
      platform: process.platform
    }
  })
  
  // 窗口控制
  ipcMain.on('window:minimize', () => {
    mainWindow?.minimize()
  })
  
  ipcMain.on('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow?.maximize()
    }
  })
  
  ipcMain.on('window:close', () => {
    mainWindow?.close()
  })
}

// ============================================================================
// 应用菜单
// ============================================================================

const createMenu = (): void => {
  const template: MenuItemConstructorOptions[] = [
    {
      label: '文件',
      submenu: [
        {
          label: '打开 PDF...',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            if (!mainWindow) return
            const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
              properties: ['openFile'],
              filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
            })
            if (!canceled && filePaths.length > 0) {
              mainWindow.webContents.send('file-opened', filePaths[0])
            }
          }
        },
        { type: 'separator' },
        { role: 'quit', label: '退出' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '重新加载' },
        { role: 'forceReload', label: '强制重新加载' },
        { role: 'toggleDevTools', label: '开发者工具' },
        { type: 'separator' },
        { role: 'resetZoom', label: '重置缩放' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全屏' }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于',
          click: async () => {
            await shell.openExternal('https://github.com')
          }
        }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

// ============================================================================
// 窗口创建
// ============================================================================

const createWindow = (): void => {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    title: 'AI PDF Reader',
    webPreferences: {
      // 安全配置
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false, // 需要 false 才能使用 preload
      preload: path.join(__dirname, 'preload.js'),
      // 允许加载本地文件（PDF）
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
    // 窗口样式
    backgroundColor: '#18181c',
    show: false, // 等待 ready-to-show
  })

  // 移除默认菜单栏（使用自定义的 Web 菜单栏）
  Menu.setApplicationMenu(null)

  // 优雅显示窗口
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }
  
  // 清理引用
  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// ============================================================================
// 应用生命周期
// ============================================================================

app.whenReady().then(() => {
  // 注册自定义协议
  registerLocalFileProtocol()
  
  setupIpcHandlers()
  // createMenu() // 使用 Web 菜单栏，不需要原生菜单
  createPythonProcess()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('will-quit', () => {
  killPythonProcess()
})

// 安全性：阻止新窗口创建
app.on('web-contents-created', (_, contents) => {
  contents.setWindowOpenHandler(() => {
    return { action: 'deny' }
  })
})
