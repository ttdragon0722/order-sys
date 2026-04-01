import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { CartItem, MenuType, SelectedAddon } from '../../../shared/types'

interface CartState {
  items: CartItem[]
  orderType: MenuType
  tableId: string | null
  tableNumber: string | null
  existingOrderId: string | null

  // Actions
  setOrderType: (type: MenuType) => void
  setTable: (id: string, number: string) => void
  clearTable: () => void
  setExistingOrder: (orderId: string | null) => void

  addItem: (item: Omit<CartItem, 'tempId'>) => void
  updateItem: (tempId: string, patch: Partial<Omit<CartItem, 'tempId'>>) => void
  removeItem: (tempId: string) => void
  clearCart: () => void

  // 計算
  subtotal: () => number
}

function makeTempId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export const useCartStore = create<CartState>()(
  immer((set, get) => ({
    items: [],
    orderType: 'dine-in',
    tableId: null,
    tableNumber: null,
    existingOrderId: null,

    setOrderType: (type) =>
      set((state) => {
        if (state.orderType === type) return
        // 切換模式時重置桌位和訂單關聯，避免舊 context 干擾金額顯示
        state.orderType = type
        state.tableId = null
        state.tableNumber = null
        state.existingOrderId = null
      }),

    setTable: (id, number) =>
      set((state) => {
        state.tableId = id
        state.tableNumber = number
        state.existingOrderId = null  // 切換桌號時取消加點狀態
      }),

    clearTable: () =>
      set((state) => {
        state.tableId = null
        state.tableNumber = null
      }),

    setExistingOrder: (orderId) =>
      set((state) => {
        state.existingOrderId = orderId
      }),

    addItem: (item) =>
      set((state) => {
        state.items.push({ ...item, tempId: makeTempId() })
      }),

    updateItem: (tempId, patch) =>
      set((state) => {
        const idx = state.items.findIndex((i) => i.tempId === tempId)
        if (idx === -1) return
        state.items[idx] = { ...state.items[idx], ...patch }
      }),

    removeItem: (tempId) =>
      set((state) => {
        state.items = state.items.filter((i) => i.tempId !== tempId)
      }),

    clearCart: () =>
      set((state) => {
        state.items = []
      }),

    subtotal: () => {
      return get().items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    }
  }))
)
