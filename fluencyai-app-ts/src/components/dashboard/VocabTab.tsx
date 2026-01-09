import { useEffect, useMemo, useState } from "react";
import type { AppLanguage } from "../../types/language";
import { LANG_LABEL } from "../../types/language";
import VocabStatsCard from "./VocabStatsCard";
import { auth } from "../../firebase/firebaseConfig";
import {
  listenUserVocab,
  upsertManyWords,
  upsertWord,
  type VocabDoc,
  deleteWord,
} from "../../firebase/vocab.service";

type Props = {
  activeLanguage: AppLanguage;
};

function normalizeWord(w: string) {
  return w.trim().toLowerCase().replace(/\s+/g, " ");
}

export default function VocabTab({ activeLanguage }: Props) {
  const [newWord, setNewWord] = useState("");
  const [items, setItems] = useState<VocabDoc[]>([]);
  const [isLoadingAI, setIsLoadingAI] = useState(false);

  const langName = useMemo(() => LANG_LABEL[activeLanguage], [activeLanguage]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setItems([]);
      return;
    }

    const unsub = listenUserVocab(
      user.uid,
      activeLanguage,
      (data) => setItems(data),
      (e) => console.error("listenUserVocab error:", e)
    );

    return () => unsub();
  }, [activeLanguage]);

  async function addWord() {
    const user = auth.currentUser;
    if (!user) return alert("Debes iniciar sesión.");

    const w = newWord.trim();
    if (!w) return;

    await upsertWord(user.uid, activeLanguage, w, "manual");
    setNewWord("");
  }

  async function generate20() {
    const user = auth.currentUser;
    if (!user) return alert("Debes iniciar sesión.");

    if (isLoadingAI) return;
    setIsLoadingAI(true);

    try {
      const prompt =
  `Genera EXACTAMENTE 20 palabras o expresiones útiles en ${langName}.
Devuelve SOLO una lista numerada del 1 al 20.
NO escribas saludos, explicaciones, frases introductorias ni texto adicional.
NO incluyas encabezados.
Cada línea debe contener únicamente la palabra o expresión.`;

      const res = await window.api.aiReply({
        language: activeLanguage,
        messages: [{ role: "user", content: prompt }],
      });

     const lines = res.text
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => /^\d+[\).\-\s]+/.test(l));

      const rawParsed = lines
        .map((l) => l.replace(/^\d+[\).\-\s]+/, "").trim())
        .filter(Boolean);

      const existing = new Set(items.map((it) => normalizeWord(it.text)));

      const unique: string[] = [];
      const seenNew = new Set<string>();

      for (const w of rawParsed) {
        const key = normalizeWord(w);
        if (!key) continue;

        if (seenNew.has(key)) continue;

        if (existing.has(key)) continue;

        seenNew.add(key);
        unique.push(w.trim());

        if (unique.length === 20) break;
      }

      if (unique.length === 0) {
        alert("No se han generado palabras nuevas (todas eran repetidas). Prueba otra vez.");
        return;
      }

      await upsertManyWords(user.uid, activeLanguage, unique, "ai");
    } catch (e) {
      console.error(e);
      alert("Error llamando a la IA. Mira la consola.");
    } finally {
      setIsLoadingAI(false);
    }
  }

  async function removeWord(docId: string) {
    const user = auth.currentUser;
    if (!user) return;

    await deleteWord(user.uid, docId);
  }

  return (
    <div className="row">
      <div className="col-md-8">
        <div className="card">
          <div className="card-header bg-warning text-dark d-flex justify-content-between align-items-center">
            <h5 className="card-title mb-0">Mi Vocabulario ({langName})</h5>
            {isLoadingAI && <span className="small text-muted">Generando…</span>}
          </div>

          <div className="card-body">
            <div className="d-flex gap-2 mb-3 flex-wrap">
              <input
                type="text"
                className="form-control flex-grow-1"
                placeholder="Añadir nueva palabra..."
                style={{ minWidth: "220px" }}
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addWord();
                }}
                disabled={isLoadingAI}
              />

              <button
                className="btn btn-primary"
                onClick={addWord}
                disabled={isLoadingAI || !newWord.trim()}
              >
                Añadir
              </button>

              <button
                className="btn btn-outline-info"
                onClick={generate20}
                disabled={isLoadingAI}
              >
                20 palabras relacionadas
              </button>
            </div>

            <div className="list-group">
              {items.map((it) => (
                <div key={it.id} className="list-group-item vocab-item">
                  <div className="vocab-left">
                    <span className="vocab-text">{it.text}</span>

                    <span
                      className={`badge rounded-pill ${
                        it.source === "ai" ? "bg-info" : "bg-secondary"
                      }`}
                    >
                      {it.source === "ai" ? "IA" : "Manual"}
                    </span>
                  </div>

                  <button
                    className="btn btn-sm btn-outline-danger vocab-delete"
                    title="Borrar palabra"
                    onClick={() => removeWord(it.id)}
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>

            {items.length === 0 && (
              <p className="text-muted mt-3 mb-0">
                Aún no tienes palabras guardadas en {langName}.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="col-md-4">
        <VocabStatsCard activeLanguage={activeLanguage} totalWords={items.length} />
      </div>
    </div>
  );
}
