import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronRight, Ban } from 'lucide-react'
import {
  startOfDay, endOfDay,
  startOfWeek, endOfWeek,
  startOfMonth, endOfMonth,
  format
} from 'date-fns'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from '../../components/ui/Dialog'
import { cn, formatPrice } from '../../lib/utils'
import { toast } from '../../hooks/useToast'
import type { OrderWithItems, OrderStatus, DateRange } from '../../../../shared/types'

// ─── Constants ────────────────────────────────────────────────────────────────

type RangeKey = 'today' | 'week' | 'month'
type StatusFilter = 'all' | 'active' | 'paid' | 'completed' | 'voided'

const RANGE_LABELS: { key: RangeKey; label: string }[] = [
  { key: 'today', label: '今日' },
  { key: 'week', label: '本週' },
  { key: 'month', label: '本月' }
]

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '進行中' },
  { key: 'paid', label: '已付款' },
  { key: 'completed', label: '已完成' },
  { key: 'voided', label: '已退單' }
]

const STATUS_CONFIG: Record<OrderStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  open:      { label: '開單中', variant: 'default' },
  printed:   { label: '已出單', variant: 'secondary' },
  paid:      { label: '已付款', variant: 'outline' },
  completed: { label: '已完成', variant: 'outline' },
  voided:    { label: '已退單', variant: 'destructive' }
}

const PAYMENT_LABELS: Record<string, string> = {
  cash: '現金',
  card: '刷卡',
  mobile: '行動支付'
}

function getRange(key: RangeKey): DateRange {
  const now = new Date()
  switch (key) {
    case 'today': return { start: startOfDay(now), end: endOfDay(now) }
    case 'week':  return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }
    case 'month': return { start: startOfMonth(now), end: endOfMonth(now) }
  }
}

