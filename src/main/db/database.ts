import Datastore from '@seald-io/nedb'
import { join } from 'path'
import { format } from 'date-fns'

// DB 存放於專案根目錄的 data/ 資料夾
const DATA_DIR = join(process.cwd(), 'data')

function createStore(filename: string): Datastore {
  return new Datastore({
    filename: join(DATA_DIR, filename),
    autoload: true,
    timestampData: false
  })
}

// 靜態集合
export const categoriesDb = createStore('categories.db')
export const itemsDb = createStore('items.db')
export const addonGroupsDb = createStore('addon_groups.db')
export const addonOptionsDb = createStore('addon_options.db')
export const tablesDb = createStore('tables.db')
export const settingsDb = createStore('settings.db')
export const licenseDb = createStore('license.db')

// 月度訂單集合（動態載入）
const orderStores = new Map<string, Datastore>()
const orderItemStores = new Map<string, Datastore>()

function monthKey(year: number, month: number): string {
  return `${year}_${String(month).padStart(2, '0')}`
}

export function getOrderDb(year: number, month: number): Datastore {
  const key = monthKey(year, month)
  if (!orderStores.has(key)) {
    const store = new Datastore({
      filename: join(DATA_DIR, `orders_${key}.db`),
      autoload: true,
      timestampData: false
    })
    orderStores.set(key, store)
  }
  return orderStores.get(key)!
}

export function getOrderItemDb(year: number, month: number): Datastore {
  const key = monthKey(year, month)
  if (!orderItemStores.has(key)) {
    const store = new Datastore({
      filename: join(DATA_DIR, `order_items_${key}.db`),
      autoload: true,
      timestampData: false
    })
    orderItemStores.set(key, store)
  }
  return orderItemStores.get(key)!
}

export function getCurrentOrderDb(): Datastore {
  const now = new Date()
  return getOrderDb(now.getFullYear(), now.getMonth() + 1)
}

export function getCurrentOrderItemDb(): Datastore {
  const now = new Date()
  return getOrderItemDb(now.getFullYear(), now.getMonth() + 1)
}

// 取得指定日期範圍跨越的所有月份 DB
export function getOrderDbsForRange(start: Date, end: Date): Datastore[] {
  const dbs: Datastore[] = []
  const cur = new Date(start.getFullYear(), start.getMonth(), 1)
  const endMonth = new Date(end.getFullYear(), end.getMonth(), 1)

  while (cur <= endMonth) {
    dbs.push(getOrderDb(cur.getFullYear(), cur.getMonth() + 1))
    cur.setMonth(cur.getMonth() + 1)
  }
  return dbs
}

export function getOrderItemDbsForRange(start: Date, end: Date): Datastore[] {
  const dbs: Datastore[] = []
  const cur = new Date(start.getFullYear(), start.getMonth(), 1)
  const endMonth = new Date(end.getFullYear(), end.getMonth(), 1)

  while (cur <= endMonth) {
    dbs.push(getOrderItemDb(cur.getFullYear(), cur.getMonth() + 1))
    cur.setMonth(cur.getMonth() + 1)
  }
  return dbs
}

// 建立索引
categoriesDb.ensureIndex({ fieldName: 'sortOrder' })
itemsDb.ensureIndex({ fieldName: 'categoryId' })
itemsDb.ensureIndex({ fieldName: 'sortOrder' })
addonOptionsDb.ensureIndex({ fieldName: 'addonGroupId' })
tablesDb.ensureIndex({ fieldName: 'number', unique: true })
