import { useMemo, useState } from "react";
import type { AppLanguage } from "../../types/language";
import { LANG_LABEL } from "../../types/language";

type Props = {
  activeLanguage: AppLanguage;
};

type ChatMsg = { role: "user" | "assistant"; content: string };

export default function SpeakTab({ activeLanguage }: Props) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const systemHint = useMemo(() => {
    switch (activeLanguage) {
      case "es":
        return "Eres un tutor de idiomas. Habla SIEMPRE en español. Corrige errores de forma amable y breve si los hay.";
      case "en":
        return "You are a language tutor. ALWAYS reply in English. Correct mistakes kindly and briefly if needed.";
      case "zh":
        return "你是语言导师。请始终用中文回答。如果有错误，请友好且简短地纠正。";
      default:
        return "You are a language tutor.";
    }
  }, [activeLanguage]);

  async function send() {
    const text = input.trim();
    if (!text || isLoading) return;

    const nextMessages: ChatMsg[] = [
      ...messages,
      { role: "user", content: text },
    ];

    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await window.api.aiReply({
        language: activeLanguage,
        messages: [
          { role: "user", content: systemHint },
          ...nextMessages,
        ],
      });

      setMessages((prev) => [...prev, { role: "assistant", content: res.text }]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "⚠️ Error al contactar con la IA. Revisa consola." },
      ]);
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="row">
      <div className="col-12 mb-3">
        <div className="card">
          <div className="card-header bg-success text-white d-flex justify-content-between align-items-center">
            <div className="fw-semibold">
              Modo Libre — Chat con IA ({LANG_LABEL[activeLanguage]})
            </div>
            <button
              className="btn btn-sm btn-outline-light"
              onClick={() => setMessages([])}
              disabled={isLoading || messages.length === 0}
            >
              Limpiar chat
            </button>
          </div>

          <div className="card-body" style={{ height: 380, overflowY: "auto" }}>
            {messages.length === 0 ? (
              <p className="text-muted mb-0">
                Escribe un mensaje para iniciar la conversación con la IA.
              </p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded ${
                      m.role === "user" ? "bg-primary text-white align-self-end" : "bg-light border align-self-start"
                    }`}
                    style={{ maxWidth: "80%" }}
                  >
                    {m.content}
                  </div>
                ))}

                {isLoading && (
                  <div className="p-2 rounded bg-light border align-self-start text-muted" style={{ maxWidth: "80%" }}>
                    La IA está escribiendo…
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="card-footer">
            <div className="input-group">
              <input
                className="form-control"
                placeholder={`Escribe en ${LANG_LABEL[activeLanguage]}...`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") send();
                }}
                disabled={isLoading}
              />
              <button className="btn btn-success" onClick={send} disabled={isLoading || !input.trim()}>
                Enviar
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="col-12">
        <div className="card">
          <div className="card-header bg-info text-white">
            <h5 className="card-title mb-0">Modo Tutor (próximamente)</h5>
          </div>
          <div className="card-body">
            <p className="text-muted mb-0">
              Aquí luego pondremos lecciones guiadas, nivel, objetivos, etc.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
