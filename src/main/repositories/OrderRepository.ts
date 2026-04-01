import { format } from 'date-fns'
import {
  getCurrentOrderDb,
  getCurrentOrderItemDb,
  getOrderDbsForRange,
  getOrderItemDbsForRange,
  getOrderDb,
  getOrderItemDb
} from '../db/database'
import type {
  Order, OrderItem, OrderWithItems,
  OrderCreate, OrderItemCreate, CheckoutData, DateRange
} from '../../shared/types'

function generateOrderNumber(): string {
  const today = format(new Date(), 'yyyyMMdd')
  return `${today}-${Date.now()}`
}

export class OrderRepository {
  // ─── 查詢 ──────────────────────────────────────────────────────────────────

  async getActive(): Promise<OrderWithItems[]> {
    const orderDb = getCurrentOrderDb()
    const itemDb = getCurrentOrderItemDb()

    const orders = await new Promise<Order[]>((resolve, reject) => {
      orderDb
        .find({ status: { $in: ['open', 'printed', 'paid'] } })
        .sort({ createdAt: -1 })
        .exec((err, docs) => {
          if (err) reject(err)
          else resolve(docs as Order[])
        })
    })

    return this.attachItems(orders, itemDb)
  }

  async getByTable(tableId: string): Promise<OrderWithItems | null> {
    const orderDb = getCurrentOrderDb()
    const itemDb = getCurrentOrderItemDb()

    const order = await new Promise<Order | null>((resolve, reject) => {
      orderDb.findOne(
        { tableId, status: { $in: ['open', 'printed'] } },
        (err, doc) => {
          if (err) reject(err)
          else resolve(doc as Order | null)
        }
      )
    })

    if (!order) return null
    const [withItems] = await this.attachItems([order], itemDb)
    return withItems ?? null
  }

  async queryAll(range: DateRange): Promise<OrderWithItems[]> {
    const orderDbs = getOrderDbsForRange(range.start, range.end)
    const itemDbs = getOrderItemDbsForRange(range.start, range.end)

    const allOrders: Order[] = []
    for (const db of orderDbs) {
      const orders = await new Promise<Order[]>((resolve, reject) => {
        db.find({
          createdAt: { $gte: range.start, $lte: range.end }
        }).exec((err, docs) => {
          if (err) reject(err)
          else resolve(docs as Order[])
        })
      })
      allOrders.push(...orders)
    }

    const allItems: OrderItem[] = []
    for (const db of itemDbs) {
      const items = await new Promise<OrderItem[]>((resolve, reject) => {
        db.find({}).exec((err, docs) => {
          if (err) reject(err)
          else resolve(docs as OrderItem[])
        })
      })
      allItems.push(...items)
    }

    return allOrders
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((order) => ({
        ...order,
        items: allItems.filter((i) => i.orderId === order._id)
      }))
  }

  async getHistory(range: DateRange): Promise<OrderWithItems[]> {
    const orderDbs = getOrderDbsForRange(range.start, range.end)
    const itemDbs = getOrderItemDbsForRange(range.start, range.end)

    const allOrders: Order[] = []
    for (const db of orderDbs) {
      const orders = await new Promise<Order[]>((resolve, reject) => {
        db.find({
          status: { $in: ['paid', 'completed'] },
          createdAt: { $gte: range.start, $lte: range.end }
        }).exec((err, docs) => {
          if (err) reject(err)
          else resolve(docs as Order[])
        })
      })
      allOrders.push(...orders)
    }

    const allItems: OrderItem[] = []
    for (const db of itemDbs) {
      const items = await new Promise<OrderItem[]>((resolve, reject) => {
        db.find({}).exec((err, docs) => {
          if (err) reject(err)
          else resolve(docs as OrderItem[])
        })
      })
      allItems.push(...items)
    }

    return allOrders.map((order) => ({
      ...order,
      items: allItems.filter((i) => i.orderId === order._id)
    }))
  }

