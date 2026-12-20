import type { ReactNode } from "react";
import { useMe, useSubscription } from "../api";
import { AppShell, Button, navigate } from "../ui";
import { PRO } from "../plan";

export function PremiumGate({ title, children }: { title: string; children: ReactNode }) {
  const { user, loaded } = useMe();
  const sub = useSubscription();
  if (!loaded || sub.loading) return <AppShell title={title} subtitle="Carregando sua conta..."><div className="pricing-card">Carregando...</div></AppShell>;
  if (sub.data?.pro) return <>{children}</>;
  return (
    <AppShell title={title} subtitle="Esta ferramenta faz parte do plano Pro.">
      <p className="muted">No plano gratuito você já usa a vitrine, o mapa com 1 camada e a certificação. O Pro, por R$ 9,99/mês, libera a inteligência completa:</p>
      <section className="pricing-card highlight">
        <ul className="checklist">{PRO.map((item) => <li key={item}>{item}</li>)}</ul>
        <div className="row wrap">
          <Button onClick={() => navigate(user ? "/assinatura" : "/cadastro")}>{user ? "Assinar o Pro por R$ 9,99/mês" : "Criar conta grátis"}</Button>
          <Button variant="secondary" onClick={() => navigate(user ? "/territorio" : "/entrar")}>{user ? "Voltar ao mapa gratuito" : "Entrar"}</Button>
        </div>
        <p className="muted small">Sem promessa de retorno: os dados ajudam a decidir, mas não garantem valorização nem recomendam investimento.</p>
      </section>
    </AppShell> ); }
