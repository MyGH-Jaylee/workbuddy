import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useUI } from '../store'
import { search } from '../api/endpoints'
import type { SearchResult } from '../types'

// 全站搜索浮层（产品 / 案例 / 新闻 三组结果），对齐 prototype 搜索浮层。
export default function SearchOverlay() {
  const { t } = useTranslation()
  const { searchOpen, setSearchOpen } = useUI()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [res, setRes] = useState<SearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
      setQ('')
      setRes(null)
      setSearched(false)
    }
  }, [searchOpen])

  const doSearch = async () => {
    const kw = q.trim()
    if (!kw) return
    setLoading(true)
    try {
      const r = await search(kw)
      setRes(r)
      setSearched(true)
    } catch {
      setRes(null)
      setSearched(true)
    } finally {
      setLoading(false)
    }
  }

  const go = (to: string) => {
    setSearchOpen(false)
    navigate(to)
  }

  if (!searchOpen) return null

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/40 px-4 pt-24"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false)
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-surface p-4 shadow-nav" role="dialog" aria-modal="true" aria-label="全站搜索">
        <div className="flex items-center gap-3 border-b border-border pb-3">
          <svg className="h-5 w-5 text-sub" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.2-3.2" />
          </svg>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') doSearch()
              if (e.key === 'Escape') setSearchOpen(false)
            }}
            className="flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
            placeholder={t('common.searchPlaceholder')}
          />
          <button
            onClick={() => setSearchOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-lg text-sub hover:bg-slate-100 focus-ring"
            aria-label={t('common.close')}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <p className="px-1 pt-3 text-xs text-sub">{t('common.searchHint')}</p>

        <div className="mt-2 max-h-[60vh] overflow-y-auto">
          {loading && <p className="py-6 text-center text-sm text-sub">{t('common.loading')}</p>}
          {!loading && searched && res && (
            <div className="space-y-4 py-2">
              <Group title={t('nav.product')} empty={!res.products.length} onMore={() => go(`/products?keyword=${encodeURIComponent(q)}`)}>
                {res.products.map((p) => (
                  <button key={p.id} onClick={() => go(`/products/${p.id}`)} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50">
                    <span className="font-medium">{p.name}</span>
                    <span className="ml-2 text-xs text-sub">{p.model}</span>
                  </button>
                ))}
              </Group>
              <Group title={t('nav.cases')} empty={!res.cases.length} onMore={() => go(`/cases?keyword=${encodeURIComponent(q)}`)}>
                {res.cases.map((c) => (
                  <button key={c.id} onClick={() => go(`/cases`)} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50">
                    <span className="font-medium">{c.title}</span>
                  </button>
                ))}
              </Group>
              <Group title={t('nav.news')} empty={!res.news.length} onMore={() => go(`/news?keyword=${encodeURIComponent(q)}`)}>
                {res.news.map((n) => (
                  <button key={n.id} onClick={() => go(`/news`)} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50">
                    <span className="font-medium">{n.title}</span>
                  </button>
                ))}
              </Group>
            </div>
          )}
          {!loading && searched && res && !res.products.length && !res.cases.length && !res.news.length && (
            <p className="py-6 text-center text-sm text-sub">{t('common.empty')}</p>
          )}
        </div>
      </div>
    </div>
  )
}

function Group({
  title,
  empty,
  onMore,
  children,
}: {
  title: string
  empty: boolean
  onMore: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  if (empty) return null
  return (
    <div>
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-semibold text-sub">{title}</p>
        <button onClick={onMore} className="text-xs text-brand-600 hover:underline">
          {t('common.viewAll')}
        </button>
      </div>
      <div className="mt-1">{children}</div>
    </div>
  )
}
