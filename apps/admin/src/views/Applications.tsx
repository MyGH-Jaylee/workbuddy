// 简历投递（UIUX §6.6）：表格 + 查看抽屉（简历名 + 下载 + 标记已处理）。
import { useEffect, useState } from 'react'
import { Button, Card, Descriptions, Drawer, Input, Space, Table, message, type TableColumnsType } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { StatusTag } from '../components/StatusTag'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'
import type { Application, JobItem } from '../types'

export function Applications() {
  const { t } = useApp()
  const [data, setData] = useState<Application[]>([])
  const [jobs, setJobs] = useState<JobItem[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState<Application | null>(null)
  const [note, setNote] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const [apps, js] = await Promise.all([api.listApplications(), api.listJobs()])
      setData(apps)
      setJobs(js)
    } catch {
      setData([])
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])

  const jobMap = new Map(jobs.map((j) => [j.id, j.title_zh]))

  const openDetail = (r: Application) => {
    setCurrent(r)
    setNote(r.note || '')
    setOpen(true)
  }
  const handle = async () => {
    if (!current) return
    await api.handleApplication(current.id, { status: 1, note })
    message.success(t('common.saved'))
    setOpen(false)
    void load()
  }

  const columns: TableColumnsType<Application> = [
    { title: '申请人', dataIndex: 'name', width: 100 },
    { title: t('menu.jobs'), dataIndex: 'job_id', width: 140, render: (v: number) => jobMap.get(v) || v },
    { title: '电话', dataIndex: 'phone', width: 140 },
    {
      title: '简历',
      dataIndex: 'resume_name',
      render: (v: string | null, r: Application) =>
        v ? (
          <a href={r.resume_url || '#'} target="_blank" rel="noreferrer">
            <DownloadOutlined /> {v}
          </a>
        ) : (
          '-'
        ),
    },
    { title: '时间', dataIndex: 'created_at', width: 120, render: (v: string) => v?.slice(0, 10) || '-' },
    { title: t('status.pending'), dataIndex: 'status', width: 90, render: (v: number) => <StatusTag status={v} kind="handle" /> },
    {
      title: t('action.edit'),
      key: 'op',
      width: 100,
      render: (_: unknown, r: Application) => (
        <a onClick={() => openDetail(r)}>{r.status === 1 ? '查看' : t('action.handle')}</a>
      ),
    },
  ]

  return (
    <Card title={t('menu.applications')}>
      <Table<Application> rowKey="id" loading={loading} columns={columns} dataSource={data} pagination={{ pageSize: 10 }} />
      <Drawer
        title={t('menu.applications')}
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
            <Descriptions.Item label="申请人">{current.name}</Descriptions.Item>
            <Descriptions.Item label={t('menu.jobs')}>{jobMap.get(current.job_id) || current.job_id}</Descriptions.Item>
            <Descriptions.Item label="电话">{current.phone}</Descriptions.Item>
            <Descriptions.Item label="邮箱">{current.email || '-'}</Descriptions.Item>
            <Descriptions.Item label="留言">{current.message || '-'}</Descriptions.Item>
            <Descriptions.Item label="简历">
              {current.resume_url ? (
                <a href={current.resume_url} target="_blank" rel="noreferrer">
                  <DownloadOutlined /> {current.resume_name || t('action.download')}
                </a>
              ) : (
                '-'
              )}
            </Descriptions.Item>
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
