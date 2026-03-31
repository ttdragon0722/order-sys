import { ipcMain } from 'electron'
import { itemRepository } from '../repositories/ItemRepository'

export function registerItemHandlers(): void {
  ipcMain.handle('items:getAll', () => itemRepository.getAll())

  ipcMain.handle('items:getByCategory', (_e, categoryId) =>
    itemRepository.getByCategory(categoryId)
  )

  ipcMain.handle('items:create', (_e, data) => itemRepository.create(data))

  ipcMain.handle('items:update', (_e, id, data) => itemRepository.update(id, data))

  ipcMain.handle('items:delete', (_e, id) => itemRepository.delete(id))

  ipcMain.handle('items:toggleAvailable', (_e, id) => itemRepository.toggleAvailable(id))

  ipcMain.handle('items:reorder', (_e, ids) => itemRepository.reorder(ids))
}
