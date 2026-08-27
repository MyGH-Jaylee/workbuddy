import { Helmet } from 'react-helmet-async'

// 路由级 SEO（M3 · SEO 收尾在 M5 补充 sitemap/robots）。
export function Seo({ title, description }: { title: string; description?: string }) {
  return (
    <Helmet>
      <title>{title}</title>
      {description ? <meta name="description" content={description} /> : null}
    </Helmet>
  )
}
