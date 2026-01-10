import { useEffect, useMemo, useState } from "react";
import type { AppLanguage } from "../../types/language";
import { LANG_LABEL } from "../../types/language";
import { auth } from "../../firebase/firebaseConfig";
import { listenAllUserStats, type StatsDoc } from "../../firebase/stats.service";

type Props = {
  activeLanguage: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => Promise<void> | void;
};

const ALL_LANGS: AppLanguage[] = ["es", "en", "zh"];

function fmtTime(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;

  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

export default function ProgressTab({ activeLanguage, onChangeLanguage }: Props) {
  const [stats, setStats] = useState<Partial<Record<AppLanguage, StatsDoc>>>({});
  const [viewLang, setViewLang] = useState<AppLanguage>(activeLanguage);

  useEffect(() => setViewLang(activeLanguage), [activeLanguage]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const unsub = listenAllUserStats(
      user.uid,
      (map) => setStats(map),
      (e) => console.error("listenAllUserStats error:", e)
    );

    return () => unsub();
  }, []);

  const view = stats[viewLang] ?? { language: viewLang, timeSpentSeconds: 0, sessionsCount: 0, vocabCount: 0, currentLevel: 1 };

  const maxTime = useMemo(() => {
    return Math.max(
      1,
      ...ALL_LANGS.map((l) => stats[l]?.timeSpentSeconds ?? 0)
    );
  }, [stats]);

  const maxVocab = useMemo(() => {
    return Math.max(
      1,
      ...ALL_LANGS.map((l) => stats[l]?.vocabCount ?? 0)
    );
  }, [stats]);

  async function handleChangeLang(lang: AppLanguage) {
    setViewLang(lang);
    await onChangeLanguage(lang);
  }

  return (
    <div className="row g-3">
      {/* Card izquierda */}
      <div className="col-md-6">
        <div className="card">
          <div className="card-header">
            <div className="fw-semibold">Stats / Progreso</div>
          </div>

          <div className="card-body">
            <div className="mb-2 text-muted">Aquí podrás ver estadísticas y progreso por idioma.</div>

            <label className="form-label mt-3">Cambiar idioma</label>
            <select
              className="form-select"
              value={viewLang}
              onChange={(e) => handleChangeLang(e.target.value as AppLanguage)}
            >
              <option value="es">Español</option>
              <option value="en">Inglés</option>
              <option value="zh">Chino</option>
            </select>

            <div className="mt-3 small text-muted">
              Tu vocabulario y chats se guardan por idioma. Si cambias, no pierdes nada: solo cambias lo que ves.
            </div>

            <hr />

            <div className="d-flex justify-content-between">
              <span className="text-muted">Idioma:</span>
              <strong>{LANG_LABEL[viewLang]}</strong>
            </div>

            <div className="d-flex justify-content-between mt-2">
              <span className="text-muted">Tiempo total:</span>
              <strong>{fmtTime(view.timeSpentSeconds ?? 0)}</strong>
            </div>

            <div className="d-flex justify-content-between mt-2">
              <span className="text-muted">Sesiones:</span>
              <strong>{view.sessionsCount ?? 0}</strong>
            </div>

            <div className="d-flex justify-content-between mt-2">
              <span className="text-muted">Vocabulario:</span>
              <strong>{view.vocabCount ?? 0}</strong>
            </div>

            <div className="d-flex justify-content-between mt-2">
              <span className="text-muted">Nivel:</span>
              <strong>{view.currentLevel ?? 1}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Card derecha */}
      <div className="col-md-6">
        <div className="card">
          <div className="card-header">
            <div className="fw-semibold">Comparativa por idioma</div>
          </div>

          <div className="card-body">
            <div className="mb-3">
              <div className="fw-semibold mb-2">Tiempo (relativo)</div>
              {ALL_LANGS.map((l) => {
                const t = stats[l]?.timeSpentSeconds ?? 0;
                const pct = Math.round((t / maxTime) * 100);
                return (
                  <div key={l} className="mb-2">
                    <div className="d-flex justify-content-between small">
                      <span>{LANG_LABEL[l]}</span>
                      <span>{fmtTime(t)}</span>
                    </div>
                    <div className="progress" style={{ height: 10 }}>
                      <div className="progress-bar" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <div className="fw-semibold mb-2">Vocabulario (relativo)</div>
              {ALL_LANGS.map((l) => {
                const v = stats[l]?.vocabCount ?? 0;
                const pct = Math.round((v / maxVocab) * 100);
                return (
                  <div key={l} className="mb-2">
                    <div className="d-flex justify-content-between small">
                      <span>{LANG_LABEL[l]}</span>
                      <span>{v}</span>
                    </div>
                    <div className="progress" style={{ height: 10 }}>
                      <div className="progress-bar" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="small text-muted mt-3">
              (El vocabulario se actualizará cuando lo conectemos desde VocabTab automáticamente.)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
