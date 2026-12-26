import { randomBytes } from "node:crypto"
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify"
import { z } from "zod"
import { db } from "./db.ts"

// Pontos VKEN de utilidade INTERNA da plataforma (gamificação).
// Não é criptomoeda, não tem custódia, não tem valor monetário e não promete
// rentabilidade/liquidez. Servem para missões, ranking e trocar por dias de PRO.
// O token VKEN on-chain (carteira do próprio usuário) continua separado, na página /token.
db.exec(`
CREATE TABLE IF NOT EXISTS reward_ledger (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points INTEGER NOT NULL, reason TEXT NOT NULL, dedupe_key TEXT UNIQUE,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_reward_user ON reward_ledger(user_id);
CREATE TABLE IF NOT EXISTS referral_codes (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, code TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS subscriptions (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, plan TEXT NOT NULL DEFAULT 'free', status TEXT, stripe_customer_id TEXT, stripe_subscription_id TEXT, current_period_end TEXT, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
`)

type Ctx = {
  currentUser: (req: FastifyRequest) => { id: number; email: string; name: string } | null
  bad: (reply: FastifyReply, message: string, status?: number) => FastifyReply
}

export const MISSIONS: Record<string, { points: number; label: string; daily?: boolean }> = {
  boas_vindas: { points: 100, label: "Criar conta e entrar na Imovken" },
  login_do_dia: { points: 10, label: "Entrar na plataforma hoje", daily: true },
  jogar_imovcity: { points: 25, label: "Jogar no ImovCity hoje", daily: true },
  explorar_territorio: { points: 15, label: "Explorar o mapa do território hoje", daily: true },
  compartilhar: { points: 15, label: "Compartilhar sua cidade ou convite hoje", daily: true },
  tokenizar_simulacao: { points: 50, label: "Completar a simulação de tokenização de um imóvel" },
}
export const PRO_TRIAL_COST = 500
export const PRO_TRIAL_DAYS = 7

const today = () => new Date().toISOString().slice(0, 10)
export function award(userId: number, points: number, reason: string, dedupeKey: string) {
  const r = db.prepare("INSERT OR IGNORE INTO reward_ledger (user_id, points, reason, dedupe_key) VALUES (?,?,?,?)")
    .run(userId, points, reason, dedupeKey)
  return Number(r.changes) > 0
}
export function balance(userId: number) {
  return (db.prepare("SELECT COALESCE(SUM(points),0) n FROM reward_ledger WHERE user_id = ?").get(userId) as { n: number }).n
}
export function referralCode(userId: number) {
  const row = db.prepare("SELECT code FROM referral_codes WHERE user_id = ?").get(userId) as { code: string } | undefined
  if (row) return row.code
  const code = randomBytes(4).toString("hex").toUpperCase()
  db.prepare("INSERT OR IGNORE INTO referral_codes (user_id, code) VALUES (?,?)").run(userId, code)
  return (db.prepare("SELECT code FROM referral_codes WHERE user_id = ?").get(userId) as { code: string }).code
}
// Chamado no cadastro quando vem ?ref=CODIGO: quem convidou e quem chegou ganham pontos.
export function applyReferral(newUserId: number, code?: string) {
  if (!code) return
  const inviter = db.prepare("SELECT user_id FROM referral_codes WHERE code = ?").get(code.trim().toUpperCase()) as { user_id: number } | undefined
  if (!inviter || inviter.user_id === newUserId) return
  award(inviter.user_id, 50, "Convite aceito", `ref-inviter:${newUserId}`)
  award(newUserId, 50, "Chegou por convite", `ref-invitee:${newUserId}`)
}

