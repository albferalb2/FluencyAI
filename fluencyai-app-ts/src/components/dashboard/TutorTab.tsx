import { useEffect, useMemo, useState } from "react";
import type { AppLanguage } from "../../types/language";
import { LANG_LABEL } from "../../types/language";
import { auth } from "../../firebase/firebaseConfig";
import { listenTutorProgress } from "../../firebase/tutor.service";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";
import { addUsedTutorWords, getUsedTutorWords } from "../../firebase/tutorUsed.service";

type Props = {
  activeLanguage: AppLanguage;
};

type Question = {
  word: string;
  options: string[];
  answerIndex: number;
};

type TutorProgress = {
  language: AppLanguage;
  level: number;
  bestScore: number;
  lastScore: number;
  attempts: number;
};

function difficultyHint(level: number) {
  if (level <= 1) return "Nivel A1 (muy básico). Palabras comunes y cortas.";
  if (level === 2) return "Nivel A2. Palabras frecuentes y expresiones cortas.";
  if (level === 3) return "Nivel B1. Más variedad (verbos, conectores, vocabulario diario).";
  if (level === 4) return "Nivel B2. Expresiones comunes, sinónimos, vocabulario menos obvio.";
  return "Nivel C1. Vocabulario avanzado y expresiones; algunas preguntas más difíciles.";
}

function safeJsonParseArray<T = any>(raw: string): T[] | null {
  try {
    const start = raw.indexOf("[");
    const end = raw.lastIndexOf("]");
    if (start === -1 || end === -1 || end <= start) {
      console.error("No se encontró un array JSON en la respuesta:", raw);
      return null;
    }

    let jsonOnly = raw.slice(start, end + 1);

    jsonOnly = jsonOnly.replace(/,\s*([\]}])/g, "$1");

    jsonOnly = jsonOnly.replace(/\uFEFF/g, "");

    const parsed = JSON.parse(jsonOnly);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch (e) {
    console.error("Error parseando JSON IA:", e);
    console.error("RAW IA:", raw);
    return null;
  }
}

