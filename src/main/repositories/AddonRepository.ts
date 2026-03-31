import { addonGroupsDb, addonOptionsDb } from '../db/database'
import type {
  AddonGroup, AddonGroupCreate, AddonGroupUpdate,
  AddonOption, AddonOptionCreate, AddonOptionUpdate
} from '../../shared/types'

export class AddonGroupRepository {
  async getAll(): Promise<AddonGroup[]> {
    return new Promise((resolve, reject) => {
      addonGroupsDb.find({}).sort({ sortOrder: 1 }).exec((err, docs) => {
        if (err) reject(err)
        else resolve(docs as AddonGroup[])
      })
    })
  }

  async create(data: AddonGroupCreate): Promise<AddonGroup> {
    const now = new Date()
    const doc = { ...data, createdAt: now, updatedAt: now }
    return new Promise((resolve, reject) => {
      addonGroupsDb.insert(doc, (err, newDoc) => {
        if (err) reject(err)
        else resolve(newDoc as AddonGroup)
      })
    })
  }

  async update(id: string, data: AddonGroupUpdate): Promise<AddonGroup> {
    const updateData = { ...data, updatedAt: new Date() }
    return new Promise((resolve, reject) => {
      addonGroupsDb.update(
        { _id: id },
        { $set: updateData },
        { returnUpdatedDocs: true },
        (err, _n, doc) => {
          if (err) reject(err)
          else resolve(doc as AddonGroup)
        }
      )
    })
  }

  async delete(id: string): Promise<number> {
    // 同時刪除所有子選項
    await new Promise<void>((resolve, reject) => {
      addonOptionsDb.remove({ addonGroupId: id }, { multi: true }, (err) => {
        if (err) reject(err)
        else resolve()
      })
    })
    return new Promise((resolve, reject) => {
      addonGroupsDb.remove({ _id: id }, {}, (err, n) => {
        if (err) reject(err)
        else resolve(n)
      })
    })
  }
}

export class AddonOptionRepository {
  async getByGroup(groupId: string): Promise<AddonOption[]> {
    return new Promise((resolve, reject) => {
      addonOptionsDb.find({ addonGroupId: groupId }).sort({ sortOrder: 1 }).exec((err, docs) => {
        if (err) reject(err)
        else resolve(docs as AddonOption[])
      })
    })
  }

  async create(data: AddonOptionCreate): Promise<AddonOption> {
    const now = new Date()
    const doc = { ...data, createdAt: now, updatedAt: now }
    return new Promise((resolve, reject) => {
      addonOptionsDb.insert(doc, (err, newDoc) => {
        if (err) reject(err)
        else resolve(newDoc as AddonOption)
      })
    })
  }

  async update(id: string, data: AddonOptionUpdate): Promise<AddonOption> {
    const updateData = { ...data, updatedAt: new Date() }
    return new Promise((resolve, reject) => {
      addonOptionsDb.update(
        { _id: id },
        { $set: updateData },
        { returnUpdatedDocs: true },
        (err, _n, doc) => {
          if (err) reject(err)
          else resolve(doc as AddonOption)
        }
      )
    })
  }

  async delete(id: string): Promise<number> {
    return new Promise((resolve, reject) => {
      addonOptionsDb.remove({ _id: id }, {}, (err, n) => {
        if (err) reject(err)
        else resolve(n)
      })
    })
  }
}

export const addonGroupRepository = new AddonGroupRepository()
export const addonOptionRepository = new AddonOptionRepository()
