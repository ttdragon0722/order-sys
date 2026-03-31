import { ipcMain, dialog } from 'electron'
import { format } from 'date-fns'
import * as XLSX from 'xlsx'
import { reportsRepository } from '../repositories/ReportsRepository'
import type { DateRange } from '../../shared/types'

export function registerReportHandlers(): void {
  ipcMain.handle('reports:getSummary', (_e, range: DateRange) =>
    reportsRepository.getSummary(range)
  )

  ipcMain.handle('reports:getSales', (_e, range: DateRange) =>
    reportsRepository.getSales(range)
  )

  ipcMain.handle('reports:getTopItems', (_e, range: DateRange, limit: number) =>
    reportsRepository.getTopItems(range, limit)
  )

  ipcMain.handle('reports:exportExcel', async (_e, range: DateRange) => {
    const { orders, items } = await reportsRepository.getAllOrdersForExport(range)

    const orderRows = orders.map((o) => ({
      訂單號: o.orderNumber,
      類型: o.type === 'dine-in' ? '內用' : '外帶',
      桌號: o.tableNumber ?? '',
      狀態: o.status,
      小計: o.subtotal,
      稅額: o.taxAmount,
      合計: o.total,
      折扣: o.discount ?? 0,
      付款方式: o.paymentMethod ?? '',
      建立時間: format(new Date(o.createdAt), 'yyyy-MM-dd HH:mm:ss'),
      結帳時間: o.paidAt ? format(new Date(o.paidAt), 'yyyy-MM-dd HH:mm:ss') : ''
    }))

    const itemRows = items.map((i) => ({
      訂單號: i.orderId,
      餐點代碼: i.itemCode ?? '',
      餐點名稱: i.itemName,
      數量: i.quantity,
      單價: i.unitPrice,
      小計: i.lineTotal,
      加料: i.selectedAddons.map((a) => a.addonOptionCode ?? a.addonOptionName).join('+'),
      備註: i.note ?? ''
    }))

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(orderRows), '訂單')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(itemRows), '訂單明細')

    const { filePath } = await dialog.showSaveDialog({
      defaultPath: `銷售報表_${format(range.start, 'yyyyMMdd')}-${format(range.end, 'yyyyMMdd')}.xlsx`,
      filters: [{ name: 'Excel', extensions: ['xlsx'] }]
    })

    if (!filePath) return null

    XLSX.writeFile(wb, filePath)
    return filePath
  })
}
