import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDtPP76McndnR_5HzqD5G90zjJ-pCqRjW0",
  authDomain: "fluencyai-app.firebaseapp.com",
  projectId: "fluencyai-app",
  storageBucket: "fluencyai-app.firebasestorage.app",
  messagingSenderId: "411091637168",
  appId: "1:411091637168:web:b6f56f9aa6a6a0e8f2bc75",
};

// Evita inicializar Firebase más de una vez (MUY IMPORTANTE con Vite)
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Servicios que usaremos
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
