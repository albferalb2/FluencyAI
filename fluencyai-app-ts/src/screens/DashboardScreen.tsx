import { useState } from "react";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import { logout } from "../firebase/auth.service";
import type { AppLanguage } from "../types/language";
import { LANG_LABEL } from "../types/language";

type Props = {
  activeLanguage: AppLanguage;
};

export default function DashboardScreen({ activeLanguage }: Props) {
  const [activeTab, setActiveTab] =
    useState<"hablar" | "vocabulario" | "progreso">("hablar");

  return (
    <div className="container-fluid p-0">
      {/* Header */}
      <nav className="navbar navbar-dark bg-primary shadow">
        <div className="container d-flex justify-content-between align-items-center">
          <div>
            <span className="navbar-brand mb-0 h1 fs-3">FluencyAI</span>
            <span className="navbar-text text-light ms-3">
              Idioma activo: <strong>{LANG_LABEL[activeLanguage]}</strong>
            </span>
          </div>

          <button className="btn btn-outline-light btn-sm" onClick={logout}>
            Cerrar sesión
          </button>
        </div>
      </nav>

      {/* Navegación */}
      <div className="container mt-4">
        <ul className="nav nav-pills nav-fill">
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === "hablar" ? "active" : ""}`}
              onClick={() => setActiveTab("hablar")}
            >
              Hablar con IA
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${
                activeTab === "vocabulario" ? "active" : ""
              }`}
              onClick={() => setActiveTab("vocabulario")}
            >
              Vocabulario
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${
                activeTab === "progreso" ? "active" : ""
              }`}
              onClick={() => setActiveTab("progreso")}
            >
              Progreso
            </button>
          </li>
        </ul>

        {/* Contenido */}
        <div className="mt-4">
          {/* HABLAR */}
          {activeTab === "hablar" && (
            <div className="row">
              <div className="col-md-6 mb-3">
                <div className="card h-100">
                  <div className="card-header bg-info text-white">
                    <h5 className="card-title mb-0">Modo Tutor</h5>
                  </div>
                  <div className="card-body">
                    <p className="text-muted">
                      Aquí se iniciará una lección guiada por IA.
                    </p>
                    <select className="form-select mb-3" disabled>
                      <option>Selecciona tu nivel (próximamente)</option>
                    </select>
                    <button className="btn btn-info w-100" disabled>
                      Comenzar lección
                    </button>
                  </div>
                </div>
              </div>

              <div className="col-md-6 mb-3">
                <div className="card h-100">
                  <div className="card-header bg-success text-white">
                    <h5 className="card-title mb-0">Modo Libre</h5>
                  </div>
                  <div className="card-body">
                    <p className="text-muted">
                      Conversación libre con la IA en{" "}
                      <strong>{LANG_LABEL[activeLanguage]}</strong>.
                    </p>
                    <div className="input-group mb-3">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Escribe tu mensaje..."
                        disabled
                      />
                      <button className="btn btn-success" disabled>
                        Enviar
                      </button>
                    </div>
                    <button
                      className="btn btn-outline-success w-100"
                      disabled
                    >
                      Iniciar conversación
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VOCABULARIO */}
          {activeTab === "vocabulario" && (
            <div className="row">
              <div className="col-md-8">
                <div className="card">
                  <div className="card-header bg-warning text-dark">
                    <h5 className="card-title mb-0">
                      Mi Vocabulario ({LANG_LABEL[activeLanguage]})
                    </h5>
                  </div>
                  <div className="card-body">
                    <div className="d-flex gap-2 mb-3 flex-wrap">
                      <input
                        type="text"
                        className="form-control flex-grow-1"
                        placeholder="Añadir nueva palabra..."
                        disabled
                      />
                      <button className="btn btn-primary" disabled>
                        Añadir
                      </button>
                      <button className="btn btn-outline-info" disabled>
                        20 palabras relacionadas
                      </button>
                    </div>

                    <p className="text-muted mb-0">
                      Aún no has añadido vocabulario.
                    </p>
                  </div>
                </div>
              </div>

              <div className="col-md-4">
                <div className="card">
                  <div className="card-header bg-secondary text-white">
                    <h5 className="card-title mb-0">Estadísticas</h5>
                  </div>
                  <div className="card-body text-center">
                    <p className="text-muted mb-0">
                      Las estadísticas aparecerán cuando añadas palabras.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROGRESO */}
          {activeTab === "progreso" && (
            <div className="card">
              <div className="card-body text-center">
                <p className="text-muted mb-0">
                  El progreso se mostrará cuando empieces a usar FluencyAI.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
