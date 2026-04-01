import { X } from 'lucide-react'
import { formatPrice } from '../../lib/utils'
import AddonForm from './AddonForm'
import type { AddonGroup, AddonOption, SelectedAddon } from '../../../../shared/types'
import type { PendingItem } from './index'

interface Props {
  pendingItem: PendingItem
  groups: AddonGroup[]
  options: AddonOption[]
  onConfirm: (addons: SelectedAddon[], quantity: number, note?: string) => void
  onCancel: () => void
}

export default function AddonDialog({
  pendingItem,
  groups,
  options,
  onConfirm,
  onCancel
}: Props): React.ReactElement {
  const { item } = pendingItem

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-lg mx-4 bg-card rounded-2xl shadow-2xl flex flex-col overflow-hidden"
           style={{ maxHeight: '85vh' }}>
        {/* 標頭 */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border shrink-0">
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold text-foreground">
                {item.code ?? item.name}
              </span>
              {item.code && (
                <span className="text-sm text-muted-foreground truncate">{item.name}</span>
              )}
            </div>
            <span className="text-sm text-muted-foreground">{formatPrice(item.price)}</span>
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 表單內容 */}
        <div className="flex-1 overflow-hidden">
          <AddonForm
            editingCartItem={null}
            groups={groups}
            options={options}
            onConfirm={onConfirm}
            onCancel={onCancel}
          />
        </div>
      </div>
    </div>
  )
}
