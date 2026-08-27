import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'
import { Spinner, EmptyState } from '../components/ui'
import { getBrands } from '../api/endpoints'
import type { Brand } from '../types'

export default function Brands() {
  const { t, i18n } = useTranslation()
  const [brands, setBrands] = useState<Brand[] | null>(null)

  useEffect(() => {
    let alive = true
    getBrands()
      .then((b) => alive && setBrands(b))
      .catch(() => alive && setBrands([]))
    return () => {
      alive = false
    }
  }, [i18n.language])

  return (
    <>
      <Seo title={`${t('app.name')} | ${t('brands.title')}`} description={t('brands.desc')} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold">{t('brands.title')}</h1>
        <p className="mt-4 max-w-3xl leading-relaxed text-sub">{t('brands.desc')}</p>
        {brands === null ? (
          <Spinner label={t('common.loading')} />
        ) : brands.length ? (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {brands.map((b) => (
              <div key={b.id} className="rounded-2xl border border-border bg-surface p-5 text-center shadow-card">
                <p className="text-lg font-bold">{b.name}</p>
                <p className={`mt-1 text-xs ${b.is_self_owned ? 'text-brand-600' : 'text-sub'}`}>
                  {b.is_self_owned ? t('brands.own') : t('brands.partner')}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState label={t('common.empty')} />
        )}
      </div>
    </>
  )
}
