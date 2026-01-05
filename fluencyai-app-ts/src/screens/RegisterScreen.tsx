import { useState } from "react";
import { registerWithEmail } from "../firebase/auth.service";

type Props = {
  onGoLogin: () => void;
};

export default function RegisterScreen({ onGoLogin }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    const cleanEmail = email.trim();

    if (!cleanEmail || !pass) {
      alert("Completa email y contraseña.");
      return;
    }
    if (pass.length < 6) {
      alert("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (pass !== pass2) {
      alert("Las contraseñas no coinciden.");
      return;
    }

    try {
      setLoading(true);
      // Crea cuenta + inicia sesión automáticamente en Firebase
      await registerWithEmail(cleanEmail, pass);

      // (Opcional) Si quieres guardar nombre, lo haremos luego en user.service.ts
      // de momento con Auth ya funciona, y Firestore guarda email/uid.
    } catch (e: any) {
      alert(e?.message ?? "Error al crear la cuenta");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container py-5" style={{ maxWidth: 520 }}>
      <div className="text-center mb-4">
        <h1 className="fw-bold">FluencyAI</h1>
        <p className="text-muted">Crea tu cuenta</p>
      </div>

      <div className="card shadow-sm">
        <div className="card-body p-4">
          <div className="mb-3">
            <label className="form-label">Nombre (opcional)</label>
            <input
              className="form-control"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Albert"
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Email</label>
            <input
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tuemail@gmail.com"
              autoComplete="email"
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Contraseña</label>
            <input
              type="password"
              className="form-control"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              autoComplete="new-password"
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Repetir contraseña</label>
            <input
              type="password"
              className="form-control"
              value={pass2}
              onChange={(e) => setPass2(e.target.value)}
              placeholder="Repite la contraseña"
              autoComplete="new-password"
            />
          </div>

          <button
            className="btn btn-primary w-100"
            onClick={handleRegister}
            disabled={loading}
          >
            {loading ? "Creando cuenta..." : "Crear cuenta"}
          </button>

          <button
            className="btn btn-link w-100 mt-2"
            onClick={onGoLogin}
            disabled={loading}
          >
            Ya tengo cuenta → Iniciar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
