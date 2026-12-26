import { useState } from "react"
import { api } from "../api"
import { Header, Eyebrow, navigate } from "../ui"

// /esqueci-senha  -> pede o e-mail e envia o link
// /redefinir-senha?token=... -> cria a nova senha
export default function ForgotPasswordPage({ mode }: { mode: "pedir" | "redefinir" }) {
  const token = new URLSearchParams(window.location.search).get("token") || ""
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState("")
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError("")
    try {
      if (mode === "pedir") {
        const d = await api<{ message: string }>("/api/auth/forgot", {
          method: "POST", body: JSON.stringify({ email: email.trim().toLowerCase() }),
        })
        setDone(d.message)
      } else {
        const d = await api<{ message: string }>("/api/auth/reset", {
          method: "POST", body: JSON.stringify({ token, password }),
        })
        setDone(d.message)
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app-page">
      <Header app />
      <div className="auth-wrap">
        <form className="auth-card" onSubmit={submit}>
          <Eyebrow>RECUPERAR ACESSO</Eyebrow>
          <h1>{mode === "pedir" ? "Esqueci minha senha" : "Criar nova senha"}</h1>
          {done ? (
            <>
              <p className="auth-note" style={{ fontSize: 14 }}>{done}</p>
              <button className="btn btn-primary" type="button" onClick={() => navigate("/entrar")}><span>Ir para o login</span></button>
            </>
          ) : mode === "pedir" ? (
            <>
              <p className="auth-note" style={{ fontSize: 14 }}>Informe o e-mail da sua conta. Enviamos um link seguro, válido por 1 hora, para você criar uma nova senha.</p>
              <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
              {error && <div className="form-error">{error}</div>}
              <button className="btn btn-primary" disabled={busy} type="submit"><span>{busy ? "Enviando..." : "Enviar link de recuperação"}</span></button>
            </>
          ) : (
            <>
              {!token && <div className="form-error">Link incompleto. Peça um novo em "Esqueci minha senha".</div>}
              <label>Nova senha<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" /></label>
              {error && <div className="form-error">{error}</div>}
              <button className="btn btn-primary" disabled={busy || !token} type="submit"><span>{busy ? "Salvando..." : "Salvar nova senha"}</span></button>
              <p className="auth-note">A senha precisa ter 8 ou mais caracteres.</p>
            </>
          )}
          <p className="auth-switch">
            Lembrou a senha?{" "}
            <button type="button" onClick={() => navigate("/entrar")}>Entrar</button>
          </p>
        </form>
      </div>
    </div>
  )
}