  async getByMonth(year: number, month: number): Promise<OrderWithItems[]> {
    const orderDb = getOrderDb(year, month)
    const itemDb = getOrderItemDb(year, month)

    const orders = await new Promise<Order[]>((resolve, reject) => {
      orderDb.find({}).exec((err, docs) => {
        if (err) reject(err)
        else resolve(docs as Order[])
      })
    })

    return this.attachItems(orders, itemDb)
  }

  // ─── 建立 ──────────────────────────────────────────────────────────────────

  async create(payload: {
    order: OrderCreate
    items: OrderItemCreate[]
  }): Promise<OrderWithItems> {
    const orderDb = getCurrentOrderDb()
    const itemDb = getCurrentOrderItemDb()
    const now = new Date()

    const orderDoc = {
      ...payload.order,
      orderNumber: generateOrderNumber(),
      status: 'open' as const,
      createdAt: now,
      updatedAt: now
    }

    const order = await new Promise<Order>((resolve, reject) => {
      orderDb.insert(orderDoc, (err, doc) => {
        if (err) reject(err)
        else resolve(doc as Order)
      })
    })

    const items = await this.insertItems(order._id, payload.items, itemDb)
    return { ...order, items }
  }

  async addItems(orderId: string, newItems: OrderItemCreate[]): Promise<OrderItem[]> {
    const itemDb = getCurrentOrderItemDb()
    return this.insertItems(orderId, newItems, itemDb)
  }

  async removeItem(itemId: string): Promise<number> {
    const itemDb = getCurrentOrderItemDb()
    return new Promise((resolve, reject) => {
      itemDb.remove({ _id: itemId }, {}, (err, n) => {
        if (err) reject(err)
        else resolve(n)
      })
    })
  }

  // ─── 狀態流轉 ──────────────────────────────────────────────────────────────

  async print(orderId: string): Promise<Order> {
    return this.updateOrderStatus(orderId, {
      status: 'printed',
      printedAt: new Date()
    })
  }

  async checkout(orderId: string, data: CheckoutData): Promise<Order> {
    return this.updateOrderStatus(orderId, {
      status: 'paid',
      paymentMethod: data.paymentMethod,
      discount: data.discount,
      paidAt: new Date()
    })
  }

  async complete(orderId: string): Promise<Order> {
    return this.updateOrderStatus(orderId, {
      status: 'completed',
      completedAt: new Date()
    })
  }

  async void(orderId: string): Promise<Order> {
    return this.updateOrderStatus(orderId, { status: 'voided' })
  }

  // ─── 私有輔助 ──────────────────────────────────────────────────────────────

  private async insertItems(
    orderId: string,
    items: OrderItemCreate[],
    itemDb: ReturnType<typeof getCurrentOrderItemDb>
  ): Promise<OrderItem[]> {
    const now = new Date()
    const docs = items.map((item) => ({ ...item, orderId, createdAt: now }))

    return new Promise((resolve, reject) => {
      itemDb.insert(docs, (err, newDocs) => {
        if (err) reject(err)
        else resolve(newDocs as unknown as OrderItem[])
      })
    })
  }

  private async attachItems(
    orders: Order[],
    itemDb: ReturnType<typeof getCurrentOrderItemDb>
  ): Promise<OrderWithItems[]> {
    if (orders.length === 0) return []

    const orderIds = orders.map((o) => o._id)
    const items = await new Promise<OrderItem[]>((resolve, reject) => {
      itemDb.find({ orderId: { $in: orderIds } }).exec((err, docs) => {
        if (err) reject(err)
        else resolve(docs as OrderItem[])
      })
    })

    return orders.map((order) => ({
      ...order,
      items: items.filter((i) => i.orderId === order._id)
    }))
  }

  private async updateOrderStatus(orderId: string, update: Partial<Order>): Promise<Order> {
    const orderDb = getCurrentOrderDb()
    const updateData = { ...update, updatedAt: new Date() }

    return new Promise((resolve, reject) => {
      orderDb.update(
        { _id: orderId },
        { $set: updateData },
        { returnUpdatedDocs: true },
        (err, _n, doc) => {
          if (err) reject(err)
          else resolve(doc as Order)
        }
      )
    })
  }
}

export const orderRepository = new OrderRepository()
