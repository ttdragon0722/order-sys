import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Banknote, CreditCard, Smartphone } from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from '../../components/ui/Dialog'
import { Button } from '../../components/ui/Button'
import { cn, formatPrice } from '../../lib/utils'
import { toast } from '../../hooks/useToast'
import type { OrderWithItems, CartItem, PaymentMethod } from '../../../../shared/types'

interface Props {
  order: OrderWithItems | null
  newItems: CartItem[]
  onClose: () => void
  onDone: () => void
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  { value: 'cash', label: '現金', icon: <Banknote className="h-5 w-5" /> },
  { value: 'card', label: '刷卡', icon: <CreditCard className="h-5 w-5" /> },
  { value: 'mobile', label: '行動支付', icon: <Smartphone className="h-5 w-5" /> }
]

export default function CheckoutDialog({ order, newItems, onClose, onDone }: Props): React.ReactElement {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [discount, setDiscount] = useState(0)

  const newSubtotal = newItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
  const existingTotal = order?.total ?? 0
  const grandSubtotal = existingTotal + newSubtotal
  const discountAmount = Math.min(discount, grandSubtotal)
  const finalTotal = grandSubtotal - discountAmount

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const orderItems = newItems.map((ci) => ({
        itemId: ci.itemId,
        itemName: ci.itemName,
        itemCode: ci.itemCode,
        itemPrice: ci.basePrice,
        quantity: ci.quantity,
        selectedAddons: ci.selectedAddons,
        unitPrice: ci.unitPrice,
        lineTotal: ci.unitPrice * ci.quantity,
        note: ci.note
      }))

      if (order) {
        // 有現有訂單：追加新品項再結帳
        if (newItems.length > 0) {
          await window.api.orders.addItems(order._id, orderItems)
        }
        await window.api.orders.checkout(order._id, { paymentMethod, discount: discountAmount })
      } else {
        // 純購物車：建立訂單再結帳
        if (orderItems.length === 0) throw new Error('請先新增品項')
        const settings = await window.api.settings.get()
        const subtotal = newSubtotal
        const taxAmount = Math.round(subtotal * settings.taxRate)
        const total = subtotal + taxAmount
        const created = await window.api.orders.create({
          order: {
            type: 'takeout',
            status: 'open',
            subtotal,
            taxRate: settings.taxRate,
            taxAmount,
            total
          },
          items: orderItems
        })
        await window.api.orders.checkout(created._id, { paymentMethod, discount: discountAmount })
      }
    },
    onSuccess: onDone,
    onError: (err: Error) => {
      toast({ title: err.message, variant: 'destructive' })
    }
  })

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>結帳</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* 金額摘要 */}
          <div className="rounded-xl border border-border p-4 space-y-2">
            <Row label="現有訂單" value={formatPrice(existingTotal)} />
            {newSubtotal > 0 && <Row label="本次新點" value={formatPrice(newSubtotal)} />}
            {discountAmount > 0 && (
              <Row label="折扣" value={`-${formatPrice(discountAmount)}`} className="text-green-600" />
            )}
            <div className="pt-2 border-t border-border">
              <Row label="合計" value={formatPrice(finalTotal)} bold />
            </div>
          </div>

          {/* 折扣輸入 */}
          <div>
            <label className="text-sm font-medium text-foreground block mb-1.5">折扣金額</label>
            <input
              type="number"
              min={0}
              value={discount || ''}
              onChange={(e) => setDiscount(Number(e.target.value) || 0)}
              placeholder="0"
              className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* 付款方式 */}
          <div>
            <label className="text-sm font-medium text-foreground block mb-2">付款方式</label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method.value}
                  onClick={() => setPaymentMethod(method.value)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-sm font-medium',
                    paymentMethod === method.value
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'border-border hover:border-primary/50 text-foreground'
                  )}
                >
                  {method.icon}
                  {method.label}
                </button>
              ))}
            </div>
          </div>

          {/* 操作按鈕 */}
          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={onClose} className="flex-1">
              取消
            </Button>
            <Button
              onClick={() => checkoutMutation.mutate()}
              disabled={checkoutMutation.isPending}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
            >
              {checkoutMutation.isPending ? '結帳中...' : `確認結帳 ${formatPrice(finalTotal)}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Row({
  label,
  value,
  bold,
  className
}: {
  label: string
  value: string
  bold?: boolean
  className?: string
}): React.ReactElement {
  return (
    <div className={cn('flex justify-between text-sm', bold && 'font-bold text-base', className)}>
      <span className="text-muted-foreground">{label}</span>
      <span className="text-foreground">{value}</span>
    </div>
  )
}
