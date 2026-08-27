// 后台顶栏（UIUX §6.1）：面包屑 + 语言切换 + 角色徽章 + 退出。
import { Avatar, Breadcrumb, Button, Segmented, Space, Tag } from 'antd'
import { LogoutOutlined, UserOutlined } from '@ant-design/icons'
import { useLocation } from 'react-router-dom'
import { useApp } from '../auth/AppContext'
import type { Lang } from '../i18n'

export function Topbar() {
  const { t, lang, setLang, user, role, logout } = useApp()
  const location = useLocation()

  const pathLabel: Record<string, string> = {
    '/dashboard': t('menu.dashboard'),
    '/products': t('menu.products'),
    '/brands': t('menu.brands'),
    '/news': t('menu.news'),
    '/cases': t('menu.cases'),
    '/pages': t('menu.pages'),
    '/banners': t('menu.banners'),
    '/inquiries': t('menu.inquiries'),
    '/jobs': t('menu.jobs'),
    '/applications': t('menu.applications'),
    '/admins': t('menu.admins'),
  }
  const current = pathLabel[location.pathname] ?? ''

  return (
    <div
      style={{
        height: 64,
        padding: '0 20px',
        background: '#fff',
        borderBottom: '1px solid #f0f0f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Breadcrumb items={[{ title: '后台' }, { title: current }]} />
      <Space size={16}>
        <Segmented<Lang>
          value={lang}
          onChange={(v) => setLang(v)}
          options={[
            { label: '中', value: 'zh' },
            { label: 'EN', value: 'en' },
          ]}
        />
        <Space>
          <Avatar size="small" icon={<UserOutlined />} />
          <span>{user?.display_name || user?.username}</span>
          <Tag color={role === 'superadmin' ? 'blue' : 'default'}>
            {role === 'superadmin' ? t('role.superadmin') : t('role.editor')}
          </Tag>
        </Space>
        <Button icon={<LogoutOutlined />} onClick={logout}>
          {t('action.logout')}
        </Button>
      </Space>
    </div>
  )
}
