// 案例管理（UIUX §6.5）：表格 + 抽屉表单（分类可选 / 双语 / 标签 / 封面 / 富文本 / 状态）。
import { useEffect, useState } from 'react'
import { type TableColumnsType, Form, Input, Select } from 'antd'
import { CrudPage } from '../components/CrudPage'
import { BiInput, BiRich } from '../components/Bilingual'
import { CoverUpload } from '../components/CoverUpload'
import { StatusTag } from '../components/StatusTag'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'
import type { CaseItem, Category } from '../types'

export function Cases() {
  const { t } = useApp()
  const [categories, setCategories] = useState<Category[]>([])
  useEffect(() => {
    api.listCategories().then(setCategories).catch(() => setCategories([]))
  }, [])

  const columns: TableColumnsType<CaseItem> = [
    {
      title: t('field.title_zh'),
      dataIndex: 'title_zh',
      render: (v: string, r: CaseItem) => (
        <span>
          <b>{v}</b>
          <span style={{ color: '#94a3b8', marginLeft: 8 }}>{r.title_en}</span>
        </span>
      ),
    },
    {
      title: '标签',
      dataIndex: 'tags',
      render: (v: unknown) => {
        let arr: unknown = v
        if (typeof v === 'string') {
          try {
            arr = JSON.parse(v)
          } catch {
            arr = []
          }
        }
        return Array.isArray(arr) && arr.length ? arr.join('、') : '-'
      },
    },
    { title: '日期', dataIndex: 'published_at', width: 120, render: (v: string | null) => (v ? v.slice(0, 10) : '-') },
    { title: t('status.published'), dataIndex: 'status', width: 90, render: (v: number) => <StatusTag status={v} /> },
  ]

  return (
    <CrudPage<CaseItem>
      title={t('menu.cases')}
      columns={columns}
      fetchList={api.listCases}
      createItem={api.createCase}
      updateItem={api.updateCase}
      deleteItem={api.deleteCase}
      emptyForm={() => ({ status: 1, tags: [] })}
      normalizeRecord={(rec) => {
        const r = { ...(rec as unknown as Record<string, unknown>) }
        if (typeof r.tags === 'string') {
          try {
            r.tags = JSON.parse(r.tags)
          } catch {
            r.tags = []
          }
        }
        return r
      }}
      renderForm={() => (
        <>
          <Form.Item label={`${t('field.category')}（可选）`} name="category_id">
            <Select
              allowClear
              options={categories.map((c) => ({ label: c.name_zh, value: c.id }))}
              placeholder={t('field.category')}
            />
          </Form.Item>
          <BiInput nameZh="title_zh" nameEn="title_en" labelZh={t('field.title_zh')} labelEn={t('field.title_en')} required />
          <BiInput nameZh="summary_zh" nameEn="summary_en" labelZh={t('field.summary_zh')} labelEn={t('field.summary_en')} textarea />
          <Form.Item label={t('field.cover')} name="cover_image">
            <CoverUpload />
          </Form.Item>
          <BiRich nameZh="content_zh" nameEn="content_en" labelZh={t('field.content_zh')} labelEn={t('field.content_en')} />
          <Form.Item label="标签" name="tags">
            <Select mode="tags" placeholder="回车添加标签" tokenSeparators={[',', '、']} />
          </Form.Item>
          <Form.Item label="作者" name="author">
            <Input />
          </Form.Item>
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
