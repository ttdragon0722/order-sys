import { Trash2, Edit2, Plus, Minus } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { cn, formatCartLabel, formatPrice } from '../../lib/utils'
import type { CartItem } from '../../../../shared/types'

interface Props {
  items: CartItem[]
  onEditItem: (item: CartItem) => void
  onRemoveItem: (tempId: string) => void
  onCancel: () => void
  onPrint: () => void
  onCheckout: () => void
  isPrinting: boolean
}

export default function NewOrderPanel({
  items,
  onEditItem,
  onRemoveItem,
  onCancel,
  onPrint,
  onCheckout,
  isPrinting
}: Props): React.ReactElement | null {
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
  const hasItems = items.length > 0

  if (!hasItems) return null

  return (
    <div className="border-b border-border bg-card shrink-0">
      {/* 標題列 */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/60">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          本次新點 {hasItems && `(${items.length})`}
        </span>
        {hasItems && (
          <span className="text-sm font-bold text-foreground">{formatPrice(subtotal)}</span>
        )}
      </div>

      {/* 品項列表 */}
      {hasItems ? (
        <div className="px-3 py-2 max-h-40 overflow-y-auto">
          <div className="flex flex-col gap-1">
            {items.map((item) => (
              <NewOrderRow
                key={item.tempId}
                item={item}
                onEdit={() => onEditItem(item)}
                onRemove={() => onRemoveItem(item.tempId)}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="px-4 py-3 text-sm text-muted-foreground">
          點選左側品項開始點餐
        </div>
      )}

      {/* 操作按鈕列 */}
      <div className="flex items-center gap-2 px-3 py-2 border-t border-border/60">
        <Button
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={!hasItems}
          className="text-destructive border-destructive/30 hover:bg-destructive/10"
        >
          取消
        </Button>
        <div className="flex-1" />
        <Button
          variant="secondary"
          size="sm"
          onClick={onPrint}
          disabled={!hasItems || isPrinting}
        >
          {isPrinting ? '出單中...' : '出單'}
        </Button>
        <Button
          size="sm"
          onClick={onCheckout}
          disabled={!hasItems && true}
          className="bg-green-600 hover:bg-green-700 text-white"
        >
          結帳
        </Button>
      </div>
    </div>
  )
}

function NewOrderRow({
  item,
  onEdit,
  onRemove
}: {
  item: CartItem
  onEdit: () => void
  onRemove: () => void
}): React.ReactElement {
  const label = formatCartLabel({
    code: item.itemCode,
    name: item.itemName,
    addons: item.selectedAddons,
    quantity: item.quantity,
    unitPrice: item.unitPrice
  })

  return (
    <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-muted group transition-colors">
      {/* 品項資訊 */}
      <div className="flex-1 min-w-0">
        <span className="text-sm font-mono font-medium text-foreground truncate block">
          {label}
        </span>
      </div>

      {/* 操作按鈕 */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onEdit}
          className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-accent-foreground transition-colors"
        >
          <Edit2 className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={onRemove}
          className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
