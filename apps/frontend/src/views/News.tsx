import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'
import { Spinner, EmptyState } from '../components/ui'
import { NewsCard } from '../components/cards'
import { getNews, NEWS_CAT_ID } from '../api/endpoints'
import type { NewsItem } from '../types'

type Tab = 'corp' | 'ind'

export default function News() {
  const { t, i18n } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab: Tab = searchParams.get('tab') === 'ind' ? 'ind' : 'corp'
  const [list, setList] = useState<NewsItem[] | null>(null)

  useEffect(() => {
    let alive = true
    setList(null)
    getNews({ category_id: NEWS_CAT_ID[tab], page_size: 50 })
      .then((r) => alive && setList(r.list))
      .catch(() => alive && setList([]))
    return () => {
      alive = false
    }
  }, [i18n.language, tab])

  const setTab = (nt: Tab) => setSearchParams(nt === 'corp' ? {} : { tab: 'ind' })

  return (
    <>
      <Seo
        title={`${t('app.name')} | ${tab === 'corp' ? t('news.companyTitle') : t('news.industryTitle')}`}
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex gap-2">
          <TabBtn active={tab === 'corp'} onClick={() => setTab('corp')} label={t('news.tabCompany')} />
          <TabBtn active={tab === 'ind'} onClick={() => setTab('ind')} label={t('news.tabIndustry')} />
        </div>
        {list === null ? (
          <Spinner label={t('common.loading')} />
        ) : list.length ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((n) => (
              <NewsCard key={n.id} n={n} />
            ))}
          </div>
        ) : (
          <EmptyState label={t('common.empty')} />
        )}
      </div>
    </>
  )
}

function TabBtn({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-4 py-2 text-sm font-medium focus-ring ${
        active ? 'bg-brand-500 text-white' : 'border border-border text-sub hover:bg-slate-50'
      }`}
    >
      {label}
    </button>
  )
}
