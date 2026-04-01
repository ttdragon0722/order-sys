import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Settings, BarChart2, Plus, Key, UtensilsCrossed } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { useCartStore } from '../../store/cartStore'
import { cn, formatPrice } from '../../lib/utils'
import { toast } from '../../hooks/useToast'
import type { Table, TableWithStatus, OrderWithItems } from '../../../../shared/types'

export default function MainPage(): React.ReactElement {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const cartStore = useCartStore()

  const { data: tables = [] } = useQuery<Table[]>({
    queryKey: ['tables'],
    queryFn: () => window.api.tables.getAll()
  })

  const { data: activeOrders = [] } = useQuery<OrderWithItems[]>({
    queryKey: ['orders', 'active'],
    queryFn: () => window.api.orders.getActive(),
    refetchInterval: 15_000
  })

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => window.api.settings.get()
  })

  // 計算桌位狀態
  const tablesWithStatus: TableWithStatus[] = tables.map((table) => {
    const order = activeOrders.find(
      (o) => o.tableId === table._id && (o.status === 'open' || o.status === 'printed' || o.status === 'paid')
    )
    let status: TableWithStatus['status'] = 'empty'
    if (order) {
      status = order.status === 'paid' ? 'checkout' : 'occupied'
    }
    return {
      ...table,
      status,
      activeOrderId: order?._id,
      occupiedSince: order ? new Date(order.createdAt) : undefined,
      totalAmount: order?.total
    }
  })

  const completeMutation = useMutation({
    mutationFn: (orderId: string) => window.api.orders.complete(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      toast({ title: '訂單已完成', variant: 'success' })
    }
  })

  function handleTableClick(table: TableWithStatus): void {
    cartStore.setOrderType('dine-in')
    if (table.status !== 'empty' && table.activeOrderId) {
      cartStore.setExistingOrder(table.activeOrderId)
    } else {
      cartStore.setExistingOrder(null)
      cartStore.clearCart()
    }
    cartStore.setTable(table._id, table.number)
    navigate('/')
  }

  function handleNewTakeout(): void {
    cartStore.setOrderType('takeout')
    cartStore.setExistingOrder(null)
    cartStore.clearCart()
    cartStore.clearTable()
    navigate('/')
  }

  const rows = settings?.tableGridRows ?? 5
  const cols = settings?.tableGridCols ?? 7

  // 建立網格 cells map
  const tableByCell = new Map<string, TableWithStatus>()
  for (const table of tablesWithStatus) {
    for (const cell of table.cells) {
      tableByCell.set(`${cell.row}-${cell.col}`, table)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* 頂部列 */}
      <div className="flex items-center justify-between px-6 h-14 border-b border-border bg-card shrink-0">
        <h1 className="text-lg font-bold text-foreground">
          {settings?.restaurantName ?? 'POS 系統'}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/')}>
            <UtensilsCrossed className="h-4 w-4 mr-1.5" />
            點餐
          </Button>
          <Button variant="outline" size="sm" onClick={handleNewTakeout}>
            <Plus className="h-4 w-4 mr-1.5" />
            外帶單
          </Button>
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin/reports')} title="報表">
            <BarChart2 className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin/settings')} title="設定">
            <Settings className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => navigate('/license')} title="授權">
            <Key className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* 桌位網格 */}
      <div className="flex-1 overflow-auto p-6">
        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(120px, 1fr))`,
            gridAutoRows: 'minmax(96px, auto)'
          }}
        >
          {/* 空格占位（明確位置） */}
          {Array.from({ length: rows * cols }, (_, idx) => {
            const row = Math.floor(idx / cols)
            const col = idx % cols
            const key = `${row}-${col}`
            if (tableByCell.has(key)) return null
            return (
              <div
                key={key}
                className="rounded-xl border border-dashed border-border/40 bg-muted/20"
                style={{ gridRow: row + 1, gridColumn: col + 1 }}
              />
            )
          })}

          {/* 桌位 Card（含 row/col span） */}
          {tablesWithStatus.map((table) => {
            const allRows = table.cells.map((c) => c.row)
            const allCols = table.cells.map((c) => c.col)
            const minRow = Math.min(...allRows)
            const minCol = Math.min(...allCols)
            const rowSpan = Math.max(...allRows) - minRow + 1
            const colSpan = Math.max(...allCols) - minCol + 1
            return (
              <TableCard
                key={table._id}
                table={table}
                gridStyle={{
                  gridRow: `${minRow + 1} / span ${rowSpan}`,
                  gridColumn: `${minCol + 1} / span ${colSpan}`
                }}
                onClick={() => handleTableClick(table)}
                onComplete={
                  table.status === 'checkout' && table.activeOrderId
                    ? () => completeMutation.mutate(table.activeOrderId!)
                    : undefined
                }
              />
            )
          })}
        </div>
      </div>

      {/* 外帶訂單列表 */}
      <TakeoutPanel
        orders={activeOrders.filter((o) => o.type === 'takeout')}
        onOpen={(order) => {
          cartStore.setOrderType('takeout')
          cartStore.setExistingOrder(order._id)
          cartStore.clearCart()
          cartStore.clearTable()
          navigate('/')
        }}
        onComplete={(orderId) => completeMutation.mutate(orderId)}
      />
    </div>
  )
}

function TableCard({
  table,
  onClick,
  onComplete,
  gridStyle
}: {
  table: TableWithStatus | null
  onClick?: () => void
  onComplete?: () => void
  gridStyle?: React.CSSProperties
}): React.ReactElement {
  if (!table) {
    return <div className="rounded-xl border border-dashed border-border/40 bg-muted/20" style={gridStyle} />
  }

  const statusColors = {
    empty: 'border-border bg-card hover:border-primary/50 hover:shadow-md',
    occupied: 'border-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:shadow-md',
    checkout: 'border-green-400 bg-green-50 dark:bg-green-950/40'
  }

  return (
    <button
      onClick={onClick}
      style={gridStyle}
      className={cn(
        'h-full min-h-24 rounded-xl border-2 p-3 text-left transition-all w-full',
        statusColors[table.status]
      )}
    >
      <div className="flex items-start justify-between mb-1">
        <span className="text-base font-bold text-foreground">{table.number}</span>
        {table.status === 'checkout' && onComplete && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onComplete()
            }}
            className="text-xs px-1.5 py-0.5 rounded bg-green-600 text-white hover:bg-green-700"
          >
            完成
          </button>
        )}
      </div>
      {table.status !== 'empty' && (
        <div className="text-xs text-muted-foreground">
          <div>{formatPrice(table.totalAmount ?? 0)}</div>
          {table.occupiedSince && (
            <div>{formatElapsed(table.occupiedSince)}</div>
          )}
        </div>
      )}
    </button>
  )
}

function TakeoutPanel({
  orders,
  onOpen,
  onComplete
}: {
  orders: OrderWithItems[]
  onOpen: (order: OrderWithItems) => void
  onComplete: (orderId: string) => void
}): React.ReactElement | null {
  const active = orders.filter((o) => o.status !== 'completed' && o.status !== 'voided')
  if (active.length === 0) return null

  return (
    <div className="border-t border-border bg-card px-6 py-3">
      <div className="text-xs font-semibold text-muted-foreground mb-2">外帶訂單</div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {active.map((order) => (
          <button
            key={order._id}
            onClick={() => onOpen(order)}
            className="shrink-0 px-4 py-2 rounded-lg border border-border hover:border-primary hover:bg-accent text-sm transition-colors"
          >
            <div className="font-mono font-semibold">{order.orderNumber.slice(-6)}</div>
            <div className="text-xs text-muted-foreground">{formatPrice(order.total)}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

function formatElapsed(since: Date): string {
  const mins = Math.floor((Date.now() - since.getTime()) / 60000)
  if (mins < 60) return `${mins} 分鐘`
  return `${Math.floor(mins / 60)}h ${mins % 60}m`
}
