// 全局轻量状态（Zustand）。两个相互独立的 store：
// - useUI：瞬时 UI 开关（搜索浮层 / 移动端抽屉），无需持久化；
// - useMeta：产品中心筛选所需的「分类 + 品牌」元数据，拉取一次缓存复用，
//   后端不可用时降级为空，组件按空态渲染（不阻塞页面）。
import { create } from 'zustand'
import { getBrands, getCategories } from './api/endpoints'
import type { Brand, Category } from './types'

// ---- 瞬时 UI 状态 ----
interface UIState {
  searchOpen: boolean // 搜索浮层是否展开
  mobileOpen: boolean // 移动端导航抽屉是否展开
  setSearchOpen: (v: boolean) => void
  setMobileOpen: (v: boolean) => void
}

export const useUI = create<UIState>((set) => ({
  searchOpen: false,
  mobileOpen: false,
  setSearchOpen: (v) => set({ searchOpen: v }), // 开/关搜索浮层
  setMobileOpen: (v) => set({ mobileOpen: v }), // 开/关移动抽屉
}))

// ---- 元数据（分类 / 品牌）：加载一次缓存 ----
interface MetaState {
  categories: Category[] | null // null = 未加载；[] = 已加载但为空
  brands: Brand[] | null
  loaded: boolean // 防重复拉取的哨兵
  load: () => Promise<void>
}

export const useMeta = create<MetaState>((set, get) => ({
  categories: null,
  brands: null,
  loaded: false,
  load: async () => {
    if (get().loaded) return // 已加载过则不再请求（整页复用）
    try {
      // 并发拉取分类与品牌，成功后置位
      const [categories, brands] = await Promise.all([getCategories(), getBrands()])
      set({ categories, brands, loaded: true })
    } catch {
      // 后端不可用：标记已加载 + 保持空，组件按空态渲染（不抛错阻断页面）
      set({ loaded: true })
    }
  },
}))
