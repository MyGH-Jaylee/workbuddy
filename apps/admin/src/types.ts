// 后台实体类型（对齐 backend/app/services/serializers.py to_dict 输出与 schemas/admin.py 请求体）。
// 注意：后台接口返回原始 snake_case 字段（含 _zh/_en 双语），与公开接口本地化不同。

export interface Category {
  id: number
  parent_id: number | null
  slug: string
  name_zh: string
  name_en: string
  sort_order: number
  is_active: number
  children?: Category[]
}

export interface Brand {
  id: number
  name_zh: string
  name_en: string
  logo_url: string | null
  is_self_owned: number
}

export interface ProductSpec {
  name_zh: string
  name_en: string
  value_zh: string
  value_en: string
}

export interface Product {
  id: number
  category_id: number
  brand_id: number
  sku: string | null
  name_zh: string
  name_en: string
  model: string | null
  summary_zh: string | null
  summary_en: string | null
  description_zh: string | null
  description_en: string | null
  cover_image: string | null
  gallery_json: unknown
  price_ref: number | null
  is_recommend: number
  status: number
  specs?: ProductSpec[]
  brand?: Brand | null
  category?: Category | null
}

export interface NewsItem {
  id: number
  category_id: number
  title_zh: string
  title_en: string
  summary_zh: string | null
  summary_en: string | null
  content_zh: string | null
  content_en: string | null
  cover_image: string | null
  author: string | null
  status: number
  published_at: string | null
}

export interface CaseItem {
  id: number
  category_id: number | null
  title_zh: string
  title_en: string
  summary_zh: string | null
  summary_en: string | null
  content_zh: string | null
  content_en: string | null
  cover_image: string | null
  tags: string[]
  author: string | null
  status: number
  published_at: string | null
}

export interface PageItem {
  id: number
  slug: string
  title_zh: string
  title_en: string
  content_zh: string | null
  content_en: string | null
  updated_at?: string | null
}

export interface Banner {
  id: number
  title: string | null
  image_url: string | null
  link_url: string | null
  sort_order: number
  is_active: number
}

export interface JobItem {
  id: number
  type: string
  title_zh: string
  title_en: string
  department: string | null
  location_zh: string | null
  location_en: string | null
  description_zh: string | null
  description_en: string | null
  status: number
  published_at: string | null
}

export interface Inquiry {
  id: number
  type: string
  name: string
  company: string | null
  phone: string
  email: string | null
  message: string | null
  status: number
  note: string | null
  handled_at: string | null
  created_at: string
}

export interface Application {
  id: number
  job_id: number
  name: string
  phone: string
  email: string | null
  message: string | null
  resume_url: string | null
  resume_name: string | null
  status: number
  note: string | null
  handled_at: string | null
  created_at: string
}

export interface AdminItem {
  id: number
  username: string
  display_name: string | null
  role: string
  status: number
  created_at?: string
}

export interface PageResp<T> {
  list: T[]
  total: number
  page: number
  page_size: number
}

export interface LoginResult {
  token: string
  role: string
  username: string
}

export type Status = 0 | 1
