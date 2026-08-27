import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'
import { Spinner, EmptyState } from '../components/ui'
import { JobCard } from '../components/cards'
import { getJobs } from '../api/endpoints'
import type { JobItem } from '../types'

type Tab = 'social' | 'campus'

export default function Recruit() {
  const { t, i18n } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab: Tab = searchParams.get('tab') === 'campus' ? 'campus' : 'social'
  const [list, setList] = useState<JobItem[] | null>(null)

  useEffect(() => {
    let alive = true
    setList(null)
    getJobs({ type: tab, page_size: 50 })
      .then((r) => alive && setList(r.list))
      .catch(() => alive && setList([]))
    return () => {
      alive = false
    }
  }, [i18n.language, tab])

  const setTab = (nt: Tab) => setSearchParams(nt === 'social' ? {} : { tab: 'campus' })

  return (
    <>
      <Seo
        title={`${t('app.name')} | ${tab === 'social' ? t('recruit.socialTitle') : t('recruit.campusTitle')}`}
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex gap-2">
          <TabBtn active={tab === 'social'} onClick={() => setTab('social')} label={t('recruit.tabSocial')} />
          <TabBtn active={tab === 'campus'} onClick={() => setTab('campus')} label={t('recruit.tabCampus')} />
        </div>
        {list === null ? (
          <Spinner label={t('common.loading')} />
        ) : list.length ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {list.map((j) => (
              <JobCard key={j.id} j={j} />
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
