import { useEffect, useMemo, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { AppShell, Button, Icon, navigate } from "../ui"

// Mapa de inteligência / território — simulação navegável.
// O mapa já abre funcionando (exemplo inicial: Bauru/SP). Ao arrastar ou dar
// zoom, as zonas simuladas e os cruzamentos acompanham a área visível.
// Um ou mais critérios podem ficar ligados ao mesmo tempo: o índice composto
// é a média ponderada normalizada dos critérios ativos (oferta invertida).
// Tiles gratuitos, sem chave de API: OpenStreetMap (ruas) e Esri World
// Imagery (satélite). Todos os valores são dados de exemplo/simulação até a
// integração de dados reais — sem promessa de retorno.

type Criterion = { key: string; label: string; dot: string; hint: string }
type Zone = {
  id: string; name: string; lat: number; lng: number
  bounds: [[number, number], [number, number]]
  values: Record<string, number>
}
type View = { south: number; west: number; north: number; east: number; zoom: number; clat: number; clng: number }

const CRITERIA: Criterion[] = [
  { key: "temperature", label: "Temperatura", dot: "hot", hint: "aquecimento do mercado" },
  { key: "valorizacao", label: "Valorização", dot: "green", hint: "variação simulada ao ano" },
  { key: "liquidez", label: "Liquidez", dot: "blue", hint: "facilidade de vender" },
  { key: "oferta", label: "Oferta", dot: "violet", hint: "anúncios ativos (inverte no índice)" },
  { key: "demanda", label: "Demanda", dot: "orange", hint: "buscas e interesse" },
  { key: "desenvolvimento", label: "Desenvolvimento", dot: "white", hint: "obras e infraestrutura" },
  { key: "potencial", label: "Potencial", dot: "gradient", hint: "potencial geral da zona" },
]

const SCENARIOS: Record<string, { label: string; weights: Record<string, number> }> = {
  conservador: { label: "Conservador", weights: { temperature: 0.6, valorizacao: 0.6, liquidez: 1.6, oferta: 1.2, demanda: 1.0, desenvolvimento: 0.8, potencial: 0.8 } },
  equilibrado: { label: "Equilibrado", weights: { temperature: 1, valorizacao: 1, liquidez: 1, oferta: 1, demanda: 1, desenvolvimento: 1, potencial: 1 } },
  agressivo: { label: "Agressivo", weights: { temperature: 1.5, valorizacao: 1.7, liquidez: 0.6, oferta: 0.7, demanda: 1.3, desenvolvimento: 1.4, potencial: 1.6 } },
}

const BASEMAPS = {
  ruas: {
    label: "Mapa",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  satelite: {
    label: "Satélite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
  },
} as const
type BasemapKey = keyof typeof BASEMAPS

const START: [number, number] = [-22.3246, -49.0871] // Bauru/SP (exemplo inicial)

function clamp(v: number, min = 0, max = 100) { return Math.max(min, Math.min(max, v)) }

function hash01(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return ((h >>> 0) % 10000) / 10000
}

function heatColor(score: number) {
  if (score >= 85) return "#ff3d2e"
  if (score >= 72) return "#ff7a1a"
  if (score >= 58) return "#ffc400"
  if (score >= 44) return "#00d68f"
  if (score >= 30) return "#00b8d9"
  return "#2962ff"
}

function displayValue(key: string, v: number) {
  switch (key) {
    case "valorizacao": return `${((v - 45) / 6).toFixed(1).replace(".", ",")}% ao ano (sim.)`
    case "liquidez": return `${Math.round(185 - v * 1.55)} dias estimados p/ vender (sim.)`
    case "oferta": return `${Math.round(18 + v * 2.3)} anúncios ativos (sim.)`
    case "demanda": return `${Math.round(v * 9.5)} buscas/mês (sim.)`
    default: return `${Math.round(v)} / 100 (sim.)`
  }
}

function composite(zone: Zone, active: Record<string, boolean>, weights: Record<string, number>) {
  let sum = 0, wsum = 0
  for (const c of CRITERIA) {
    if (!active[c.key]) continue
    const raw = zone.values[c.key] ?? 0
    const normalized = c.key === "oferta" ? 100 - raw : raw
    const w = weights[c.key] ?? 1
    sum += normalized * w; wsum += w
  }
  return wsum ? sum / wsum : null
}

function buildZones(view: View): Zone[] {
  let step = view.zoom >= 15 ? 0.012 : view.zoom >= 14 ? 0.02 : view.zoom >= 13 ? 0.03 : view.zoom >= 12 ? 0.022 : view.zoom >= 11 ? 0.038 : view.zoom >= 10 ? 0.065 : 0.11
  const rows = Math.ceil((view.north - view.south) / step)
  const cols = Math.ceil((view.east - view.west) / step)
  if (rows * cols > 140) step *= Math.ceil(Math.sqrt((rows * cols) / 140))
  const zones: Zone[] = []
  const lat0 = Math.floor(view.south / step) * step
  const lng0 = Math.floor(view.west / step) * step
  let n = 0
  for (let lat = lat0; lat < view.north && zones.length < 160; lat += step) {
    for (let lng = lng0; lng < view.east && zones.length < 160; lng += step) {
      const clat = lat + step / 2, clng = lng + step / 2
      const cellKey = `${Math.round(lat / step)}:${Math.round(lng / step)}:${step}`
      const base = 52 + 20 * Math.sin(clat * 41.7) * Math.cos(clng * 33.3) + 12 * Math.sin((clat + clng) * 57.1)
      const values: Record<string, number> = {}
      CRITERIA.forEach((c, i) => {
        const own = 50 + 24 * Math.sin(clat * (29 + i * 7) + i * 1.7) * Math.cos(clng * (23 + i * 5) - i)
        const jitter = (hash01(`${cellKey}:${c.key}`) - 0.5) * 30
        values[c.key] = Math.round(clamp(base * 0.5 + own * 0.5 + jitter, 10, 97))
      })
      const dy = clat - view.clat, dx = clng - view.clng
      const dir = Math.abs(dy) < step && Math.abs(dx) < step ? "Centro"
        : Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? "Norte" : "Sul")
        : (dx > 0 ? "Leste" : "Oeste")
      n += 1
      zones.push({
        id: cellKey, name: `Zona ${dir} ${n} (simulação)`, lat: clat, lng: clng,
        bounds: [[lat, lng], [lat + step, lng + step]], values,
      })
    }
  }
  return zones
}

export default function TerritoryPage() {
  const mapEl = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileRef = useRef<L.TileLayer | null>(null)
  const zoneLayerRef = useRef<L.LayerGroup | null>(null)
  const [active, setActive] = useState<Record<string, boolean>>({ temperature: true, demanda: true, potencial: true })
  const [scenario, setScenario] = useState("equilibrado")
  const [basemap, setBasemap] = useState<BasemapKey>("ruas")
  const [view, setView] = useState<View | null>(null)
  const [place, setPlace] = useState("Bauru/SP (exemplo inicial)")
  const [query, setQuery] = useState("")
  const [searchMsg, setSearchMsg] = useState("")
  const [selected, setSelected] = useState<Zone | null>(null)
  const [signals, setSignals] = useState(true)

  const weights = SCENARIOS[scenario].weights
  const activeDefs = CRITERIA.filter((c) => active[c.key])
  const zones = useMemo(() => (view ? buildZones(view) : []), [view])
  const scored = useMemo(() => zones.map((z) => ({ zone: z, score: composite(z, active, weights) })), [zones, active, scenario])
  const average = useMemo(() => {
    const vals = scored.map((s) => s.score).filter((v): v is number => v != null)
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
  }, [scored])
  const top5 = useMemo(() => scored.filter((s) => s.score != null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 5), [scored])

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return
    const map = L.map(mapEl.current, { scrollWheelZoom: true, preferCanvas: true }).setView(START, 13)
    mapRef.current = map
    tileRef.current = L.tileLayer(BASEMAPS.ruas.url, { attribution: BASEMAPS.ruas.attribution, maxZoom: 19 }).addTo(map)
    zoneLayerRef.current = L.layerGroup().addTo(map)
    const sync = () => {
      const b = map.getBounds(), c = map.getCenter()
      setView({ south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast(), zoom: map.getZoom(), clat: c.lat, clng: c.lng })
    }
    map.on("moveend zoomend", sync)
    const t = setTimeout(() => { map.invalidateSize(); sync() }, 250)
    sync()
    return () => { clearTimeout(t); map.remove(); mapRef.current = null }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (tileRef.current) tileRef.current.remove()
    tileRef.current = L.tileLayer(BASEMAPS[basemap].url, { attribution: BASEMAPS[basemap].attribution, maxZoom: 19 }).addTo(map)
    tileRef.current.bringToBack()
  }, [basemap])

  useEffect(() => {
    const group = zoneLayerRef.current
    if (!group) return
    group.clearLayers()
    const ranked = scored.filter((s) => s.score != null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    const rankOf = new Map(ranked.slice(0, 5).map((s, i) => [s.zone.id, i + 1]))
    const rectOf = new Map<string, L.Rectangle>()
    for (const { zone, score } of scored) {
      const isSel = selected?.id === zone.id
      const rect = L.rectangle(zone.bounds, { color: isSel ? "#ffffff" : score == null ? "#5b6b82" : heatColor(score), weight: isSel ? 3 : score != null && score >= 72 ? 2 : 1, dashArray: !isSel && score != null && score >= 85 ? "6 4" : undefined, fillColor: score == null ? "#5b6b82" : heatColor(score), fillOpacity: score == null ? 0.05 : score >= 85 ? 0.34 : score >= 72 ? 0.28 : score >= 58 ? 0.22 : 0.16 })
      const lines = activeDefs.map((c) => { const v = c.key === "oferta" ? 100 - zone.values[c.key] : zone.values[c.key]; return `<div style="margin-top:5px"><div style="display:flex;justify-content:space-between;gap:10px"><span>${c.label}</span><b>${displayValue(c.key, zone.values[c.key])}</b></div><div style="height:6px;border-radius:99px;background:#e5e9f0;overflow:hidden"><i style="display:block;height:100%;width:${v}%;background:${heatColor(v)}"></i></div></div>` }).join("")
      const rank = rankOf.get(zone.id)
      rect.bindPopup(`<div style="min-width:210px"><b>${zone.name}</b>${rank ? ` <span style="background:#ff7a1a;color:#fff;border-radius:99px;padding:2px 8px;font-size:11px;font-weight:800">TOP ${rank} · SIMULAÇÃO</span>` : ""}<div style="margin-top:4px">Índice composto: <b>${score == null ? "—" : Math.round(score) + "%"}</b></div>${lines || "<div>Ligue ao menos um critério.</div>"}<div style="margin-top:6px;color:#666">Dados de exemplo/simulação. Sem promessa de retorno.</div></div>`, { autoPan: false })
      rect.on("click", () => setSelected(zone)); rect.addTo(group); rectOf.set(zone.id, rect)
    }
    if (!signals) return
    const zoom = view?.zoom ?? 13
    const dotCap = zoom >= 14 ? 28 : zoom >= 12 ? 18 : 10
    for (const { zone, score } of ranked.filter((s) => (s.score ?? 0) >= 72).slice(0, 14)) { const latSpan = Math.abs(zone.bounds[1][0] - zone.bounds[0][0]); L.circle([zone.lat, zone.lng], { radius: latSpan * 111000 * 0.62, weight: 0, interactive: false, fillColor: heatColor(score ?? 0), fillOpacity: 0.16 }).addTo(group) }
    for (const { zone, score } of ranked.slice(5).filter((s) => (s.score ?? 0) >= 58).slice(0, dotCap)) { const v = Math.round(score ?? 0); const dot = L.marker([zone.lat, zone.lng], { icon: L.divIcon({ className: "imov-dot-icon", iconSize: [0, 0], html: `<span class="imov-dot" style="--pin:${heatColor(v)}">${v}</span>` }), keyboard: false }); dot.on("click", () => { setSelected(zone); rectOf.get(zone.id)?.openPopup() }); dot.addTo(group) }
    const flame = `<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 2c1 4-4 5.5-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.6 6.5 13 4 12 2z"/></svg>`
    ranked.slice(0, 5).forEach(({ zone, score }, i) => { const v = Math.round(score ?? 0); const pin = L.marker([zone.lat, zone.lng], { icon: L.divIcon({ className: "imov-pin-icon", iconSize: [46, 58], iconAnchor: [23, 56], html: `<span class="imov-pin${i === 0 ? " top1" : ""}" style="--pin:${heatColor(v)}"><span class="ring"></span><span class="tail"></span><span class="head">${flame}${v}<span class="rank">${i + 1}</span></span></span>` }), zIndexOffset: 1000 - i * 10, keyboard: false, title: `TOP ${i + 1} da área visível (simulação): ${zone.name}, índice ${v}%` }); pin.on("click", () => { setSelected(zone); rectOf.get(zone.id)?.openPopup() }); pin.addTo(group) })
}, [scored, signals, selected?.id, view?.zoom])

  function toggle(key: string) { setActive((a) => ({ ...a, [key]: !a[key] })) }
  const setAllCriteria = (on: boolean) => setActive(Object.fromEntries(CRITERIA.map((c) => [c.key, on])))
  const setDefaultCriteria = () => setActive({ temperature: true, demanda: true, potencial: true })

  function goTo(lat: number, lng: number, label: string, zoom = 13) {
    setPlace(label); setSelected(null)
    mapRef.current?.flyTo([lat, lng], zoom)
  }

  async function searchPlace(e: React.FormEvent) {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    const coord = q.match(/^(-?\d+[.,]\d+)\s*[,; ]\s*(-?\d+[.,]\d+)$/)
    if (coord) {
      goTo(parseFloat(coord[1].replace(",", ".")), parseFloat(coord[2].replace(",", ".")), `Coordenadas ${q}`)
      setSearchMsg(""); return
    }
    setSearchMsg("Buscando lugar…")
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`)
      const data = await r.json()
      if (!Array.isArray(data) || !data.length) { setSearchMsg("Não achei esse lugar. Tente cidade + UF, ex.: Campinas/SP."); return }
      goTo(parseFloat(data[0].lat), parseFloat(data[0].lon), String(data[0].display_name).split(",").slice(0, 2).join(","))
      setSearchMsg("")
    } catch { setSearchMsg("Busca indisponível agora — você pode navegar arrastando o mapa.") }
  }

  function myLocation() {
    if (!navigator.geolocation) { setSearchMsg("Localização não suportada neste aparelho."); return }
    setSearchMsg("Obtendo sua localização…")
    navigator.geolocation.getCurrentPosition(
      (p) => { goTo(p.coords.latitude, p.coords.longitude, "Sua localização", 14); setSearchMsg("") },
      () => setSearchMsg("Sem permissão de localização — o mapa continua funcionando; arraste ou busque um lugar."),
      { timeout: 8000 },
    )
  }

  const selScore = selected ? composite(selected, active, weights) : null
  const chip = (on: boolean): React.CSSProperties => ({
    padding: "10px 14px", borderRadius: 999, cursor: "pointer", fontWeight: 700,
    border: `1px solid ${on ? "#00e5c7" : "rgba(255,255,255,.22)"}`,
    background: on ? "linear-gradient(90deg,#00e5c7,#1e7bff)" : "rgba(4,18,31,.88)",
    color: on ? "#04121f" : "#dbe7f5",
  })

  return (
    <AppShell title="Inteligência territorial" subtitle="Mapa já aberto e navegável — combine critérios e explore qualquer lugar.">
      <div className="page-head">
        <div>
          <p className="eyebrow">INTELIGÊNCIA TERRITORIAL</p>
          <h2>Mapa de tendências imobiliárias</h2>
          <p className="muted">O mapa já vem aberto e navegável: arraste e dê zoom para qualquer lugar e veja os cruzamentos dos critérios ligados na área visível.</p>
        </div>
        <div className="head-actions">
          <Button variant="ghost" onClick={() => navigate("/ativos")}>Ver ativos</Button>
          <Button onClick={() => navigate("/tokenizacao")}>Tokenizar ativo <Icon name="arrow" /></Button>
        </div>
      </div>

      <div className="demo-banner" role="note" style={{ display: "flex", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
        <span style={{ flex: "0 0 auto", fontWeight: 800, letterSpacing: ".08em", fontSize: 11, padding: "4px 10px", borderRadius: 999, background: "#ff7a1a", color: "#1a0d00" }}>SIMULAÇÃO</span>
        <span style={{ flex: "1 1 260px" }}><Icon name="info" /> <b>Dados de exemplo</b> para análise de cenários, até a integração de dados reais por zona. Cores, média e TOP 5 são simulados — não é recomendação de investimento e não promete retorno nem liquidez.</span>
      </div>

      <form onSubmit={searchPlace} style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="(Opcional) buscar cidade, bairro ou endereço — ex.: Campinas/SP"
          aria-label="Buscar lugar" style={{ flex: "1 1 260px", minHeight: 48, borderRadius: 12, padding: "0 14px", background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.2)", color: "inherit" }} />
        <button type="submit" style={chip(true)}>Buscar lugar</button>
        <button type="button" onClick={myLocation} style={chip(false)}>Minha localização</button>
      </form>
      {searchMsg && <p className="muted" role="status">{searchMsg}</p>}

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <aside style={{ order: 2, position: "static", width: "auto", maxHeight: "none", overflow: "visible" }}>
          <div className="side-block">
            <p className="side-label">ÁREA VISÍVEL</p>
            <p style={{ fontWeight: 700, margin: "4px 0" }}>{place}</p>
            <p className="muted small">{zones.length} zonas simuladas na tela · arraste/zoom para explorar outro lugar</p>
          </div>

          <div style={{ position: "static", border: "1px solid rgba(0,229,199,.35)", borderRadius: 16, padding: 16, margin: "12px 0", background: "rgba(0,229,199,.06)" }}>
            <span className="gauge-label">{activeDefs.length ? activeDefs.map((c) => c.label).join(" + ") : "Nenhum critério"} (média da área visível)</span>
            <strong>{average == null ? "—" : `${Math.round(average)}%`}</strong>
            <div className="gauge-track"><i style={{ width: `${average ?? 0}%`, background: average == null ? undefined : heatColor(average), transition: "width .3s" }} /></div>
            <span className="muted small">{activeDefs.length ? `${activeDefs.length} critério(s) ligado(s) combinando no índice` : "Ligue ao menos um critério para gerar o mapa"}</span>
          </div>

          <div className="side-block">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <p className="side-label" style={{ margin: 0 }}>CRITÉRIOS — pode ligar um ou mais</p>
              <span role="status" style={{ fontWeight: 800, fontSize: 12, padding: "4px 10px", borderRadius: 999, border: "1px solid rgba(0,229,199,.5)", background: activeDefs.length ? "rgba(0,229,199,.14)" : "rgba(255,122,26,.16)" }}>{activeDefs.length} de {CRITERIA.length} ligados</span>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }}>
              <button type="button" onClick={() => setAllCriteria(true)} disabled={activeDefs.length === CRITERIA.length} style={{ ...chip(activeDefs.length !== CRITERIA.length), padding: "8px 14px", opacity: activeDefs.length === CRITERIA.length ? .45 : 1, cursor: activeDefs.length === CRITERIA.length ? "not-allowed" : "pointer" }}>Ligar todos</button>
              <button type="button" onClick={() => setAllCriteria(false)} disabled={!activeDefs.length} style={{ ...chip(false), padding: "8px 14px", opacity: !activeDefs.length ? .45 : 1, cursor: !activeDefs.length ? "not-allowed" : "pointer" }}>Limpar</button>
              <button type="button" onClick={setDefaultCriteria} style={{ ...chip(false), padding: "8px 14px" }}>Padrão (3)</button>
            </div>
            <p className="muted small" style={{ marginTop: 0 }}>O índice é a média ponderada dos ligados. <b>Oferta entra invertida</b>: muita oferta reduz o índice.</p>
            <div className="layer-list" style={{ display: "grid", gap: 8 }}>
              {CRITERIA.map((c) => {
                const on = !!active[c.key]
                return (
                <button key={c.key} type="button" aria-pressed={on} aria-label={`${c.label}: ${on ? "ligado" : "desligado"}. Toque para ${on ? "desligar" : "ligar"}.`} className={on ? "layer-row on" : "layer-row"} onClick={() => toggle(c.key)}
                  style={{ height: "auto", minHeight: 58, flexWrap: "wrap", rowGap: 6, padding: "10px 12px", borderRadius: 14, border: `1px solid ${on ? "rgba(0,229,199,.65)" : "rgba(255,255,255,.14)"}`, background: on ? "rgba(0,229,199,.10)" : "rgba(255,255,255,.02)", opacity: on ? 1 : .62 }}>
                  <span className={`layer-dot ${c.dot}`} />
                  <span style={{ fontWeight: on ? 800 : 500 }}>{c.label}<small className="muted" style={{ display: "block", fontWeight: 400 }}>{c.hint}</small></span>
                  <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 8, flex: "0 0 auto" }}>
                    <span aria-hidden="true" style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".06em", color: on ? "#00e5c7" : "#8a919d" }}>{on ? "LIGADO" : "DESLIGADO"}</span>
                    <span aria-hidden="true" style={{ width: 52, height: 30, borderRadius: 999, padding: 3, display: "inline-flex", justifyContent: on ? "flex-end" : "flex-start", background: on ? "linear-gradient(90deg,#00e5c7,#1e7bff)" : "rgba(255,255,255,.18)" }}><i style={{ width: 24, height: 24, borderRadius: "50%", background: "#fff", display: "block" }} /></span>
                  </span>
                </button>
                )
              })}
            </div>
            {!activeDefs.length && (
              <div role="status" style={{ marginTop: 12, border: "1px dashed rgba(255,122,26,.7)", borderRadius: 14, padding: 14 }}>
                <b>Nenhum critério ligado.</b>
                <p className="muted" style={{ margin: "6px 0 10px" }}>Sem critério não há mapa de calor, média nem TOP 5. Comece pelo padrão ou ligue todos:</p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" onClick={setDefaultCriteria} style={{ ...chip(true), padding: "8px 14px" }}>Ligar padrão</button>
                  <button type="button" onClick={() => setAllCriteria(true)} style={{ ...chip(false), padding: "8px 14px" }}>Ligar todos</button>
                </div>
              </div>
            )}
          </div>

          <div className="side-block">
            <p className="side-label">CENÁRIO DA SIMULAÇÃO (pesos)</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {Object.entries(SCENARIOS).map(([key, s]) => (
                <button key={key} type="button" aria-pressed={scenario === key} style={chip(scenario === key)} onClick={() => setScenario(key)}>{s.label}</button>
              ))}
            </div>
            <p className="muted small">Conservador pesa liquidez/oferta; agressivo pesa valorização/potencial. O índice, as cores e o TOP 5 recalculam na hora.</p>
          </div>

          <div className="side-block" aria-label="Legenda do mapa de calor">
            <p className="side-label">LEGENDA — ÍNDICE COMPOSTO (SIMULAÇÃO)</p>
            <div aria-hidden="true" style={{ height: 14, borderRadius: 999, background: "linear-gradient(90deg,#2962ff 0%,#00b8d9 30%,#00d68f 44%,#ffc400 58%,#ff7a1a 72%,#ff3d2e 85%)", border: "1px solid rgba(255,255,255,.25)" }} />
            <div aria-hidden="true" style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 4 }} className="muted"><span>0 · frio</span><span>30</span><span>44</span><span>58</span><span>72</span><span>85–100 · quente</span></div>
            <p className="muted small" style={{ marginBottom: 0 }}>A cor de cada zona é o índice simulado dos critérios ligados: <b>azul = baixo</b>, <b>verde/amarelo = médio</b>, <b>laranja/vermelho = alto</b>. Não é preço, retorno nem liquidez real. Cinza = nenhum critério ligado.</p>
            <p className="muted small" style={{ marginBottom: 0 }}><b>Pinos com chama</b> = TOP 5 da área visível (badge = posição) · <b>halo</b> = zona quente (índice ≥ 72) · <b>pontinho com número</b> = índice da zona (≥ 58). Tudo simulação.</p>
          </div>

          <div className="side-block">
            <p className="side-label">TOP 5 · ÁREA VISÍVEL (SIMULAÇÃO){activeDefs.length ? ` · ${activeDefs.map((c) => c.label).join(" + ").toUpperCase()}` : ""}</p>
            {top5.length ? (
              <>
              <p className="muted small" style={{ marginTop: 0 }}>Toque numa zona para aproximar e ver o detalhe. Score = índice composto simulado (0–100).</p>
              <ol className="rank-list" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {top5.map(({ zone, score }, i) => {
                  const v = Math.round(score ?? 0)
                  const isSel = selected?.id === zone.id
                  return (
                  <li key={zone.id}>
                    <button type="button" aria-current={isSel || undefined} onClick={() => { setSelected(zone); mapRef.current?.flyTo([zone.lat, zone.lng], Math.max(14, view?.zoom ?? 13)) }}
                      style={{ display: "grid", gridTemplateColumns: "34px minmax(0,1fr) auto", alignItems: "center", gap: 10, width: "100%", border: `1px solid ${isSel ? "rgba(0,229,199,.7)" : "rgba(255,255,255,.10)"}`, borderRadius: 14, background: isSel ? "rgba(0,229,199,.10)" : "rgba(255,255,255,.03)", color: "inherit", cursor: "pointer", padding: "10px 12px", textAlign: "left" }}>
                      <span aria-label={`Posição ${i + 1}`} style={{ width: 30, height: 30, borderRadius: "50%", display: "grid", placeItems: "center", fontWeight: 900, color: "#04121f", background: heatColor(v) }}>{i + 1}</span>
                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: "block", fontWeight: 700, overflowWrap: "anywhere" }}>{zone.name}</span>
                        <span aria-hidden="true" style={{ display: "block", height: 7, borderRadius: 999, background: "rgba(255,255,255,.14)", marginTop: 6, overflow: "hidden" }}><i style={{ display: "block", height: "100%", width: `${v}%`, borderRadius: 999, background: heatColor(v) }} /></span>
                      </span>
                      <span style={{ textAlign: "right" }}><b style={{ fontSize: 20 }}>{v}%</b><small className="muted" style={{ display: "block" }}>sim.</small></span>
                    </button>
                  </li>
                  )
                })}
              </ol>
              </>
            ) : (
              <div role="status" style={{ border: "1px dashed rgba(255,122,26,.7)", borderRadius: 14, padding: 14 }}>
                <b>TOP 5 vazio por enquanto.</b>
                <p className="muted" style={{ margin: "6px 0 10px" }}>Ligue ao menos um critério para ordenar as zonas da área visível.</p>
                <button type="button" onClick={setDefaultCriteria} style={{ ...chip(true), padding: "8px 14px" }}>Ligar critérios padrão</button>
              </div>
            )}
          </div>
        </aside>

        <section style={{ order: 1, position: "static" }}>
          <div style={{ position: "relative" }}>
            <div ref={mapEl} className="territory-map" role="application" aria-label="Mapa navegável de tendências imobiliárias (simulação)"
              style={{ height: "clamp(380px, 62dvh, 620px)", borderRadius: 16, overflow: "hidden", zIndex: 0 }} />
            <div aria-hidden="true" style={{ position: "absolute", top: 12, left: 12, zIndex: 600, pointerEvents: "none", maxWidth: "46%", lineHeight: 1.35, fontWeight: 800, fontSize: 11, letterSpacing: ".06em", padding: "7px 11px", borderRadius: 999, background: "rgba(255,122,26,.94)", color: "#1a0d00", boxShadow: "0 4px 18px rgba(0,0,0,.4)" }}>SIMULAÇÃO · DADOS DE EXEMPLO</div>
            <div style={{ position: "absolute", top: 12, right: 12, zIndex: 600, display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end", maxWidth: "55%" }}>
              {(Object.keys(BASEMAPS) as BasemapKey[]).map((k) => (
                <button key={k} type="button" aria-pressed={basemap === k} onClick={() => setBasemap(k)}
                  style={{ ...chip(basemap === k), padding: "10px 16px", boxShadow: "0 4px 18px rgba(0,0,0,.45)" }}>{BASEMAPS[k].label}</button>
              ))}
            </div>
            <div style={{ position: "absolute", bottom: 28, right: 12, zIndex: 600 }}><button type="button" aria-pressed={signals} onClick={() => setSignals((s) => !s)} style={{ ...chip(signals), padding: "10px 16px", boxShadow: "0 4px 18px rgba(0,0,0,.45)" }}>Sinalizadores {signals ? "ligados" : "desligados"}</button></div>
            {!activeDefs.length && (
              <div role="status" style={{ position: "absolute", left: 12, bottom: 28, zIndex: 600, background: "rgba(4,18,31,.92)", border: "1px solid #ff7a1a", borderRadius: 12, padding: "12px 14px", maxWidth: 340 }}>
                <b>Ligue ao menos um critério</b> para gerar o mapa de calor desta área.
                <div style={{ marginTop: 10 }}><button type="button" onClick={setDefaultCriteria} style={{ ...chip(true), padding: "8px 14px" }}>Ligar padrão</button></div>
              </div>
            )}
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>Toque/clique numa zona para ver os valores de cada critério ligado e o índice composto. Zonas e valores são simulação/dados de exemplo gerados para a área visível.</p>

          {selected && (
            <div className="territory-detail" aria-live="polite">
              <p className="side-label">ZONA SELECIONADA (SIMULAÇÃO)</p>
              <h2 style={{ margin: "6px 0" }}>{selected.name} — índice composto {selScore == null ? "—" : `${Math.round(selScore)}%`}</h2>
              {activeDefs.length ? activeDefs.map((c) => (
                <div key={c.key} style={{ margin: "10px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span>{c.label}</span><b>{displayValue(c.key, selected.values[c.key])}</b></div>
                  <div className="gauge-track"><i style={{ width: `${c.key === "oferta" ? 100 - selected.values[c.key] : selected.values[c.key]}%` }} /></div>
                </div>
              )) : <p className="muted">Ligue ao menos um critério para analisar esta zona.</p>}
              <p className="muted small">Cenário {SCENARIOS[scenario].label}. Dados de exemplo/simulação — sem promessa de retorno.</p>
            </div>
          )}
        </section>
      </div>

      <div className="sources-card">
        <h2>Como ler <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".06em", padding: "4px 10px", borderRadius: 999, background: "#ff7a1a", color: "#1a0d00", verticalAlign: "middle" }}>SIMULAÇÃO</span></h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12 }}>
          <div style={{ border: "1px solid rgba(255,255,255,.14)", borderRadius: 14, padding: 14 }}><b>1 · Ligue critérios</b><p className="muted" style={{ marginBottom: 0 }}>Um ou mais. O índice composto é a média ponderada normalizada dos ligados, com os pesos do cenário — e <b>oferta entra invertida</b> (muita oferta reduz o índice).</p></div>
          <div style={{ border: "1px solid rgba(255,255,255,.14)", borderRadius: 14, padding: 14 }}><b>2 · Navegue no mapa</b><p className="muted" style={{ marginBottom: 0 }}>Arraste e dê zoom: cores, média e TOP 5 são sempre da <b>área visível</b> e recalculam ao navegar. Azul = índice baixo; vermelho = alto (ver legenda).</p></div>
          <div style={{ border: "1px solid rgba(255,255,255,.14)", borderRadius: 14, padding: 14 }}><b>3 · Toque numa zona</b><p className="muted" style={{ marginBottom: 0 }}>Veja o valor simulado de cada critério ligado, ou use o TOP 5 para aproximar. Valores são de exemplo — não são preço, retorno nem liquidez reais.</p></div>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>Mapa de ruas © OpenStreetMap contributors; satélite Esri World Imagery. Até a integração de dados reais por zona, trate tudo como simulação para análise de cenários — não como recomendação nem promessa de retorno.</p>
      </div>
    <FontesDados /></AppShell>
  )
}

// Fontes públicas oficiais: linkadas e, onde há API pública sem chave
// (Banco Central/SGS), integradas ao vivo. Nada aqui é dado pessoal nem
// scraping: cartórios só pelos canais oficiais públicos. O que ainda não
// está integrado fica como roadmap visível, sem prometer dado inexistente.
const FONTES = [
  { nome: "IBGE Cidades", fornece: "População, Censo e indicadores por município", url: "https://cidades.ibge.gov.br/", status: "Link externo oficial", atualizado: "conforme publicação do IBGE" },
  { nome: "IBGE SIDRA", fornece: "Tabelas do Censo e pesquisas (renda, domicílios, etc.)", url: "https://sidra.ibge.gov.br/", status: "Link externo oficial", atualizado: "conforme publicação do IBGE" },
  { nome: "IBGE Malhas Territoriais", fornece: "Limites oficiais de municípios e setores censitários", url: "https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais.html", status: "Roadmap — integrar malhas", atualizado: "conforme publicação do IBGE" },
  { nome: "Banco Central — SGS (IPCA/IGP-M)", fornece: "Séries públicas de inflação usadas como referência (IPCA 433, IGP-M 189)", url: "https://www3.bcb.gov.br/sgspub/", status: "Integrado (API pública, sem chave)", atualizado: "mensal, pelo Banco Central" },
  { nome: "Banco Central — IVG-R", fornece: "Índice de Valores de Garantia de Imóveis Residenciais", url: "https://www.bcb.gov.br/estabilidadefinanceira/ivgr", status: "Link externo oficial", atualizado: "mensal, pelo Banco Central" },
  { nome: "FipeZAP", fornece: "Índice de preços de imóveis anunciados", url: "https://www.fipe.org.br/pt-br/indices/fipezap/", status: "Link externo oficial", atualizado: "mensal, pela Fipe" },
  { nome: "FGV IBRE — INCC", fornece: "Custo da construção civil", url: "https://portalibre.fgv.br/incc", status: "Link externo oficial", atualizado: "mensal, pela FGV" },
  { nome: "ONR — Operador Nacional do Registro", fornece: "Canal oficial dos cartórios de registro de imóveis", url: "https://www.onr.org.br/", status: "Link externo oficial", atualizado: "conforme o ONR" },
  { nome: "Registro de Imóveis do Brasil", fornece: "Informações oficiais dos registros de imóveis", url: "https://www.registrodeimoveis.org.br/", status: "Link externo oficial", atualizado: "conforme a entidade" },
  { nome: "CNJ — Justiça Aberta", fornece: "Dados públicos do Judiciário, quando aplicável", url: "https://www.cnj.jus.br/pesquisas-judiciarias/justica-aberta/", status: "Link externo oficial", atualizado: "conforme o CNJ" },
  { nome: "Dados Abertos (gov.br)", fornece: "Catálogo de dados abertos federais, estaduais e municipais", url: "https://dados.gov.br/", status: "Link externo oficial", atualizado: "conforme cada órgão" },
  { nome: "Prefeituras e plano diretor/zoneamento", fornece: "Plano diretor, zoneamento e dados abertos municipais (varia por cidade)", url: "https://dados.gov.br/", status: "Roadmap — conectar por município", atualizado: "conforme cada prefeitura" },
  { nome: "Imobiliárias e consultores parceiros", fornece: "Oferta, demanda e preços locais alimentados por parceiros", url: "", status: "Em negociação — nenhum parceiro anunciado ainda", atualizado: "—" },
]

function FontesDados() {
  const [indices, setIndices] = useState<string>("Consultando Banco Central (SGS)…")
  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const get = async (code: number) => {
          const r = await fetch(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados/ultimos/1?formato=json`)
          const d = await r.json()
          return d?.[0] ? `${String(d[0].valor).replace(".", ",")}% em ${d[0].data}` : "indisponível"
        }
        const [ipca, igpm] = await Promise.all([get(433), get(189)])
        if (alive) setIndices(`IPCA (mês): ${ipca} · IGP-M (mês): ${igpm} — fonte: Banco Central/SGS, séries públicas sem chave.`)
      } catch { if (alive) setIndices("Índices do Banco Central indisponíveis agora; use o link oficial do SGS abaixo.") }
    }
    load()
    return () => { alive = false }
  }, [])
  const grupo = (f: (typeof FONTES)[number]) => f.status.startsWith("Integrado") ? "integrado" : f.status.startsWith("Link") ? "link" : "roadmap"
  const grupos = [
    { key: "integrado", titulo: "Já integrado (dado real ao vivo)", nota: "Buscado na hora da fonte pública oficial, sem chave.", cor: "#00e5c7" },
    { key: "link", titulo: "Link externo oficial (ainda não alimenta o mapa)", nota: "Fonte pública real para consultar — os valores do mapa continuam simulados.", cor: "#ffc400" },
    { key: "roadmap", titulo: "Roadmap / em negociação (não prometer)", nota: "Ainda não temos esse dado; entra só quando a integração/parceria existir.", cor: "#ff7a1a" },
  ] as const
  return (
    <div className="sources-card" style={{ marginTop: 18 }}>
      <h2>Fontes de dados e roadmap</h2>
      <p className="muted">O mapa acima continua sendo <b>simulação com dados de exemplo</b>. Abaixo, o que já é real, o que é só link oficial e o que é roadmap — sem prometer dado que ainda não temos.</p>
      <p role="status"><b>Índices ao vivo:</b> {indices}</p>
      <p className="muted small" role="status">{grupos.map((g) => `${FONTES.filter((f) => grupo(f) === g.key).length} ${g.titulo.toLowerCase()}`).join(" · ")}</p>
      {grupos.map((g) => (
        <section key={g.key} aria-label={g.titulo} style={{ marginTop: 18 }}>
          <h3 style={{ margin: "0 0 4px", fontSize: 16 }}><span aria-hidden="true" style={{ display: "inline-block", width: 10, height: 10, borderRadius: "50%", background: g.cor, marginRight: 8 }} />{g.titulo}</h3>
          <p className="muted small" style={{ marginTop: 0 }}>{g.nota}</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 10 }}>
            {FONTES.filter((f) => grupo(f) === g.key).map((f) => (
              <div key={f.nome} style={{ border: `1px solid ${g.cor}55`, borderRadius: 12, padding: "12px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <b>{f.nome}</b>
                  <span style={{ fontSize: 11, fontWeight: 800, padding: "3px 9px", borderRadius: 999, border: `1px solid ${g.cor}`, color: g.cor }}>{g.key === "integrado" ? "REAL · AO VIVO" : g.key === "link" ? "LINK OFICIAL" : "ROADMAP"}</span>
                </div>
                <p className="muted" style={{ margin: "6px 0" }}>{f.fornece}</p>
                <p className="muted small" style={{ margin: 0 }}>{f.status} · Atualização: {f.atualizado}{f.url ? <> · <a href={f.url} target="_blank" rel="noreferrer">link oficial</a></> : null}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className="muted" style={{ marginTop: 14 }}><b>É imobiliária ou consultor?</b> Queremos parceiros para alimentar oferta, demanda e preços locais com dados reais. Nenhum parceiro está anunciado ainda — fale com a Imovken pelos canais do site para entrar como fonte parceira.</p>
    </div>
  )
}
