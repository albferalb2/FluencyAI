import { useEffect, useMemo, useState } from "react";
import type { AppLanguage } from "../../types/language";
import { LANG_LABEL } from "../../types/language";
import VocabStatsCard from "./VocabStatsCard";
import { auth } from "../../firebase/firebaseConfig";
import {
  listenUserVocab,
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

// 🔊 Texto a voz usando SOLO SpeechSynthesis del navegador (voz de Windows)
async function speakWord(text: string, lang: AppLanguage): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      // Detener cualquier síntesis anterior
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      
      // Configurar idioma según el idioma activo
      switch (lang) {
        case "en":
          utterance.lang = "en-US";
          break;
        case "zh":
          utterance.lang = "zh-CN";
          break;
        case "es":
          utterance.lang = "es-ES";
          break;
        default:
          utterance.lang = "es-ES";
      }

      // Función para obtener y asignar la mejor voz disponible
      const setBestVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        
        // Mostrar voces disponibles para depuración
        console.log("Voces disponibles:", voices.map(v => `${v.name} (${v.lang})`));
        
        // Priorizar voces de Windows (Microsoft)
        const windowsVoices = voices.filter(voice => 
          voice.name.toLowerCase().includes('microsoft') || 
          voice.name.toLowerCase().includes('windows')
        );

        console.log("Voces de Windows encontradas:", windowsVoices.map(v => v.name));

        // Buscar voz según idioma
        let selectedVoice = null;

        // Primero buscar en voces de Windows
        if (lang === "es") {
          selectedVoice = windowsVoices.find(v => v.lang.includes('es-')) ||
                          voices.find(v => v.lang.includes('es-'));
        } else if (lang === "en") {
          selectedVoice = windowsVoices.find(v => v.lang.includes('en-')) ||
                          voices.find(v => v.lang.includes('en-'));
        } else if (lang === "zh") {
          selectedVoice = windowsVoices.find(v => v.lang.includes('zh-')) ||
                          voices.find(v => v.lang.includes('zh-'));
        }

        // Si encontró una voz específica, usarla
        if (selectedVoice) {
          utterance.voice = selectedVoice;
          console.log(`Usando voz: ${selectedVoice.name} (${selectedVoice.lang})`);
        } else if (voices.length > 0) {
          // Si no encuentra voz específica, usar la primera disponible
          utterance.voice = voices[0];
          console.log(`Usando voz por defecto: ${voices[0].name}`);
        }
      };

      // Configurar eventos
      utterance.onend = () => {
        console.log("Reproducción completada");
        resolve();
      };
      
      utterance.onerror = (event) => {
        console.error("Error en SpeechSynthesis:", event);
        reject(event);
      };

      utterance.onstart = () => {
        console.log("Iniciando reproducción...");
      };

      utterance.rate = 0.9; // Velocidad un poco más lenta para mejor comprensión
      utterance.pitch = 1;
      utterance.volume = 1;

      // Intentar asignar voz inmediatamente
      setBestVoice();

      // Si las voces no están cargadas, esperar a que carguen
      if (window.speechSynthesis.getVoices().length === 0) {
        console.log("Esperando a que carguen las voces...");
        window.speechSynthesis.onvoiceschanged = () => {
          console.log("Voces cargadas, asignando mejor voz...");
          setBestVoice();
          window.speechSynthesis.speak(utterance);
        };
      } else {
        // Si ya tenemos voces, hablar inmediatamente
        console.log("Voces ya cargadas, reproduciendo...");
        window.speechSynthesis.speak(utterance);
      }

      // Timeout de seguridad por si no se dispara onend
      setTimeout(() => {
        console.log("Timeout de seguridad - resolviendo de todas formas");
        resolve();
      }, 5000);

    } catch (error) {
      console.error("Error en SpeechSynthesis:", error);
      reject(error);
    }
  });
}

// Traducción a español usando tu IPC de Gemini
async function translateToSpanish(text: string, lang: AppLanguage): Promise<string> {
  if (lang === "es") return text;

  const prompt =
    `Traduce al español de forma corta y natural. ` +
    `Devuelve SOLO la traducción (sin comillas, sin explicación).\n\nTexto: ${text}`;

  const res = await window.api.aiReply({
    language: "es",
    messages: [{ role: "user", content: prompt }],
  });

  return res.text.split(/\r?\n/)[0].trim();
}