export function TutorTab({ activeLanguage }: Props) {
  const [progress, setProgress] = useState<TutorProgress>({
    language: activeLanguage,
    level: 1,
    bestScore: 0,
    lastScore: 0,
    attempts: 0,
  });

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [stage, setStage] = useState<"idle" | "playing" | "result">("idle");
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState<number>(0);

  const langName = useMemo(() => LANG_LABEL[activeLanguage], [activeLanguage]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const unsub = listenTutorProgress(
      user.uid,
      activeLanguage,
      (p) => {
        setProgress({
          language: activeLanguage,
          level: p.level ?? 1,
          bestScore: p.bestScore ?? 0,
          lastScore: p.lastScore ?? 0,
          attempts: p.attempts ?? 0,
        });
      },
      (e) => console.error("listenTutorProgress error:", e)
    );

    return () => unsub();
  }, [activeLanguage]);

  async function generateLevel1() {
    const user = auth.currentUser;
    if (!user) return alert("Debes iniciar sesión.");

    const level = progress.level ?? 1;
    const diff = difficultyHint(level);

    setLoading(true);
    setStage("idle");
    setQuestions([]);
    setAnswers([]);
    setScore(0);

    try {
      const used = await getUsedTutorWords(user.uid, activeLanguage);
      const avoidList = Array.from(used).slice(0, 120).join(", ");

      const prompt = `
Genera EXACTAMENTE 10 preguntas tipo test para aprender vocabulario.
Idioma objetivo: ${langName}.
El usuario es hispanohablante (las opciones deben estar en español).
Dificultad: ${diff}

Evita estas palabras porque ya se usaron antes (NO deben aparecer):
${avoidList || "(ninguna)"}

Devuelve SOLO un JSON válido (sin texto extra).
Debe ser EXACTAMENTE un ARRAY JSON con 10 elementos:

[
  { "word": "PALABRA", "options": ["op1","op2","op3","op4"], "answerIndex": 0 }
]

Reglas:
- word está en ${langName}
- options en español
- no repitas palabras dentro del test
- no uses palabras de la lista evitada
- answerIndex 0..3
- sin saludos ni texto fuera del JSON
`;

      const res = await window.api.aiReply({
        language: activeLanguage,
        messages: [{ role: "user", content: prompt }],
      });

      const qs = safeJsonParseArray<Question>(res.text);

      if (!qs || qs.length !== 10) {
        throw new Error("La IA no devolvió 10 preguntas válidas.");
      }

      for (const q of qs) {
        if (!q.word || !Array.isArray(q.options) || q.options.length !== 4) {
          throw new Error("Formato de pregunta inválido (options).");
        }
        if (typeof q.answerIndex !== "number" || q.answerIndex < 0 || q.answerIndex > 3) {
          throw new Error("answerIndex inválido.");
        }
      }

      await addUsedTutorWords(user.uid, activeLanguage, qs.map((q) => q.word));

      setQuestions(qs);
      setAnswers(Array(qs.length).fill(null));
      setStage("playing");
    } catch (e) {
      console.error(e);
      alert("No se pudieron generar preguntas. Prueba otra vez.");
    } finally {
      setLoading(false);
    }
  }

  function selectAnswer(qIndex: number, optIndex: number) {
    setAnswers((prev) => {
      const copy = [...prev];
      copy[qIndex] = optIndex;
      return copy;
    });
  }

  async function finish() {
    const user = auth.currentUser;
    if (!user) return;

    let s = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.answerIndex) s++;
    });

    setScore(s);
    setStage("result");

    const passed = s >= 8;
    const nextLevel = passed ? (progress.level ?? 1) + 1 : (progress.level ?? 1);

    const docRef = doc(db, "users", user.uid, "tutor", activeLanguage);
    const newAttempts = (progress.attempts ?? 0) + 1;
    const newBest = Math.max(progress.bestScore ?? 0, s);

    await setDoc(
      docRef,
      {
        language: activeLanguage,
        level: nextLevel,
        lastScore: s,
        bestScore: newBest,
        attempts: newAttempts,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  function reset() {
    setQuestions([]);
    setAnswers([]);
    setStage("idle");
    setScore(0);
  }

  const canFinish =
    stage === "playing" && answers.length === questions.length && answers.every((a) => a !== null);

  return (
    <div className="card">
      <div className="card-header bg-info text-white d-flex justify-content-between align-items-center">
        <div className="fw-semibold">Modo Tutor — Test (Duolingo)</div>
        <div className="small">
          Idioma: <strong>{langName}</strong>
        </div>
      </div>

      <div className="card-body">
        <div className="row g-3 mb-3">
          <div className="col-md-3">
            <div className="p-3 rounded border">
              <div className="text-muted small">Nivel</div>
              <div className="fs-4 fw-bold">{progress.level ?? 1}</div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="p-3 rounded border">
              <div className="text-muted small">Mejor score</div>
              <div className="fs-4 fw-bold">{progress.bestScore ?? 0}/10</div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="p-3 rounded border">
              <div className="text-muted small">Último score</div>
              <div className="fs-4 fw-bold">{progress.lastScore ?? 0}/10</div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="p-3 rounded border">
              <div className="text-muted small">Intentos</div>
              <div className="fs-4 fw-bold">{progress.attempts ?? 0}</div>
            </div>
          </div>
        </div>

        {stage === "idle" && (
          <div className="d-flex gap-2">
            <button className="btn btn-primary" onClick={generateLevel1} disabled={loading}>
              {loading ? "Generando..." : "Empezar (10 preguntas)"}
            </button>
            <div className="text-muted align-self-center small">(Acierta 8/10 para subir)</div>
          </div>
        )}

        {stage === "playing" && (
          <div className="mt-3 d-flex flex-column gap-3">
            {questions.map((q, i) => (
              <div key={i} className="p-3 rounded border">
                <div className="fw-semibold">
                  {i + 1}. ¿Qué significa <span className="text-primary">{q.word}</span>?
                </div>

                <div className="mt-2 row g-2">
                  {q.options.map((opt, idx) => (
                    <div className="col-md-6" key={idx}>
                      <button
                        className={`btn w-100 ${answers[i] === idx ? "btn-success" : "btn-outline-secondary"}`}
                        onClick={() => selectAnswer(i, idx)}
                        type="button"
                      >
                        {opt}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="d-flex gap-2">
              <button className="btn btn-success" onClick={finish} disabled={!canFinish}>
                Terminar y corregir
              </button>
              <button className="btn btn-outline-secondary" onClick={reset}>
                Cancelar
              </button>
            </div>
          </div>
        )}

        {stage === "result" && (
          <div className="mt-3">
            <div className="alert alert-primary">
              Resultado: <strong>{score}/10</strong> —{" "}
              {score >= 8 ? "✅ ¡Subes de nivel!" : "❌ Repite para subir"}
            </div>

            <div className="d-flex flex-column gap-2">
              {questions.map((q, i) => {
                const userAns = answers[i];
                const ok = userAns === q.answerIndex;
                return (
                  <div key={i} className={`p-3 rounded border ${ok ? "border-success" : "border-danger"}`}>
                    <div className="fw-semibold">
                      {i + 1}. {q.word}{" "}
                      <span className={`ms-2 badge ${ok ? "bg-success" : "bg-danger"}`}>
                        {ok ? "OK" : "FALLO"}
                      </span>
                    </div>
                    <div className="small mt-1">
                      Tu respuesta: <strong>{userAns !== null ? q.options[userAns] : "-"}</strong>
                      <br />
                      Correcta: <strong>{q.options[q.answerIndex]}</strong>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="d-flex gap-2 mt-3">
              <button className="btn btn-primary" onClick={generateLevel1}>
                Nuevo test
              </button>
              <button className="btn btn-outline-secondary" onClick={reset}>
                Volver
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
