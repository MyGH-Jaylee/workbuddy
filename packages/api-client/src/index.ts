import axios from 'axios'

// 共享请求封装（DEV §9.1 / §12）。baseURL 走 Vite proxy /api → 后端 :8000。
// 拦截器统一注入语言偏好（?lang=）与 JWT（登录后存 localStorage）。
export const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const lang = localStorage.getItem('hublit_lang') || 'zh'
  config.params = { ...config.params, lang }
  const token = localStorage.getItem('hublit_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('hublit_token')
      // 后台据此登出并跳登录页（前台为公开站点，不监听该事件）
      window.dispatchEvent(new Event('hublit:unauthorized'))
    }
    return Promise.reject(err)
  },
)

export default api
