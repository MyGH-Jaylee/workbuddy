// 共享 UI 工具（阶段 0 占位）。前台组件库在此沉淀通用按钮/标签/状态色。
// 设计 Token 以 CSS 变量形式提供（见 tokens.css），组件禁止硬编码色值（UIUX §12.2）。

export const BRAND = {
  primary: '#2563eb',
  accent: '#06b6d4',
  grad: 'linear-gradient(135deg,#2563eb 0%,#06b6d4 100%)',
} as const

// 后台状态语义色（UIUX §4.1）
export const STATUS_COLOR = {
  ok: '#16a34a',
  warn: '#d97706',
  danger: '#dc2626',
  info: '#2563eb',
} as const
