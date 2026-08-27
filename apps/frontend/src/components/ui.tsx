import { useState } from 'react'
import { assetUrl } from '../api/endpoints'

/** 带占位兜底的图片：src 为空或加载失败时显示渐变占位 + 图标。 */
export function Img({
  src,
  alt,
  className,
}: {
  src?: string | null
  alt?: string
  className?: string
}) {
  const [err, setErr] = useState(false)
  const url = assetUrl(src)
  if (!url || err) {
    return (
      <div
        className={`grid place-items-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 ${className || ''}`}
        aria-hidden="true"
      >
        <svg className="h-10 w-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M9 7h6" />
        </svg>
      </div>
    )
  }
  return (
    <img
      src={url}
      alt={alt || ''}
      className={className}
      loading="lazy"
      onError={() => setErr(true)}
    />
  )
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="py-16 text-center text-sm text-sub">
      <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent align-middle" />
      {label}
    </div>
  )
}

export function EmptyState({ label }: { label: string }) {
  return <div className="py-16 text-center text-sm text-sub">{label}</div>
}
