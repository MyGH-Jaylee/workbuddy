// 后台状态标签（UIUX §4.1 语义色：绿/灰/橙）。
// publish 类：1=启用/已发布(绿)，0=停用/草稿(灰)；handle 类：0=未处理(橙)，1=已处理(绿)。
import { Tag } from 'antd'
import { useApp } from '../auth/AppContext'

export function StatusTag({ status, kind = 'publish' }: { status: number; kind?: 'publish' | 'handle' }) {
  const { t } = useApp()
  if (kind === 'handle') {
    return status === 1 ? (
      <Tag color="success">{t('status.handled')}</Tag>
    ) : (
      <Tag color="warning">{t('status.pending')}</Tag>
    )
  }
  return status === 1 ? (
    <Tag color="success">{t('status.published')}</Tag>
  ) : (
    <Tag color="default">{t('status.draft')}</Tag>
  )
}