export function registerRewards(app: FastifyInstance, { currentUser, bad }: Ctx) {
  app.get("/api/rewards/ranking", async () => {
    const rows = db.prepare(
      `SELECT u.name, SUM(r.points) AS points FROM reward_ledger r JOIN users u ON u.id = r.user_id
       GROUP BY r.user_id HAVING points > 0 ORDER BY points DESC LIMIT 20`,
    ).all() as { name: string; points: number }[]
    return { ranking: rows.map((r, i) => ({ position: i + 1, name: r.name.split(" ")[0], points: r.points })) }
  })

  app.get("/api/rewards/me", async (req, reply) => {
    const user = currentUser(req)
    if (!user) return bad(reply, "Entre na sua conta para ver seus pontos VKEN.", 401)
    const done = new Set(
      (db.prepare("SELECT dedupe_key FROM reward_ledger WHERE user_id = ?").all(user.id) as { dedupe_key: string }[])
        .map((r) => r.dedupe_key),
    )
    return {
      balance: balance(user.id),
      referralCode: referralCode(user.id),
      proTrial: { cost: PRO_TRIAL_COST, days: PRO_TRIAL_DAYS },
      missions: Object.entries(MISSIONS).map(([id, m]) => ({
        id, ...m,
        done: done.has(m.daily ? `mission:${id}:${user.id}:${today()}` : `mission:${id}:${user.id}`),
      })),
      history: db.prepare("SELECT points, reason, created_at FROM reward_ledger WHERE user_id = ? ORDER BY id DESC LIMIT 15").all(user.id),
    }
  })

  app.post("/api/rewards/claim", async (req, reply) => {
    const user = currentUser(req)
    if (!user) return bad(reply, "Entre na sua conta para resgatar pontos.", 401)
    const p = z.object({ mission: z.string().max(40) }).safeParse(req.body)
    const mission = p.success ? MISSIONS[p.data.mission] : undefined
    if (!mission) return bad(reply, "Missão não encontrada.")
    const key = mission.daily ? `mission:${p.data!.mission}:${user.id}:${today()}` : `mission:${p.data!.mission}:${user.id}`
    const granted = award(user.id, mission.points, mission.label, key)
    return { ok: true, granted, balance: balance(user.id), message: granted ? `+${mission.points} pontos VKEN!` : "Essa missão já foi resgatada." }
  })

  // Troca pontos por dias de PRO (trial interno, sem cartão e sem custódia de nada).
  app.post("/api/rewards/redeem-pro", async (req, reply) => {
    const user = currentUser(req)
    if (!user) return bad(reply, "Entre na sua conta para trocar pontos por PRO.", 401)
    if (balance(user.id) < PRO_TRIAL_COST)
      return bad(reply, `Você precisa de ${PRO_TRIAL_COST} pontos VKEN para ${PRO_TRIAL_DAYS} dias de PRO. Complete missões e convide amigos.`)
    const sub = db.prepare("SELECT plan, status, current_period_end FROM subscriptions WHERE user_id = ?").get(user.id) as
      { plan: string; status: string | null; current_period_end: string | null } | undefined
    const base = sub?.current_period_end && new Date(sub.current_period_end) > new Date()
      ? new Date(sub.current_period_end) : new Date()
    const end = new Date(base.getTime() + PRO_TRIAL_DAYS * 864e5).toISOString()
    award(user.id, -PRO_TRIAL_COST, `Troca por ${PRO_TRIAL_DAYS} dias de PRO`, `redeem-pro:${user.id}:${Date.now()}`)
    db.prepare(
      `INSERT INTO subscriptions (user_id, plan, status, current_period_end) VALUES (?, 'pro', 'trialing', ?)
       ON CONFLICT(user_id) DO UPDATE SET plan='pro', status=CASE WHEN subscriptions.status='active' THEN 'active' ELSE 'trialing' END,
       current_period_end=excluded.current_period_end, updated_at=CURRENT_TIMESTAMP`,
    ).run(user.id, end)
    return { ok: true, balance: balance(user.id), proUntil: end, message: `PRO liberado por ${PRO_TRIAL_DAYS} dias. Aproveite a inteligência territorial!` }
  })
}
