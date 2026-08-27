import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'
import { Spinner, EmptyState } from '../components/ui'
import { ProductCard } from '../components/cards'
import { getProducts } from '../api/endpoints'
import { useMeta } from '../store'
import type { Product, ProductQuery } from '../types'

const PAGE_SIZE = 10

export default function ProductCenter() {
  const { t, i18n } = useTranslation()
  const categories = useMeta((s) => s.categories)
  const brands = useMeta((s) => s.brands)
  const [searchParams, setSearchParams] = useSearchParams()

  const [catId, setCatId] = useState<number | null>(null)
  const [brandId, setBrandId] = useState<number | null>(null)
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '')
  const [sort, setSort] = useState<ProductQuery['sort']>('综合')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<{ list: Product[]; total: number } | null>(null)

  useEffect(() => {
    let alive = true
    setData(null)
    getProducts({
      category_id: catId ?? undefined,
      brand_id: brandId ?? undefined,
      keyword: keyword || undefined,
      sort,
      page,
      page_size: PAGE_SIZE,
    })
      .then((r) => alive && setData({ list: r.list, total: r.total }))
      .catch(() => alive && setData({ list: [], total: 0 }))
    return () => {
      alive = false
    }
  }, [i18n.language, catId, brandId, keyword, sort, page])

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  const resetPage = (fn: () => void) => {
    fn()
    setPage(1)
  }

  return (
    <>
      <Seo title={`${t('app.name')} | ${t('pc.title')}`} description={t('pc.desc')} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold">{t('pc.title')}</h1>
        <p className="mt-2 text-sub">{t('pc.desc')}</p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="space-y-6">
            <div>
              <h3 className="mb-2 text-sm font-semibold text-sub">{t('pc.category')}</h3>
              <div className="space-y-1">
                <button
                  onClick={() => resetPage(() => setCatId(null))}
                  className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                    catId === null ? 'bg-brand-50 font-medium text-brand-600' : 'text-sub hover:bg-slate-50'
                  }`}
                >
                  {t('pc.category')}
                </button>
                {(categories || []).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => resetPage(() => setCatId(c.id))}
                    className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                      catId === c.id ? 'bg-brand-50 font-medium text-brand-600' : 'text-sub hover:bg-slate-50'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-sub">{t('pc.brand')}</h3>
              <div className="space-y-1">
                <button
                  onClick={() => resetPage(() => setBrandId(null))}
                  className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                    brandId === null ? 'bg-brand-50 font-medium text-brand-600' : 'text-sub hover:bg-slate-50'
                  }`}
                >
                  {t('pc.brand')}
                </button>
                {(brands || []).map((b) => (
                  <button
                    key={b.id}
                    onClick={() => resetPage(() => setBrandId(b.id))}
                    className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                      brandId === b.id ? 'bg-brand-50 font-medium text-brand-600' : 'text-sub hover:bg-slate-50'
                    }`}
                  >
                    {b.name}
                    {b.is_self_owned ? `（${t('common.own')}）` : ''}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <div>
            <div className="mb-4 flex items-center gap-3">
              <div className="relative flex-1">
                <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sub" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.2-3.2" />
                </svg>
                <input
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value)
                    setPage(1)
                  }}
                  className="w-full rounded-lg border border-border py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500"
                  placeholder={t('pc.searchPlaceholder')}
                />
              </div>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as ProductQuery['sort'])
                  setPage(1)
                }}
                className="rounded-lg border border-border py-2.5 px-3 text-sm outline-none focus:border-brand-500"
              >
                <option value="综合">{t('pc.sortDefault')}</option>
                <option value="latest">{t('pc.sortLatest')}</option>
                <option value="price">{t('pc.sortPrice')}</option>
              </select>
            </div>

            {data && (
              <p className="mb-3 text-sm text-sub">{t('pc.resultCount', { n: data.total })}</p>
            )}

            {data === null ? (
              <Spinner label={t('common.loading')} />
            ) : data.list.length ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {data.list.map((p) => (
                  <ProductCard key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <EmptyState label={t('pc.empty')} />
            )}

            {data && totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-4">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-40 focus-ring"
                >
                  {t('common.prev')}
                </button>
                <span className="text-sm text-sub">
                  {t('common.page', { n: page, t: totalPages })}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-40 focus-ring"
                >
                  {t('common.next')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
