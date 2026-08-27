import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import App from './App'
import '@hublit/ui/tokens.css'

// 后台 Ant Design 主题对齐 UIUX §4.1 / §12.2：主色 #2563eb、圆角 8、品牌字体。
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#2563eb',
          borderRadius: 8,
          fontFamily:
            "'Inter','Sora','PingFang SC','Microsoft YaHei',system-ui,sans-serif",
          colorSuccess: '#16a34a',
          colorWarning: '#d97706',
          colorError: '#dc2626',
        },
      }}
    >
      <App />
    </ConfigProvider>
  </React.StrictMode>,
)
