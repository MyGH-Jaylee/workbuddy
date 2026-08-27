import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Img } from './ui'
import { useMeta } from '../store'
import type { CaseItem, JobItem, NewsItem, Product } from '../types'

export function ProductCard({ p }: { p: Product }) {
  const { t } = useTranslation()
  const brands = useMeta((s) => s.brands)
  const brand = brands?.find((b) => b.id === p.brand?.id)
  const own = brand?.is_self_owned ?? false
  return (
    <Link
      to={`/products/${p.id}`}
      className="group block rounded-2xl border border-border bg-surface p-4 shadow-card hover:shadow-nav transition"
    >
      <Img src={p.cover_image} className="mb-3 h-32 w-full rounded-xl object-cover" />
      <p className="text-xs text-sub">
        {p.brand?.name} · {p.category?.name}
      </p>
      <p className="mt-1 font-semibold leading-snug">{p.name}</p>
      <p className="mt-0.5 text-xs text-sub">{p.model}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className="font-semibold text-brand-600">
          {p.price_ref != null ? `¥${p.price_ref}` : '—'}
        </span>
        <span
          className={`rounded px-1.5 py-0.5 text-[11px] ${
            own ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-sub'
          }`}
        >
          {own ? t('common.own') : t('common.agent')}
        </span>
      </div>
    </Link>
  )
}

export function CaseCard({ c }: { c: CaseItem }) {
  const tag = c.tags && c.tags.length ? c.tags[0] : ''
  return (
    <article className="cursor-default rounded-2xl border border-border bg-surface p-5 shadow-card hover:shadow-nav transition">
      {tag && (
        <span className="inline-block rounded bg-glow-400/15 px-2 py-0.5 text-xs text-glow-500">
          {tag}
        </span>
      )}
      <p className="mt-2 font-semibold">{c.title}</p>
      <p className="mt-1 text-sm text-sub">{c.summary}</p>
    </article>
  )
}

export function NewsCard({ n }: { n: NewsItem }) {
  return (
    <article className="cursor-default rounded-2xl border border-border bg-surface p-5 shadow-card hover:shadow-nav transition">
      <Img src={n.cover_image} className="mb-3 h-32 w-full rounded-xl object-cover" />
      <p className="text-xs text-sub">{n.published_at}</p>
      <p className="mt-1 font-semibold">{n.title}</p>
      <p className="mt-1 text-sm text-sub">{n.summary}</p>
    </article>
  )
}

export function JobCard({ j }: { j: JobItem }) {
  const { t } = useTranslation()
  return (
    <Link
      to={`/recruit/${j.id}`}
      className="block rounded-2xl border border-border bg-surface p-5 shadow-card hover:shadow-nav transition"
    >
      <div className="flex items-center justify-between">
        <p className="text-lg font-semibold">{j.title}</p>
        {j.department && (
          <span className="rounded bg-brand-50 px-2 py-0.5 text-xs text-brand-600">{j.department}</span>
        )}
      </div>
      <p className="mt-1 text-sm text-sub">
        {j.location} · {j.type === 'social' ? t('recruit.tabSocial') : t('recruit.tabCampus')}
      </p>
    </Link>
  )
}
