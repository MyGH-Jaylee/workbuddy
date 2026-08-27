// 后台双语表单字段辅助（UIUX §6.8：表单内同时呈现中/英输入）。
import { Form, Input } from 'antd'
import { useApp } from '../auth/AppContext'
import { RichText } from './RichText'

interface BiInputProps {
  nameZh: string
  nameEn: string
  labelZh: string
  labelEn: string
  required?: boolean
  textarea?: boolean
}

export function BiInput({ nameZh, nameEn, labelZh, labelEn, required, textarea }: BiInputProps) {
  const { t } = useApp()
  const Cmp = textarea ? Input.TextArea : Input
  return (
    <>
      <Form.Item
        label={labelZh}
        name={nameZh}
        rules={required ? [{ required: true, message: t('common.required') }] : undefined}
      >
        <Cmp rows={textarea ? 3 : undefined} />
      </Form.Item>
      <Form.Item label={labelEn} name={nameEn}>
        <Cmp rows={textarea ? 3 : undefined} />
      </Form.Item>
    </>
  )
}

interface BiRichProps {
  nameZh: string
  nameEn: string
  labelZh: string
  labelEn: string
}

export function BiRich({ nameZh, nameEn, labelZh, labelEn }: BiRichProps) {
  return (
    <>
      <Form.Item label={labelZh} name={nameZh}>
        <RichText />
      </Form.Item>
      <Form.Item label={labelEn} name={nameEn}>
        <RichText />
      </Form.Item>
    </>
  )
}
