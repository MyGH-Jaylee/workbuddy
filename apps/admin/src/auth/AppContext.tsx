// 后台全局上下文（UIUX §6.1）：鉴权 + 角色 + 语言切换。
//
// 职责：
// 1) 持有 token/role/user/lang，并写入 localStorage——刷新页面后仍保持登录态；
// 2) 提供 login / logout：login 调 /admin/login 拿 token 后存盘并跳首页；logout 清空并回登录页；
// 3) 监听 api-client 在收到 401 时派发的 'hublit:unauthorized' 事件，自动登出回登录页
//    （令牌过期/被改密时，下一次请求即触发，避免用户停在报错页）；
// 4) 提供 t(key) 文案函数，随 lang 切换即时刷新后台界面文字。
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import * as api from '../api/admin'
import { translate, type Lang } from '../i18n'

// 当前登录用户信息（仅展示用，不含敏感字段）
interface UserInfo {
  username: string
  display_name: string | null
}

// 上下文对外暴露的值
interface AppContextValue {
  token: string | null
  role: string | null
  user: UserInfo | null
  lang: Lang
  setLang: (l: Lang) => void
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  t: (key: string) => string
}

const AppContext = createContext<AppContextValue | null>(null)

// localStorage 键名（与共享 api-client 读 token 的键一致）
const TOKEN_KEY = 'hublit_token'
const ROLE_KEY = 'hublit_role'
const USER_KEY = 'hublit_user'
const LANG_KEY = 'hublit_lang'

export function AppProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  // 初始值从 localStorage 读取——保证刷新后仍登录（token 持久化保活）
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [role, setRole] = useState<string | null>(() => localStorage.getItem(ROLE_KEY))
  const [user, setUser] = useState<UserInfo | null>(() => {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as UserInfo) : null
  })
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem(LANG_KEY) as Lang) || 'zh')

  // 切换语言：写入 localStorage（共享 api-client 也读此键注入 ?lang=）+ 更新状态触发重渲染
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(LANG_KEY, l)
    setLangState(l)
  }, [])

  // 登出：清空三项持久化 + 重置状态 + 跳登录页
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ROLE_KEY)
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setRole(null)
    setUser(null)
    navigate('/login')
  }, [navigate])

  // 登录：调后端拿 token/role/username → 持久化 → 更新状态 → 跳首页
  const login = useCallback(
    async (username: string, password: string) => {
      const res = await api.login(username, password) // 失败抛错，由 Login 页 message 提示
      localStorage.setItem(TOKEN_KEY, res.token)
      localStorage.setItem(ROLE_KEY, res.role)
      const info: UserInfo = { username: res.username, display_name: null }
      localStorage.setItem(USER_KEY, JSON.stringify(info))
      setToken(res.token)
      setRole(res.role)
      setUser(info)
      navigate('/')
    },
    [navigate],
  )

  // 监听 401 自动登出：api-client 收到 401 时 dispatch('hublit:unauthorized')，
  // 此处捕获 → logout() → 跳 /login。组件挂载时注册、卸载时移除，避免重复/泄漏。
  useEffect(() => {
    const onUnauthorized = () => logout()
    window.addEventListener('hublit:unauthorized', onUnauthorized)
    return () => window.removeEventListener('hublit:unauthorized', onUnauthorized)
  }, [logout])

  // 文案函数：随 lang 变化重新生成（useCallback 依赖 lang），切换语言后所有用 t() 的组件重渲染
  const t = useCallback((key: string) => translate(lang, key), [lang])

  // 聚合上下文值；依赖变化时才生成新对象，避免无谓重渲染
  const value = useMemo<AppContextValue>(
    () => ({ token, role, user, lang, setLang, login, logout, t }),
    [token, role, user, lang, setLang, login, logout, t],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// 消费钩子：必须在 AppProvider 内使用，否则抛错（开发期早暴露误用）
export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
