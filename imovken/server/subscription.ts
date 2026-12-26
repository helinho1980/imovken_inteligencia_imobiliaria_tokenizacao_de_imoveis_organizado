import { createHmac, timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { db } from "./db.ts";

// Assinatura Pro (R$ 9,99/mes) via Stripe, sem SDK: chamadas REST com fetch.
// Sem as chaves no ambiente, o site segue gratuito e o checkout avisa.
const PRICE_CENTS = 999;
const ACTIVE = new Set(["active", "trialing"]);
type Ctx = { currentUser: (req: FastifyRequest) => { id: number; email: string; name: string } | null; bad: (reply: FastifyReply, message: string, status?: number) => FastifyReply };
type Row = { plan: string; status: string | null; current_period_end: string | null; stripe_customer_id: string | null };

db.exec(`CREATE TABLE IF NOT EXISTS subscriptions (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, plan TEXT NOT NULL DEFAULT 'free', status TEXT, stripe_customer_id TEXT, stripe_subscription_id TEXT, current_period_end TEXT, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`);

const secretKey = () => process.env.STRIPE_SECRET_KEY?.trim() || "";
const priceId = () => process.env.STRIPE_PRICE_ID?.trim() || "";
const webhookSecret = () => process.env.STRIPE_WEBHOOK_SECRET?.trim() || "";
const appUrl = () => (process.env.APP_URL || "https://www.imovken.com.br").replace(/\/$/, "");
export const subscriptionEnabled = () => Boolean(secretKey() && priceId());

function row(userId: number): Row | undefined { return db.prepare("SELECT plan, status, current_period_end, stripe_customer_id FROM subscriptions WHERE user_id = ?").get(userId) as Row | undefined; }
export function isPremium(userId: number | null | undefined) { if (!userId) return false; const r = row(userId); if (!r || r.plan !== "pro" || !ACTIVE.has(r.status || "")) return false; if (r.status === "trialing" && r.current_period_end && new Date(r.current_period_end) < new Date()) return false; return true; }

async function stripe(path: string, params: Record<string, string>) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, { method: "POST", headers: { Authorization: `Bearer ${secretKey()}`, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(params) });
  const data = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) throw new Error(data?.error?.message || "O Stripe recusou a operacao.");
  return data; }

function save(userId: number, fields: Record<string, string | null>) {
  const cols = Object.keys(fields);
  db.prepare(`INSERT INTO subscriptions (user_id, ${cols.join(", ")}) VALUES (?, ${cols.map(() => "?").join(", ")}) ON CONFLICT(user_id) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`).join(", ")}, updated_at = CURRENT_TIMESTAMP`).run(userId, ...cols.map((c) => fields[c])); }

function applySubscription(sub: any) {
  const userId = Number(sub?.metadata?.user_id || 0);
  if (!userId) return;
  const active = ACTIVE.has(sub.status);
  save(userId, { plan: active ? "pro" : "free", status: sub.status || null, stripe_customer_id: typeof sub.customer === "string" ? sub.customer : null, stripe_subscription_id: sub.id || null, current_period_end: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null }); }

function verifySignature(raw: Buffer, header: string) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  if (!parts.t || !parts.v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return false;
  const expected = createHmac("sha256", webhookSecret()).update(`${parts.t}.`).update(raw).digest("hex");
  const a = Buffer.from(expected); const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b); }

export function registerSubscription(app: FastifyInstance, { currentUser, bad }: Ctx) {
  const status = async (req: FastifyRequest) => { const user = currentUser(req); const r = user ? row(user.id) : undefined; const pro = user ? isPremium(user.id) : false; return { enabled: subscriptionEnabled(), premium: pro, pro, plan: pro ? "pro" : "free", status: r?.status || null, currentPeriodEnd: r?.current_period_end || null, priceCents: PRICE_CENTS }; };
  app.get("/api/subscription", status);
  app.get("/api/subscription/status", status);
  app.post("/api/subscription/checkout", async (req, reply) => {
    const user = currentUser(req);
    if (!user) return bad(reply, "Entre na sua conta para assinar o Pro.", 401);
    if (!subscriptionEnabled()) return bad(reply, "O pagamento do Pro ainda nao foi liberado. Crie sua conta gratuita e avisaremos quando abrir.", 503);
    if (isPremium(user.id)) return bad(reply, "Voce ja e Pro.", 409);
    try {
      let customer = row(user.id)?.stripe_customer_id || "";
      if (!customer) { const created = await stripe("customers", { email: user.email, name: user.name, "metadata[user_id]": String(user.id) }); customer = created.id; save(user.id, { stripe_customer_id: customer }); }
      const session = await stripe("checkout/sessions", { mode: "subscription", customer, client_reference_id: String(user.id), "line_items[0][price]": priceId(), "line_items[0][quantity]": "1", "subscription_data[metadata][user_id]": String(user.id), "metadata[user_id]": String(user.id), success_url: `${appUrl()}/assinatura?status=sucesso`, cancel_url: `${appUrl()}/assinatura?status=cancelado`, locale: "pt-BR" });
      return { url: session.url };
    } catch (e) { return bad(reply, e instanceof Error ? e.message : "Nao foi possivel abrir o pagamento.", 502); } });
  app.post("/api/subscription/portal", async (req, reply) => {
    const user = currentUser(req);
    if (!user) return bad(reply, "Entre na sua conta.", 401);
    const customer = row(user.id)?.stripe_customer_id;
    if (!customer || !secretKey()) return bad(reply, "Nenhuma assinatura encontrada para esta conta.", 404);
    try { const session = await stripe("billing_portal/sessions", { customer, return_url: `${appUrl()}/assinatura` }); return { url: session.url }; } catch (e) { return bad(reply, e instanceof Error ? e.message : "Nao foi possivel abrir o portal.", 502); } });
  app.register(async (instance) => { instance.addContentTypeParser("application/json", { parseAs: "buffer" }, (_req, body, done) => done(null, body)); instance.post("/api/stripe/webhook", async (req, reply) => {
    if (!webhookSecret()) return bad(reply, "Webhook nao configurado.", 503);
    const raw = Buffer.isBuffer(req.body) ? req.body : undefined;
    const signature = String(req.headers["stripe-signature"] || "");
    if (!raw || !verifySignature(raw, signature)) return bad(reply, "Assinatura do webhook invalida.", 400);
    const event = JSON.parse(raw.toString("utf8"));
    const obj = event?.data?.object;
    if (event.type === "checkout.session.completed" && obj?.subscription) {
      const userId = Number(obj.client_reference_id || obj.metadata?.user_id || 0);
      if (userId) save(userId, { plan: "pro", status: "active", stripe_customer_id: typeof obj.customer === "string" ? obj.customer : null, stripe_subscription_id: typeof obj.subscription === "string" ? obj.subscription : null }); }
    if (["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"].includes(event.type)) applySubscription(obj);
    return { received: true }; }); }); }
