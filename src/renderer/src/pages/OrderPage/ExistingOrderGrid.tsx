import { useState } from 'react'
import { Check, Plus, CheckCircle, CreditCard } from 'lucide-react'
import { cn, formatPrice, formatAddonCodes } from '../../lib/utils'
import type { OrderWithItems, OrderItem } from '../../../../shared/types'

interface Props {
  orders: OrderWithItems[]
  activeOrderId?: string | null
  onAddMore: (order: OrderWithItems) => void
  onCheckout: (order: OrderWithItems) => void
  onComplete: (orderId: string) => void
}

export default function ExistingOrderGrid({ orders, activeOrderId, onAddMore, onCheckout, onComplete }: Props): React.ReactElement {
  const activeOrders = orders.filter(
    (o) => o.status === 'open' || o.status === 'printed' || o.status === 'paid'
  )

  if (activeOrders.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        尚無已成立訂單
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-auto p-3">
      <div className="grid grid-cols-2 gap-3">
        {activeOrders.map((order) => (
          <OrderCard
            key={order._id}
            order={order}
            isActive={order._id === activeOrderId}
            onAddMore={() => onAddMore(order)}
            onCheckout={() => onCheckout(order)}
            onComplete={() => onComplete(order._id)}
          />
        ))}
      </div>
    </div>
  )
}

function OrderCard({
  order,
  isActive,
  onAddMore,
  onCheckout,
  onComplete
}: {
  order: OrderWithItems
  isActive?: boolean
  onAddMore: () => void
  onCheckout: () => void
  onComplete: () => void
}): React.ReactElement {
  const [servedIds, setServedIds] = useState<Set<string>>(new Set())

  const typeLabel = order.type === 'dine-in' ? `桌 ${order.tableNumber ?? '-'}` : '外帶'
  const allServed = order.items.length > 0 && order.items.every((i) => servedIds.has(i._id))

  function toggleItem(itemId: string): void {
    setServedIds((prev) => {
      const next = new Set(prev)
      if (next.has(itemId)) next.delete(itemId)
      else next.add(itemId)
      return next
    })
  }

  function toggleAll(): void {
    if (allServed) setServedIds(new Set())
    else setServedIds(new Set(order.items.map((i) => i._id)))
  }

  const canAddMore = order.status === 'open' || order.status === 'printed'
  const canCheckout = order.status === 'open' || order.status === 'printed'
  const canComplete = order.status === 'paid'

  return (
    <div className={cn(
      'flex flex-col rounded-xl border-2 bg-card overflow-hidden transition-colors',
      isActive
        ? 'border-primary ring-2 ring-primary/30'
        : allServed
          ? 'border-green-400/60'
          : 'border-border'
    )}>
      {/* 標頭 */}
      <div className={cn(
        'flex items-center gap-2 px-3 py-2 border-b border-border',
        isActive ? 'bg-primary/10' : allServed ? 'bg-green-50 dark:bg-green-950/30' : 'bg-muted/40'
      )}>
        <span className="text-sm font-bold text-foreground">{typeLabel}</span>
        <span className="text-xs font-mono text-muted-foreground">#{order.orderNumber.slice(-6)}</span>
        <StatusBadge status={order.status} />
        {isActive && (
          <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold bg-primary text-primary-foreground">
            加點中
          </span>
        )}
        <div className="flex-1" />
        {/* 全部打勾 */}
        <button
          onClick={toggleAll}
          title={allServed ? '取消全部' : '全部出餐'}
          className={cn(
            'w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors shrink-0',
            allServed ? 'border-green-500 bg-green-500 text-white' : 'border-border hover:border-green-400'
          )}
        >
          {allServed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </button>
      </div>

      {/* 品項列表 */}
      <div className="flex flex-col divide-y divide-border/50 flex-1">
        {order.items.length === 0 ? (
          <div className="px-3 py-3 text-xs text-muted-foreground">尚無品項</div>
        ) : (
          order.items.map((item) => (
            <ItemRow
              key={item._id}
              item={item}
              served={servedIds.has(item._id)}
              onToggle={() => toggleItem(item._id)}
            />
          ))
        )}
      </div>

      {/* 底部：合計 + 操作按鈕 */}
      <div className="flex items-center gap-2 px-3 py-2 border-t border-border/60">
        <span className="text-xs text-muted-foreground">{order.items.length} 項</span>
        <span className="text-sm font-bold text-foreground">{formatPrice(order.total)}</span>
        <div className="flex-1" />

        {canAddMore && (
          <button
            onClick={onAddMore}
            className={cn(
              'flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors',
              isActive
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-primary/40 text-primary hover:bg-primary/10'
            )}
          >
            <Plus className="h-3 w-3" />
            {isActive ? '加點中' : '加點'}
          </button>
        )}

        {canCheckout && (
          <button
            onClick={onCheckout}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
          >
            <CreditCard className="h-3 w-3" />
            結帳
          </button>
        )}

        {canComplete && (
          <button
            onClick={onComplete}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
          >
            <CheckCircle className="h-3 w-3" />
            完成
          </button>
        )}
      </div>
    </div>
  )
}

function ItemRow({
  item,
  served,
  onToggle
}: {
  item: OrderItem
  served: boolean
  onToggle: () => void
}): React.ReactElement {
  const addonStr = formatAddonCodes(item.selectedAddons)
  const displayCode = item.itemCode ?? item.itemName

  return (
    <button
      onClick={onToggle}
      className={cn(
        'flex items-center gap-2.5 px-3 py-2 text-left w-full transition-colors hover:bg-muted/50 group',
        served && 'opacity-50'
      )}
    >
      {/* 打勾框 */}
      <div className={cn(
        'w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors',
        served ? 'border-green-500 bg-green-500 text-white' : 'border-border group-hover:border-green-400'
      )}>
        {served && <Check className="h-3 w-3 stroke-[3]" />}
      </div>

      {/* 品項資訊 */}
      <div className="flex-1 min-w-0">
        <span className={cn('font-mono font-semibold text-sm text-foreground', served && 'line-through')}>
          {displayCode}
        </span>
        {addonStr && (
          <span className="font-mono text-xs text-muted-foreground ml-1">{addonStr}</span>
        )}
        {item.note && (
          <span className="text-xs text-muted-foreground ml-1 italic">({item.note})</span>
        )}
      </div>

      {/* 數量 × 金額 */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-xs text-muted-foreground font-mono">×{item.quantity}</span>
        <span className="text-sm font-semibold text-foreground">{formatPrice(item.lineTotal)}</span>
      </div>
    </button>
  )
}

function StatusBadge({ status }: { status: string }): React.ReactElement {
  const map: Record<string, { label: string; color: string }> = {
    open:    { label: '開單',  color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300' },
    printed: { label: '已出單', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' },
    paid:    { label: '已結帳', color: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' }
  }
  const info = map[status] ?? { label: status, color: 'bg-muted text-muted-foreground' }
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${info.color}`}>
      {info.label}
    </span>
  )
}
