import { useState } from "react";
import { api, priceLabel, useMe, useSubscription } from "../api";
import { AppShell, Button, navigate } from "../ui";
import { FREE, PRO } from "../plan";

export function SubscribePage() {
  const me = useMe();
  const sub = useSubscription();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const status = new URLSearchParams(location.search).get("status");
  const price = sub.data?.priceCents ? priceLabel(sub.data.priceCents) : "R$ 9,99";
  const isPro = Boolean(sub.data?.pro);
  async function go(path: string) {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ url: string }>(path, { method: "POST", body: {} });
      location.href = r.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível abrir o pagamento. Tente de novo.");
      setBusy(false); } }
  return (
    <AppShell title="Preços e assinatura">
      <div className="page-head"><div>
        <p className="eyebrow">Planos</p>
        <h1>Comece grátis. Assine o Pro quando precisar de inteligência.</h1>
        <p className="muted">O plano gratuito já coloca você na vitrine e no mapa. O Pro libera as ferramentas de inteligência territorial para decidir com dados — sem promessa de retorno e sem recomendação de investimento.</p>
      </div></div>
      {status === "sucesso" && <div className="notice success">Pagamento recebido. Se o Pro ainda não aparecer aqui, aguarde alguns segundos e atualize a página.</div>}
      {status === "cancelado" && <div className="notice">Pagamento cancelado — nada foi cobrado. Você continua no plano gratuito.</div>}
      {error && <div className="notice error">{error}</div>}
      <div className="grid two">
        <section className="card">
          <p className="eyebrow">Gratuito</p><h2>R$ 0</h2>
          <p className="muted">Para conhecer a plataforma e colocar seu imóvel na vitrine.</p>
          <ul className="checklist">{FREE.map((item) => <li key={item}>{item}</li>)}</ul>
          {me.data ? <Button kind="ghost" onClick={() => navigate("/painel")}>Ir para o meu painel</Button> : <div className="row wrap"><Button onClick={() => navigate("/cadastro")}>Criar conta grátis</Button><Button kind="ghost" onClick={() => navigate("/entrar")}>Entrar</Button></div>}
        </section>
        <section className="card highlight">
          <p className="eyebrow">Pro</p>
          <h2>{price}<span className="muted">/mês</span></h2>
          <p className="muted">Para quem analisa território e compara oportunidades com dados.</p>
          <ul className="checklist">{PRO.map((item) => <li key={item}>{item}</li>)}</ul>
          {!me.data ? <div className="row wrap"><Button onClick={() => navigate("/cadastro")}>Criar conta para assinar</Button><Button kind="ghost" onClick={() => navigate("/entrar")}>Já tenho conta — entrar</Button></div> : isPro ? <div><div className="notice success">Você já é Pro. Obrigado por assinar a Imovken.</div><Button kind="ghost" disabled={busy} onClick={() => go("/api/subscription/portal")}>{busy ? "Abrindo..." : "Gerenciar assinatura e faturas"}</Button></div> : <Button disabled={busy} onClick={() => go("/api/subscription/checkout")}>{busy ? "Abrindo pagamento seguro..." : `Assinar o Pro por ${price}/mês`}</Button>}
          <p className="muted small">Pagamento processado pelo Stripe. Cancele quando quiser pelo portal da assinatura; o acesso Pro continua até o fim do período já pago.</p>
        </section>
      </div>
    </AppShell> ); }
