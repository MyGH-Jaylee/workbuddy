// 产品与分类（UIUX §6.3）：双 Tab。产品=筛选/分页表格 + 抽屉表单（双语/品牌分类/价格/封面/富文本/推荐/规格）；
// 分类=树形表格 + 抽屉表单。对接 M2 后台 CRUD（服务端分页）。
import { useEffect, useState } from 'react'
import {
  Button,
  Card,
  Drawer,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  message,
  type TableColumnsType,
} from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import { BiInput, BiRich } from '../components/Bilingual'
import { CoverUpload } from '../components/CoverUpload'
import { StatusTag } from '../components/StatusTag'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'
import type { Brand, Category, Product, ProductSpec } from '../types'

export function Products() {
  const { t } = useApp()
  const [tab, setTab] = useState('products')

  // 产品
  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<{ category_id?: number; brand_id?: number; status?: number; keyword?: string }>({})
  const [catOpen, setCatOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form] = Form.useForm()

  // 分类 / 品牌（下拉用）
  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])

  // 分类管理
  const [catList, setCatList] = useState<Category[]>([])
  const [catDrawer, setCatDrawer] = useState(false)
  const [catEditing, setCatEditing] = useState<Category | null>(null)
  const [catForm] = Form.useForm()

  const loadProducts = async () => {
    setLoading(true)
    try {
      const res = await api.listProducts({ page, page_size: pageSize, ...filters })
      setProducts(res.list)
      setTotal(res.total)
    } catch {
      setProducts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api.listCategories().then(setCategories).catch(() => setCategories([]))
    api.listBrands().then(setBrands).catch(() => setBrands([]))
  }, [])

  useEffect(() => {
    if (tab === 'products') void loadProducts()
    else void loadCategories()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page, pageSize, filters])

  const loadCategories = async () => {
    try {
      setCatList(await api.listCategories())
    } catch {
      setCatList([])
    }
  }

  const openCreate = () => {
    setEditing(null)
    form.setFieldsValue({ is_recommend: false, status: 1, specs: [] })
    setCatOpen(true)
  }
  const openEdit = async (p: Product) => {
    const full = await api.getProduct(p.id)
    setEditing(full)
    form.setFieldsValue({ ...full, is_recommend: full.is_recommend === 1, specs: full.specs || [] })
    setCatOpen(true)
  }
  const submit = async () => {
    const values = (await form.validateFields()) as Record<string, unknown>
    const payload = {
      ...values,
      is_recommend: values.is_recommend ? 1 : 0,
      specs: (values.specs as ProductSpec[]) || [],
    }
    if (editing) await api.updateProduct(editing.id, payload)
    else await api.createProduct(payload)
    message.success(t('common.saved'))
    setCatOpen(false)
    void loadProducts()
  }
  const remove = async (id: number) => {
    await api.deleteProduct(id)
    message.success(t('common.deleted'))
    void loadProducts()
  }

  const openCatCreate = () => {
    setCatEditing(null)
    catForm.setFieldsValue({ is_active: 1, sort_order: 0 })
    setCatDrawer(true)
  }
  const openCatEdit = (c: Category) => {
    setCatEditing(c)
    catForm.setFieldsValue(c as unknown as Record<string, unknown>)
    setCatDrawer(true)
  }
  const submitCat = async () => {
    const values = (await catForm.validateFields()) as Record<string, unknown>
    if (catEditing) await api.updateCategory(catEditing.id, values)
    else await api.createCategory(values)
    message.success(t('common.saved'))
    setCatDrawer(false)
    void loadCategories()
    api.listCategories().then(setCategories).catch(() => setCategories([]))
  }
  const removeCat = async (id: number) => {
    await api.deleteCategory(id)
    message.success(t('common.deleted'))
    void loadCategories()
  }

  const brandMap = new Map(brands.map((b) => [b.id, b.name_zh]))
  const catMap = new Map(categories.map((c) => [c.id, c.name_zh]))

  const productColumns: TableColumnsType<Product> = [
    { title: 'ID', dataIndex: 'id', width: 64 },
    {
      title: t('field.name_zh'),
      dataIndex: 'name_zh',
      render: (v: string, r: Product) => (
        <span>
          <b>{v}</b>
          <span style={{ color: '#94a3b8', marginLeft: 8 }}>{r.name_en}</span>
        </span>
      ),
    },
    { title: t('field.brand'), dataIndex: 'brand_id', width: 110, render: (v: number) => brandMap.get(v) || '-' },
    { title: t('field.category'), dataIndex: 'category_id', width: 110, render: (v: number) => catMap.get(v) || '-' },
    { title: t('field.price'), dataIndex: 'price_ref', width: 100, render: (v: number | null) => (v != null ? `¥${v}` : '-') },
    {
      title: t('status.recommend'),
      dataIndex: 'is_recommend',
      width: 90,
      render: (v: number) => (v === 1 ? <Tag color="blue">{t('status.recommend')}</Tag> : '-'),
    },
    { title: t('status.published'), dataIndex: 'status', width: 90, render: (v: number) => <StatusTag status={v} /> },
    {
      title: t('action.edit'),
      key: 'op',
      width: 130,
      render: (_: unknown, r: Product) => (
        <Space>
          <a onClick={() => openEdit(r)}>{t('action.edit')}</a>
          <Popconfirm title={t('common.confirmDelete')} onConfirm={() => remove(r.id)}>
            <a style={{ color: '#dc2626' }}>{t('action.delete')}</a>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const catColumns: TableColumnsType<Category> = [
    {
      title: t('field.name_zh'),
      dataIndex: 'name_zh',
      render: (v: string, r: Category) => (
        <span>
          <b>{v}</b>
          <span style={{ color: '#94a3b8', marginLeft: 8 }}>{r.name_en}</span>
        </span>
      ),
    },
    { title: 'slug', dataIndex: 'slug', width: 140 },
    { title: '父级', dataIndex: 'parent_id', width: 110, render: (v: number | null) => (v ? catMap.get(v) || v : '-') },
    { title: t('field.sort'), dataIndex: 'sort_order', width: 80 },
    { title: t('status.active'), dataIndex: 'is_active', width: 90, render: (v: number) => (v === 1 ? t('status.active') : t('status.inactive')) },
    {
      title: t('action.edit'),
      key: 'op',
      width: 130,
      render: (_: unknown, r: Category) => (
        <Space>
          <a onClick={() => openCatEdit(r)}>{t('action.edit')}</a>
          <Popconfirm title={t('common.confirmDelete')} onConfirm={() => removeCat(r.id)}>
            <a style={{ color: '#dc2626' }}>{t('action.delete')}</a>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <Card>
      <Tabs
        activeKey={tab}
        onChange={setTab}
        tabBarExtraContent={
          tab === 'products' ? (
            <Button type="primary" onClick={openCreate}>
              {t('action.createProduct')}
            </Button>
          ) : (
            <Button type="primary" onClick={openCatCreate}>
              {t('action.create')}
            </Button>
          )
        }
        items={[
          {
            key: 'products',
            label: t('menu.products'),
            children: (
              <>
                <Space style={{ marginBottom: 16, flexWrap: 'wrap' }}>
                  <Select
                    allowClear
                    placeholder={t('field.category')}
                    style={{ width: 160 }}
                    options={categories.map((c) => ({ label: c.name_zh, value: c.id }))}
                    onChange={(v) => setFilters((f) => ({ ...f, category_id: v, page: 1 }))}
                  />
                  <Select
                    allowClear
                    placeholder={t('field.brand')}
                    style={{ width: 160 }}
                    options={brands.map((b) => ({ label: b.name_zh, value: b.id }))}
                    onChange={(v) => setFilters((f) => ({ ...f, brand_id: v, page: 1 }))}
                  />
                  <Select
                    allowClear
                    placeholder={t('status.published')}
                    style={{ width: 140 }}
                    options={[
                      { label: t('status.published'), value: 1 },
                      { label: t('status.draft'), value: 0 },
                    ]}
                    onChange={(v) => setFilters((f) => ({ ...f, status: v, page: 1 }))}
                  />
                  <Input.Search
                    placeholder={t('action.search')}
                    style={{ width: 200 }}
                    allowClear
                    onSearch={(v) => setFilters((f) => ({ ...f, keyword: v || undefined, page: 1 }))}
                  />
                </Space>
                <Table<Product>
                  rowKey="id"
                  loading={loading}
                  columns={productColumns}
                  dataSource={products}
                  pagination={{
                    current: page,
                    pageSize,
                    total,
                    onChange: (p, ps) => {
                      setPage(p)
                      setPageSize(ps)
                    },
                  }}
                />
              </>
            ),
          },
          {
            key: 'categories',
            label: t('field.category'),
            children: (
              <Table<Category>
                rowKey="id"
                columns={catColumns}
                dataSource={catList}
                pagination={{ pageSize: 10 }}
              />
            ),
          },
        ]}
      />

      {/* 产品抽屉 */}
      <Drawer
        title={editing ? t('action.edit') : t('action.createProduct')}
        width={620}
        open={catOpen}
        onClose={() => setCatOpen(false)}
        footer={
          <Space style={{ float: 'right' }}>
            <Button onClick={() => setCatOpen(false)}>{t('action.cancel')}</Button>
            <Button type="primary" onClick={submit}>
              {t('action.save')}
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical">
          <Space style={{ display: 'flex' }}>
            <Form.Item label={t('field.category')} name="category_id" rules={[{ required: true, message: t('common.required') }]} style={{ flex: 1 }}>
              <Select options={categories.map((c) => ({ label: c.name_zh, value: c.id }))} />
            </Form.Item>
            <Form.Item label={t('field.brand')} name="brand_id" rules={[{ required: true, message: t('common.required') }]} style={{ flex: 1 }}>
              <Select options={brands.map((b) => ({ label: b.name_zh, value: b.id }))} />
            </Form.Item>
          </Space>
          <BiInput nameZh="name_zh" nameEn="name_en" labelZh={t('field.name_zh')} labelEn={t('field.name_en')} required />
          <Space style={{ display: 'flex' }}>
            <Form.Item label="型号" name="model" style={{ flex: 1 }}>
              <Input />
            </Form.Item>
            <Form.Item label="SKU" name="sku" style={{ flex: 1 }}>
              <Input />
            </Form.Item>
            <Form.Item label={t('field.price')} name="price_ref" style={{ flex: 1 }}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Form.Item label={t('field.cover')} name="cover_image">
            <CoverUpload />
          </Form.Item>
          <BiInput nameZh="summary_zh" nameEn="summary_en" labelZh={t('field.summary_zh')} labelEn={t('field.summary_en')} textarea />
          <BiRich nameZh="description_zh" nameEn="description_en" labelZh={t('field.content_zh')} labelEn={t('field.content_en')} />
          <Form.Item label={t('status.recommend')} name="is_recommend" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item label={t('status.published')} name="status" initialValue={1}>
            <Select
              options={[
                { label: t('status.published'), value: 1 },
                { label: t('status.draft'), value: 0 },
              ]}
            />
          </Form.Item>
          <Form.Item label={t('field.specs')}>
            <Form.List name="specs">
              {(fields, { add, remove: rm }) => (
                <>
                  {fields.map(({ key, name, ...rest }) => (
                    <Space key={key} align="baseline" style={{ display: 'flex', marginBottom: 8 }}>
                      <Form.Item {...rest} name={[name, 'name_zh']} rules={[{ required: true, message: t('common.required') }]}>
                        <Input placeholder="规格名(中)" />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'name_en']}>
                        <Input placeholder="规格名(英)" />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'value_zh']} rules={[{ required: true, message: t('common.required') }]}>
                        <Input placeholder="值(中)" />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'value_en']}>
                        <Input placeholder="值(英)" />
                      </Form.Item>
                      <Button icon={<DeleteOutlined />} danger onClick={() => rm(name)} />
                    </Space>
                  ))}
                  <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ name_zh: '', name_en: '', value_zh: '', value_en: '' })}>
                    添加规格
                  </Button>
                </>
              )}
            </Form.List>
          </Form.Item>
        </Form>
      </Drawer>

      {/* 分类抽屉 */}
      <Drawer
        title={catEditing ? t('action.edit') : t('action.create')}
        width={520}
        open={catDrawer}
        onClose={() => setCatDrawer(false)}
        footer={
          <Space style={{ float: 'right' }}>
            <Button onClick={() => setCatDrawer(false)}>{t('action.cancel')}</Button>
            <Button type="primary" onClick={submitCat}>
              {t('action.save')}
            </Button>
          </Space>
        }
      >
        <Form form={catForm} layout="vertical">
          <Form.Item label="slug" name="slug" rules={[{ required: true, message: t('common.required') }]}>
            <Input />
          </Form.Item>
          <BiInput nameZh="name_zh" nameEn="name_en" labelZh={t('field.name_zh')} labelEn={t('field.name_en')} required />
          <Form.Item label={`${t('field.category')}（父级）`} name="parent_id">
            <Select
              allowClear
              options={catList
                .filter((c) => !catEditing || c.id !== catEditing.id)
                .map((c) => ({ label: c.name_zh, value: c.id }))}
            />
          </Form.Item>
          <Form.Item label={t('field.sort')} name="sort_order" initialValue={0}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label={t('status.active')} name="is_active" initialValue={1}>
            <Select
              options={[
                { label: t('status.active'), value: 1 },
                { label: t('status.inactive'), value: 0 },
              ]}
            />
          </Form.Item>
        </Form>
      </Drawer>
    </Card>
  )
}
