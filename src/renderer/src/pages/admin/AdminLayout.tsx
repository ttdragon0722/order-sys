import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Home, Tag, Package, Sliders, LayoutGrid, BarChart2, Settings, ArrowDownUp, ClipboardList } from 'lucide-react'
import { cn } from '../../lib/utils'

const NAV_ITEMS = [
  { to: '/admin/menu/categories', icon: Tag, label: '分類' },
  { to: '/admin/menu/items', icon: Package, label: '餐點' },
  { to: '/admin/menu/addons', icon: Sliders, label: '加料' },
  { to: '/admin/table-layout', icon: LayoutGrid, label: '桌位' },
  { to: '/admin/orders', icon: ClipboardList, label: '訂單' },
  { to: '/admin/reports', icon: BarChart2, label: '報表' },
  { to: '/admin/data-transfer', icon: ArrowDownUp, label: '資料' },
  { to: '/admin/settings', icon: Settings, label: '設定' }
]

export default function AdminLayout(): React.ReactElement {
  const navigate = useNavigate()

  return (
    <div className="flex h-screen bg-background">
      {/* 左側導航 */}
      <div className="w-16 flex flex-col items-center py-3 gap-1 bg-card border-r border-border">
        <button
          onClick={() => navigate('/')}
          className="w-10 h-10 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors mb-2"
          title="返回點餐"
        >
          <Home className="h-5 w-5" />
        </button>
        <div className="w-8 border-t border-border mb-1" />
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            title={label}
            className={({ isActive }) =>
              cn(
                'w-10 h-10 flex items-center justify-center rounded-lg transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )
            }
          >
            <Icon className="h-5 w-5" />
          </NavLink>
        ))}
      </div>

      {/* 主內容區 */}
      <div className="flex-1 overflow-hidden">
        <Outlet />
      </div>
    </div>
  )
}
