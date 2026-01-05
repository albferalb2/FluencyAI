import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";

import DashboardScreen from "../screens/DashboardScreen";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import LanguagePickerScreen from "../screens/LanguagePickerScreen";

import { getUserProfile, setUserLanguage } from "../firebase/user.service";
import type { AppLanguage } from "../types/language";

export default function AppRouter() {
  const [loading, setLoading] = useState(true);
  const [logged, setLogged] = useState(false);
  const [authView, setAuthView] = useState<"login" | "register">("login");

  const [language, setLanguage] = useState<AppLanguage | null>(null);
  const [needsLanguage, setNeedsLanguage] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setLogged(!!user);

      if (!user) {
        setLanguage(null);
        setNeedsLanguage(false);
        setLoading(false);
        return;
      }

      // Cargar perfil y comprobar idioma
      try {
        const profile = await getUserProfile(user.uid);
        const lang = profile?.activeLanguage as AppLanguage | undefined;

        if (!lang) {
          setNeedsLanguage(true);
          setLanguage(null);
        } else {
          setNeedsLanguage(false);
          setLanguage(lang);
        }
      } catch {
        // Si falla lectura (raro), forzamos selección
        setNeedsLanguage(true);
        setLanguage(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  async function handleSelectLanguage(lang: AppLanguage) {
    const user = auth.currentUser;
    if (!user) return;

    await setUserLanguage(user.uid, lang);
    setLanguage(lang);
    setNeedsLanguage(false);
  }

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <div className="mt-3">Cargando FluencyAI...</div>
      </div>
    );
  }

  if (!logged) {
    return authView === "login" ? (
      <LoginScreen onGoRegister={() => setAuthView("register")} />
    ) : (
      <RegisterScreen onGoLogin={() => setAuthView("login")} />
    );
  }

  // Si está logueado pero sin idioma: obligar a elegir
  if (needsLanguage || !language) {
    return <LanguagePickerScreen onSelect={handleSelectLanguage} />;
  }

  // Ya tiene idioma, entra a la app
  return <DashboardScreen activeLanguage={language} />;
}
