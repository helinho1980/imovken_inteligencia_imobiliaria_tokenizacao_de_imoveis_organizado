import { createHash, randomBytes } from "node:crypto"
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify"
import { z } from "zod"
import { db } from "./db.ts"
import { queueEmail } from "./mail.ts"

// Recuperação de senha: token aleatório enviado por e-mail, guardado só como hash,
// válido por 1 hora e de uso único. A resposta é sempre a mesma (não revela se o e-mail existe).
db.exec(`CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL, used_at INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`)

type Ctx = {
  hash: (pw: string) => string
  bad: (reply: FastifyReply, message: string, status?: number) => FastifyReply
}
const sha = (s: string) => createHash("sha256").update(s).digest("hex")

export function registerAuthRecovery(app: FastifyInstance, { hash, bad }: Ctx) {
  app.post("/api/auth/forgot", async (req: FastifyRequest) => {
    const p = z.object({ email: z.string().email().max(160) }).safeParse(req.body)
    if (p.success) {
      const email = p.data.email.trim().toLowerCase()
      const u = db.prepare("SELECT id, name FROM users WHERE email = ?").get(email) as { id: number; name: string } | undefined
      if (u) {
        const token = randomBytes(32).toString("hex")
        db.prepare("DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL").run(u.id)
        db.prepare("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?,?,?)")
          .run(sha(token), u.id, Date.now() + 60 * 60 * 1000)
        queueEmail(
          email,
          "Redefinir sua senha da IMOVKEN",
          `Olá, ${u.name.split(" ")[0]}!`,
          "<p>Recebemos um pedido para redefinir a senha da sua conta IMOVKEN. O link abaixo vale por <b>1 hora</b> e só pode ser usado uma vez.</p><p>Se não foi você, ignore este e-mail — sua senha continua a mesma.</p>",
          { label: "Criar nova senha", path: `/redefinir-senha?token=${token}` },
        )
      }
    }
    return { ok: true, message: "Se esse e-mail tiver conta na IMOVKEN, enviamos um link para criar uma nova senha. Confira também a caixa de spam." }
  })

  app.post("/api/auth/reset", async (req: FastifyRequest, reply: FastifyReply) => {
    const p = z.object({ token: z.string().min(32).max(200), password: z.string().min(8).max(200) }).safeParse(req.body)
    if (!p.success) return bad(reply, "Link inválido ou senha curta demais (mínimo 8 caracteres).")
    const row = db.prepare("SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?")
      .get(sha(p.data.token)) as { user_id: number; expires_at: number; used_at: number | null } | undefined
    if (!row || row.used_at || row.expires_at < Date.now())
      return bad(reply, "Este link expirou ou já foi usado. Peça um novo em \"Esqueci minha senha\".", 400)
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hash(p.data.password), row.user_id)
    db.prepare("UPDATE password_resets SET used_at = ? WHERE token_hash = ?").run(Date.now(), sha(p.data.token))
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(row.user_id)
    return { ok: true, message: "Senha redefinida. Entre com a nova senha." }
  })
}
