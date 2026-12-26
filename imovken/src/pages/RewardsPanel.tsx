import { useEffect, useState } from "react"
import { api, useMe } from "../api"
import { navigate } from "../ui"

type Mission = { id: string; points: number; label: string; daily?: boolean; done: boolean }
type Rewards = {
  balance: number; referralCode: string
  proTrial: { cost: number; days: number }
  missions: Mission[]
  history: { points: number; reason: string; created_at: string }[]
}

// Pontos VKEN de utilidade interna: missões, ranking, convite e troca por dias de PRO.
// Sem custódia, sem valor monetário, sem promessa de rentabilidade ou liquidez.
export default function RewardsPanel() {
  const { user } = useMe()
  const [data, setData] = useState<Rewards | null>(null)
  const [ranking, setRanking] = useState<{ position: number; name: string; points: number }[]>([])
  const [msg, setMsg] = useState("")
  const [busy, setBusy] = useState("")

  const load = () => {
    api<Rewards>("/api/rewards/me").then(setData).catch(() => setData(null))
    api<{ ranking: typeof ranking }>("/api/rewards/ranking").then((d) => setRanking(d.ranking)).catch(() => {})
  }
  useEffect(load, [user?.email])

  async function claim(id: string) {
    setBusy(id); setMsg("")
    try {
      const d = await api<{ message: string }>("/api/rewards/claim", { method: "POST", body: JSON.stringify({ mission: id }) })
      setMsg(d.message); load()
    } catch (e: any) { setMsg(e.message) } finally { setBusy("") }
  }
  async function redeem() {
    setBusy("redeem"); setMsg("")
    try {
      const d = await api<{ message: string }>("/api/rewards/redeem-pro", { method: "POST", body: "{}" })
      setMsg(d.message); load()
    } catch (e: any) { setMsg(e.message) } finally { setBusy("") }
  }
  async function share() {
    const url = data ? `https://www.imovken.com.br/cadastro?ref=${data.referralCode}` : "https://www.imovken.com.br/imovcity"
    const text = "Estou jogando e explorando imóveis na Imovken 🏙️ Cria sua conta pelo meu convite e a gente ganha pontos VKEN:"
    try {
      if (navigator.share) await navigator.share({ title: "Imovken", text, url })
      else { await navigator.clipboard.writeText(`${text} ${url}`); setMsg("Convite copiado! Cola onde quiser compartilhar.") }
      if (user) void claim("compartilhar")
    } catch { /* usuário cancelou o compartilhamento */ }
  }

  return (
    <>
      <article>
        <span>PONTOS VKEN · UTILIDADE</span>
        <h3>{user && data ? `${data.balance.toLocaleString("pt-BR")} pontos` : "Jogue, participe, acumule"}</h3>
        <p className="auth-note">
          Pontos de utilidade <b>dentro da Imovken</b>: complete missões, suba no ranking, convide amigos e troque por dias de PRO.
          Não é criptomoeda, não fica sob custódia de ninguém, não tem valor monetário e não promete rentabilidade nem liquidez.
        </p>
        {!user ? (
          <div className="token-actions">
            <button className="btn btn-primary" onClick={() => navigate("/cadastro")}><span>Criar conta e ganhar 100 pontos</span></button>
            <button className="btn btn-secondary" onClick={() => navigate("/entrar")}><span>Entrar</span></button>
          </div>
        ) : data ? (
          <>
            <ul className="insights light">
              {data.missions.map((m) => (
                <li key={m.id}>
                  {m.done ? "✅" : "⬜"} {m.label} — <b>+{m.points}</b>{" "}
                  {!m.done && (
                    <button className="link-btn" disabled={busy === m.id} onClick={() => claim(m.id)}>
                      {busy === m.id ? "Resgatando..." : "Resgatar"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <div className="token-actions">
              <button className="btn btn-primary" disabled={busy === "redeem"} onClick={redeem}>
                <span>Trocar {data.proTrial.cost} pontos por {data.proTrial.days} dias de PRO</span>
              </button>
              <button className="btn btn-secondary" onClick={() => navigate("/imovcity")}><span>Jogar no ImovCity</span></button>
              <button className="btn btn-secondary" onClick={() => navigate("/tokenizacao")}><span>Simular tokenizar um imóvel</span></button>
            </div>
            <p className="auth-note">
              Seu convite: <code className="addr">imovken.com.br/cadastro?ref={data.referralCode}</code>{" "}
              <button className="link-btn" onClick={share}>Compartilhar convite (+50 pra cada um)</button>
            </p>
            {data.history.length > 0 && (
              <ul className="insights light">
                {data.history.slice(0, 5).map((h, i) => (
                  <li key={i}>{h.points > 0 ? "+" : ""}{h.points} · {h.reason}</li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="auth-note">Carregando seus pontos...</p>
        )}
        {msg && <div className="form-error" style={{ margin: 0 }}>{msg}</div>}
      </article>

      <article>
        <span>RANKING DA COMUNIDADE</span>
        <h3>Quem mais participa</h3>
        {ranking.length ? (
          <ul className="insights light">
            {ranking.map((r) => (
              <li key={r.position}>{r.position}º · {r.name} — <b>{r.points.toLocaleString("pt-BR")} pontos</b></li>
            ))}
          </ul>
        ) : (
          <p className="auth-note">O ranking está começando. Complete a primeira missão e apareça aqui.</p>
        )}
        <div className="token-actions">
          <button className="btn btn-secondary" onClick={share}><span>Compartilhar e chamar a galera</span></button>
        </div>
      </article>
    </>
  )
}
