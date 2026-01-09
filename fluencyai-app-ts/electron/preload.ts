import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("api", {
  aiReply: (payload: any) => ipcRenderer.invoke("ai:reply", payload),
});
