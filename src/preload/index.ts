import { contextBridge, ipcRenderer } from 'electron'
import type { IpcApi } from '../shared/types/electron'

const api: IpcApi = {
  categories: {
    getAll: () => ipcRenderer.invoke('categories:getAll'),
    create: (data) => ipcRenderer.invoke('categories:create', data),
    update: (id, data) => ipcRenderer.invoke('categories:update', id, data),
    delete: (id) => ipcRenderer.invoke('categories:delete', id),
    reorder: (ids) => ipcRenderer.invoke('categories:reorder', ids)
  },
  items: {
    getAll: () => ipcRenderer.invoke('items:getAll'),
    getByCategory: (categoryId) => ipcRenderer.invoke('items:getByCategory', categoryId),
    create: (data) => ipcRenderer.invoke('items:create', data),
    update: (id, data) => ipcRenderer.invoke('items:update', id, data),
    delete: (id) => ipcRenderer.invoke('items:delete', id),
    toggleAvailable: (id) => ipcRenderer.invoke('items:toggleAvailable', id),
    reorder: (ids) => ipcRenderer.invoke('items:reorder', ids)
  },
  addonGroups: {
    getAll: () => ipcRenderer.invoke('addonGroups:getAll'),
    create: (data) => ipcRenderer.invoke('addonGroups:create', data),
    update: (id, data) => ipcRenderer.invoke('addonGroups:update', id, data),
    delete: (id) => ipcRenderer.invoke('addonGroups:delete', id)
  },
  addonOptions: {
    getByGroup: (groupId) => ipcRenderer.invoke('addonOptions:getByGroup', groupId),
    create: (data) => ipcRenderer.invoke('addonOptions:create', data),
    update: (id, data) => ipcRenderer.invoke('addonOptions:update', id, data),
    delete: (id) => ipcRenderer.invoke('addonOptions:delete', id)
  },
  tables: {
    getAll: () => ipcRenderer.invoke('tables:getAll'),
    create: (data) => ipcRenderer.invoke('tables:create', data),
    update: (id, data) => ipcRenderer.invoke('tables:update', id, data),
    delete: (id) => ipcRenderer.invoke('tables:delete', id)
  },
  orders: {
    getActive: () => ipcRenderer.invoke('orders:getActive'),
    getByTable: (tableId) => ipcRenderer.invoke('orders:getByTable', tableId),
    queryAll: (range) => ipcRenderer.invoke('orders:queryAll', range),
    getHistory: (range) => ipcRenderer.invoke('orders:getHistory', range),
    getByMonth: (year, month) => ipcRenderer.invoke('orders:getByMonth', year, month),
    create: (payload) => ipcRenderer.invoke('orders:create', payload),
    addItems: (orderId, items) => ipcRenderer.invoke('orders:addItems', orderId, items),
    removeItem: (itemId) => ipcRenderer.invoke('orders:removeItem', itemId),
    print: (orderId) => ipcRenderer.invoke('orders:print', orderId),
    checkout: (orderId, data) => ipcRenderer.invoke('orders:checkout', orderId, data),
    complete: (orderId) => ipcRenderer.invoke('orders:complete', orderId),
    void: (orderId) => ipcRenderer.invoke('orders:void', orderId)
  },
  reports: {
    getSummary: (range) => ipcRenderer.invoke('reports:getSummary', range),
    getSales: (range) => ipcRenderer.invoke('reports:getSales', range),
    getTopItems: (range, limit) => ipcRenderer.invoke('reports:getTopItems', range, limit),
    exportExcel: (range) => ipcRenderer.invoke('reports:exportExcel', range)
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (data) => ipcRenderer.invoke('settings:update', data)
  },
  license: {
    getStatus: () => ipcRenderer.invoke('license:getStatus'),
    activate: (key) => ipcRenderer.invoke('license:activate', key),
    getMachineId: () => ipcRenderer.invoke('license:getMachineId')
  },
  dataTransfer: {
    exportJson: (options) => ipcRenderer.invoke('dataTransfer:exportJson', options),
    exportExcel: (options) => ipcRenderer.invoke('dataTransfer:exportExcel', options),
    import: () => ipcRenderer.invoke('dataTransfer:import')
  }
}

contextBridge.exposeInMainWorld('api', api)
