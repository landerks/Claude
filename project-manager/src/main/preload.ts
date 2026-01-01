import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  dbQuery: (sql: string, params?: unknown[]) =>
    ipcRenderer.invoke('db:query', { sql, params }),
  openFileDialog: () =>
    ipcRenderer.invoke('dialog:openFile'),
});