function matchesFilter(order: OrderWithItems, filter: StatusFilter): boolean {
  switch (filter) {
    case 'all':       return true
    case 'active':    return order.status === 'open' || order.status === 'printed'
    case 'paid':      return order.status === 'paid'
    case 'completed': return order.status === 'completed'
    case 'voided':    return order.status === 'voided'
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function OrdersPage(): React.ReactElement {
  const [rangeKey, setRangeKey] = useState<RangeKey>('today')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [voidTarget, setVoidTarget] = useState<OrderWithItems | null>(null)
  const [voiding, setVoiding] = useState(false)

  const queryClient = useQueryClient()
  const range = getRange(rangeKey)

  const { data: orders = [], isLoading } = useQuery<OrderWithItems[]>({
    queryKey: ['orders:queryAll', rangeKey],
    queryFn: () => window.api.orders.queryAll(range)
  })

  const filtered = orders.filter((o) => matchesFilter(o, statusFilter))

  async function handleVoid(): Promise<void> {
    if (!voidTarget) return
    setVoiding(true)
    try {
      await window.api.orders.void(voidTarget._id)
      await queryClient.invalidateQueries({ queryKey: ['orders:queryAll', rangeKey] })
      toast({ title: `訂單 ${voidTarget.orderNumber} 已退單`, variant: 'success' })
      setVoidTarget(null)
    } catch {
      toast({ title: '退單失敗，請重試', variant: 'destructive' })
    } finally {
      setVoiding(false)
    }
  }

  function toggleExpand(id: string): void {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* 頂部列 */}
      <div className="flex items-center justify-between px-6 h-14 border-b border-border bg-card shrink-0">
        <h2 className="text-xl font-bold">訂單管理</h2>
        <div className="flex rounded-lg border border-border overflow-hidden text-sm">
          {RANGE_LABELS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setRangeKey(key)}
              className={cn(
                'px-4 py-1.5 transition-colors',
                rangeKey === key
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted text-foreground'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 狀態篩選 */}
      <div className="flex items-center gap-2 px-6 py-3 border-b border-border bg-card shrink-0">
        {STATUS_FILTERS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setStatusFilter(key)}
            className={cn(
              'px-3 py-1 rounded-full text-sm transition-colors',
              statusFilter === key
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:text-foreground'
            )}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto text-sm text-muted-foreground">
          共 {filtered.length} 筆
        </span>
      </div>

      {/* 訂單列表 */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
            載入中...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
            無訂單資料
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((order) => (
              <OrderRow
                key={order._id}
                order={order}
                expanded={expandedId === order._id}
                onToggle={() => toggleExpand(order._id)}
                onVoid={() => setVoidTarget(order)}
              />
            ))}
          </div>
        )}
      </div>

      {/* 退單確認 Dialog */}
      <Dialog open={!!voidTarget} onOpenChange={(open) => { if (!open) setVoidTarget(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>確認退單</DialogTitle>
          </DialogHeader>
          {voidTarget && (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground space-y-1">
                <p>訂單編號：<span className="font-medium text-foreground">{voidTarget.orderNumber}</span></p>
                <p>金額：<span className="font-medium text-foreground">{formatPrice(voidTarget.total)}</span></p>
                <p className="text-destructive font-medium mt-2">退單後無法復原，確定要繼續嗎？</p>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setVoidTarget(null)} disabled={voiding}>
                  取消
                </Button>
                <Button variant="destructive" onClick={handleVoid} disabled={voiding}>
                  {voiding ? '處理中...' : '確認退單'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ─── OrderRow ─────────────────────────────────────────────────────────────────

interface OrderRowProps {
  order: OrderWithItems
  expanded: boolean
  onToggle: () => void
  onVoid: () => void
}

function OrderRow({ order, expanded, onToggle, onVoid }: OrderRowProps): React.ReactElement {
  const config = STATUS_CONFIG[order.status]
  const canVoid = order.status !== 'voided'

  return (
    <div className="bg-background hover:bg-muted/30 transition-colors">
      {/* 主列 */}
      <div className="flex items-center gap-3 px-6 py-3">
        <button
          onClick={onToggle}
          className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
        >
          {expanded
            ? <ChevronDown className="h-4 w-4" />
            : <ChevronRight className="h-4 w-4" />}
        </button>

        <div className="w-36 shrink-0">
          <div className="text-sm font-medium truncate">{order.orderNumber}</div>
          <div className="text-xs text-muted-foreground">
            {format(new Date(order.createdAt), 'HH:mm')}
          </div>
        </div>

        <div className="w-20 shrink-0 text-sm text-muted-foreground">
          {order.type === 'dine-in'
            ? (order.tableNumber ? `桌 ${order.tableNumber}` : '內用')
            : '外帶'}
        </div>

        <div className="w-24 shrink-0">
          <Badge variant={config.variant}>{config.label}</Badge>
        </div>

        <div className="flex-1 text-sm text-muted-foreground">
          {order.paymentMethod ? PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod : '—'}
        </div>

        <div className="w-24 text-right shrink-0">
          <span className={cn(
            'text-sm font-semibold',
            order.status === 'voided' ? 'line-through text-muted-foreground' : 'text-foreground'
          )}>
            {formatPrice(order.total)}
          </span>
        </div>

        <div className="w-20 flex justify-end shrink-0">
          {canVoid && (
            <button
              onClick={(e) => { e.stopPropagation(); onVoid() }}
              title="退單"
              className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Ban className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 展開：品項明細 */}
      {expanded && (
        <div className="px-6 pb-3 ml-7 space-y-1">
          {order.items.length === 0 ? (
            <div className="text-xs text-muted-foreground py-1">無品項資料</div>
          ) : (
            order.items.map((item) => (
              <div key={item._id} className="flex items-start gap-2 text-sm py-0.5">
                <span className="text-muted-foreground w-6 text-right shrink-0">
                  ×{item.quantity}
                </span>
                <div className="flex-1 min-w-0">
                  <span className="font-medium">{item.itemName}</span>
                  {item.selectedAddons.length > 0 && (
                    <span className="text-xs text-muted-foreground ml-1.5">
                      ({item.selectedAddons.map((a) => a.addonOptionName).join('、')})
                    </span>
                  )}
                </div>
                <span className="text-muted-foreground shrink-0">{formatPrice(item.lineTotal)}</span>
              </div>
            ))
          )}
          {(order.discount != null && order.discount > 0) && (
            <div className="flex justify-between text-sm text-muted-foreground pt-1 border-t border-border">
              <span>折扣</span>
              <span>-{formatPrice(order.discount)}</span>
            </div>
          )}
          {order.note && (
            <div className="text-xs text-muted-foreground pt-1">備註：{order.note}</div>
          )}
        </div>
      )}
    </div>
  )
}
