import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useToastManager } from './hooks/useToast'
import { ToastProvider, ToastViewport, Toast, ToastTitle, ToastClose } from './components/ui/Toast'

// Pages
import MainPage from './pages/MainPage'
import OrderPage from './pages/OrderPage'
import AdminLayout from './pages/admin/AdminLayout'
import CategoriesPage from './pages/admin/CategoriesPage'
import ItemsPage from './pages/admin/ItemsPage'
import AddonsPage from './pages/admin/AddonsPage'
import TableLayoutPage from './pages/admin/TableLayoutPage'
import ReportsPage from './pages/admin/ReportsPage'
import SettingsPage from './pages/admin/SettingsPage'
import LicensePage from './pages/LicensePage'

export default function App(): React.ReactElement {
  const { toasts, dismiss, subscribe } = useToastManager()

  useEffect(() => {
    return subscribe(() => {})
  }, [subscribe])

  return (
    <ToastProvider>
      <Routes>
        {/* 主畫面：點餐介面 */}
        <Route path="/" element={<OrderPage />} />
        {/* 桌位總覽 */}
        <Route path="/tables" element={<MainPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="menu/categories" replace />} />
          <Route path="menu" element={<Navigate to="categories" replace />} />
          <Route path="menu/categories" element={<CategoriesPage />} />
          <Route path="menu/items" element={<ItemsPage />} />
          <Route path="menu/addons" element={<AddonsPage />} />
          <Route path="table-layout" element={<TableLayoutPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="/license" element={<LicensePage />} />
      </Routes>

      {/* Toast 通知 */}
      {toasts.map((t) => (
        <Toast key={t.id} variant={t.variant} open>
          <ToastTitle>{t.title}</ToastTitle>
          <ToastClose onClick={() => dismiss(t.id)} />
        </Toast>
      ))}
      <ToastViewport />
    </ToastProvider>
  )
}
