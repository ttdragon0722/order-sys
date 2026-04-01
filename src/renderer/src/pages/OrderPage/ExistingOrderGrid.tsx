import { useState } from 'react'
import { Check, Plus, CheckCircle, CreditCard, X } from 'lucide-react'
import { cn, formatPrice, formatAddonCodes } from '../../lib/utils'
import type { OrderWithItems, OrderItem } from '../../../../shared/types'

interface Props {
  orders: OrderWithItems[]
  activeOrderId?: string | null
  onAddMore: (order: OrderWithItems) => void
  onCancelAddMore: () => void
  onCheckout: (order: OrderWithItems) => void
  onComplete: (orderId: string) => void
}

function getHourKey(date: Date): string {
  const d = new Date(date)
  const h = d.getHours().toString().padStart(2, '0')
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${h}`
}

function formatHourLabel(date: Date): string {
  const d = new Date(date)
  const h = d.getHours()
  const period = h < 12 ? '上午' : h < 18 ? '下午' : '晚上'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${period} ${hour12}:${d.getMinutes().toString().padStart(2, '00')}`.replace(/:\d+/, ':00')
}

export default function ExistingOrderGrid({ orders, activeOrderId, onAddMore, onCancelAddMore, onCheckout, onComplete }: Props): React.ReactElement {
  const activeOrders = orders
    .filter((o) => o.status === 'open' || o.status === 'printed' || o.status === 'paid')
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  if (activeOrders.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        尚無已成立訂單
      </div>
    )
  }

  // 按小時分組（由舊到新）
  const groups: { key: string; label: string; orders: OrderWithItems[] }[] = []
  for (const order of activeOrders) {
    const key = getHourKey(order.createdAt)
    const last = groups[groups.length - 1]
    if (last && last.key === key) {
      last.orders.push(order)
    } else {
      groups.push({ key, label: formatHourLabel(order.createdAt), orders: [order] })
    }
  }

  return (
    <div className="flex-1 overflow-auto p-3">
      <div className="flex flex-col gap-4">
        {groups.map((group, gi) => (
          <div key={group.key}>
            {/* 時間分隔標籤（第一組不加頂部線，後面的組加） */}
            <div className={cn('flex items-center gap-2 mb-3', gi > 0 && 'pt-1')}>
              {gi > 0 && <div className="flex-1 h-px bg-border" />}
              <span className="text-xs font-medium text-muted-foreground px-1 shrink-0">
                {group.label}
              </span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {group.orders.map((order) => (
                <OrderCard
                  key={order._id}
                  order={order}
                  isActive={order._id === activeOrderId}
                  onAddMore={() => onAddMore(order)}
                  onCancelAddMore={onCancelAddMore}
                  onCheckout={() => onCheckout(order)}
                  onComplete={() => onComplete(order._id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function groupItemsByBatch(items: OrderItem[]): OrderItem[][] {
  if (items.length === 0) return []
  const sorted = [...items].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  )
  const batches: OrderItem[][] = [[sorted[0]]]
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1].createdAt).getTime()
    const curr = new Date(sorted[i].createdAt).getTime()
    if (curr - prev < 60_000) {
      batches[batches.length - 1].push(sorted[i])
    } else {
      batches.push([sorted[i]])
    }
  }
  return batches
}

function OrderCard({
  order,
  isActive,
  onAddMore,
  onCancelAddMore,
  onCheckout,
  onComplete
}: {
  order: OrderWithItems
  isActive?: boolean
  onAddMore: () => void
  onCancelAddMore: () => void
  onCheckout: () => void
  onComplete: () => void
}): React.ReactElement {
  const [servedIds, setServedIds] = useState<Set<string>>(new Set())

  const typeLabel = order.type === 'dine-in' ? `桌 ${order.tableNumber ?? '-'}` : '外帶'
  const allServed = order.items.length > 0 && order.items.every((i) => servedIds.has(i._id))
  const itemBatches = groupItemsByBatch(order.items)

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

  const isPaid = order.status === 'paid'

  return (
    <div className={cn(
      'flex flex-col rounded-xl border-2 overflow-hidden transition-colors',
      isPaid
        ? 'border-green-300 dark:border-green-700 bg-green-50/50 dark:bg-green-950/20 opacity-75'
        : isActive
          ? 'border-primary ring-2 ring-primary/30 shadow-md shadow-primary/20 bg-card'
          : allServed
            ? 'border-green-400/60 bg-card'
            : 'border-border bg-card'
    )}>
      {/* 已結帳 Banner */}
      {isPaid && (
        <div className="flex items-center justify-center gap-1.5 px-3 py-1 bg-green-500/15 dark:bg-green-500/20 border-b border-green-300/60 dark:border-green-700/60">
          <CheckCircle className="h-3 w-3 text-green-600 dark:text-green-400" />
          <span className="text-xs font-semibold text-green-700 dark:text-green-400 tracking-wide">已結帳</span>
        </div>
      )}

      {/* 加點中 Banner */}
      {!isPaid && isActive && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-primary text-primary-foreground">
          <span className="text-xs font-bold tracking-wide">加點中</span>
          <button
            onClick={onCancelAddMore}
            title="取消加點"
            className="flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-primary-foreground/20 hover:bg-primary-foreground/30 transition-colors"
          >
            <X className="h-3 w-3" />
            取消加點
          </button>
        </div>
      )}

      {/* 標頭 */}
      <div className={cn(
        'flex items-center gap-2 px-3 py-2 border-b border-border',
        isPaid
          ? 'bg-green-100/60 dark:bg-green-900/20'
          : isActive
            ? 'bg-primary/10'
            : allServed
              ? 'bg-green-50 dark:bg-green-950/30'
              : 'bg-muted/40'
      )}>
        <span className="text-sm font-bold text-foreground">{typeLabel}</span>
        <span className="text-xs font-mono text-muted-foreground">#{order.orderNumber.slice(-6)}</span>
        <StatusBadge status={order.status} />
        <div className="flex-1" />
        {/* 全部打勾（只在未結帳時顯示） */}
        {!isPaid && (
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
        )}
      </div>

      {/* 品項列表（按出單批次分組） */}
      <div className="flex flex-col flex-1">
        {order.items.length === 0 ? (
          <div className="px-3 py-3 text-xs text-muted-foreground">尚無品項</div>
        ) : isPaid ? (
          // 已結帳：靜態顯示，不可互動
          <div className="flex flex-col divide-y divide-border/30">
            {order.items.map((item) => (
              <PaidItemRow key={item._id} item={item} />
            ))}
          </div>
        ) : (
          itemBatches.map((batch, batchIndex) => (
            <div key={batchIndex} className="flex flex-col">
              {batchIndex > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-orange-50 dark:bg-orange-950/20 border-y border-orange-200/60 dark:border-orange-800/40">
                  <div className="flex-1 h-px bg-orange-200 dark:bg-orange-800/60" />
                  <span className="text-[10px] font-medium text-orange-500 dark:text-orange-400 shrink-0 tracking-wide">
                    加點
                  </span>
                  <div className="flex-1 h-px bg-orange-200 dark:bg-orange-800/60" />
                </div>
              )}
              <div className="flex flex-col divide-y divide-border/50">
                {batch.map((item) => (
                  <ItemRow
                    key={item._id}
                    item={item}
                    served={servedIds.has(item._id)}
                    onToggle={() => toggleItem(item._id)}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* 底部：合計 + 操作按鈕 */}
      <div className={cn(
        'flex items-center gap-2 px-3 py-2 border-t',
        isPaid ? 'border-green-300/60 dark:border-green-700/60' : 'border-border/60'
      )}>
        <span className="text-xs text-muted-foreground">{order.items.length} 項</span>
        <span className={cn('text-sm font-bold', isPaid ? 'text-green-700 dark:text-green-400' : 'text-foreground')}>{formatPrice(order.total)}</span>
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
        <span className={cn('font-mono font-bold text-base text-foreground', served && 'line-through')}>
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
        <span className="text-sm font-bold text-foreground font-mono">×{item.quantity}</span>
        <span className="text-sm font-semibold text-foreground">{formatPrice(item.lineTotal)}</span>
      </div>
    </button>
  )
}

function PaidItemRow({ item }: { item: OrderItem }): React.ReactElement {
  const addonStr = formatAddonCodes(item.selectedAddons)
  const displayCode = item.itemCode ?? item.itemName

  return (
    <div className="flex items-center gap-2.5 px-3 py-1.5 text-left w-full">
      <div className="flex-1 min-w-0">
        <span className="font-mono font-bold text-sm text-muted-foreground">{displayCode}</span>
        {addonStr && (
          <span className="font-mono text-xs text-muted-foreground/70 ml-1">{addonStr}</span>
        )}
        {item.note && (
          <span className="text-xs text-muted-foreground/70 ml-1 italic">({item.note})</span>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-xs text-muted-foreground font-mono">×{item.quantity}</span>
        <span className="text-xs text-muted-foreground">{formatPrice(item.lineTotal)}</span>
      </div>
    </div>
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
