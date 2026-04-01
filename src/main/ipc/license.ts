import { ipcMain } from 'electron'
import { machineId as getMachineId } from 'node-machine-id'
import { licenseDb } from '../db/database'
import type { LicenseInfo } from '../../shared/types'

// 授權序號使用 Base32 Crockford 字母表
const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

function crockfordDecode(str: string): number {
  return str.split('').reduce((acc, ch) => acc * 32 + CROCKFORD_ALPHABET.indexOf(ch), 0)
}

function verifyLicenseKey(key: string, machineId: string): LicenseInfo {
  try {
    // 基本格式驗證
    const clean = key.replace(/-/g, '')
    if (clean.length !== 20) return { status: 'invalid' }

    for (const ch of clean) {
      if (!CROCKFORD_ALPHABET.includes(ch)) return { status: 'invalid' }
    }

    const embeddedMachineId = clean.slice(0, 8)
    const dateEncoded = clean.slice(8, 14)
    const daysEncoded = clean.slice(14, 18)
    const _checksum = clean.slice(18, 20)

    // 機器 ID 前 8 字元比對
    const machinePrefix = machineId.replace(/-/g, '').slice(0, 8).toUpperCase()
    if (embeddedMachineId !== machinePrefix) return { status: 'invalid' }

    // 用 Crockford 解碼日期（YYMMDD）
    const yearNum = crockfordDecode(dateEncoded.slice(0, 2))
    const monthNum = crockfordDecode(dateEncoded.slice(2, 4))
    const dayNum = crockfordDecode(dateEncoded.slice(4, 6))
    const startDate = new Date(2000 + yearNum, monthNum - 1, dayNum)

    // 用 Crockford 解碼天數
    const days = crockfordDecode(daysEncoded)
    const expireDate = new Date(startDate)
    expireDate.setDate(expireDate.getDate() + days)

    const now = new Date()
    if (now > expireDate) return { status: 'expired', expireDate }

    const daysRemaining = Math.ceil((expireDate.getTime() - now.getTime()) / 86400000)
    return { status: 'active', expireDate, daysRemaining }
  } catch {
    return { status: 'invalid' }
  }
}

export function registerLicenseHandlers(): void {
  ipcMain.handle('license:getMachineId', async () => {
    return getMachineId()
  })

  ipcMain.handle('license:getStatus', async () => {
    const machineId = await getMachineId()

    const record = await new Promise<{ licenseKey: string; lastVerifiedAt: Date } | null>(
      (resolve, reject) => {
        licenseDb.findOne({ _id: 'active' }, (err, doc) => {
          if (err) reject(err)
          else resolve(doc as unknown as { licenseKey: string; lastVerifiedAt: Date } | null)
        })
      }
    )

    if (!record) return { status: 'none' } as LicenseInfo

    const now = new Date()
    const lastVerified = new Date(record.lastVerifiedAt)
    if (now < lastVerified) return { status: 'invalid' } as LicenseInfo

    const info = verifyLicenseKey(record.licenseKey, machineId)

    // 更新驗證時間
    if (info.status === 'active') {
      await new Promise<void>((resolve, reject) => {
        licenseDb.update(
          { _id: 'active' },
          { $set: { lastVerifiedAt: now } },
          {},
          (err) => {
            if (err) reject(err)
            else resolve()
          }
        )
      })
    }

    return info
  })

  ipcMain.handle('license:activate', async (_e, key: string) => {
    const machineId = await getMachineId()
    const info = verifyLicenseKey(key, machineId)

    if (info.status === 'invalid') return info

    const now = new Date()
    const record = {
      _id: 'active',
      licenseKey: key,
      activatedAt: now,
      lastVerifiedAt: now,
      machineId
    }

    await new Promise<void>((resolve, reject) => {
      licenseDb.update({ _id: 'active' }, record, { upsert: true }, (err) => {
        if (err) reject(err)
        else resolve()
      })
    })

    return { ...info, activatedAt: now }
  })
}
