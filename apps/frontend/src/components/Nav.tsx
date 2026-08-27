import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useUI } from '../store'

interface NavChild {
  label: string
  to: string
}
interface NavItem {
  label: string
  to: string
  children?: NavChild[]
}

// 主导航结构（对齐 prototype-frontend-v2 与 UIUX §5.1）
const NAV: NavItem[] = [
  { label: 'nav.home', to: '/' },
  {
    label: 'nav.product',
    to: '/products',
    children: [
      { label: 'nav.productCenter', to: '/products' },
      { label: 'nav.cases', to: '/cases' },
    ],
  },
  {
    label: 'nav.news',
    to: '/news',
    children: [
      { label: 'nav.newsCorp', to: '/news?tab=corp' },
      { label: 'nav.newsInd', to: '/news?tab=ind' },
    ],
  },
  {
    label: 'nav.recruit',
    to: '/recruit',
    children: [
      { label: 'nav.social', to: '/recruit?tab=social' },
      { label: 'nav.campus', to: '/recruit?tab=campus' },
    ],
  },
  {
    label: 'nav.about',
    to: '/about',
    children: [
      { label: 'nav.aboutHublit', to: '/about' },
      { label: 'nav.brand', to: '/brands' },
      { label: 'nav.contact', to: '/contact' },
    ],
  },
]

function Chevron() {
  return (
    <svg className="h-4 w-4 opacity-60" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M5.5 7.5 10 12l4.5-4.5" />
    </svg>
  )
}

export default function Nav() {
  const { t, i18n } = useTranslation()
  const { searchOpen, setSearchOpen, mobileOpen, setMobileOpen } = useUI()

  const toggleLang = () => {
    const next = i18n.language === 'zh' ? 'en' : 'zh'
    i18n.changeLanguage(next)
    localStorage.setItem('hublit_lang', next)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface/90 shadow-nav backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="枢光 Hublit 首页">
          <span className="brand-grad grid h-9 w-9 place-items-center rounded-xl shadow-sm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={1.8} strokeLinecap="round">
              <circle cx="12" cy="12" r="3.2" fill="white" stroke="none" />
              <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9 19 19M19 5l-2.1 2.1M7.1 16.9 5 19" />
            </svg>
          </span>
          <span className="leading-none">
            <span className="block text-[17px] font-bold tracking-tight text-ink">枢光</span>
            <span className="block text-[11px] font-semibold tracking-[0.2em] text-sub">HUBLiT</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="主导航">
          {NAV.map((item) =>
            item.children ? (
              <div key={item.to} className="group/nav relative">
                <NavLink
                  to={item.to}
                  className="nav-link flex items-center gap-1 rounded-md px-3.5 py-2 text-[15px] font-medium text-ink hover:text-brand-600 focus-ring"
                >
                  {t(item.label)}
                  <Chevron />
                </NavLink>
                <div className="absolute left-0 top-full w-56 pt-3 opacity-0 invisible transition group-hover/nav:visible group-hover/nav:opacity-100">
                  <div className="rounded-xl border border-border bg-surface p-2 shadow-nav">
                    {item.children.map((c) => (
                      <Link
                        key={c.to}
                        to={c.to}
                        className="flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-slate-50 focus-ring"
                      >
                        <span className="font-semibold">{t(c.label)}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className="nav-link rounded-md px-3.5 py-2 text-[15px] font-medium text-ink hover:text-brand-600 focus-ring"
              >
                {t(item.label)}
              </NavLink>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleLang}
            className="flex h-9 items-center gap-1 rounded-lg border border-border px-2.5 text-sm font-medium text-sub hover:border-brand-500 hover:text-brand-600 focus-ring"
            aria-label="切换语言"
          >
            <span className={i18n.language === 'zh' ? 'font-semibold text-brand-600' : ''}>中</span>
            <span className="text-slate-300">/</span>
            <span className={i18n.language === 'en' ? 'font-semibold text-brand-600' : ''}>EN</span>
          </button>
          <button
            onClick={() => setSearchOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-slate-100 focus-ring"
            aria-label="搜索"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.2-3.2" />
            </svg>
          </button>
          <button
            onClick={() => setMobileOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-slate-100 focus-ring lg:hidden"
            aria-label="打开菜单"
            aria-expanded={mobileOpen}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* 移动端抽屉 */}
      <div
        className={`fixed inset-0 z-[55] bg-ink/40 lg:hidden ${mobileOpen ? '' : 'hidden'}`}
        onClick={() => setMobileOpen(false)}
      />
      <aside
        className={`fixed right-0 top-0 z-[56] h-full w-80 max-w-[85vw] bg-surface shadow-nav transition-transform lg:hidden ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="移动端导航"
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <span className="text-base font-bold">{t('common.menu')}</span>
          <button
            onClick={() => setMobileOpen(false)}
            className="grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-slate-100 focus-ring"
            aria-label="关闭菜单"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <nav className="space-y-1 overflow-y-auto px-3 py-3">
          {NAV.map((item) => (
            <div key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-3 text-[15px] font-medium hover:bg-slate-50 focus-ring"
              >
                {t(item.label)}
              </NavLink>
              {item.children?.map((c) => (
                <Link
                  key={c.to}
                  to={c.to}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2.5 pl-7 text-sm text-sub hover:bg-slate-50 focus-ring"
                >
                  {t(c.label)}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      {/* 搜索浮层挂载点由 App 渲染；此处仅触发 */}
      {searchOpen ? null : null}
    </header>
  )
}
