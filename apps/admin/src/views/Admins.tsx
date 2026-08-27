// 用户与权限（UIUX §6.7，仅 superadmin 可见/可访问）：表格 + 抽屉表单（角色 / 状态 / 密码）。
import { type TableColumnsType, Form, Input, Select, Tag } from 'antd'
import { CrudPage } from '../components/CrudPage'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'
import type { AdminItem } from '../types'

export function Admins() {
  const { t } = useApp()
  const columns: TableColumnsType<AdminItem> = [
    { title: '用户名', dataIndex: 'username' },
    { title: '显示名', dataIndex: 'display_name', render: (v: string | null) => v || '-' },
    {
      title: t('menu.admins'),
      dataIndex: 'role',
      width: 110,
      render: (v: string) => <Tag color={v === 'superadmin' ? 'blue' : 'default'}>{v === 'superadmin' ? t('role.superadmin') : t('role.editor')}</Tag>,
    },
    {
      title: t('status.active'),
      dataIndex: 'status',
      width: 90,
      render: (v: number) => (v === 1 ? t('status.active') : t('status.inactive')),
    },
  ]

  return (
    <CrudPage<AdminItem>
      title={t('menu.admins')}
      columns={columns}
      fetchList={api.listAdmins}
      createItem={api.createAdmin}
      updateItem={api.updateAdmin}
      deleteItem={api.deleteAdmin}
      emptyForm={() => ({ role: 'editor', status: 1 })}
      renderForm={(form, editing) => (
        <>
          <Form.Item label="用户名" name="username" rules={[{ required: true, message: t('common.required') }]}>
            <Input />
          </Form.Item>
          <Form.Item label="显示名" name="display_name">
            <Input />
          </Form.Item>
          <Form.Item label={t('menu.admins')} name="role" initialValue="editor">
            <Select
              options={[
                { label: t('role.superadmin'), value: 'superadmin' },
                { label: t('role.editor'), value: 'editor' },
              ]}
            />
          </Form.Item>
          <Form.Item label={t('status.active')} name="status" initialValue={1}>
            <Select
              options={[
                { label: t('status.active'), value: 1 },
                { label: t('status.inactive'), value: 0 },
              ]}
            />
          </Form.Item>
          <Form.Item
            label="密码"
            name="password"
            tooltip={editing ? '留空则不修改' : undefined}
            rules={editing ? [] : [{ required: true, message: t('common.required') }]}
          >
            <Input.Password placeholder={editing ? '留空不修改' : ''} />
          </Form.Item>
        </>
      )}
    />
  )
}
