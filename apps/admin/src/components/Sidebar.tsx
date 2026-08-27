// 后台侧边栏（UIUX §6.1）：分组导航 10 入口；editor 角色隐藏「用户与权限」。
import { Menu } from 'antd'
import {
  AppstoreOutlined,
  ContainerOutlined,
  DashboardOutlined,
  FileOutlined,
  FileTextOutlined,
  MailOutlined,
  PictureOutlined,
  ProfileOutlined,
  SolutionOutlined,
  TagOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../auth/AppContext'

interface NavItem {
  key: string
  icon: React.ReactNode
  label: string
}

export function Sidebar() {
  const { t, role } = useApp()
  const navigate = useNavigate()
  const location = useLocation()

  const groups: { label: string; children: NavItem[] }[] = [
    {
      label: t('menu.dashboard'),
      children: [{ key: '/dashboard', icon: <DashboardOutlined />, label: t('menu.dashboard') }],
    },
    {
      label: t('menu.products'),
      children: [
        { key: '/products', icon: <AppstoreOutlined />, label: t('menu.products') },
        { key: '/brands', icon: <TagOutlined />, label: t('menu.brands') },
      ],
    },
    {
      label: t('menu.news'),
      children: [
        { key: '/news', icon: <FileTextOutlined />, label: t('menu.news') },
        { key: '/cases', icon: <ProfileOutlined />, label: t('menu.cases') },
        { key: '/pages', icon: <FileOutlined />, label: t('menu.pages') },
        { key: '/banners', icon: <PictureOutlined />, label: t('menu.banners') },
      ],
    },
    {
      label: t('menu.inquiries'),
      children: [
        { key: '/inquiries', icon: <MailOutlined />, label: t('menu.inquiries') },
        { key: '/jobs', icon: <SolutionOutlined />, label: t('menu.jobs') },
        { key: '/applications', icon: <ContainerOutlined />, label: t('menu.applications') },
      ],
    },
  ]

  if (role === 'superadmin') {
    groups.push({
      label: t('menu.admins'),
      children: [{ key: '/admins', icon: <TeamOutlined />, label: t('menu.admins') }],
    })
  }

  const items = groups.map((g) => ({
    type: 'group' as const,
    label: g.label,
    children: g.children.map((c) => ({ key: c.key, icon: c.icon, label: c.label })),
  }))

  return (
    <div
      style={{
        width: 220,
        height: '100%',
        background: '#fff',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          height: 64,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 20px',
          borderBottom: '1px solid #f0f0f0',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 16 }}>枢光 Hublit</div>
        <div style={{ fontSize: 12, color: '#94a3b8', letterSpacing: 2 }}>{t('app.subtitle')}</div>
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          onClick={({ key }) => navigate(key)}
          items={items}
          style={{ borderRight: 0 }}
        />
      </div>
    </div>
  )
}
