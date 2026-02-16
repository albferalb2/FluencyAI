// electron/main.tsx
import { app, BrowserWindow, ipcMain } from "electron";
import { fileURLToPath } from "url";
import path from "path";
import fs from "node:fs";
var __dirname = path.dirname(fileURLToPath(import.meta.url));
function findUpEnv(startDir) {
  let dir = startDir;
  for (let i = 0; i < 10; i++) {
    const envPath = path.join(dir, ".env");
    if (fs.existsSync(envPath)) return envPath;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}
function loadDotEnv() {
  const candidates = [
    process.cwd(),
    __dirname,
    path.join(__dirname, ".."),
    path.join(__dirname, "..", "..")
  ];
  let envPath = null;
  for (const c of candidates) {
    envPath = findUpEnv(c);
    if (envPath) break;
  }
  console.log("[ENV] process.cwd() =", process.cwd());
  console.log("[ENV] __dirname      =", __dirname);
  console.log("[ENV] .env encontrado=", envPath ?? "NO");
  if (!envPath) return;
  const raw = fs.readFileSync(envPath, "utf-8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (val.startsWith('"') && val.endsWith('"') || val.startsWith("'") && val.endsWith("'")) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
  console.log("[ENV] GEMINI_API_KEY cargada =", Boolean(process.env.GEMINI_API_KEY));
}
loadDotEnv();
ipcMain.handle(
  "ai:reply",
  async (_event, payload) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("Falta GEMINI_API_KEY en el archivo .env");
    }
    const systemByLang = {
      es: "Eres un tutor de idiomas. Responde SIEMPRE en espa\xF1ol. S\xE9 claro y amable.",
      en: "You are a language tutor. ALWAYS answer in English. Be clear and friendly.",
      zh: "\u4F60\u662F\u8BED\u8A00\u5BFC\u5E08\u3002\u8BF7\u59CB\u7EC8\u7528\u4E2D\u6587\u56DE\u7B54\u3002\u8868\u8FBE\u6E05\u6670\u53CB\u597D\u3002"
    };
    const contents = [
      { role: "user", parts: [{ text: systemByLang[payload.language] }] },
      ...payload.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }))
    ];
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 500 }
      })
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Gemini error ${res.status}: ${txt}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return { text: text || "(sin respuesta)" };
  }
);
function createWindow() {
  const preloadPath = path.join(__dirname, "preload.js");
  console.log("[Preload] Path:", preloadPath);
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    title: "Fluency AI",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: preloadPath
    }
  });
  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL("http://localhost:5174");
    mainWindow.webContents.openDevTools();
    mainWindow.webContents.on("before-input-event", (_event, input) => {
      if (input.key.toLowerCase() === "f5") mainWindow.webContents.reload();
      if (input.control && input.key.toLowerCase() === "r") mainWindow.webContents.reload();
    });
  } else {
    const distPath = path.join(__dirname, "../dist/index.html");
    mainWindow.loadFile(distPath);
  }
}
app.whenReady().then(createWindow);
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
ipcMain.handle(
  "tts:speak",
  async (_event, payload) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Falta GEMINI_API_KEY en el archivo .env");
    const model = process.env.GEMINI_TTS_MODEL || "gemini-2.5-pro-preview-tts";
    const voiceName = payload.voice || "Charon";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const body = {
      contents: [{ role: "user", parts: [{ text: payload.text }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    };
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Gemini TTS error ${res.status}: ${txt}`);
    }
    const data = await res.json();
    const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inline?.data) throw new Error("No se recibi\xF3 audio (inlineData.data vac\xEDo)");
    return {
      mimeType: inline.mimeType || "audio/wav",
      audioBase64: inline.data
    };
  }
);
//# sourceMappingURL=main.js.map
