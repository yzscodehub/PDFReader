/**
 * 应用入口
 */
import { createApp } from 'vue'
import { pinia } from './stores'
import App from './App.vue'
import './style.css'

// 导入类型声明
import './types/electron.d.ts'

const app = createApp(App)

// 使用 Pinia
app.use(pinia)

// 挂载应用
app.mount('#app')
