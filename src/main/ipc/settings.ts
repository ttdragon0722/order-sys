import { ipcMain } from 'electron'
import { settingsRepository } from '../repositories/SettingsRepository'

export function registerSettingsHandlers(): void {
  ipcMain.handle('settings:get', () => settingsRepository.get())
  ipcMain.handle('settings:update', (_e, data) => settingsRepository.update(data))
}
