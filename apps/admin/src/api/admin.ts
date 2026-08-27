// 后台 API 封装（对接 M2 后台路由 /api/v1/admin/*）。
// 共享 api-client 已注入 JWT（若有）与 ?lang=；此处统一解包 {code,message,data}。
import api from '@hublit/api-client'
import type {
  AdminItem,
  Application,
  Banner,
  Brand,
  CaseItem,
  Category,
  Inquiry,
  JobItem,
  LoginResult,
  NewsItem,
  PageItem,
  PageResp,
  Product,
  ProductSpec,
} from '../types'

interface Envelope<T> {
  code: number
  message: string
  data: T
}

async function unwrap<T>(p: Promise<{ data: Envelope<T> }>): Promise<T> {
  const res = await p
  const body = res.data
  if (body && body.code === 200) return body.data as T
  throw new Error(body?.message || '请求失败')
}

interface LoginPayload {
  username: string
  password: string
}

// ---------- 鉴权 ----------
export const login = (username: string, password: string) =>
  unwrap<LoginResult>(api.post('/admin/login', { username, password } as LoginPayload))
export const me = () =>
  unwrap<{ username: string; role: string; display_name: string | null }>(api.get('/admin/me'))

export interface UploadResult {
  url: string
}
export const uploadImage = async (file: File): Promise<UploadResult> => {
  const fd = new FormData()
  fd.append('file', file)
  return unwrap<UploadResult>(api.post('/admin/upload', fd))
}

// ---------- 分类 ----------
export const listCategories = () => unwrap<Category[]>(api.get('/admin/categories'))
export const createCategory = (p: Partial<Category>) => unwrap<Category>(api.post('/admin/categories', p))
export const updateCategory = (id: number, p: Partial<Category>) =>
  unwrap<Category>(api.put(`/admin/categories/${id}`, p))
export const deleteCategory = (id: number) => unwrap<{ id: number }>(api.delete(`/admin/categories/${id}`))

// ---------- 产品 ----------
export interface ProductQuery {
  category_id?: number
  brand_id?: number
  status?: number
  keyword?: string
  page?: number
  page_size?: number
}
export const listProducts = (q: ProductQuery = {}) =>
  unwrap<PageResp<Product>>(api.get('/admin/products', { params: q }))
export const getProduct = (id: number) => unwrap<Product>(api.get(`/admin/products/${id}`))
export const createProduct = (p: Partial<Product> & { specs?: ProductSpec[] }) =>
  unwrap<Product>(api.post('/admin/products', p))
export const updateProduct = (id: number, p: Partial<Product> & { specs?: ProductSpec[] }) =>
  unwrap<Product>(api.put(`/admin/products/${id}`, p))
export const deleteProduct = (id: number) => unwrap<{ id: number }>(api.delete(`/admin/products/${id}`))

// ---------- 品牌 ----------
export const listBrands = () => unwrap<Brand[]>(api.get('/admin/brands'))
export const createBrand = (p: Partial<Brand>) => unwrap<Brand>(api.post('/admin/brands', p))
export const updateBrand = (id: number, p: Partial<Brand>) => unwrap<Brand>(api.put(`/admin/brands/${id}`, p))
export const deleteBrand = (id: number) => unwrap<{ id: number }>(api.delete(`/admin/brands/${id}`))

// ---------- 新闻 ----------
export const listNews = () => unwrap<NewsItem[]>(api.get('/admin/news'))
export const createNews = (p: Partial<NewsItem>) => unwrap<NewsItem>(api.post('/admin/news', p))
export const updateNews = (id: number, p: Partial<NewsItem>) => unwrap<NewsItem>(api.put(`/admin/news/${id}`, p))
export const deleteNews = (id: number) => unwrap<{ id: number }>(api.delete(`/admin/news/${id}`))

// ---------- 案例 ----------
export const listCases = () => unwrap<CaseItem[]>(api.get('/admin/cases'))
export const createCase = (p: Partial<CaseItem>) => unwrap<CaseItem>(api.post('/admin/cases', p))
export const updateCase = (id: number, p: Partial<CaseItem>) => unwrap<CaseItem>(api.put(`/admin/cases/${id}`, p))
export const deleteCase = (id: number) => unwrap<{ id: number }>(api.delete(`/admin/cases/${id}`))

// ---------- 单页 CMS ----------
export const listPages = () => unwrap<PageItem[]>(api.get('/admin/pages'))
export const createPage = (p: Partial<PageItem>) => unwrap<PageItem>(api.post('/admin/pages', p))
export const updatePage = (id: number, p: Partial<PageItem>) => unwrap<PageItem>(api.put(`/admin/pages/${id}`, p))
export const deletePage = (id: number) => unwrap<{ id: number }>(api.delete(`/admin/pages/${id}`))

// ---------- 轮播 ----------
export const listBanners = () => unwrap<Banner[]>(api.get('/admin/banners'))
export const createBanner = (p: Partial<Banner>) => unwrap<Banner>(api.post('/admin/banners', p))
export const updateBanner = (id: number, p: Partial<Banner>) => unwrap<Banner>(api.put(`/admin/banners/${id}`, p))
export const deleteBanner = (id: number) => unwrap<{ id: number }>(api.delete(`/admin/banners/${id}`))

// ---------- 职位 ----------
export const listJobs = () => unwrap<JobItem[]>(api.get('/admin/jobs'))
export const createJob = (p: Partial<JobItem>) => unwrap<JobItem>(api.post('/admin/jobs', p))
export const updateJob = (id: number, p: Partial<JobItem>) => unwrap<JobItem>(api.put(`/admin/jobs/${id}`, p))
export const deleteJob = (id: number) => unwrap<{ id: number }>(api.delete(`/admin/jobs/${id}`))

// ---------- 询盘（处理） ----------
export const listInquiries = (q: { status?: number; type?: string } = {}) =>
  unwrap<Inquiry[]>(api.get('/admin/inquiries', { params: q }))
export const getInquiry = (id: number) => unwrap<Inquiry>(api.get(`/admin/inquiries/${id}`))
export const handleInquiry = (id: number, p: { status: number; note?: string | null }) =>
  unwrap<Inquiry>(api.put(`/admin/inquiries/${id}`, p))

// ---------- 简历投递（处理） ----------
export const listApplications = (q: { status?: number; job_id?: number } = {}) =>
  unwrap<Application[]>(api.get('/admin/applications', { params: q }))
export const getApplication = (id: number) => unwrap<Application>(api.get(`/admin/applications/${id}`))
export const handleApplication = (id: number, p: { status: number; note?: string | null }) =>
  unwrap<Application>(api.put(`/admin/applications/${id}`, p))

// ---------- 管理员（仅 superadmin） ----------
export const listAdmins = () => unwrap<AdminItem[]>(api.get('/admin/admins'))
export const createAdmin = (p: Partial<AdminItem> & { password?: string }) =>
  unwrap<AdminItem>(api.post('/admin/admins', p))
export const updateAdmin = (id: number, p: Partial<AdminItem> & { password?: string }) =>
  unwrap<AdminItem>(api.put(`/admin/admins/${id}`, p))
export const deleteAdmin = (id: number) => unwrap<{ id: number }>(api.delete(`/admin/admins/${id}`))
