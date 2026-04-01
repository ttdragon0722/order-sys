// ─── Category ────────────────────────────────────────────────────────────────

export type MenuType = 'dine-in' | 'takeout'

export interface Category {
  _id: string
  name: string
  nameEn?: string
  icon?: string
  menuType: MenuType
  defaultAddonGroupIds: string[]
  sortOrder: number
  isActive: boolean
  isSystem?: boolean
  createdAt: Date
  updatedAt: Date
}

export type CategoryCreate = Omit<Category, '_id' | 'createdAt' | 'updatedAt'>
export type CategoryUpdate = Partial<Omit<Category, '_id' | 'createdAt' | 'updatedAt'>>

// ─── Item ─────────────────────────────────────────────────────────────────────

export interface Item {
  _id: string
  categoryId: string
  name: string
  nameEn?: string
  code?: string
  description?: string
  price: number
  isAvailable: boolean
  addonGroupIds: string[]
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

export type ItemCreate = Omit<Item, '_id' | 'createdAt' | 'updatedAt'>
export type ItemUpdate = Partial<Omit<Item, '_id' | 'createdAt' | 'updatedAt'>>

// ─── AddonGroup ───────────────────────────────────────────────────────────────

export type AddonType = 'single' | 'multiple'

export interface AddonGroup {
  _id: string
  name: string
  type: AddonType
  isRequired: boolean
  minSelect?: number
  maxSelect?: number
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

export type AddonGroupCreate = Omit<AddonGroup, '_id' | 'createdAt' | 'updatedAt'>
export type AddonGroupUpdate = Partial<Omit<AddonGroup, '_id' | 'createdAt' | 'updatedAt'>>

// ─── AddonOption ──────────────────────────────────────────────────────────────

export interface AddonOption {
  _id: string
  addonGroupId: string
  name: string
  code?: string
  priceAdjustment: number
  isAvailable: boolean
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

export type AddonOptionCreate = Omit<AddonOption, '_id' | 'createdAt' | 'updatedAt'>
export type AddonOptionUpdate = Partial<Omit<AddonOption, '_id' | 'createdAt' | 'updatedAt'>>

// ─── Table ────────────────────────────────────────────────────────────────────

export interface TableCell {
  row: number
  col: number
}

export type TableStatus = 'empty' | 'occupied' | 'checkout'

export interface Table {
  _id: string
  number: string
  name?: string
  capacity: number
  cells: TableCell[]
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface TableWithStatus extends Table {
  status: TableStatus
  activeOrderId?: string
  occupiedSince?: Date
  totalAmount?: number
}

export type TableCreate = Omit<Table, '_id' | 'createdAt' | 'updatedAt'>
export type TableUpdate = Partial<Omit<Table, '_id' | 'createdAt' | 'updatedAt'>>

// ─── SelectedAddon ────────────────────────────────────────────────────────────

export interface SelectedAddon {
  addonGroupId: string
  addonGroupName: string
  addonOptionId: string
  addonOptionName: string
  addonOptionCode?: string
  priceAdjustment: number
}

// ─── Order ────────────────────────────────────────────────────────────────────

export type OrderStatus = 'open' | 'printed' | 'paid' | 'completed' | 'voided'
export type PaymentMethod = 'cash' | 'card' | 'mobile'

export interface Order {
  _id: string
  orderNumber: string
  type: MenuType
  tableId?: string
  tableNumber?: string
  status: OrderStatus
  subtotal: number
  taxRate: number
  taxAmount: number
  total: number
  discount?: number
  paymentMethod?: PaymentMethod
  note?: string
  paidAt?: Date
  printedAt?: Date
  completedAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface OrderItem {
  _id: string
  orderId: string
  itemId: string
  itemName: string
  itemCode?: string
  itemPrice: number
  quantity: number
  selectedAddons: SelectedAddon[]
  unitPrice: number
  lineTotal: number
  note?: string
  createdAt: Date
}

export interface OrderWithItems extends Order {
  items: OrderItem[]
}

export type OrderCreate = Omit<
  Order,
  '_id' | 'orderNumber' | 'createdAt' | 'updatedAt' | 'paidAt' | 'printedAt' | 'completedAt'
>

export type OrderItemCreate = Omit<OrderItem, '_id' | 'orderId' | 'createdAt'>

export interface CheckoutData {
  paymentMethod: PaymentMethod
  discount?: number
}

export interface DateRange {
  start: Date
  end: Date
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export type Theme = 'light' | 'dark' | 'system'

export interface Settings {
  _id: string
  restaurantName: string
  restaurantAddress?: string
  restaurantPhone?: string
  taxRate: number
  receiptNote?: string
  theme: Theme
  currency: string
  defaultMenuType: MenuType
  tableGridRows: number
  tableGridCols: number
  updatedAt: Date
}

export type SettingsUpdate = Partial<Omit<Settings, '_id' | 'updatedAt'>>

// ─── License ──────────────────────────────────────────────────────────────────

export type LicenseStatus = 'active' | 'expired' | 'invalid' | 'none'

export interface LicenseInfo {
  status: LicenseStatus
  expireDate?: Date
  daysRemaining?: number
  customerId?: string
  activatedAt?: Date
}

// ─── Reports ──────────────────────────────────────────────────────────────────

export interface SummaryData {
  totalRevenue: number
  totalOrders: number
  averageOrderValue: number
  topItem?: { name: string; code?: string; quantity: number }
}

export interface DailySalesData {
  date: string
  revenue: number
  orders: number
}

export interface TopItemData {
  itemId: string
  itemName: string
  itemCode?: string
  quantity: number
  revenue: number
}

// ─── Data Transfer ────────────────────────────────────────────────────────────

export interface ExportOptions {
  includeMenu: boolean
  includeTables: boolean
  includeSettings: boolean
}

export interface ExportData {
  version: '1.0'
  exportedAt: string
  data: {
    categories?: Category[]
    items?: Item[]
    addonGroups?: AddonGroup[]
    addonOptions?: AddonOption[]
    tables?: Table[]
    settings?: Settings | null
  }
}

export interface ImportCounts {
  categories: number
  items: number
  addonGroups: number
  addonOptions: number
  tables: number
  settings: boolean
}

export interface ImportResult {
  success: boolean
  message: string
  counts: ImportCounts
}

// ─── Cart (renderer only) ─────────────────────────────────────────────────────

export interface CartItem {
  tempId: string
  itemId: string
  itemName: string
  itemCode?: string
  basePrice: number
  selectedAddons: SelectedAddon[]
  unitPrice: number
  quantity: number
  note?: string
}