export default function VocabTab({ activeLanguage }: Props) {
  const [newWord, setNewWord] = useState("");
  const [items, setItems] = useState<VocabDoc[]>([]);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState<string | null>(null); // Para feedback visual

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

  async function handleSpeak(text: string, wordId: string) {
    setIsSpeaking(wordId);
    try {
      console.log(`Reproduciendo: "${text}" en ${activeLanguage}`);
      await speakWord(text, activeLanguage);
    } catch (error) {
      console.error("Error al reproducir:", error);
      alert("No se pudo reproducir el audio. Intenta de nuevo.");
    } finally {
      setIsSpeaking(null);
    }
  }

  async function addWord() {
    const user = auth.currentUser;
    if (!user) return alert("Debes iniciar sesión.");

    const w = newWord.trim();
    if (!w) return;

    setIsLoadingAI(true);
    try {
      let translationEs: string | undefined = undefined;
      let pinyin: string | undefined = undefined;

      // Si no es español -> traducimos a español
      if (activeLanguage !== "es") {
        translationEs = await translateToSpanish(w, activeLanguage);
      }

      // Si es chino, opcional: pinyin rápido
      if (activeLanguage === "zh") {
        const prompt =
          `Devuelve SOLO pinyin con tonos para este texto chino (sin explicación).\n\nTexto: ${w}`;
        const res = await window.api.aiReply({
          language: "zh",
          messages: [{ role: "user", content: prompt }],
        });
        pinyin = res.text.split(/\r?\n/)[0].trim();
      }

      await upsertWord(user.uid, activeLanguage, w, "manual", translationEs, pinyin);
      setNewWord("");
    } catch (e) {
      console.error(e);
      alert("No se pudo añadir la palabra. Mira la consola.");
    } finally {
      setIsLoadingAI(false);
    }
  }

  async function generate20() {
    const user = auth.currentUser;
    if (!user) return alert("Debes iniciar sesión.");
    if (isLoadingAI) return;

    setIsLoadingAI(true);

    try {
      const existing = new Set(items.map((it) => normalizeWord(it.text)));
      const avoidList = Array.from(existing).slice(0, 80).join(", ");

      const target = 20;
      const collected: { text: string; translationEs?: string; pinyin?: string }[] = [];
      const seenNew = new Set<string>();
      const maxRounds = 4;

      for (let round = 1; round <= maxRounds && collected.length < target; round++) {
        const missing = target - collected.length;
        const count = Math.max(20, missing);

        let prompt = "";

        if (activeLanguage === "zh") {
          prompt = `
Genera EXACTAMENTE ${count} palabras o expresiones útiles en chino (simplificado).
Devuelve SOLO una lista numerada del 1 al ${count}.
Formato ESTRICTO por línea:
汉字 - pinyin_con_tonos - español

Ejemplos:
1. 你好 - nǐ hǎo - hola
2. 谢谢 - xiè xie - gracias

NO escribas saludos, explicaciones, encabezados ni texto adicional.
NO repitas ninguna palabra.
Evita estas palabras (ya existentes): ${avoidList || "(ninguna)"}.
`.trim();
        } else if (activeLanguage === "en") {
          prompt = `
Genera EXACTAMENTE ${count} palabras o expresiones útiles en inglés.
Devuelve SOLO una lista numerada del 1 al ${count}.
Formato ESTRICTO por línea:
english - español

Ejemplo:
1. However - sin embargo

NO escribas saludos, explicaciones, encabezados ni texto adicional.
NO repitas ninguna palabra.
Evita estas palabras (ya existentes): ${avoidList || "(ninguna)"}.
`.trim();
        } else {
          // es -> no hace falta traducción
          prompt = `
Genera EXACTAMENTE ${count} palabras o expresiones útiles en español.
Devuelve SOLO una lista numerada del 1 al ${count}.
Formato ESTRICTO por línea:
español

NO escribas saludos, explicaciones, encabezados ni texto adicional.
NO repitas ninguna palabra.
Evita estas palabras (ya existentes): ${avoidList || "(ninguna)"}.
`.trim();
        }

        const res = await window.api.aiReply({
          language: activeLanguage,
          messages: [{ role: "user", content: prompt }],
        });

        const lines = res.text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => /^\d+[\).\-\s]+/.test(l));

        const raw = lines
          .map((l) => l.replace(/^\d+[\).\-\s]+/, "").trim())
          .filter(Boolean);

        for (const line of raw) {
          if (collected.length >= target) break;

          if (activeLanguage === "es") {
            const text = line.trim();
            const key = normalizeWord(text);
            if (!key || existing.has(key) || seenNew.has(key)) continue;
            seenNew.add(key);
            collected.push({ text });
            continue;
          }

          if (activeLanguage === "zh") {
            const parts = line.split(/\s*-\s*/);
            const hanzi = (parts[0] ?? "").trim();
            const pinyin = (parts[1] ?? "").trim();
            const es = (parts[2] ?? "").trim();

            const key = normalizeWord(hanzi);
            if (!key || existing.has(key) || seenNew.has(key)) continue;

            seenNew.add(key);
            collected.push({
              text: hanzi,
              pinyin: pinyin || undefined,
              translationEs: es || undefined,
            });
            continue;
          }

          // en: "word - español"
          const parts = line.split(/\s*-\s*/);
          const word = (parts[0] ?? "").trim();
          const es = (parts[1] ?? "").trim();

          const key = normalizeWord(word);
          if (!key || existing.has(key) || seenNew.has(key)) continue;

          seenNew.add(key);
          collected.push({ text: word, translationEs: es || undefined });
        }
      }

      if (collected.length === 0) {
        alert("No se han generado palabras nuevas (todas eran repetidas). Prueba otra vez.");
        return;
      }

      // guardamos SOLO nuevas (máx 20)
      await upsertManyWordsWithPinyin(user.uid, activeLanguage, collected.slice(0, 20), "ai");

      if (collected.length < 20) {
        alert(`Se han añadido ${collected.length} palabras nuevas (había muchas repetidas).`);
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

              <button className="btn btn-outline-info" onClick={generate20} disabled={isLoadingAI}>
                20 palabras relacionadas
              </button>
            </div>

            <div className="list-group">
              {items.map((it) => (
                <div
                  key={it.id}
                  className="list-group-item d-flex justify-content-between align-items-center"
                  style={{ gap: 12 }}
                >
                  {/* IZQUIERDA: palabra + traducción */}
                  <div className="d-flex align-items-start gap-3" style={{ minWidth: 0 }}>
                    {/* 🔊 - Botón de audio usando SOLO voz del sistema */}
                    <button
                      className={`btn btn-sm ${isSpeaking === it.id ? 'btn-info' : 'btn-outline-info'}`}
                      title={isSpeaking === it.id ? "Reproduciendo..." : "Escuchar (voz de Windows)"}
                      onClick={() => handleSpeak(it.text, it.id)}
                      style={{ flex: "0 0 auto" }}
                      type="button"
                      disabled={isSpeaking !== null}
                    >
                      {isSpeaking === it.id ? "🔊" : "🔈"}
                    </button>

                    <div className="d-flex flex-column" style={{ minWidth: 0 }}>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span style={{ fontWeight: 600 }}>{it.text}</span>

                        <span className={`badge rounded-pill ${it.source === "ai" ? "bg-info" : "bg-secondary"}`}>
                          {it.source === "ai" ? "IA" : "Manual"}
                        </span>
                      </div>

                      {/* pinyin si existe */}
                      {it.pinyin && <small className="text-muted">{it.pinyin}</small>}

                      {/* traducción a español */}
                      {activeLanguage !== "es" && (
                        <small className="text-muted">
                          🇪🇸 {it.translationEs ? it.translationEs : "—"}
                        </small>
                      )}
                    </div>
                  </div>

                  {/* DERECHA: borrar */}
                  <button
                    className="btn btn-sm btn-outline-danger"
                    title="Borrar palabra"
                    onClick={() => removeWord(it.id)}
                    style={{ flex: "0 0 auto", marginLeft: 12 }}
                    type="button"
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