const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  aiReply: (payload) => ipcRenderer.invoke("ai:reply", payload),

  // ✅ lo que te falta
  ttsSpeak: (payload) => ipcRenderer.invoke("tts:speak", payload),
});

console.log("[preload] api expuesta:", Object.keys(globalThis.api || {}));
