// 后台路由（UIUX §6.1）：登录页 + 受保护布局（侧栏/顶栏）；editor 经路由/菜单双重限制用户权限页。
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './auth/AppContext'
import { AppShell } from './components/AppShell'
import { Login } from './views/Login'
import { Dashboard } from './views/Dashboard'
import { Products } from './views/Products'
import { Brands } from './views/Brands'
import { News } from './views/News'
import { Cases } from './views/Cases'
import { Pages } from './views/Pages'
import { Banners } from './views/Banners'
import { Inquiries } from './views/Inquiries'
import { Jobs } from './views/Jobs'
import { Applications } from './views/Applications'
import { Admins } from './views/Admins'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { token } = useApp()
  return token ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="brands" element={<Brands />} />
            <Route path="news" element={<News />} />
            <Route path="cases" element={<Cases />} />
            <Route path="pages" element={<Pages />} />
            <Route path="banners" element={<Banners />} />
            <Route path="inquiries" element={<Inquiries />} />
            <Route path="jobs" element={<Jobs />} />
            <Route path="applications" element={<Applications />} />
            <Route path="admins" element={<Admins />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AppProvider>
    </BrowserRouter>
  )
}
