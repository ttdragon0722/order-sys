import { useState, useEffect } from 'react'
import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/utils'
import type { AddonGroup, AddonOption, SelectedAddon, CartItem } from '../../../../shared/types'
import type { PendingItem } from './index'

interface Props {
  pendingItem: PendingItem | null
  editingCartItem: CartItem | null
  groups: AddonGroup[]
  options: AddonOption[]
  onConfirm: (addons: SelectedAddon[], quantity: number, note?: string) => void
  onCancel: () => void
}

export default function AddonPanel({
  pendingItem,
  editingCartItem,
  groups,
  options,
  onConfirm,
  onCancel
}: Props): React.ReactElement {
  const [expanded, setExpanded] = useState(true)
  const [selections, setSelections] = useState<Map<string, string[]>>(new Map())
  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState('')

  // 初始化：編輯模式時載入已選加料
  useEffect(() => {
    if (pendingItem) {
      setExpanded(true)
      setQuantity(editingCartItem?.quantity ?? 1)
      setNote(editingCartItem?.note ?? '')

      if (editingCartItem) {
        const map = new Map<string, string[]>()
        for (const addon of editingCartItem.selectedAddons) {
          const existing = map.get(addon.addonGroupId) ?? []
          map.set(addon.addonGroupId, [...existing, addon.addonOptionId])
        }
        setSelections(map)
      } else {
        setSelections(new Map())
      }
    }
  }, [pendingItem, editingCartItem])

  if (!pendingItem) {
    return <div className="shrink-0 border-t border-border h-0" />
  }

  const { item } = pendingItem

  function toggleOption(group: AddonGroup, optionId: string): void {
    setSelections((prev) => {
      const next = new Map(prev)
      const current = next.get(group._id) ?? []

      if (group.type === 'single') {
        next.set(group._id, [optionId])
      } else {
        if (current.includes(optionId)) {
          next.set(group._id, current.filter((id) => id !== optionId))
        } else {
          const max = group.maxSelect ?? Infinity
          if (current.length < max) {
            next.set(group._id, [...current, optionId])
          }
        }
      }
      return next
    })
  }

  function validate(): boolean {
    for (const group of groups) {
      if (!group.isRequired) continue
      const selected = selections.get(group._id) ?? []
      if (selected.length === 0) return false
      if (group.minSelect && selected.length < group.minSelect) return false
    }
    return true
  }

  function handleConfirm(): void {
    if (!validate()) return

    const selectedAddons: SelectedAddon[] = []
    for (const group of groups) {
      const selectedIds = selections.get(group._id) ?? []
      for (const optionId of selectedIds) {
        const option = options.find((o) => o._id === optionId)
        if (!option) continue
        selectedAddons.push({
          addonGroupId: group._id,
          addonGroupName: group.name,
          addonOptionId: option._id,
          addonOptionName: option.name,
          addonOptionCode: option.code,
          priceAdjustment: option.priceAdjustment
        })
      }
    }
    onConfirm(selectedAddons, quantity, note || undefined)
  }

  const isValid = validate()

  return (
    <div className="border-t border-border bg-card shrink-0">
      {/* 標題列（可收合） */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center justify-between w-full px-4 py-2.5 hover:bg-muted transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            加料選項 — {item.code ?? item.name}
          </span>
          {editingCartItem && (
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              編輯中
            </span>
          )}
        </div>
        {expanded ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4">
          {/* 加料群組 */}
          <div className="flex flex-col gap-4 mb-4">
            {groups.map((group) => {
              const groupOptions = options.filter(
                (o) => o.addonGroupId === group._id && o.isAvailable
              )
              const selected = selections.get(group._id) ?? []

              return (
                <div key={group._id}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-semibold text-foreground">{group.name}</span>
                    {group.isRequired && (
                      <span className="text-xs text-destructive">*必選</span>
                    )}
                    {group.type === 'multiple' && group.maxSelect && (
                      <span className="text-xs text-muted-foreground">
                        最多 {group.maxSelect}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {groupOptions.map((option) => {
                      const isSelected = selected.includes(option._id)
                      return (
                        <button
                          key={option._id}
                          onClick={() => toggleOption(group, option._id)}
                          className={cn(
                            'px-4 py-2 rounded-lg border text-sm font-medium transition-all select-none',
                            isSelected
                              ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                              : 'border-border bg-background hover:border-primary/50 hover:bg-accent text-foreground'
                          )}
                        >
                          {option.code ?? option.name}
                          {option.priceAdjustment !== 0 && (
                            <span className="ml-1 text-xs opacity-75">
                              {option.priceAdjustment > 0 ? '+' : ''}
                              {option.priceAdjustment}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>

          {/* 備註 + 數量 + 操作 */}
          <div className="flex items-center gap-3 pt-3 border-t border-border/60">
            {/* 備註輸入 */}
            <input
              type="text"
              placeholder="備註（如少冰）"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />

            {/* 數量控制 */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setQuantity((v) => Math.max(1, v - 1))}
                className="w-8 h-8 rounded-lg border border-border hover:bg-muted flex items-center justify-center transition-colors"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
              <button
                onClick={() => setQuantity((v) => v + 1)}
                className="w-8 h-8 rounded-lg border border-border hover:bg-muted flex items-center justify-center transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 取消 / 加入訂單 */}
            <Button variant="outline" size="sm" onClick={onCancel}>
              取消
            </Button>
            <Button
              size="sm"
              onClick={handleConfirm}
              disabled={!isValid}
            >
              {editingCartItem ? '更新' : '加入訂單'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
