import { settingsDb } from '../db/database'
import type { Settings, SettingsUpdate } from '../../shared/types'

const SINGLETON_ID = 'singleton'

const DEFAULT_SETTINGS: Omit<Settings, '_id' | 'updatedAt'> = {
  restaurantName: '我的餐廳',
  taxRate: 0.05,
  theme: 'system',
  currency: 'TWD',
  defaultMenuType: 'dine-in',
  tableGridRows: 5,
  tableGridCols: 7
}

export class SettingsRepository {
  async get(): Promise<Settings> {
    return new Promise((resolve, reject) => {
      settingsDb.findOne({ _id: SINGLETON_ID }, (err, doc) => {
        if (err) return reject(err)
        if (doc) return resolve(doc as Settings)

        // 初始化預設值
        const defaults: Settings = {
          ...DEFAULT_SETTINGS,
          _id: SINGLETON_ID,
          updatedAt: new Date()
        }
        settingsDb.insert(defaults, (insertErr, newDoc) => {
          if (insertErr) reject(insertErr)
          else resolve(newDoc as Settings)
        })
      })
    })
  }

  async update(data: SettingsUpdate): Promise<Settings> {
    const updateData = { ...data, updatedAt: new Date() }
    return new Promise((resolve, reject) => {
      settingsDb.update(
        { _id: SINGLETON_ID },
        { $set: updateData },
        { returnUpdatedDocs: true, upsert: true },
        (err, _n, doc) => {
          if (err) reject(err)
          else resolve(doc as Settings)
        }
      )
    })
  }
}

export const settingsRepository = new SettingsRepository()
