import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Home, ChevronDown } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { cn, formatPrice } from '../../lib/utils'
import type { MenuType, Table, OrderWithItems } from '../../../../shared/types'

interface Props {
  orderType: MenuType
  tableId: string | null
  tableNumber: string | null
  existingOrder: OrderWithItems | null
  cartSubtotal: number
  onOrderTypeChange: (type: MenuType) => void
  onTableChange: (id: string, number: string) => void
  onTableClear: () => void
}

export default function OrderTopBar({
  orderType,
  tableId,
  tableNumber,
  existingOrder,
  cartSubtotal,
  onOrderTypeChange,
  onTableChange,
  onTableClear
}: Props): React.ReactElement {
  const navigate = useNavigate()
  const [tablePickerOpen, setTablePickerOpen] = useState(false)

  const { data: tables = [] } = useQuery<Table[]>({
    queryKey: ['tables'],
    queryFn: () => window.api.tables.getAll()
  })

  const existingTotal = existingOrder?.total ?? 0
  const grandTotal = existingTotal + cartSubtotal

  return (
    <div className="flex items-center gap-3 px-4 h-14 border-b border-border bg-card shrink-0">
      {/* 返回主頁 */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => navigate('/tables')}
        title="桌位總覽"
      >
        <Home className="h-5 w-5" />
      </Button>

      {/* 內用 / 外帶 Toggle */}
      <div className="flex rounded-lg border border-border overflow-hidden text-sm font-medium">
        <button
          onClick={() => onOrderTypeChange('dine-in')}
          className={cn(
            'px-4 py-1.5 transition-colors',
            orderType === 'dine-in'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card text-foreground hover:bg-muted'
          )}
        >
          內用
        </button>
        <button
          onClick={() => onOrderTypeChange('takeout')}
          className={cn(
            'px-4 py-1.5 transition-colors',
            orderType === 'takeout'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card text-foreground hover:bg-muted'
          )}
        >
          外帶
        </button>
      </div>

      {/* 桌號選擇（內用時顯示） */}
      {orderType === 'dine-in' && (
        <div className="relative">
          <button
            onClick={() => setTablePickerOpen((v) => !v)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm transition-colors',
              tableId
                ? 'border-primary bg-accent text-accent-foreground font-semibold'
                : 'border-border bg-card text-muted-foreground hover:bg-muted'
            )}
          >
            {tableNumber ? `桌 ${tableNumber}` : '選擇桌號'}
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {tablePickerOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setTablePickerOpen(false)}
              />
              <div className="absolute top-full left-0 mt-1 z-20 bg-card border border-border rounded-xl shadow-lg p-3 min-w-[200px]">
                <div className="text-xs text-muted-foreground mb-2 px-1">選擇桌位</div>
                <div className="grid grid-cols-3 gap-1.5 max-h-60 overflow-y-auto">
                  {tables.map((t) => (
                    <button
                      key={t._id}
                      onClick={() => {
                        onTableChange(t._id, t.number)
                        setTablePickerOpen(false)
                      }}
                      className={cn(
                        'px-3 py-2 rounded-lg text-sm font-medium border transition-colors',
                        tableId === t._id
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border hover:bg-muted'
                      )}
                    >
                      {t.number}
                    </button>
                  ))}
                  {tableId && (
                    <button
                      onClick={() => {
                        onTableClear()
                        setTablePickerOpen(false)
                      }}
                      className="px-3 py-2 rounded-lg text-sm border border-destructive text-destructive hover:bg-destructive/10 transition-colors col-span-3"
                    >
                      清除桌號
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* 彈性空間 */}
      <div className="flex-1" />

      {/* 合計顯示 */}
      <div className="text-right">
        <div className="text-xs text-muted-foreground">
          {existingOrder ? '桌面合計' : '新單合計'}
        </div>
        <div className="text-lg font-bold text-foreground">
          {formatPrice(grandTotal)}
        </div>
      </div>
    </div>
  )
}
