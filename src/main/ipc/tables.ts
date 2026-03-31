import { ipcMain } from 'electron'
import { tableRepository } from '../repositories/TableRepository'

export function registerTableHandlers(): void {
  ipcMain.handle('tables:getAll', () => tableRepository.getAll())
  ipcMain.handle('tables:create', (_e, data) => tableRepository.create(data))
  ipcMain.handle('tables:update', (_e, id, data) => tableRepository.update(id, data))
  ipcMain.handle('tables:delete', (_e, id) => tableRepository.delete(id))
}
