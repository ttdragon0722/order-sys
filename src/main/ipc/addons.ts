import { ipcMain } from 'electron'
import { addonGroupRepository, addonOptionRepository } from '../repositories/AddonRepository'

export function registerAddonHandlers(): void {
  ipcMain.handle('addonGroups:getAll', () => addonGroupRepository.getAll())
  ipcMain.handle('addonGroups:create', (_e, data) => addonGroupRepository.create(data))
  ipcMain.handle('addonGroups:update', (_e, id, data) => addonGroupRepository.update(id, data))
  ipcMain.handle('addonGroups:delete', (_e, id) => addonGroupRepository.delete(id))

  ipcMain.handle('addonOptions:getByGroup', (_e, groupId) =>
    addonOptionRepository.getByGroup(groupId)
  )
  ipcMain.handle('addonOptions:create', (_e, data) => addonOptionRepository.create(data))
  ipcMain.handle('addonOptions:update', (_e, id, data) => addonOptionRepository.update(id, data))
  ipcMain.handle('addonOptions:delete', (_e, id) => addonOptionRepository.delete(id))
}
