import { format } from 'date-fns'
import { getOrderDbsForRange, getOrderItemDbsForRange } from '../db/database'
import type {
  Order, OrderItem, DateRange,
  SummaryData, DailySalesData, TopItemData
} from '../../shared/types'

export class ReportsRepository {
  async getSummary(range: DateRange): Promise<SummaryData> {
    const orders = await this.getPaidOrders(range)
    if (orders.length === 0) {
      return { totalRevenue: 0, totalOrders: 0, averageOrderValue: 0 }
    }

    const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0)
    const totalOrders = orders.length
    const averageOrderValue = totalRevenue / totalOrders

    // 暢銷品項
    const items = await this.getItemsForOrders(orders.map((o) => o._id), range)
    const itemCount = new Map<string, { name: string; code?: string; quantity: number }>()
    for (const item of items) {
      const existing = itemCount.get(item.itemId)
      if (existing) {
        existing.quantity += item.quantity
      } else {
        itemCount.set(item.itemId, {
          name: item.itemName,
          code: item.itemCode,
          quantity: item.quantity
        })
      }
    }

    let topItem: SummaryData['topItem']
    let maxQty = 0
    for (const [, val] of itemCount) {
      if (val.quantity > maxQty) {
        maxQty = val.quantity
        topItem = val
      }
    }

    return { totalRevenue, totalOrders, averageOrderValue, topItem }
  }

  async getSales(range: DateRange): Promise<DailySalesData[]> {
    const orders = await this.getPaidOrders(range)
    const map = new Map<string, { revenue: number; orders: number }>()

    for (const order of orders) {
      const key = format(new Date(order.createdAt), 'yyyy-MM-dd')
      const existing = map.get(key) ?? { revenue: 0, orders: 0 }
      map.set(key, {
        revenue: existing.revenue + order.total,
        orders: existing.orders + 1
      })
    }

    return Array.from(map.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date))
  }

  async getTopItems(range: DateRange, limit: number): Promise<TopItemData[]> {
    const orders = await this.getPaidOrders(range)
    const items = await this.getItemsForOrders(orders.map((o) => o._id), range)

    const map = new Map<string, TopItemData>()
    for (const item of items) {
      const existing = map.get(item.itemId) ?? {
        itemId: item.itemId,
        itemName: item.itemName,
        itemCode: item.itemCode,
        quantity: 0,
        revenue: 0
      }
      map.set(item.itemId, {
        ...existing,
        quantity: existing.quantity + item.quantity,
        revenue: existing.revenue + item.lineTotal
      })
    }

    return Array.from(map.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, limit)
  }

  async getAllOrdersForExport(range: DateRange): Promise<{
    orders: Order[]
    items: OrderItem[]
  }> {
    const orders = await this.getPaidOrders(range)
    const items = await this.getItemsForOrders(orders.map((o) => o._id), range)
    return { orders, items }
  }

  private async getPaidOrders(range: DateRange): Promise<Order[]> {
    const dbs = getOrderDbsForRange(range.start, range.end)
    const all: Order[] = []

    for (const db of dbs) {
      const orders = await new Promise<Order[]>((resolve, reject) => {
        db.find({
          status: { $in: ['paid', 'completed'] },
          paidAt: { $gte: range.start, $lte: range.end }
        }).exec((err, docs) => {
          if (err) reject(err)
          else resolve(docs as Order[])
        })
      })
      all.push(...orders)
    }

    return all
  }

  private async getItemsForOrders(orderIds: string[], range: DateRange): Promise<OrderItem[]> {
    const dbs = getOrderItemDbsForRange(range.start, range.end)
    const all: OrderItem[] = []

    for (const db of dbs) {
      const items = await new Promise<OrderItem[]>((resolve, reject) => {
        db.find({ orderId: { $in: orderIds } }).exec((err, docs) => {
          if (err) reject(err)
          else resolve(docs as OrderItem[])
        })
      })
      all.push(...items)
    }

    return all
  }
}

export const reportsRepository = new ReportsRepository()
