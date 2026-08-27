import { useTranslation } from 'react-i18next'

// 页脚：深底 + slogan（对齐 prototype 页脚与 UIUX §5.1）。
export default function Footer() {
  const { t } = useTranslation()
  return (
    <footer className="bg-ink text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <p className="font-semibold text-white">{t('app.name')}</p>
        <p className="mt-2 text-sm">
          {t('app.slogan')} · {t('home.heroSub')}
        </p>
        <p className="mt-4 text-xs text-slate-500">{t('footer.copy')}</p>
      </div>
    </footer>
  )
}
