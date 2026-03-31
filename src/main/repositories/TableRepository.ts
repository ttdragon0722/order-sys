import { tablesDb } from '../db/database'
import type { Table, TableCreate, TableUpdate } from '../../shared/types'

export class TableRepository {
  async getAll(): Promise<Table[]> {
    return new Promise((resolve, reject) => {
      tablesDb.find({ isActive: true }).exec((err, docs) => {
        if (err) reject(err)
        else resolve(docs as Table[])
      })
    })
  }

  async create(data: TableCreate): Promise<Table> {
    const now = new Date()
    const doc = { ...data, createdAt: now, updatedAt: now }
    return new Promise((resolve, reject) => {
      tablesDb.insert(doc, (err, newDoc) => {
        if (err) reject(err)
        else resolve(newDoc as Table)
      })
    })
  }

  async update(id: string, data: TableUpdate): Promise<Table> {
    const updateData = { ...data, updatedAt: new Date() }
    return new Promise((resolve, reject) => {
      tablesDb.update(
        { _id: id },
        { $set: updateData },
        { returnUpdatedDocs: true },
        (err, _n, doc) => {
          if (err) reject(err)
          else resolve(doc as Table)
        }
      )
    })
  }

  async delete(id: string): Promise<number> {
    return new Promise((resolve, reject) => {
      tablesDb.remove({ _id: id }, {}, (err, n) => {
        if (err) reject(err)
        else resolve(n)
      })
    })
  }
}

export const tableRepository = new TableRepository()
