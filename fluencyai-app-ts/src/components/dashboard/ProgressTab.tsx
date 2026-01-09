import type { AppLanguage } from "../../types/language";
import { LANG_LABEL } from "../../types/language";

type Props = {
  activeLanguage: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
};

export default function ProgressTab({ activeLanguage, onChangeLanguage }: Props) {
  return (
    <div className="row">
      <div className="col-md-6 mb-3">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">Stats / Progreso</h5>
          </div>
          <div className="card-body">
            <p className="text-muted">
              Aquí podrás ver estadísticas y progreso por idioma.
            </p>

            <label className="form-label fw-semibold">Cambiar idioma</label>
            <select
              className="form-select"
              value={activeLanguage}
              onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
            >
              <option value="es">{LANG_LABEL.es}</option>
              <option value="en">{LANG_LABEL.en}</option>
              <option value="zh">{LANG_LABEL.zh}</option>
            </select>

            <div className="mt-3 text-muted small">
              Tu vocabulario y chats se guardan por idioma. Si cambias, no pierdes nada: solo cambias lo que ves.
            </div>
          </div>
        </div>
      </div>

      <div className="col-md-6 mb-3">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">Resumen</h5>
          </div>
          <div className="card-body">
            <p className="text-muted mb-0">
              Próximamente: racha, tiempo de práctica, progreso por idioma, etc.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
