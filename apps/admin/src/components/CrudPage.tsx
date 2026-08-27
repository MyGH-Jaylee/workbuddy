// 通用增删改查页面（数组型列表：品牌/新闻/案例/页面/职位/管理员）。
// 提供：表格 + 分页 + 新增/编辑抽屉表单 + 删除二次确认 + 提交 Toast（UIUX §6.8 / §7.3）。
// 产品（服务端分页 + 规格）与线索（查看抽屉）因结构差异单独实现。
import { Button, Card, Drawer, Form, Popconfirm, Space, Table, message, type TableColumnsType } from 'antd'
import { useEffect, useState, type ReactNode } from 'react'
import { useApp } from '../auth/AppContext'

interface CrudPageProps<T extends { id: number }> {
  title: string
  columns: TableColumnsType<T>
  fetchList: () => Promise<T[]>
  createItem: (payload: Record<string, unknown>) => Promise<unknown>
  updateItem: (id: number, payload: Record<string, unknown>) => Promise<unknown>
  deleteItem: (id: number) => Promise<unknown>
  emptyForm: () => Record<string, unknown>
  renderForm: (form: ReturnType<typeof Form.useForm>[0], editing: T | null) => ReactNode
  createText?: string
  extra?: ReactNode
  /** 编辑前对记录做归一化（如 JSON 字符串字段 → 数组/对象），再 setFieldsValue */
  normalizeRecord?: (rec: T) => Record<string, unknown>
}

export function CrudPage<T extends { id: number }>(props: CrudPageProps<T>) {
  const { t } = useApp()
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<T | null>(null)
  const [form] = Form.useForm()

  const load = async () => {
    setLoading(true)
    try {
      setData(await props.fetchList())
    } catch {
      setData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openCreate = () => {
    setEditing(null)
    form.setFieldsValue(props.emptyForm())
    setOpen(true)
  }
  const openEdit = (rec: T) => {
    setEditing(rec)
    const values = props.normalizeRecord
      ? props.normalizeRecord(rec)
      : (rec as unknown as Record<string, unknown>)
    form.setFieldsValue(values)
    setOpen(true)
  }
  const submit = async () => {
    const values = (await form.validateFields()) as Record<string, unknown>
    if (editing) await props.updateItem(editing.id, values)
    else await props.createItem(values)
    message.success(t('common.saved'))
    setOpen(false)
    void load()
  }
  const remove = async (id: number) => {
    await props.deleteItem(id)
    message.success(t('common.deleted'))
    void load()
  }

  const actionColumn: TableColumnsType<T>[number] = {
    title: t('action.edit'),
    key: 'op',
    width: 140,
    render: (_: unknown, rec: T) => (
      <Space>
        <a onClick={() => openEdit(rec)}>{t('action.edit')}</a>
        <Popconfirm title={t('common.confirmDelete')} onConfirm={() => remove(rec.id)}>
          <a style={{ color: '#dc2626' }}>{t('action.delete')}</a>
        </Popconfirm>
      </Space>
    ),
  }

  return (
    <Card
      title={props.title}
      extra={
        <Space>
          {props.extra}
          <Button type="primary" onClick={openCreate}>
            {props.createText ?? t('action.create')}
          </Button>
        </Space>
      }
    >
      <Table<T>
        rowKey="id"
        loading={loading}
        columns={[...props.columns, actionColumn]}
        dataSource={data}
        pagination={{ pageSize: 10 }}
      />
      <Drawer
        title={editing ? t('action.edit') : props.createText ?? t('action.create')}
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
          {props.renderForm(form, editing)}
        </Form>
      </Drawer>
    </Card>
  )
}
