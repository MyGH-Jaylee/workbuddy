// 后端公开接口实体类型（对齐 DEV §7 / serializers.py 响应结构）。
// 所有业务文本字段已由后端按 ?lang 本地化，前端无需再处理 _zh/_en。

export interface Category {
  id: number
  name: string
  slug: string
  sort_order: number
  children: Category[]
}

export interface Brand {
  id: number
  name: string
  logo_url: string | null
  is_self_owned: boolean
}

export interface Product {
  id: number
  name: string
  model: string
  summary: string
  cover_image: string | null
  price_ref: number | null
  is_recommend: boolean
  status: number
  brand: { id: number; name: string } | null
  category: { id: number; name: string } | null
}

export interface ProductSpec {
  name: string
  value: string
}

export interface ProductDetail extends Product {
  description: string | null
  gallery_json: string[]
  specs: ProductSpec[]
}

export interface NewsItem {
  id: number
  title: string
  summary: string
  cover_image: string | null
  author: string | null
  published_at: string | null
  category_id: number
}

export interface NewsDetail extends NewsItem {
  content: string | null
}

export interface CaseItem {
  id: number
  title: string
  summary: string
  cover_image: string | null
  tags: string[]
  author: string | null
  published_at: string | null
  category_id: number
}

export interface CaseDetail extends CaseItem {
  content: string | null
}

export interface JobItem {
  id: number
  type: 'social' | 'campus'
  title: string
  department: string | null
  location: string
  status: number
  published_at: string | null
}

export interface JobDetail extends JobItem {
  description: string | null
}

export interface PageContent {
  slug: string
  title: string
  content: string
}

export interface SearchResult {
  products: Product[]
  cases: CaseItem[]
  news: NewsItem[]
}

export interface Page<T> {
  list: T[]
  total: number
  page: number
  page_size: number
}

export interface InquiryPayload {
  type: string
  name: string
  company?: string
  phone: string
  email: string
  product_id?: number
  message?: string
}

export interface ProductQuery {
  category_id?: number
  brand_id?: number
  keyword?: string
  recommend?: number
  sort?: '综合' | 'latest' | 'price'
  page?: number
  page_size?: number
}

export interface NewsQuery {
  category_id?: number
  keyword?: string
  page?: number
  page_size?: number
}

export interface CaseQuery {
  category_id?: number
  tag?: string
  keyword?: string
  page?: number
  page_size?: number
}

export interface JobQuery {
  type?: 'social' | 'campus'
  keyword?: string
  page?: number
  page_size?: number
}
