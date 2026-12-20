import type { ReactNode } from "react";
import { useMe, useSubscription } from "../api";
import { AppShell, Button, navigate } from "../ui";
import { PRO } from "../plan";

// Cadeado das telas Pro: quem não assina vê a oferta em vez da ferramenta.
export function PremiumGate({ title, children }: { title: string; children: ReactNode }) {
  const me = useMe();
  const sub = useSubscription();
  if (me.loading || sub.loading) return <AppShell title={title}><div className="card">Carregando...</div></AppShell>;
  if (sub.data?.pro) return <>{children}</>;
  return (
    <AppShell title={title}>
      <div className="page-head"><div>
        <p className="eyebrow">Imovken Pro</p>
        <h1>{title} faz parte do plano Pro</h1>
        <p className="muted">No plano gratuito você já usa a vitrine, o mapa com 1 camada e a certificação. O Pro, por R$ 9,99/mês, libera a inteligência completa:</p>
      </div></div>
      <section className="card highlight">
        <ul className="checklist">{PRO.map((item) => <li key={item}>{item}</li>)}</ul>
        <div className="row wrap">
          <Button onClick={() => navigate(me.data ? "/assinatura" : "/cadastro")}>{me.data ? "Assinar o Pro por R$ 9,99/mês" : "Criar conta grátis"}</Button>
          <Button kind="ghost" onClick={() => navigate(me.data ? "/territorio" : "/entrar")}>{me.data ? "Voltar ao mapa gratuito" : "Entrar"}</Button>
        </div>
        <p className="muted small">Sem promessa de retorno: os dados ajudam a decidir, mas não garantem valorização nem recomendam investimento.</p>
      </section>
    </AppShell> ); }
