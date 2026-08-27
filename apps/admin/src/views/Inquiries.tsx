// 询盘管理（UIUX §6.6）：表格 + 查看抽屉（详情 + 标记为已处理）。
import { useEffect, useState } from 'react'
import { Button, Card, Descriptions, Drawer, Input, Space, Table, Tag, message, type TableColumnsType } from 'antd'
import { StatusTag } from '../components/StatusTag'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'
import type { Inquiry } from '../types'

const TYPE_LABEL: Record<string, string> = { contact: '咨询', franchise: '加盟' }

export function Inquiries() {
  const { t } = useApp()
  const [data, setData] = useState<Inquiry[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState<Inquiry | null>(null)
  const [note, setNote] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      setData(await api.listInquiries())
    } catch {
      setData([])
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])

  const openDetail = (r: Inquiry) => {
    setCurrent(r)
    setNote(r.note || '')
    setOpen(true)
  }
  const handle = async () => {
    if (!current) return
    await api.handleInquiry(current.id, { status: 1, note })
    message.success(t('common.saved'))
    setOpen(false)
    void load()
  }

  const columns: TableColumnsType<Inquiry> = [
    { title: '姓名', dataIndex: 'name', width: 100 },
    { title: '公司', dataIndex: 'company', width: 120, render: (v: string | null) => v || '-' },
    {
      title: '类型',
      dataIndex: 'type',
      width: 90,
      render: (v: string) => <Tag>{TYPE_LABEL[v] || v}</Tag>,
    },
    { title: '电话', dataIndex: 'phone', width: 140 },
    { title: '时间', dataIndex: 'created_at', width: 120, render: (v: string) => v?.slice(0, 10) || '-' },
    { title: t('status.pending'), dataIndex: 'status', width: 90, render: (v: number) => <StatusTag status={v} kind="handle" /> },
    {
      title: t('action.edit'),
      key: 'op',
      width: 100,
      render: (_: unknown, r: Inquiry) => (
        <a onClick={() => openDetail(r)}>{r.status === 1 ? '查看' : t('action.handle')}</a>
      ),
    },
  ]

  return (
    <Card title={t('menu.inquiries')}>
      <Table<Inquiry> rowKey="id" loading={loading} columns={columns} dataSource={data} pagination={{ pageSize: 10 }} />
      <Drawer
        title={t('menu.inquiries')}
        width={520}
        open={open}
        onClose={() => setOpen(false)}
        footer={
          <Space style={{ float: 'right' }}>
            <Button onClick={() => setOpen(false)}>{t('action.cancel')}</Button>
            <Button type="primary" disabled={current?.status === 1} onClick={handle}>
              {t('action.handle')}
            </Button>
          </Space>
        }
      >
        {current && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="姓名">{current.name}</Descriptions.Item>
            <Descriptions.Item label="公司">{current.company || '-'}</Descriptions.Item>
            <Descriptions.Item label="类型">{TYPE_LABEL[current.type] || current.type}</Descriptions.Item>
            <Descriptions.Item label="电话">{current.phone}</Descriptions.Item>
            <Descriptions.Item label="邮箱">{current.email || '-'}</Descriptions.Item>
            <Descriptions.Item label="留言">{current.message || '-'}</Descriptions.Item>
            <Descriptions.Item label={t('status.pending')}>
              <StatusTag status={current.status} kind="handle" />
            </Descriptions.Item>
            <Descriptions.Item label="备注">
              <Input.TextArea value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </Card>
  )
}
