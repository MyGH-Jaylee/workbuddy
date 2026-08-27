// 封面上传（UIUX §6.8 虚线框）：点击/拖拽 → POST /admin/upload，返回 URL 回填表单。
// 受控组件：value 为图片 URL（相对路径 /uploads/...），onChange 回传最新 URL。
import { useState } from 'react'
import { Upload } from 'antd'
import { InboxOutlined } from '@ant-design/icons'
import { uploadImage } from '../api/admin'

interface CoverUploadProps {
  value?: string | null
  onChange?: (url: string | null) => void
}

export function CoverUpload({ value, onChange }: CoverUploadProps) {
  const [loading, setLoading] = useState(false)

  const beforeUpload = async (file: File) => {
    setLoading(true)
    try {
      const { url } = await uploadImage(file)
      onChange?.(url)
    } catch {
      // 失败静默，表单提交时统一提示
    } finally {
      setLoading(false)
    }
    return false // 阻止 antd 自动上传
  }

  return (
    <Upload.Dragger
      accept="image/*"
      showUploadList={false}
      beforeUpload={beforeUpload}
      disabled={loading}
      style={{ padding: 8 }}
    >
      {value ? (
        <img
          src={value}
          alt="cover"
          style={{ maxHeight: 180, width: '100%', objectFit: 'cover', borderRadius: 6 }}
        />
      ) : (
        <div style={{ padding: 20 }}>
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">点击或拖拽上传封面</p>
          <p className="ant-upload-hint">支持 png / jpg / webp，≤ 5MB</p>
        </div>
      )}
    </Upload.Dragger>
  )
}
