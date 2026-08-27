// 页面管理（UIUX §6.5）：预置 about/brand/contact 三页 + 抽屉表单（标识 / 双语标题 / 富文本）。
import { type TableColumnsType, Form, Input } from 'antd'
import { CrudPage } from '../components/CrudPage'
import { BiInput, BiRich } from '../components/Bilingual'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'
import type { PageItem } from '../types'

export function Pages() {
  const { t } = useApp()
  const columns: TableColumnsType<PageItem> = [
    {
      title: t('field.title_zh'),
      dataIndex: 'title_zh',
      render: (v: string, r: PageItem) => (
        <span>
          <b>{v}</b>
          <span style={{ color: '#94a3b8', marginLeft: 8 }}>{r.title_en}</span>
        </span>
      ),
    },
    { title: 'slug', dataIndex: 'slug', width: 140 },
    {
      title: '更新时间',
      dataIndex: 'updated_at',
      width: 130,
      render: (v: string | null) => (v ? v.slice(0, 10) : '-'),
    },
  ]

  return (
    <CrudPage<PageItem>
      title={t('menu.pages')}
      columns={columns}
      fetchList={api.listPages}
      createItem={api.createPage}
      updateItem={api.updatePage}
      deleteItem={api.deletePage}
      emptyForm={() => ({ slug: '' })}
      renderForm={() => (
        <>
          <Form.Item label="slug" name="slug" rules={[{ required: true, message: t('common.required') }]}>
            <Input placeholder="about / brand / contact" />
          </Form.Item>
          <BiInput nameZh="title_zh" nameEn="title_en" labelZh={t('field.title_zh')} labelEn={t('field.title_en')} required />
          <BiRich nameZh="content_zh" nameEn="content_en" labelZh={t('field.content_zh')} labelEn={t('field.content_en')} />
        </>
      )}
    />
  )
}
