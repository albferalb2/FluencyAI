import type { AppLanguage } from "../types/language";
import { LANG_LABEL } from "../types/language";

import chinaFlag from "../assets/flags/china.jpg";
import spainFlag from "../assets/flags/spain.jpg";
import ukFlag from "../assets/flags/uk.png";

type Props = {
  onSelect: (lang: AppLanguage) => void;
};

export default function LanguagePickerScreen({ onSelect }: Props) {
  return (
    <div className="container py-5" style={{ maxWidth: 700 }}>
      <div className="text-center mb-4">
        <h1 className="fw-bold">FluencyAI</h1>
        <p className="text-muted">Elige el idioma que quieres aprender</p>
      </div>

      <div className="row g-4">
        {/* CHINO */}
        <div className="col-md-4">
          <div
            className="card h-100 text-center shadow-sm language-card"
            style={{ cursor: "pointer" }}
            onClick={() => onSelect("zh")}
          >
            <div className="card-body">
              <img
                src={chinaFlag}
                alt="China"
                style={{ width: "100%", maxHeight: 120, objectFit: "cover", borderRadius: 8 }}
              />
              <h5 className="mt-3">{LANG_LABEL["zh"]}</h5>
            </div>
          </div>
        </div>

        {/* INGLÉS */}
        <div className="col-md-4">
          <div
            className="card h-100 text-center shadow-sm language-card"
            style={{ cursor: "pointer" }}
            onClick={() => onSelect("en")}
          >
            <div className="card-body">
              <img
                src={ukFlag}
                alt="English"
                style={{ width: "100%", maxHeight: 120, objectFit: "cover", borderRadius: 8 }}
              />
              <h5 className="mt-3">{LANG_LABEL["en"]}</h5>
            </div>
          </div>
        </div>

        {/* ESPAÑOL */}
        <div className="col-md-4">
          <div
            className="card h-100 text-center shadow-sm language-card"
            style={{ cursor: "pointer" }}
            onClick={() => onSelect("es")}
          >
            <div className="card-body">
              <img
                src={spainFlag}
                alt="Español"
                style={{ width: "100%", maxHeight: 120, objectFit: "cover", borderRadius: 8 }}
              />
              <h5 className="mt-3">{LANG_LABEL["es"]}</h5>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center text-muted mt-4">
        Podrás cambiar el idioma más adelante.
      </div>
    </div>
  );
}
