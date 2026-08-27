import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <>
      <Seo title={`${t('app.name')} | 404`} />
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <p className="text-5xl font-bold brand-text-grad">404</p>
        <p className="mt-4 text-lg text-sub">{t('notfound.title')}</p>
        <Link to="/" className="mt-6 inline-block rounded-xl brand-grad px-5 py-3 text-sm font-semibold text-white focus-ring">
          {t('notfound.back')}
        </Link>
      </div>
    </>
  )
}
