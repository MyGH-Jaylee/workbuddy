import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'

export default function About() {
  const { t } = useTranslation()
  const stats = [
    { v: '2015', k: t('about.founded') },
    { v: '120+', k: t('about.clients') },
    { v: '8', k: t('about.cats') },
  ]
  const creds = [t('cred.iso'), t('cred.hitech'), t('cred.ccc'), t('cred.patent')]
  return (
    <>
      <Seo title={`${t('app.name')} | ${t('about.title')}`} description={t('about.intro')} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold">{t('about.title')}</h1>
        <p className="mt-4 max-w-3xl leading-relaxed text-sub">{t('about.intro')}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.k} className="rounded-2xl border border-border bg-surface p-6 shadow-card">
              <p className="brand-text-grad text-3xl font-bold">{s.v}</p>
              <p className="mt-1 text-sub">{s.k}</p>
            </div>
          ))}
        </div>
        <h2 className="mt-10 text-xl font-bold">{t('about.credentials')}</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {creds.map((c) => (
            <div key={c} className="grid h-24 place-items-center rounded-xl bg-slate-100 text-sm text-sub">
              {c}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
