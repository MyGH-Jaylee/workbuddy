// 后台整体布局（UIUX §6.1）：侧边栏 + 顶栏 + 内容区；Sider 在 md 以下折叠（响应式）。
import { Layout } from 'antd'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppShell() {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider
        breakpoint="md"
        collapsible
        width={220}
        theme="light"
        style={{ borderRight: '1px solid #f0f0f0' }}
      >
        <Sidebar />
      </Layout.Sider>
      <Layout>
        <Layout.Header style={{ padding: 0, background: '#fff', lineHeight: 'normal', height: 'auto' }}>
          <Topbar />
        </Layout.Header>
        <Layout.Content style={{ padding: 24, background: '#f5f7fa' }}>
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  )
}
