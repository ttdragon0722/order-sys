import { ipcMain, dialog } from 'electron'
import { format } from 'date-fns'
import * as XLSX from 'xlsx'
import * as fs from 'fs'
import {
  categoriesDb,
  itemsDb,
  addonGroupsDb,
  addonOptionsDb,
  tablesDb,
  settingsDb
} from '../db/database'
import type { ExportOptions, ExportData, ImportResult } from '../../shared/types'

// ─── NeDB Helpers ─────────────────────────────────────────────────────────────

type AnyDoc = Record<string, unknown>

function dbFindAll(db: typeof categoriesDb): Promise<AnyDoc[]> {
  return new Promise((resolve, reject) => {
    db.find({}, (err: Error | null, docs: AnyDoc[]) => {
      if (err) reject(err)
      else resolve(docs)
    })
  })
}

function dbFindOne(db: typeof settingsDb): Promise<AnyDoc | null> {
  return new Promise((resolve, reject) => {
    db.findOne({}, (err: Error | null, doc: AnyDoc | null) => {
      if (err) reject(err)
      else resolve(doc)
    })
  })
}

function dbRemoveAll(db: typeof categoriesDb): Promise<number> {
  return new Promise((resolve, reject) => {
    db.remove({}, { multi: true }, (err: Error | null, n: number) => {
      if (err) reject(err)
      else resolve(n)
    })
  })
}

function dbInsertMany(db: typeof categoriesDb, docs: AnyDoc[]): Promise<AnyDoc[]> {
  if (docs.length === 0) return Promise.resolve([])
  return new Promise((resolve, reject) => {
    db.insert(docs, (err: Error | null, newDocs: AnyDoc[]) => {
      if (err) reject(err)
      else resolve(newDocs)
    })
  })
}

function dbInsertOne(db: typeof settingsDb, doc: AnyDoc): Promise<AnyDoc> {
  return new Promise((resolve, reject) => {
    db.insert(doc, (err: Error | null, newDoc: AnyDoc) => {
      if (err) reject(err)
      else resolve(newDoc)
    })
  })
}

// ─── Data Collection ──────────────────────────────────────────────────────────

async function collectData(options: ExportOptions): Promise<ExportData['data']> {
  const data: ExportData['data'] = {}

  if (options.includeMenu) {
    const [categories, items, addonGroups, addonOptions] = await Promise.all([
      dbFindAll(categoriesDb),
      dbFindAll(itemsDb),
      dbFindAll(addonGroupsDb),
      dbFindAll(addonOptionsDb)
    ])
    data.categories = categories as unknown as ExportData['data']['categories']
    data.items = items as unknown as ExportData['data']['items']
    data.addonGroups = addonGroups as unknown as ExportData['data']['addonGroups']
    data.addonOptions = addonOptions as unknown as ExportData['data']['addonOptions']
  }

  if (options.includeTables) {
    data.tables = (await dbFindAll(tablesDb)) as unknown as ExportData['data']['tables']
  }

  if (options.includeSettings) {
    data.settings = (await dbFindOne(settingsDb)) as unknown as ExportData['data']['settings']
  }

  return data
}

// ─── Excel Helpers ────────────────────────────────────────────────────────────

function toRows(docs: AnyDoc[]): AnyDoc[] {
  return docs.map((doc) => {
    const row: AnyDoc = {}
    for (const [k, v] of Object.entries(doc)) {
      if (Array.isArray(v)) {
        row[k] = JSON.stringify(v)
      } else if (v instanceof Date) {
        row[k] = v.toISOString()
      } else {
        row[k] = v
      }
    }
    return row
  })
}

function fromRows(rows: AnyDoc[], arrayFields: string[]): AnyDoc[] {
  return rows.map((row) => {
    const doc: AnyDoc = {}
    for (const [k, v] of Object.entries(row)) {
      if (arrayFields.includes(k) && typeof v === 'string') {
        try {
          doc[k] = JSON.parse(v)
        } catch {
          doc[k] = []
        }
      } else {
        doc[k] = v
      }
    }
    return doc
  })
}

function settingsToKv(settings: AnyDoc): AnyDoc[] {
  return Object.entries(settings).map(([key, value]) => ({
    欄位: key,
    值: Array.isArray(value) ? JSON.stringify(value) : value instanceof Date ? value.toISOString() : value
  }))
}

function kvToSettings(rows: AnyDoc[]): AnyDoc {
  const obj: AnyDoc = {}
  for (const row of rows) {
    const key = row['欄位'] as string
    const val = row['值']
    obj[key] = val
  }
  return obj
}

// ─── Import Logic ─────────────────────────────────────────────────────────────

async function importData(exportData: ExportData): Promise<ImportResult> {
  const counts: ImportResult['counts'] = {
    categories: 0,
    items: 0,
    addonGroups: 0,
    addonOptions: 0,
    tables: 0,
    settings: false
  }

  const { data } = exportData

  if (data.categories !== undefined) {
    await dbRemoveAll(categoriesDb)
    await dbInsertMany(categoriesDb, data.categories as unknown as AnyDoc[])
    counts.categories = data.categories.length
  }

  if (data.items !== undefined) {
    await dbRemoveAll(itemsDb)
    await dbInsertMany(itemsDb, data.items as unknown as AnyDoc[])
    counts.items = data.items.length
  }

  if (data.addonGroups !== undefined) {
    await dbRemoveAll(addonGroupsDb)
    await dbInsertMany(addonGroupsDb, data.addonGroups as unknown as AnyDoc[])
    counts.addonGroups = data.addonGroups.length
  }

  if (data.addonOptions !== undefined) {
    await dbRemoveAll(addonOptionsDb)
    await dbInsertMany(addonOptionsDb, data.addonOptions as unknown as AnyDoc[])
    counts.addonOptions = data.addonOptions.length
  }

  if (data.tables !== undefined) {
    await dbRemoveAll(tablesDb)
    await dbInsertMany(tablesDb, data.tables as unknown as AnyDoc[])
    counts.tables = data.tables.length
  }

  if (data.settings !== undefined && data.settings !== null) {
    await dbRemoveAll(settingsDb)
    await dbInsertOne(settingsDb, data.settings as unknown as AnyDoc)
    counts.settings = true
  }

  return {
    success: true,
    message: '匯入成功',
    counts
  }
}

