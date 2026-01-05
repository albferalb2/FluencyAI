import { useState } from "react";
import { loginWithEmail, loginWithGoogle } from "../firebase/auth.service";

type Props = {
  onGoRegister: () => void;
};

export default function LoginScreen({ onGoRegister }: Props) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    try {
      setLoading(true);
      await loginWithEmail(email.trim(), pass);
    } catch (e: any) {
      alert(e?.message ?? "Error al iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    try {
      setLoading(true);
      await loginWithGoogle();
    } catch (e: any) {
      alert(e?.message ?? "Error con Google");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container py-5" style={{ maxWidth: 520 }}>
      <div className="text-center mb-4">
        <h1 className="fw-bold">FluencyAI</h1>
        <p className="text-muted">Inicia sesión para continuar</p>
      </div>

      <div className="card shadow-sm">
        <div className="card-body p-4">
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
              placeholder="********"
              autoComplete="current-password"
            />
          </div>

          <button className="btn btn-primary w-100 mb-2" onClick={handleLogin} disabled={loading}>
            {loading ? "Cargando..." : "Iniciar sesión"}
          </button>

          <button className="btn btn-outline-primary w-100 mb-3" onClick={onGoRegister} disabled={loading}>
            Crear cuenta
          </button>

          <div className="text-center text-muted my-2">o</div>

          <button className="btn btn-danger w-100" onClick={handleGoogle} disabled={loading}>
            Continuar con Google
          </button>
        </div>
      </div>
    </div>
  );
}
