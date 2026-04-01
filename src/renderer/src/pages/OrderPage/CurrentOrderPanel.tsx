import { Trash2, Edit2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { cn, formatCartLabel, formatPrice } from '../../lib/utils'
import AddonForm from './AddonForm'
import type { CartItem, AddonGroup, AddonOption, SelectedAddon } from '../../../../shared/types'
import type { PendingItem } from './index'

interface EditingState {
  pendingItem: PendingItem
  editingCartItem: CartItem
  groups: AddonGroup[]
  options: AddonOption[]
  onConfirm: (addons: SelectedAddon[], quantity: number, note?: string) => void
  onCancelEdit: () => void
}

interface Props {
  items: CartItem[]
  existingTotal: number
  editingState: EditingState | null
  onEditItem: (item: CartItem) => void
  onRemoveItem: (tempId: string) => void
  onCancel: () => void
  onPrint: () => void
  onCheckout: () => void
  isPrinting: boolean
}

export default function CurrentOrderPanel({
  items,
  existingTotal,
  editingState,
  onEditItem,
  onRemoveItem,
  onCancel,
  onPrint,
  onCheckout,
  isPrinting
}: Props): React.ReactElement {
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
  const grandTotal = existingTotal + subtotal
  const hasExisting = existingTotal > 0

  return (
    <div className="flex flex-col w-64 border-r border-border bg-card shrink-0 overflow-hidden">
      {/* 標題 */}
      <div className="flex items-center justify-between px-4 h-10 border-b border-border shrink-0">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          本次新點
        </span>
        <span className="text-xs font-bold text-muted-foreground">({items.length})</span>
      </div>

      {/* 品項列表（flex-1，有 AddonForm 時縮小讓位） */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2">
        <div className="flex flex-col gap-0.5">
          {items.map((item) => (
            <CurrentOrderRow
              key={item.tempId}
              item={item}
              isEditing={editingState?.editingCartItem.tempId === item.tempId}
              onEdit={() => onEditItem(item)}
              onRemove={() => onRemoveItem(item.tempId)}
            />
          ))}
        </div>
      </div>

      {/* 加料編輯面板（小計上方，編輯時展開） */}
      {editingState && (
        <div className="shrink-0 max-h-60 flex flex-col border-t border-border bg-muted/30">
          <div className="flex items-center gap-2 px-4 py-2 border-b border-border shrink-0">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              編輯
            </span>
            <span className="text-sm font-medium text-foreground truncate">
              {editingState.pendingItem.item.code ?? editingState.pendingItem.item.name}
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <AddonForm
              editingCartItem={editingState.editingCartItem}
              groups={editingState.groups}
              options={editingState.options}
              onConfirm={editingState.onConfirm}
              onCancel={editingState.onCancelEdit}
            />
          </div>
        </div>
      )}

      {/* 金額區 */}
      <div className="px-4 py-3 border-t border-border space-y-1.5 shrink-0">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">本單小計</span>
          <span className="font-semibold text-foreground">{formatPrice(subtotal)}</span>
        </div>
        {hasExisting && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">桌面合計</span>
            <span className="font-bold text-foreground">{formatPrice(grandTotal)}</span>
          </div>
        )}
      </div>

      {/* 操作按鈕 */}
      <div className="flex flex-col gap-2 px-3 py-3 border-t border-border/60 shrink-0">
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="flex-1 text-destructive border-destructive/30 hover:bg-destructive/10"
          >
            取消
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onPrint}
            disabled={isPrinting}
            className="flex-1"
          >
            {isPrinting ? '出單中...' : '出單'}
          </Button>
        </div>
        <Button
          size="sm"
          onClick={onCheckout}
          className="w-full bg-green-600 hover:bg-green-700 text-white"
        >
          結帳
        </Button>
      </div>
    </div>
  )
}

function CurrentOrderRow({
  item,
  isEditing,
  onEdit,
  onRemove
}: {
  item: CartItem
  isEditing: boolean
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
    <div className={cn(
      'flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-muted group transition-colors',
      isEditing && 'bg-primary/10 ring-1 ring-primary/30'
    )}>
      <div className="flex-1 min-w-0">
        <span className="text-sm font-mono font-medium text-foreground truncate block">
          {label}
        </span>
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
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
