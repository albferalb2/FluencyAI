import { useEffect, useState } from "react";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import { logout } from "../firebase/auth.service";
import type { AppLanguage } from "../types/language";
import { LANG_LABEL } from "../types/language";
import { useTheme } from "../hooks/useTheme";

import DashboardTabs from "../components/dashboard/DashboardTabs";
import SpeakTab from "../components/dashboard/SpeakTab";
import VocabTab from "../components/dashboard/VocabTab";
import ProgressTab from "../components/dashboard/ProgressTab";

type TabKey = "hablar" | "vocabulario" | "progreso";

export default function DashboardScreen() {
  const [activeTab, setActiveTab] = useState<TabKey>("hablar");

  const [activeLanguage, setActiveLanguage] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem("activeLanguage");
    return saved === "es" || saved === "en" || saved === "zh" ? saved : "es";
  });

  useEffect(() => {
    localStorage.setItem("activeLanguage", activeLanguage);
  }, [activeLanguage]);

  const { theme, toggleTheme } = useTheme();

  return (
    <div className="container-fluid p-0">
      <nav className="navbar navbar-dark bg-primary shadow">
        <div className="container d-flex justify-content-between align-items-center">
          <div>
            <span className="navbar-brand mb-0 h1 fs-3">FluencyAI</span>
            <span className="navbar-text text-light ms-3">
              Idioma activo: <strong>{LANG_LABEL[activeLanguage]}</strong>
            </span>
          </div>

          <div className="d-flex gap-2 align-items-center">
            <button
              className="btn btn-outline-light btn-sm"
              onClick={toggleTheme}
            >
              {theme === "dark" ? "☀️ Claro" : "🌙 Oscuro"}
            </button>

            <button
              className="btn btn-outline-light btn-sm"
              onClick={logout}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </nav>

      <div className="container mt-4">
        <DashboardTabs
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        <div className="mt-4">
          {activeTab === "hablar" && (
            <SpeakTab activeLanguage={activeLanguage} />
          )}

          {activeTab === "vocabulario" && (
            <VocabTab activeLanguage={activeLanguage} />
          )}

          {activeTab === "progreso" && (
            <ProgressTab
              activeLanguage={activeLanguage}
              onChangeLanguage={setActiveLanguage}
            />
          )}
        </div>
      </div>
    </div>
  );
}
