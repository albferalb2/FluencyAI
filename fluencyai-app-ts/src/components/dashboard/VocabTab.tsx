import { useEffect, useMemo, useState } from "react";
import type { AppLanguage } from "../../types/language";
import { LANG_LABEL } from "../../types/language";
import VocabStatsCard from "./VocabStatsCard";
import { auth } from "../../firebase/firebaseConfig";
import {
  listenUserVocab,
  upsertManyWords,
  upsertManyWordsWithPinyin,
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

async function getPinyinFromAI(chinese: string): Promise<string> {
  const prompt =
    `Convierte este texto chino a pinyin con tonos. ` +
    `Devuelve SOLO el pinyin, sin explicaciones.\n\nTexto: ${chinese}`;

  const res = await window.api.aiReply({
    language: "zh",
    messages: [{ role: "user", content: prompt }],
  });

  return res.text.split(/\r?\n/)[0].trim();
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

    let pinyin: string | undefined = undefined;

    if (activeLanguage === "zh") {
      try {
        pinyin = await getPinyinFromAI(w);
      } catch (e) {
        console.error("Error obteniendo pinyin:", e);
      }
    }

    await upsertWord(user.uid, activeLanguage, w, "manual", pinyin);
    setNewWord("");
  }

  async function generate20() {
    const user = auth.currentUser;
    if (!user) return alert("Debes iniciar sesión.");

    if (isLoadingAI) return;
    setIsLoadingAI(true);

    try {
      const existing = new Set(items.map((it) => normalizeWord(it.text)));
      const target = 20;

      // ====== CASO CHINO (汉字 - pinyin) ======
      if (activeLanguage === "zh") {
        const collected: { text: string; pinyin?: string }[] = [];
        const seenNew = new Set<string>();
        const maxRounds = 4;

        for (
          let round = 1;
          round <= maxRounds && collected.length < target;
          round++
        ) {
          const missing = target - collected.length;

          const prompt =
            `Genera EXACTAMENTE ${Math.max(
              20,
              missing
            )} palabras o expresiones útiles en chino (simplificado).
Devuelve SOLO una lista numerada del 1 al ${Math.max(20, missing)}.
Formato ESTRICTO por línea: 汉字 - pinyin_con_tonos
Ejemplos:
1. 你好 - nǐ hǎo
2. 谢谢 - xiè xie
NO escribas saludos, explicaciones, encabezados ni texto adicional.
NO repitas ninguna palabra.
Evita estas palabras (ya existentes): ${Array.from(existing)
              .slice(0, 60)
              .join(", ")}.`;

          const res = await window.api.aiReply({
            language: "zh",
            messages: [{ role: "user", content: prompt }],
          });

          const lines = res.text
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter((l) => /^\d+[\).\-\s]+/.test(l));

          const rawParsed = lines
            .map((l) => l.replace(/^\d+[\).\-\s]+/, "").trim())
            .filter(Boolean);

          for (const line of rawParsed) {
            const parts = line.split(/\s*-\s*/);
            const hanzi = (parts[0] ?? "").trim();
            const pinyin = (parts[1] ?? "").trim();

            const key = normalizeWord(hanzi);
            if (!key) continue;

            if (existing.has(key)) continue;
            if (seenNew.has(key)) continue;

            seenNew.add(key);
            collected.push({ text: hanzi, pinyin: pinyin || undefined });

            if (collected.length === target) break;
          }
        }

        if (collected.length === 0) {
          alert(
            "No se han generado palabras nuevas (todas eran repetidas). Prueba otra vez."
          );
          return;
        }

        await upsertManyWordsWithPinyin(
          user.uid,
          activeLanguage,
          collected.slice(0, 20),
          "ai"
        );

        if (collected.length < 20) {
          alert(
            `Se han añadido ${collected.length} palabras nuevas (había muchas repetidas).`
          );
        }

        return;
      }

      // ====== CASO NORMAL (ES/EN) ======
      const collected: string[] = [];
      const seenNew = new Set<string>();
      const maxRounds = 4;

      for (
        let round = 1;
        round <= maxRounds && collected.length < target;
        round++
      ) {
        const missing = target - collected.length;

        const prompt =
          `Genera EXACTAMENTE ${Math.max(
            20,
            missing
          )} palabras o expresiones útiles en ${langName}.
Devuelve SOLO una lista numerada del 1 al ${Math.max(20, missing)}.
NO escribas saludos, explicaciones, encabezados ni texto adicional.
NO repitas ninguna palabra.
Evita estas palabras (ya existentes): ${Array.from(existing)
            .slice(0, 60)
            .join(", ")}.`;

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

        for (const w of rawParsed) {
          const key = normalizeWord(w);
          if (!key) continue;

          if (existing.has(key)) continue;
          if (seenNew.has(key)) continue;

          seenNew.add(key);
          collected.push(w.trim());

          if (collected.length === target) break;
        }
      }

      if (collected.length === 0) {
        alert(
          "No se han generado palabras nuevas (todas eran repetidas). Prueba otra vez."
        );
        return;
      }

      await upsertManyWords(user.uid, activeLanguage, collected.slice(0, 20), "ai");

      if (collected.length < 20) {
        alert(
          `Se han añadido ${collected.length} palabras nuevas (había muchas repetidas).`
        );
      }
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
                    <div className="d-flex flex-column">
                      <span className="vocab-text">{it.text}</span>
                      {it.pinyin && <small className="text-muted">{it.pinyin}</small>}
                    </div>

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
