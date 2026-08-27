import { useEffect } from 'react'
import { Routes, Route, useLocation, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Nav from './components/Nav'
import Footer from './components/Footer'
import SearchOverlay from './components/SearchOverlay'
import { useMeta } from './store'
import Home from './views/Home'
import ProductCenter from './views/ProductCenter'
import ProductDetail from './views/ProductDetail'
import Cases from './views/Cases'
import News from './views/News'
import Recruit from './views/Recruit'
import JobDetail from './views/JobDetail'
import About from './views/About'
import Brands from './views/Brands'
import Contact from './views/Contact'
import NotFound from './views/NotFound'

const CRUMB_KEY: Record<string, string> = {
  products: 'nav.productCenter',
  cases: 'nav.cases',
  news: 'nav.news',
  recruit: 'nav.recruit',
  about: 'nav.aboutHublit',
  brands: 'nav.brand',
  contact: 'nav.contact',
}

function isNumeric(s: string) {
  return /^\d+$/.test(s)
}

function Breadcrumb() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const parts = pathname.split('/').filter(Boolean)
  if (parts.length === 0) return null

  const crumbs: { to: string | null; label: string }[] = []
  parts.forEach((seg, i) => {
    if (isNumeric(seg)) {
      crumbs.push({ to: null, label: t('common.detail') })
    } else {
      const key = CRUMB_KEY[seg]
      if (!key) return
      const to = '/' + parts.slice(0, i + 1).join('/')
      crumbs.push({ to, label: t(key) })
    }
  })

  return (
    <div className="border-b border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-2.5 text-sm text-sub sm:px-6 lg:px-8">
        <Link to="/" className="hover:text-brand-600">
          {t('nav.home')}
        </Link>
        {crumbs.map((c, i) => (
          <span key={i}>
            <span className="mx-1.5 text-slate-300">/</span>
            {c.to ? (
              <Link to={c.to} className="hover:text-brand-600">
                {c.label}
              </Link>
            ) : (
              <span className="font-medium text-ink">{c.label}</span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const loadMeta = useMeta((s) => s.load)
  const { pathname } = useLocation()

  useEffect(() => {
    loadMeta()
  }, [loadMeta])

  // 路由切换时回到顶部
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  return (
    <div className="flex min-h-full flex-col">
      <Nav />
      <SearchOverlay />
      <Breadcrumb />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<ProductCenter />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/cases" element={<Cases />} />
          <Route path="/news" element={<News />} />
          <Route path="/recruit" element={<Recruit />} />
          <Route path="/recruit/:id" element={<JobDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/brands" element={<Brands />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
