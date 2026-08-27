// 品牌管理（UIUX §6.4）：表格 + 抽屉表单（双语名称 / logo 上传 / 自有·代理）。
import { type TableColumnsType, Form, Input, Select } from 'antd'
import { CrudPage } from '../components/CrudPage'
import { BiInput } from '../components/Bilingual'
import { CoverUpload } from '../components/CoverUpload'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'
import type { Brand } from '../types'

export function Brands() {
  const { t } = useApp()
  const columns: TableColumnsType<Brand> = [
    {
      title: t('field.name_zh'),
      dataIndex: 'name_zh',
      render: (v: string, r: Brand) => (
        <span>
          <b>{v}</b>
          <span style={{ color: '#94a3b8', marginLeft: 8 }}>{r.name_en}</span>
        </span>
      ),
    },
    {
      title: t('brand.self'),
      dataIndex: 'is_self_owned',
      width: 100,
      render: (v: number) => (v === 1 ? t('brand.self') : t('brand.partner')),
    },
    {
      title: t('field.cover'),
      dataIndex: 'logo_url',
      width: 100,
      render: (v: string | null) =>
        v ? <img src={v} alt="logo" style={{ height: 32, objectFit: 'contain' }} /> : '-',
    },
  ]

  return (
    <CrudPage<Brand>
      title={t('menu.brands')}
      columns={columns}
      fetchList={api.listBrands}
      createItem={api.createBrand}
      updateItem={api.updateBrand}
      deleteItem={api.deleteBrand}
      emptyForm={() => ({ is_self_owned: 1 })}
      renderForm={() => (
        <>
          <BiInput nameZh="name_zh" nameEn="name_en" labelZh={t('field.name_zh')} labelEn={t('field.name_en')} required />
          <Form.Item label={t('field.cover')} name="logo_url">
            <CoverUpload />
          </Form.Item>
          <Form.Item label={`${t('brand.self')} / ${t('brand.partner')}`} name="is_self_owned" initialValue={1}>
            <Select
              options={[
                { label: t('brand.self'), value: 1 },
                { label: t('brand.partner'), value: 0 },
              ]}
            />
          </Form.Item>
        </>
      )}
    />
  )
}
