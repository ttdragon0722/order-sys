import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useCartStore } from '../../store/cartStore'
import { toast } from '../../hooks/useToast'
import type {
  Category, Item, AddonGroup, AddonOption,
  OrderWithItems, CartItem, SelectedAddon
} from '../../../../shared/types'

import OrderTopBar from './OrderTopBar'
import CategorySidebar from './CategorySidebar'
import CurrentOrderPanel from './CurrentOrderPanel'
import ExistingOrderGrid from './ExistingOrderGrid'
import AddonDialog from './AddonDialog'
import CheckoutDialog from './CheckoutDialog'

export interface PendingItem {
  item: Item
  categoryDefaultGroupIds: string[]
}

export default function OrderPage(): React.ReactElement {
  const queryClient = useQueryClient()
  const cartStore = useCartStore()

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [pendingItem, setPendingItem] = useState<PendingItem | null>(null)
  const [editingCartItem, setEditingCartItem] = useState<CartItem | null>(null)
  const [showCheckout, setShowCheckout] = useState(false)

  // ── 資料查詢 ──────────────────────────────────────────────────────────────

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => window.api.categories.getAll()
  })

  const { data: allItems = [] } = useQuery<Item[]>({
    queryKey: ['items'],
    queryFn: () => window.api.items.getAll()
  })

  const { data: addonGroups = [] } = useQuery<AddonGroup[]>({
    queryKey: ['addonGroups'],
    queryFn: () => window.api.addonGroups.getAll()
  })

  const { data: addonOptions = [] } = useQuery<AddonOption[]>({
    queryKey: ['addonOptions'],
    queryFn: async () => {
      const groups = await window.api.addonGroups.getAll()
      const results = await Promise.all(groups.map((g) => window.api.addonOptions.getByGroup(g._id)))
      return results.flat()
    }
  })

  const { data: activeOrders = [] } = useQuery<OrderWithItems[]>({
    queryKey: ['orders', 'active'],
    queryFn: () => window.api.orders.getActive(),
    refetchInterval: 30_000
  })

  // ── 當前桌/外帶對應的已成立訂單（出單/結帳邏輯用）────────────────────────
  // 先以 existingOrderId 精確比對，無則以 tableId 查找
  const existingOrder: OrderWithItems | null = (() => {
    if (cartStore.existingOrderId) {
      return activeOrders.find((o) => o._id === cartStore.existingOrderId) ?? null
    }
    if (cartStore.orderType === 'dine-in' && cartStore.tableId) {
      return activeOrders.find(
        (o) =>
          o.tableId === cartStore.tableId &&
          (o.status === 'open' || o.status === 'printed')
      ) ?? null
    }
    return null
  })()

  // ── 菜單品項 ──────────────────────────────────────────────────────────────

  const activeCategories = categories.filter(
    (c) => c.isActive && c.menuType === cartStore.orderType
  )
  const displayItems = selectedCategoryId
    ? allItems.filter((i) => i.categoryId === selectedCategoryId && i.isAvailable)
    : []

  // ── 品項點擊 ─────────────────────────────────────────────────────────────

  const handleItemClick = useCallback(
    (item: Item) => {
      const category = categories.find((c) => c._id === item.categoryId)
      const categoryDefaultGroupIds = category?.defaultAddonGroupIds ?? []
      const allGroupIds = [...new Set([...categoryDefaultGroupIds, ...item.addonGroupIds])]

      if (allGroupIds.length === 0) {
        cartStore.addItem({
          itemId: item._id,
          itemName: item.name,
          itemCode: item.code,
          basePrice: item.price,
          selectedAddons: [],
          unitPrice: item.price,
          quantity: 1
        })
        return
      }
      setPendingItem({ item, categoryDefaultGroupIds })
      setEditingCartItem(null)
    },
    [categories, cartStore]
  )

  const handleEditCartItem = useCallback(
    (cartItem: CartItem) => {
      const item = allItems.find((i) => i._id === cartItem.itemId)
      if (!item) return
      const category = categories.find((c) => c._id === item.categoryId)
      setPendingItem({ item, categoryDefaultGroupIds: category?.defaultAddonGroupIds ?? [] })
      setEditingCartItem(cartItem)
    },
    [allItems, categories]
  )

  const handleAddonConfirm = useCallback(
    (selectedAddons: SelectedAddon[], quantity: number, note?: string) => {
      if (!pendingItem) return
      const { item } = pendingItem
      const addonTotal = selectedAddons.reduce((sum, a) => sum + a.priceAdjustment, 0)
      const unitPrice = item.price + addonTotal

      if (editingCartItem) {
        cartStore.updateItem(editingCartItem.tempId, { selectedAddons, unitPrice, quantity, note })
      } else {
        cartStore.addItem({
          itemId: item._id,
          itemName: item.name,
          itemCode: item.code,
          basePrice: item.price,
          selectedAddons,
          unitPrice,
          quantity,
          note
        })
      }
      setPendingItem(null)
      setEditingCartItem(null)
    },
    [pendingItem, editingCartItem, cartStore]
  )

  // ── 出單 ─────────────────────────────────────────────────────────────────
  // 修正：優先使用 existingOrder（可由 tableId 推導），而非只看 existingOrderId

  const printMutation = useMutation({
    mutationFn: async () => {
      const { items, orderType, tableId, tableNumber } = cartStore
      if (items.length === 0) throw new Error('請先新增品項')

      const orderItems = items.map((ci) => ({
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

      const subtotal = orderItems.reduce((s, i) => s + i.lineTotal, 0)
      const settings = await window.api.settings.get()
      const taxAmount = Math.round(subtotal * settings.taxRate)
      const total = subtotal + taxAmount

      // 以 existingOrder（包含 tableId 推導）作為是否追加的依據
      const targetOrderId = existingOrder?._id ?? null

      if (targetOrderId) {
        await window.api.orders.addItems(targetOrderId, orderItems)
        await window.api.orders.print(targetOrderId)
      } else {
        const order = await window.api.orders.create({
          order: {
            type: orderType,
            tableId: tableId ?? undefined,
            tableNumber: tableNumber ?? undefined,
            status: 'open',
            subtotal,
            taxRate: settings.taxRate,
            taxAmount,
            total
          },
          items: orderItems
        })
        await window.api.orders.print(order._id)
      }

      cartStore.clearCart()
      cartStore.setExistingOrder(null)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      toast({ title: '已出單', variant: 'success' })
    },
    onError: (err: Error) => {
      toast({ title: err.message, variant: 'destructive' })
    }
  })

  // ── 結帳完成 ─────────────────────────────────────────────────────────────

  const handleCheckoutDone = useCallback(() => {
    setShowCheckout(false)
    setCheckoutTarget(null)
    cartStore.clearCart()
    cartStore.setExistingOrder(null)
    queryClient.invalidateQueries({ queryKey: ['orders'] })
    toast({ title: '結帳完成', variant: 'success' })
  }, [cartStore, queryClient])

  // ── 從訂單總表「加點」→ 切換 context 到該訂單 ───────────────────────────

  const handleAddMore = useCallback(
    (order: OrderWithItems) => {
      cartStore.setExistingOrder(order._id)
      if (order.type === 'dine-in') {
        cartStore.setOrderType('dine-in')
        if (order.tableId && order.tableNumber) {
          cartStore.setTable(order.tableId, order.tableNumber)
        }
      } else {
        cartStore.setOrderType('takeout')
        cartStore.clearTable()
      }
      toast({ title: `已切換至 ${order.type === 'dine-in' ? `桌 ${order.tableNumber}` : '外帶'} 訂單` })
    },
    [cartStore]
  )

  const handleCancelAddMore = useCallback(() => {
    cartStore.clearCart()
    cartStore.setExistingOrder(null)
  }, [cartStore])

  // ── 完成訂單 ─────────────────────────────────────────────────────────────

  const completeMutation = useMutation({
    mutationFn: (orderId: string) => window.api.orders.complete(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      toast({ title: '訂單已完成', variant: 'success' })
    },
    onError: () => toast({ title: '操作失敗', variant: 'destructive' })
  })

  // ── 加料面板 ─────────────────────────────────────────────────────────────

  const panelGroupIds = pendingItem
    ? [...new Set([...pendingItem.categoryDefaultGroupIds, ...(pendingItem.item.addonGroupIds ?? [])])]
    : []
  const panelGroups = addonGroups.filter((g) => panelGroupIds.includes(g._id))
  const panelOptions = addonOptions.filter((o) => panelGroupIds.includes(o.addonGroupId))

  // ── 結帳對象：可來自購物車 context 或直接從訂單卡點擊 ──────────────────
  const [checkoutTarget, setCheckoutTarget] = useState<typeof existingOrder>(null)

  const handleCheckoutOrder = useCallback(
    (order: (typeof activeOrders)[number]) => {
      setCheckoutTarget(order)
      setShowCheckout(true)
    },
    []
  )

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      <OrderTopBar
        orderType={cartStore.orderType}
        tableId={cartStore.tableId}
        tableNumber={cartStore.tableNumber}
        onOrderTypeChange={cartStore.setOrderType}
        onTableChange={cartStore.setTable}
        onTableClear={cartStore.clearTable}
      />

      <div className="flex flex-1 overflow-hidden">
        <CategorySidebar
          categories={activeCategories}
          items={allItems}
          selectedCategoryId={selectedCategoryId}
          collapsed={sidebarCollapsed}
          orderType={cartStore.orderType}
          onSelectCategory={setSelectedCategoryId}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          onItemClick={handleItemClick}
        />

        {cartStore.items.length > 0 && (
          <CurrentOrderPanel
            items={cartStore.items}
            existingTotal={existingOrder?.total ?? 0}
            editingState={
              pendingItem && editingCartItem
                ? {
                    pendingItem,
                    editingCartItem,
                    groups: panelGroups,
                    options: panelOptions,
                    onConfirm: handleAddonConfirm,
                    onCancelEdit: () => {
                      setPendingItem(null)
                      setEditingCartItem(null)
                    }
                  }
                : null
            }
            onEditItem={handleEditCartItem}
            onRemoveItem={cartStore.removeItem}
            onCancel={() => {
              cartStore.clearCart()
              setPendingItem(null)
              setEditingCartItem(null)
            }}
            onPrint={() => printMutation.mutate()}
            onCheckout={() => {
              setCheckoutTarget(existingOrder)
              setShowCheckout(true)
            }}
            isPrinting={printMutation.isPending}
          />
        )}

        <div className="flex flex-col flex-1 overflow-hidden">
          <ExistingOrderGrid
            orders={activeOrders}
            activeOrderId={cartStore.existingOrderId}
            onAddMore={handleAddMore}
            onCancelAddMore={handleCancelAddMore}
            onCheckout={handleCheckoutOrder}
            onComplete={(orderId) => completeMutation.mutate(orderId)}
          />
        </div>
      </div>

      {/* 新增品項：全版 overlay */}
      {pendingItem && !editingCartItem && (
        <AddonDialog
          pendingItem={pendingItem}
          groups={panelGroups}
          options={panelOptions}
          onConfirm={handleAddonConfirm}
          onCancel={() => setPendingItem(null)}
        />
      )}

      {showCheckout && (
        <CheckoutDialog
          order={checkoutTarget}
          newItems={checkoutTarget?._id === existingOrder?._id ? cartStore.items : []}
          onClose={() => { setShowCheckout(false); setCheckoutTarget(null) }}
          onDone={handleCheckoutDone}
        />
      )}
    </div>
  )
}
