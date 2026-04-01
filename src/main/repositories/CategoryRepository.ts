import { categoriesDb } from '../db/database'
import type { Category, CategoryCreate, CategoryUpdate } from '../../shared/types'

export class CategoryRepository {
  async getAll(): Promise<Category[]> {
    return new Promise((resolve, reject) => {
      categoriesDb.find({}).sort({ sortOrder: 1 }).exec((err, docs) => {
        if (err) reject(err)
        else resolve(docs as Category[])
      })
    })
  }

  async create(data: CategoryCreate): Promise<Category> {
    const now = new Date()
    const doc = { ...data, createdAt: now, updatedAt: now }
    return new Promise((resolve, reject) => {
      categoriesDb.insert(doc, (err, newDoc) => {
        if (err) reject(err)
        else resolve(newDoc as Category)
      })
    })
  }

  async update(id: string, data: CategoryUpdate): Promise<Category> {
    const updateData = { ...data, updatedAt: new Date() }
    return new Promise((resolve, reject) => {
      categoriesDb.update(
        { _id: id },
        { $set: updateData },
        { returnUpdatedDocs: true },
        (err, _n, doc) => {
          if (err) reject(err)
          else resolve(doc as Category)
        }
      )
    })
  }

  async delete(id: string): Promise<number> {
    const cat = await new Promise<Category | null>((resolve, reject) => {
      categoriesDb.findOne({ _id: id }, (err, doc) => {
        if (err) reject(err)
        else resolve(doc as Category | null)
      })
    })
    if (cat?.isSystem) throw new Error('系統分類不可刪除')
    return new Promise((resolve, reject) => {
      categoriesDb.remove({ _id: id }, {}, (err, n) => {
        if (err) reject(err)
        else resolve(n)
      })
    })
  }

  async ensureTakeoutSystemCategory(): Promise<void> {
    return new Promise((resolve, reject) => {
      categoriesDb.findOne({ isSystem: true, menuType: 'takeout' }, (err, doc) => {
        if (err) return reject(err)
        if (doc) return resolve()
        const now = new Date()
        categoriesDb.insert(
          {
            name: '外帶菜單',
            icon: '🥡',
            menuType: 'takeout',
            defaultAddonGroupIds: [],
            sortOrder: 0,
            isActive: true,
            isSystem: true,
            createdAt: now,
            updatedAt: now
          },
          (insertErr) => {
            if (insertErr) reject(insertErr)
            else resolve()
          }
        )
      })
    })
  }

  async reorder(ids: string[]): Promise<true> {
    const updates = ids.map((id, index) =>
      new Promise<void>((resolve, reject) => {
        categoriesDb.update({ _id: id }, { $set: { sortOrder: index } }, {}, (err) => {
          if (err) reject(err)
          else resolve()
        })
      })
    )
    await Promise.all(updates)
    return true
  }
}

export const categoryRepository = new CategoryRepository()
