import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'
import { Spinner, EmptyState } from '../components/ui'
import { CaseCard } from '../components/cards'
import { getCases } from '../api/endpoints'
import type { CaseItem } from '../types'

export default function Cases() {
  const { t, i18n } = useTranslation()
  const [list, setList] = useState<CaseItem[] | null>(null)
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    let alive = true
    setList(null)
    getCases({ page_size: 50, keyword: keyword || undefined })
      .then((r) => alive && setList(r.list))
      .catch(() => alive && setList([]))
    return () => {
      alive = false
    }
  }, [i18n.language, keyword])

  return (
    <>
      <Seo title={`${t('app.name')} | ${t('cases.title')}`} description={t('cases.desc')} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold">{t('cases.title')}</h1>
        <p className="mt-2 text-sub">{t('cases.desc')}</p>
        <div className="relative mt-6 max-w-md">
          <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sub" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.2-3.2" />
          </svg>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full rounded-lg border border-border py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500"
            placeholder={t('common.searchPlaceholder')}
          />
        </div>
        {list === null ? (
          <Spinner label={t('common.loading')} />
        ) : list.length ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => (
              <CaseCard key={c.id} c={c} />
            ))}
          </div>
        ) : (
          <EmptyState label={t('common.empty')} />
        )}
      </div>
    </>
  )
}
