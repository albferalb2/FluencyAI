const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  aiReply: (payload) => ipcRenderer.invoke("ai:reply", payload),
});
