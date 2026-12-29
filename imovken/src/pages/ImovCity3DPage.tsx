import { AppShell, Button, navigate } from "../ui"

export default function ImovCity3DPage() {
  return (
    <AppShell
      title="ImovCity 3D — Bauru real, dia e noite"
      subtitle="Voe rente aos telhados da Bauru de verdade (base OpenStreetMap), alterne dia/noite e toque nos imóveis acesos em âmbar. Fichas e valores demonstrativos, sem promessa de rentabilidade ou liquidez."
      action={
        <Button variant="secondary" icon="arrow" onClick={() => navigate("/imovcity")}>
          🎮 ImovCity clássico
        </Button>
      }
    >
      <div style={{ borderRadius: 18, overflow: "hidden", border: "1px solid rgba(125,211,252,.25)", background: "#050b18" }}>
        <iframe
          title="ImovCity 3D — voo sobre Bauru"
          src="/imovcity-3d.html"
          style={{ display: "block", width: "100%", height: "min(82vh, 860px)", minHeight: 520, border: 0 }}
          allow="fullscreen"
        />
      </div>
      <p style={{ marginTop: 14, opacity: 0.85, lineHeight: 1.6 }}>
        Cruzou o jogo com um negócio de verdade? Fale com a Imovken pelo e-mail da marca:{" "}
        <a href="mailto:contato@imovken.com.br">contato@imovken.com.br</a>. Veja também o{" "}
        <a href="/territorio" onClick={(e) => { e.preventDefault(); navigate("/territorio") }}>mapa do Território</a> e a{" "}
        <a href="/tokenizacao" onClick={(e) => { e.preventDefault(); navigate("/tokenizacao") }}>tokenização</a>.
      </p>
    </AppShell>
  )
}
