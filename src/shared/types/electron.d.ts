import type {
  Category, CategoryCreate, CategoryUpdate,
  Item, ItemCreate, ItemUpdate,
  AddonGroup, AddonGroupCreate, AddonGroupUpdate,
  AddonOption, AddonOptionCreate, AddonOptionUpdate,
  Table, TableCreate, TableUpdate,
  Order, OrderItem, OrderWithItems, OrderCreate, OrderItemCreate, CheckoutData, DateRange,
  Settings, SettingsUpdate,
  LicenseInfo,
  SummaryData, DailySalesData, TopItemData,
  ExportOptions, ImportResult
} from './index'

export interface IpcApi {
  categories: {
    getAll: () => Promise<Category[]>
    create: (data: CategoryCreate) => Promise<Category>
    update: (id: string, data: CategoryUpdate) => Promise<Category>
    delete: (id: string) => Promise<number>
    reorder: (ids: string[]) => Promise<true>
  }
  items: {
    getAll: () => Promise<Item[]>
    getByCategory: (categoryId: string) => Promise<Item[]>
    create: (data: ItemCreate) => Promise<Item>
    update: (id: string, data: ItemUpdate) => Promise<Item>
    delete: (id: string) => Promise<number>
    toggleAvailable: (id: string) => Promise<Item>
    reorder: (ids: string[]) => Promise<true>
  }
  addonGroups: {
    getAll: () => Promise<AddonGroup[]>
    create: (data: AddonGroupCreate) => Promise<AddonGroup>
    update: (id: string, data: AddonGroupUpdate) => Promise<AddonGroup>
    delete: (id: string) => Promise<number>
  }
  addonOptions: {
    getByGroup: (groupId: string) => Promise<AddonOption[]>
    create: (data: AddonOptionCreate) => Promise<AddonOption>
    update: (id: string, data: AddonOptionUpdate) => Promise<AddonOption>
    delete: (id: string) => Promise<number>
  }
  tables: {
    getAll: () => Promise<Table[]>
    create: (data: TableCreate) => Promise<Table>
    update: (id: string, data: TableUpdate) => Promise<Table>
    delete: (id: string) => Promise<number>
  }
  orders: {
    getActive: () => Promise<OrderWithItems[]>
    getByTable: (tableId: string) => Promise<OrderWithItems | null>
    queryAll: (range: DateRange) => Promise<OrderWithItems[]>
    getHistory: (range: DateRange) => Promise<OrderWithItems[]>
    getByMonth: (year: number, month: number) => Promise<OrderWithItems[]>
    create: (payload: { order: OrderCreate; items: OrderItemCreate[] }) => Promise<OrderWithItems>
    addItems: (orderId: string, items: OrderItemCreate[]) => Promise<OrderItem[]>
    removeItem: (itemId: string) => Promise<number>
    print: (orderId: string) => Promise<Order>
    checkout: (orderId: string, data: CheckoutData) => Promise<Order>
    complete: (orderId: string) => Promise<Order>
    void: (orderId: string) => Promise<Order>
  }
  reports: {
    getSummary: (range: DateRange) => Promise<SummaryData>
    getSales: (range: DateRange) => Promise<DailySalesData[]>
    getTopItems: (range: DateRange, limit: number) => Promise<TopItemData[]>
    exportExcel: (range: DateRange) => Promise<string>
  }
  settings: {
    get: () => Promise<Settings>
    update: (data: SettingsUpdate) => Promise<Settings>
  }
  license: {
    getStatus: () => Promise<LicenseInfo>
    activate: (key: string) => Promise<LicenseInfo>
    getMachineId: () => Promise<string>
  }
  dataTransfer: {
    exportJson: (options: ExportOptions) => Promise<string | null>
    exportExcel: (options: ExportOptions) => Promise<string | null>
    import: () => Promise<ImportResult>
  }
}

declare global {
  interface Window {
    api: IpcApi
  }
}
