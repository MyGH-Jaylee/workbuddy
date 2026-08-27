// 后台富文本编辑器（UIUX §6.8）：contenteditable 占位 + 加粗/斜体/图片上传，存 HTML 经后端白名单过滤。
// 受控组件：value 为 HTML 字符串，onChange 在输入或插入时回传最新 innerHTML。
import { useEffect, useRef, useState } from 'react'
import { Button, Space, Spin, Upload } from 'antd'
import { BoldOutlined, ItalicOutlined, PictureOutlined } from '@ant-design/icons'
import { uploadImage } from '../api/admin'

interface RichTextProps {
  value?: string
  onChange?: (html: string) => void
  placeholder?: string
}

export function RichText({ value, onChange, placeholder }: RichTextProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [uploading, setUploading] = useState(false)

  // 同步初始值 / 切到编辑记录时回填；编辑中（节点聚焦）不回写，避免光标跳动
  useEffect(() => {
    const el = ref.current
    if (el && document.activeElement !== el && el.innerHTML !== (value || '')) {
      el.innerHTML = value || ''
    }
  }, [value])

  const emit = () => onChange?.(ref.current?.innerHTML || '')

  const exec = (cmd: string) => {
    document.execCommand(cmd, false)
    emit()
  }

  const onFile = async (file: File) => {
    setUploading(true)
    try {
      const { url } = await uploadImage(file)
      document.execCommand('insertHTML', false, `<img src="${url}" style="max-width:100%"/>`)
      emit()
    } catch {
      // 上传失败静默（可由表单提交统一提示）
    } finally {
      setUploading(false)
    }
    return false
  }

  return (
    <div className="rt-wrap" style={{ border: '1px solid #d9d9d9', borderRadius: 8, overflow: 'hidden' }}>
      <Space style={{ padding: 8, borderBottom: '1px solid #f0f0f0', background: '#fafafa' }}>
        <Button size="small" icon={<BoldOutlined />} onClick={() => exec('bold')} />
        <Button size="small" icon={<ItalicOutlined />} onClick={() => exec('italic')} />
        <Upload accept="image/*" showUploadList={false} beforeUpload={onFile}>
          <Button size="small" icon={<PictureOutlined />} loading={uploading}>
            图片
          </Button>
        </Upload>
      </Space>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        style={{
          minHeight: 180,
          padding: 12,
          outline: 'none',
          lineHeight: 1.6,
        }}
        onInput={emit}
      />
    </div>
  )
}
