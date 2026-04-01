import { ipcMain } from 'electron'
import { orderRepository } from '../repositories/OrderRepository'

export function registerOrderHandlers(): void {
  ipcMain.handle('orders:getActive', () => orderRepository.getActive())

  ipcMain.handle('orders:getByTable', (_e, tableId) => orderRepository.getByTable(tableId))

  ipcMain.handle('orders:queryAll', (_e, range) => orderRepository.queryAll(range))

  ipcMain.handle('orders:getHistory', (_e, range) => orderRepository.getHistory(range))

  ipcMain.handle('orders:getByMonth', (_e, year, month) =>
    orderRepository.getByMonth(year, month)
  )

  ipcMain.handle('orders:create', (_e, payload) => orderRepository.create(payload))

  ipcMain.handle('orders:addItems', (_e, orderId, items) =>
    orderRepository.addItems(orderId, items)
  )

  ipcMain.handle('orders:removeItem', (_e, itemId) => orderRepository.removeItem(itemId))

  ipcMain.handle('orders:print', (_e, orderId) => orderRepository.print(orderId))

  ipcMain.handle('orders:checkout', (_e, orderId, data) =>
    orderRepository.checkout(orderId, data)
  )

  ipcMain.handle('orders:complete', (_e, orderId) => orderRepository.complete(orderId))

  ipcMain.handle('orders:void', (_e, orderId) => orderRepository.void(orderId))
}
