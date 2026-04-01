import { ipcMain } from 'electron'
import { categoryRepository } from '../repositories/CategoryRepository'

export function registerCategoryHandlers(): void {
  ipcMain.handle('categories:getAll', async () => {
    await categoryRepository.ensureTakeoutSystemCategory()
    return categoryRepository.getAll()
  })

  ipcMain.handle('categories:create', (_e, data) => categoryRepository.create(data))

  ipcMain.handle('categories:update', (_e, id, data) => categoryRepository.update(id, data))

  ipcMain.handle('categories:delete', (_e, id) => categoryRepository.delete(id))

  ipcMain.handle('categories:reorder', (_e, ids) => categoryRepository.reorder(ids))
}
