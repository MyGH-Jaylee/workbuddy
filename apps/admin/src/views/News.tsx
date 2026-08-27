// 新闻管理（UIUX §6.5）：表格 + 抽屉表单（分类 / 双语标题摘要 / 封面 / 富文本 / 状态）。
import { useEffect, useState } from 'react'
import { type TableColumnsType, Form, Input, Select } from 'antd'
import { CrudPage } from '../components/CrudPage'
import { BiInput, BiRich } from '../components/Bilingual'
import { CoverUpload } from '../components/CoverUpload'
import { StatusTag } from '../components/StatusTag'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'
import type { Category, NewsItem } from '../types'

export function News() {
  const { t } = useApp()
  const [categories, setCategories] = useState<Category[]>([])
  useEffect(() => {
    api.listCategories().then(setCategories).catch(() => setCategories([]))
  }, [])

  const catMap = new Map(categories.map((c) => [c.id, c.name_zh]))

  const columns: TableColumnsType<NewsItem> = [
    {
      title: t('field.title_zh'),
      dataIndex: 'title_zh',
      render: (v: string, r: NewsItem) => (
        <span>
          <b>{v}</b>
          <span style={{ color: '#94a3b8', marginLeft: 8 }}>{r.title_en}</span>
        </span>
      ),
    },
    {
      title: t('field.category'),
      dataIndex: 'category_id',
      width: 120,
      render: (v: number) => catMap.get(v) || '-',
    },
    { title: '日期', dataIndex: 'published_at', width: 130, render: (v: string | null) => (v ? v.slice(0, 10) : '-') },
    { title: t('status.published'), dataIndex: 'status', width: 90, render: (v: number) => <StatusTag status={v} /> },
  ]

  return (
    <CrudPage<NewsItem>
      title={t('menu.news')}
      columns={columns}
      fetchList={api.listNews}
      createItem={api.createNews}
      updateItem={api.updateNews}
      deleteItem={api.deleteNews}
      createText={t('action.createNews')}
      emptyForm={() => ({ status: 1, category_id: categories[0]?.id })}
      renderForm={() => (
        <>
          <Form.Item label={t('field.category')} name="category_id" rules={[{ required: true, message: t('common.required') }]}>
            <Select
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
