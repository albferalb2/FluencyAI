import type { AppLanguage } from "../../types/language";
import { LANG_LABEL } from "../../types/language";

type Props = {
  activeLanguage: AppLanguage;
  totalWords?: number;
};

export default function VocabStatsCard({ activeLanguage, totalWords = 0 }: Props) {
  return (
    <div className="card">
      <div className="card-header bg-secondary text-white">
        <h5 className="card-title mb-0">Estadísticas</h5>
      </div>
      <div className="card-body text-center">
        <p className="text-muted mb-2">Idioma: <strong>{LANG_LABEL[activeLanguage]}</strong></p>
        <h3 className="mb-0">{totalWords}</h3>
        <p className="text-muted">Palabras guardadas</p>
      </div>
    </div>
  );
}
