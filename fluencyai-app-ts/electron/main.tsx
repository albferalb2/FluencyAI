import { app, BrowserWindow, ipcMain } from "electron";
import { fileURLToPath } from "url";
import path from "path";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));


function findUpEnv(startDir: string) {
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
    path.join(__dirname, "..", ".."),
  ];

  let envPath: string | null = null;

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

    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }

    if (!process.env[key]) process.env[key] = val;
  }

  console.log("[ENV] GEMINI_API_KEY cargada =", Boolean(process.env.GEMINI_API_KEY));
}


loadDotEnv();


ipcMain.handle(
  "ai:reply",
  async (
    _event,
    payload: {
      language: "es" | "en" | "zh";
      messages: { role: "user" | "assistant"; content: string }[];
    }
  ) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("Falta GEMINI_API_KEY en el archivo .env");
    }

    const systemByLang: Record<string, string> = {
      es: "Eres un tutor de idiomas. Responde SIEMPRE en español. Sé claro y amable.",
      en: "You are a language tutor. ALWAYS answer in English. Be clear and friendly.",
      zh: "你是语言导师。请始终用中文回答。表达清晰友好。",
    };

    const contents = [
      { role: "user", parts: [{ text: systemByLang[payload.language] }] },
      ...payload.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
    ];

const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;



    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 500 },
      }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Gemini error ${res.status}: ${txt}`);
    }

    const data = await res.json();

    const text =
      data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("") ??
      "";

    return { text: text || "(sin respuesta)" };
  }
);
// ===== WAV helpers (PCM -> WAV) =====
function parseMimeRate(mimeType: string) {
  // ejemplo: "audio/L16;rate=24000"
  const match = /rate=(\d+)/i.exec(mimeType);
  return match ? parseInt(match[1], 10) : 24000;
}

function pcm16ToWavBase64(pcmBase64: string, sampleRate = 24000) {
  const pcm = Buffer.from(pcmBase64, "base64");

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);

  const wav = Buffer.concat([header, pcm]);
  return wav.toString("base64");
}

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
      preload: preloadPath,
    },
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
  async (_event, payload: { language: "es" | "en" | "zh"; text: string; voice?: string }) => {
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
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    };

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Gemini TTS error ${res.status}: ${txt}`);
    }

    const data = await res.json();
    const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;

    if (!inline?.data) throw new Error("No se recibió audio (inlineData.data vacío)");

    return {
      mimeType: inline.mimeType || "audio/wav",
      audioBase64: inline.data,
    };
  }
  
);

