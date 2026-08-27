import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'
import { Spinner, EmptyState, Img } from '../components/ui'
import { getProduct } from '../api/endpoints'
import type { ProductDetail as PD } from '../types'

export default function ProductDetail() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [p, setP] = useState<PD | null | undefined>(undefined)

  useEffect(() => {
    let alive = true
    setP(undefined)
    if (!id) {
      setP(null)
      return
    }
    getProduct(Number(id))
      .then((r) => alive && setP(r))
      .catch(() => alive && setP(null))
    return () => {
      alive = false
    }
  }, [id, i18n.language])

  if (p === undefined) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Spinner label={t('common.loading')} />
      </div>
    )
  }
  if (p === null) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState label={t('common.empty')} />
        <div className="mt-4 text-center">
          <Link to="/products" className="text-brand-600">
            {t('common.back')}
          </Link>
        </div>
      </div>
    )
  }

  const gallery = p.gallery_json && p.gallery_json.length ? p.gallery_json : null

  return (
    <>
      <Seo title={`${t('app.name')} | ${p.name}`} description={p.summary} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link to="/products" className="mb-4 inline-block text-sm text-brand-600 focus-ring">
          ← {t('common.back')} {t('pc.title')}
        </Link>

        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            {gallery ? (
              <div className="space-y-3">
                <Img src={gallery[0]} className="h-72 w-full rounded-2xl object-cover" />
                {gallery.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {gallery.slice(1, 5).map((g, i) => (
                      <Img key={i} src={g} className="h-20 w-full rounded-lg object-cover" />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid h-72 w-full place-items-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                <svg className="h-20 w-20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.2}>
                  <rect x="4" y="3" width="16" height="18" rx="2" />
                  <path d="M9 7h6" />
                </svg>
              </div>
            )}
          </div>

          <div>
            <p className="text-sm text-sub">
              {p.brand?.name} · {p.category?.name}
              {p.brand?.name && ' '}
            </p>
            <h1 className="mt-1 text-3xl font-bold">{p.name}</h1>
            <p className="mt-1 text-sub">{p.model}</p>
            {p.price_ref != null && <p className="mt-3 text-2xl font-bold text-brand-600">¥{p.price_ref}</p>}
            {p.summary && <p className="mt-3 text-sub">{p.summary}</p>}
            <button
              onClick={() => navigate(`/contact?product_id=${p.id}`)}
              className="mt-5 rounded-lg brand-grad px-5 py-3 text-sm font-semibold text-white hover:opacity-95 focus-ring"
            >
              {t('pd.inquire')}
            </button>
          </div>
        </div>

        <h2 className="mt-10 text-xl font-bold">{t('pd.specs')}</h2>
        {p.specs && p.specs.length ? (
          <div className="mt-3 overflow-hidden rounded-xl border border-border">
            {p.specs.map((s, i) => (
              <div key={i} className="flex border-b border-border-soft last:border-0">
                <span className="w-40 bg-slate-50 px-4 py-3 text-sm text-sub">{s.name}</span>
                <span className="px-4 py-3 text-sm">{s.value}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-sub">{t('common.empty')}</p>
        )}
      </div>
    </>
  )
}
