import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'
import { Spinner, EmptyState } from '../components/ui'
import { ProductCard, CaseCard, NewsCard } from '../components/cards'
import { getCases, getNews, getProducts } from '../api/endpoints'
import type { CaseItem, NewsItem, Product } from '../types'

export default function Home() {
  const { t, i18n } = useTranslation()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [cases, setCases] = useState<CaseItem[]>([])
  const [news, setNews] = useState<NewsItem[]>([])

  useEffect(() => {
    let alive = true
    setProducts(null)
    getProducts({ recommend: 1, page_size: 8 })
      .then((r) => alive && setProducts(r.list))
      .catch(() => alive && setProducts([]))
    getCases({ page_size: 3 })
      .then((r) => alive && setCases(r.list))
      .catch(() => {})
    getNews({ page_size: 3 })
      .then((r) => alive && setNews(r.list))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [i18n.language])

  return (
    <>
      <Seo title={t('seo.home.title')} description={t('seo.home.desc')} />

      <section className="brand-grad">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 sm:py-28">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium text-white">
            {t('app.slogan')}
          </p>
          <h1 className="max-w-2xl text-4xl font-bold leading-tight text-white sm:text-5xl">
            {t('home.heroTitle')}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/85">{t('home.heroSub')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/products"
              className="rounded-xl bg-white px-5 py-3 text-[15px] font-semibold text-brand-700 hover:bg-slate-50 focus-ring"
            >
              {t('home.heroBtnProducts')}
            </Link>
            <Link
              to="/contact"
              className="rounded-xl border border-white/40 px-5 py-3 text-[15px] font-semibold text-white hover:bg-white/10 focus-ring"
            >
              {t('home.heroBtnContact')}
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold">{t('home.featured')}</h2>
            <p className="mt-1 text-sub">{t('home.featuredDesc')}</p>
          </div>
          <Link to="/products" className="font-medium text-brand-600 focus-ring">
            {t('common.viewAll')}
          </Link>
        </div>
        {products === null ? (
          <Spinner label={t('common.loading')} />
        ) : products.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <EmptyState label={t('common.empty')} />
        )}
      </div>

      <div className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold">{t('home.cases')}</h2>
              <p className="mt-1 text-sub">{t('home.casesDesc')}</p>
            </div>
            <Link to="/cases" className="font-medium text-brand-600 focus-ring">
              {t('common.viewAll')}
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cases.map((c) => (
              <CaseCard key={c.id} c={c} />
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold">{t('home.news')}</h2>
            <p className="mt-1 text-sub">{t('home.newsDesc')}</p>
          </div>
          <Link to="/news" className="font-medium text-brand-600 focus-ring">
            {t('common.viewAll')}
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {news.map((n) => (
            <NewsCard key={n.id} n={n} />
          ))}
        </div>
      </div>
    </>
  )
}
