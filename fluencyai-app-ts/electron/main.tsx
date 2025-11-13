import { app, BrowserWindow } from 'electron';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    title: 'Fluency AI',
  });

  // En desarrollo cargamos desde Vite dev server
  const isDev = !app.isPackaged;
  
  if (isDev) {
    console.log('Cargando desde dev server...');
    mainWindow.loadURL('http://localhost:5174');
    mainWindow.webContents.openDevTools();
    
    // HMR para desarrollo
    mainWindow.webContents.on('before-input-event', (_event, input) => {
      // F5 para recargar
      if (input.key.toLowerCase() === 'f5') {
        mainWindow.webContents.reload();
      }
      // Ctrl+R para recargar
      if (input.control && input.key.toLowerCase() === 'r') {
        mainWindow.webContents.reload();
      }
    });
  } else {
    console.log('Cargando desde archivo compilado...');
    const distPath = path.join(__dirname, '../dist/index.html');
    mainWindow.loadFile(distPath);
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});