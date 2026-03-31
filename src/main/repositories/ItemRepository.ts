import { itemsDb } from '../db/database'
import type { Item, ItemCreate, ItemUpdate } from '../../shared/types'

export class ItemRepository {
  async getAll(): Promise<Item[]> {
    return new Promise((resolve, reject) => {
      itemsDb.find({}).sort({ sortOrder: 1 }).exec((err, docs) => {
        if (err) reject(err)
        else resolve(docs as Item[])
      })
    })
  }

  async getByCategory(categoryId: string): Promise<Item[]> {
    return new Promise((resolve, reject) => {
      itemsDb.find({ categoryId }).sort({ sortOrder: 1 }).exec((err, docs) => {
        if (err) reject(err)
        else resolve(docs as Item[])
      })
    })
  }

  async getById(id: string): Promise<Item | null> {
    return new Promise((resolve, reject) => {
      itemsDb.findOne({ _id: id }, (err, doc) => {
        if (err) reject(err)
        else resolve(doc as Item | null)
      })
    })
  }

  async create(data: ItemCreate): Promise<Item> {
    const now = new Date()
    const doc = { ...data, createdAt: now, updatedAt: now }
    return new Promise((resolve, reject) => {
      itemsDb.insert(doc, (err, newDoc) => {
        if (err) reject(err)
        else resolve(newDoc as Item)
      })
    })
  }

  async update(id: string, data: ItemUpdate): Promise<Item> {
    const updateData = { ...data, updatedAt: new Date() }
    return new Promise((resolve, reject) => {
      itemsDb.update(
        { _id: id },
        { $set: updateData },
        { returnUpdatedDocs: true },
        (err, _n, doc) => {
          if (err) reject(err)
          else resolve(doc as Item)
        }
      )
    })
  }

  async delete(id: string): Promise<number> {
    return new Promise((resolve, reject) => {
      itemsDb.remove({ _id: id }, {}, (err, n) => {
        if (err) reject(err)
        else resolve(n)
      })
    })
  }

  async toggleAvailable(id: string): Promise<Item> {
    const item = await this.getById(id)
    if (!item) throw new Error(`Item ${id} not found`)
    return this.update(id, { isAvailable: !item.isAvailable })
  }

  async reorder(ids: string[]): Promise<true> {
    const updates = ids.map((id, index) =>
      new Promise<void>((resolve, reject) => {
        itemsDb.update({ _id: id }, { $set: { sortOrder: index } }, {}, (err) => {
          if (err) reject(err)
          else resolve()
        })
      })
    )
    await Promise.all(updates)
    return true
  }
}

export const itemRepository = new ItemRepository()
