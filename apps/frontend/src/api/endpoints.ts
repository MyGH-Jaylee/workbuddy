// 前台 API 服务层（DEV §7 / §12）。
// 职责：统一解包后端 {code,message,data} 响应；集中声明各业务端点；
//       语言 ?lang 与 JWT 由 @hublit/api-client 拦截器自动注入，此处不重复处理。
// 注意：前台只消费「公开接口」（公开侧已本地化、JSON 列已解析为数组），不处理 _zh/_en 原值。
import api from './client'
import type {
  Brand,
  CaseDetail,
  CaseItem,
  CaseQuery,
  Category,
  InquiryPayload,
  JobDetail,
  JobItem,
  JobQuery,
  NewsDetail,
  NewsItem,
  NewsQuery,
  Page,
  PageContent,
  Product,
  ProductDetail,
  ProductQuery,
  SearchResult,
} from '../types'

// 新闻分类 id 映射，对齐 db_init.sql 种子（corp=1 企业新闻 / ind=2 行业资讯）。
// 前端用 ?tab=corp|ind 切换，由此映射到后端 category_id。
export const NEWS_CAT_ID: Record<'corp' | 'ind', number> = { corp: 1, ind: 2 }

/**
 * 将后端返回的相对资源路径（如 /uploads/xxx.png）转为可渲染地址。
 * - 绝对 http(s) URL 原样返回（外链图片）；
 * - 相对路径原样返回，开发期由 Vite proxy 的 /uploads 反代到后端 :8000。
 */
export function assetUrl(p?: string | null): string | null {
  if (!p) return null // 空值 → null，由组件渲染占位图
  if (/^https?:\/\//.test(p)) return p // 绝对地址直返
  return p // 相对路径直返（dev 走 proxy，生产走静态托管/CDN）
}

/**
 * 统一解包响应：校验 code===200，否则抛错；成功返回 data。
 * 把 axios 的 {data: Envelope} 拆成业务数据本身，调用方无需再 .data.code。
 */
async function unwrap<T>(p: Promise<{ data: any }>): Promise<T> {
  const res = await p
  const body = res.data // 后端统一包 {code,message,data}
  if (!body || body.code !== 200) {
    // 非成功：抛出后端 message，由调用方 try/catch 或组件按空态处理
    throw new Error(body?.message || 'request failed')
  }
  return body.data as T
}

// ---- 分类 / 品牌（导航与筛选用，公开侧已本地化）----
export const getCategories = () => unwrap<Category[]>(api.get('/categories'))
export const getBrands = () => unwrap<Brand[]>(api.get('/brands'))

// ---- 产品（分页 + 详情含规格）----
export const getProducts = (params: ProductQuery) =>
  unwrap<Page<Product>>(api.get('/products', { params }))
export const getProduct = (id: number) =>
  unwrap<ProductDetail>(api.get(`/products/${id}`))

// ---- 新闻（分页 + 详情含正文）----
export const getNews = (params: NewsQuery) =>
  unwrap<Page<NewsItem>>(api.get('/news', { params }))
export const getNewsDetail = (id: number) =>
  unwrap<NewsDetail>(api.get(`/news/${id}`))

// ---- 案例（分页 + 详情含正文；tags 已是数组）----
export const getCases = (params: CaseQuery) =>
  unwrap<Page<CaseItem>>(api.get('/cases', { params }))
export const getCaseDetail = (id: number) =>
  unwrap<CaseDetail>(api.get(`/cases/${id}`))

// ---- 职位（分页 + 详情含描述）----
export const getJobs = (params: JobQuery) =>
  unwrap<Page<JobItem>>(api.get('/jobs', { params }))
export const getJobDetail = (id: number) =>
  unwrap<JobDetail>(api.get(`/jobs/${id}`))

// ---- 单页 CMS（about / brand / contact）----
export const getPage = (slug: string) =>
  unwrap<PageContent>(api.get(`/pages/${slug}`))

// ---- 全站搜索（产品 + 案例 + 新闻 三组结果）----
export const search = (q: string) =>
  unwrap<SearchResult>(api.get('/search', { params: { q } }))

// ---- 询盘 / 简历投递（公开提交闭环，前台无需登录）----
export const postInquiry = (payload: InquiryPayload) =>
  unwrap<{ id: number; status: number }>(api.post('/inquiries', payload))
// 投递走 multipart（含 resume 文件），由调用方构造 FormData
export const postApplication = (form: FormData) =>
  unwrap<{ id: number; status: number }>(api.post('/applications', form))
