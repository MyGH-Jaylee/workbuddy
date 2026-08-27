// 职位管理（UIUX §6.6）：表格 + 新增/编辑抽屉（类型 social/campus / 双语标题 / 部门 / 地点 / 富文本 / 状态）。
import { type TableColumnsType, Form, Input, Select } from 'antd'
import { CrudPage } from '../components/CrudPage'
import { BiInput, BiRich } from '../components/Bilingual'
import { StatusTag } from '../components/StatusTag'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'
import type { JobItem } from '../types'

export function Jobs() {
  const { t } = useApp()
  const columns: TableColumnsType<JobItem> = [
    {
      title: t('field.title_zh'),
      dataIndex: 'title_zh',
      render: (v: string, r: JobItem) => (
        <span>
          <b>{v}</b>
          <span style={{ color: '#94a3b8', marginLeft: 8 }}>{r.title_en}</span>
        </span>
      ),
    },
    {
      title: t('menu.jobs'),
      dataIndex: 'type',
      width: 110,
      render: (v: string) => (v === 'social' ? t('job.social') : t('job.campus')),
    },
    { title: '部门', dataIndex: 'department', width: 120, render: (v: string | null) => v || '-' },
    { title: t('status.published'), dataIndex: 'status', width: 90, render: (v: number) => <StatusTag status={v} /> },
  ]

  return (
    <CrudPage<JobItem>
      title={t('menu.jobs')}
      columns={columns}
      fetchList={api.listJobs}
      createItem={api.createJob}
      updateItem={api.updateJob}
      deleteItem={api.deleteJob}
      createText={t('action.createJob')}
      emptyForm={() => ({ type: 'social', status: 1 })}
      renderForm={() => (
        <>
          <Form.Item label={t('menu.jobs')} name="type" initialValue="social" rules={[{ required: true, message: t('common.required') }]}>
            <Select
              options={[
                { label: t('job.social'), value: 'social' },
                { label: t('job.campus'), value: 'campus' },
              ]}
            />
          </Form.Item>
          <BiInput nameZh="title_zh" nameEn="title_en" labelZh={t('field.title_zh')} labelEn={t('field.title_en')} required />
          <Form.Item label="部门" name="department">
            <Input />
          </Form.Item>
          <BiInput nameZh="location_zh" nameEn="location_en" labelZh="地点 (中文)" labelEn="Location (EN)" />
          <BiRich nameZh="description_zh" nameEn="description_en" labelZh={t('field.content_zh')} labelEn={t('field.content_en')} />
          <Form.Item label={t('status.published')} name="status" initialValue={1}>
            <Select
              options={[
                { label: t('status.published'), value: 1 },
                { label: t('status.draft'), value: 0 },
              ]}
            />
          </Form.Item>
        </>
      )}
    />
  )
}
