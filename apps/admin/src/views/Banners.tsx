// 轮播图（UIUX §6.5）：网格卡（渐变封面占位 + 尺寸提示 + 启用态）+ 新增/编辑抽屉。
import { useEffect, useState } from 'react'
import { Button, Card, Col, Drawer, Form, Input, InputNumber, Popconfirm, Row, Select, Space, Tag, message } from 'antd'
import { useApp } from '../auth/AppContext'
import { CoverUpload } from '../components/CoverUpload'
import * as api from '../api/admin'
import type { Banner } from '../types'

export function Banners() {
  const { t } = useApp()
  const [data, setData] = useState<Banner[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Banner | null>(null)
  const [form] = Form.useForm()

  const load = async () => {
    setLoading(true)
    try {
      setData(await api.listBanners())
    } catch {
      setData([])
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])

  const openCreate = () => {
    setEditing(null)
    form.setFieldsValue({ is_active: 1, sort_order: 0 })
    setOpen(true)
  }
  const openEdit = (r: Banner) => {
    setEditing(r)
    form.setFieldsValue(r as unknown as Record<string, unknown>)
    setOpen(true)
  }
  const submit = async () => {
    const values = (await form.validateFields()) as Record<string, unknown>
    if (editing) await api.updateBanner(editing.id, values)
    else await api.createBanner(values)
    message.success(t('common.saved'))
    setOpen(false)
    void load()
  }
  const remove = async (id: number) => {
    await api.deleteBanner(id)
    message.success(t('common.deleted'))
    void load()
  }

  return (
    <Card
      title={t('menu.banners')}
      extra={
        <Button type="primary" onClick={openCreate}>
          {t('action.createBanner')}
        </Button>
      }
    >
      <Row gutter={[16, 16]}>
        {data.map((b) => (
          <Col key={b.id} xs={24} sm={12} md={8} lg={6}>
            <Card
              size="small"
              cover={
                b.image_url ? (
                  <img src={b.image_url} alt={b.title || ''} style={{ height: 120, objectFit: 'cover' }} />
                ) : (
                  <div
                    style={{
                      height: 120,
                      background: 'linear-gradient(135deg,#2563eb,#06b6d4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: 12,
                    }}
                  >
                    1920 × 600
                  </div>
                )
              }
              actions={[
                <a key="edit" onClick={() => openEdit(b)}>
                  {t('action.edit')}
                </a>,
                <Popconfirm key="del" title={t('common.confirmDelete')} onConfirm={() => remove(b.id)}>
                  <a style={{ color: '#dc2626' }}>{t('action.delete')}</a>
                </Popconfirm>,
              ]}
            >
              <Card.Meta
                title={
                  <Space>
                    {b.title || 'Banner'}
                    <Tag color={b.is_active === 1 ? 'success' : 'default'}>
                      {b.is_active === 1 ? t('status.active') : t('status.inactive')}
                    </Tag>
                  </Space>
                }
                description={b.link_url || '-'}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Drawer
        title={editing ? t('action.edit') : t('action.createBanner')}
        width={560}
        open={open}
        onClose={() => setOpen(false)}
        footer={
          <Space style={{ float: 'right' }}>
            <Button onClick={() => setOpen(false)}>{t('action.cancel')}</Button>
            <Button type="primary" onClick={submit}>
              {t('action.save')}
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical">
          <Form.Item label="标题" name="title">
            <Input />
          </Form.Item>
          <Form.Item label={t('field.cover')} name="image_url">
            <CoverUpload />
          </Form.Item>
          <Form.Item label="链接" name="link_url">
            <Input placeholder="/products/1" />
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