// ─── Parse Imported File ──────────────────────────────────────────────────────

function parseJsonFile(filePath: string): ExportData {
  const content = fs.readFileSync(filePath, 'utf-8')
  const parsed = JSON.parse(content)
  if (!parsed.version || !parsed.data) {
    throw new Error('無效的備份檔案格式')
  }
  return parsed as ExportData
}

function parseExcelFile(filePath: string): ExportData {
  const wb = XLSX.readFile(filePath)
  const data: ExportData['data'] = {}

  const categorySheet = wb.Sheets['分類']
  if (categorySheet) {
    const rows = XLSX.utils.sheet_to_json<AnyDoc>(categorySheet)
    data.categories = fromRows(rows, ['defaultAddonGroupIds']) as unknown as ExportData['data']['categories']
  }

  const itemSheet = wb.Sheets['餐點']
  if (itemSheet) {
    const rows = XLSX.utils.sheet_to_json<AnyDoc>(itemSheet)
    data.items = fromRows(rows, ['addonGroupIds']) as unknown as ExportData['data']['items']
  }

  const addonGroupSheet = wb.Sheets['加料組']
  if (addonGroupSheet) {
    const rows = XLSX.utils.sheet_to_json<AnyDoc>(addonGroupSheet)
    data.addonGroups = fromRows(rows, []) as unknown as ExportData['data']['addonGroups']
  }

  const addonOptionSheet = wb.Sheets['加料選項']
  if (addonOptionSheet) {
    const rows = XLSX.utils.sheet_to_json<AnyDoc>(addonOptionSheet)
    data.addonOptions = fromRows(rows, []) as unknown as ExportData['data']['addonOptions']
  }

  const tableSheet = wb.Sheets['桌位']
  if (tableSheet) {
    const rows = XLSX.utils.sheet_to_json<AnyDoc>(tableSheet)
    data.tables = fromRows(rows, ['cells']) as unknown as ExportData['data']['tables']
  }

  const settingsSheet = wb.Sheets['系統設定']
  if (settingsSheet) {
    const rows = XLSX.utils.sheet_to_json<AnyDoc>(settingsSheet)
    data.settings = kvToSettings(rows) as unknown as ExportData['data']['settings']
  }

  return { version: '1.0', exportedAt: new Date().toISOString(), data }
}

// ─── IPC Handlers ─────────────────────────────────────────────────────────────

export function registerDataTransferHandlers(): void {
  ipcMain.handle('dataTransfer:exportJson', async (_e, options: ExportOptions) => {
    const data = await collectData(options)
    const exportData: ExportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      data
    }

    const { filePath } = await dialog.showSaveDialog({
      defaultPath: `pos_backup_${format(new Date(), 'yyyyMMdd_HHmm')}.json`,
      filters: [{ name: 'JSON 備份', extensions: ['json'] }]
    })

    if (!filePath) return null

    fs.writeFileSync(filePath, JSON.stringify(exportData, null, 2), 'utf-8')
    return filePath
  })

  ipcMain.handle('dataTransfer:exportExcel', async (_e, options: ExportOptions) => {
    const data = await collectData(options)

    const wb = XLSX.utils.book_new()

    if (data.categories) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(toRows(data.categories as unknown as AnyDoc[])), '分類')
    }
    if (data.items) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(toRows(data.items as unknown as AnyDoc[])), '餐點')
    }
    if (data.addonGroups) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(toRows(data.addonGroups as unknown as AnyDoc[])), '加料組')
    }
    if (data.addonOptions) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(toRows(data.addonOptions as unknown as AnyDoc[])), '加料選項')
    }
    if (data.tables) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(toRows(data.tables as unknown as AnyDoc[])), '桌位')
    }
    if (data.settings) {
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(settingsToKv(data.settings as unknown as AnyDoc)),
        '系統設定'
      )
    }

    const { filePath } = await dialog.showSaveDialog({
      defaultPath: `pos_backup_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`,
      filters: [{ name: 'Excel', extensions: ['xlsx'] }]
    })

    if (!filePath) return null

    XLSX.writeFile(wb, filePath)
    return filePath
  })

  ipcMain.handle('dataTransfer:import', async () => {
    const { filePaths, canceled } = await dialog.showOpenDialog({
      title: '選擇備份檔案',
      filters: [
        { name: '備份檔案', extensions: ['json', 'xlsx'] },
        { name: 'JSON', extensions: ['json'] },
        { name: 'Excel', extensions: ['xlsx'] }
      ],
      properties: ['openFile']
    })

    if (canceled || filePaths.length === 0) {
      return { success: false, message: '已取消', counts: { categories: 0, items: 0, addonGroups: 0, addonOptions: 0, tables: 0, settings: false } }
    }

    const filePath = filePaths[0]
    const isExcel = filePath.toLowerCase().endsWith('.xlsx')

    const exportData = isExcel ? parseExcelFile(filePath) : parseJsonFile(filePath)
    return importData(exportData)
  })
}
