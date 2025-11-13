import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';
import http from 'http';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Función para verificar si el puerto está disponible
function waitForServer(port, maxAttempts = 30) {
  return new Promise((resolve, reject) => {
    let attempts = 0;

    const check = () => {
      attempts++;
      const req = http.get(`http://localhost:${port}`, (res) => {
        if (res.statusCode === 200 || res.statusCode === 404) {
          resolve();
        } else {
          setTimeout(check, 100);
        }
      });

      req.on('error', () => {
        if (attempts >= maxAttempts) {
          reject(new Error(`Server did not start on port ${port}`));
        } else {
          setTimeout(check, 100);
        }
      });

      req.end();
    };

    check();
  });
}

// Esperar a que Vite esté listo
console.log('Esperando a que Vite se inicie...');
await waitForServer(5174);

// Ejecutar Electron con ruta correcta
console.log('Iniciando Electron...');
const electronExe = path.join(__dirname, '../node_modules/electron/dist/electron.exe');
const electron = spawn(electronExe, ['.'], {
  stdio: 'inherit',
  cwd: path.join(__dirname, '..')
});

electron.on('exit', () => {
  process.exit(0);
});
