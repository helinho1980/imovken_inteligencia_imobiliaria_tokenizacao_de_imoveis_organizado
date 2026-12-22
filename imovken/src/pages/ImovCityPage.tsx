import { useEffect, useMemo, useRef, useState } from "react"
import { Button, Eyebrow, Footer, Header, navigate } from "../ui"

/* ImovCity — protótipo jogável da Imovken.
   Cidade 3D procedural em canvas (sem dependência nova), inspirada em jogos
   de cidade real no navegador. TODOS os valores são dados de exemplo /
   simulação educativa: não são preços reais nem promessa de retorno. */

type District = { name: string; heat: number; price: number; col: number; row: number; tall?: number }
type City = { id: string; name: string; uf: string; tagline: string; districts: District[] }

const CITIES: City[] = [
  {
    id: "bauru", name: "Bauru", uf: "SP", tagline: "A cidade-sanduíche, lida pelo calor do território.",
    districts: [
      { name: "Centro", heat: 82, price: 145000, col: 1, row: 1, tall: 1.6 },
      { name: "Jardim Estoril", heat: 88, price: 210000, col: 2, row: 2, tall: 1.3 },
      { name: "Vila Nova Cidade Universitária", heat: 76, price: 98000, col: 3, row: 0, tall: 0.8 },
      { name: "Parque Vista Alegre", heat: 64, price: 86000, col: 0, row: 2, tall: 0.7 },
      { name: "Vila Dutra", heat: 58, price: 72000, col: 0, row: 0, tall: 0.6 },
      { name: "Jardim Redentor", heat: 71, price: 104000, col: 2, row: 0, tall: 0.9 },
      { name: "Núcleo Geisel", heat: 67, price: 91000, col: 3, row: 2, tall: 0.8 },
      { name: "Vila Falcão", heat: 61, price: 79000, col: 1, row: 2, tall: 0.7 },
      { name: "Jardim Infante Dom Henrique", heat: 79, price: 132000, col: 2, row: 1, tall: 1.1 },
      { name: "Vila Cardia", heat: 73, price: 118000, col: 0, row: 1, tall: 1.0 },
      { name: "Parque Paulistano", heat: 55, price: 68000, col: 3, row: 1, tall: 0.6 },
      { name: "Jardim América", heat: 84, price: 176000, col: 1, row: 0, tall: 1.4 },
    ],
  },
  {
    id: "sao-paulo", name: "São Paulo", uf: "SP", tagline: "A capital inteira não cabe — mas o jogo começa pelos bairros que todo mundo conhece.",
    districts: [
      { name: "Centro", heat: 80, price: 320000, col: 1, row: 1, tall: 2.2 },
      { name: "Pinheiros", heat: 93, price: 480000, col: 0, row: 1, tall: 1.9 },
      { name: "Moema", heat: 95, price: 520000, col: 1, row: 2, tall: 2.0 },
      { name: "Itaquera", heat: 66, price: 150000, col: 3, row: 1, tall: 0.9 },
      { name: "Santana", heat: 78, price: 260000, col: 1, row: 0, tall: 1.5 },
      { name: "Santo Amaro", heat: 74, price: 230000, col: 0, row: 2, tall: 1.3 },
      { name: "Tatuapé", heat: 85, price: 310000, col: 2, row: 1, tall: 1.7 },
      { name: "Lapa", heat: 82, price: 290000, col: 0, row: 0, tall: 1.4 },
      { name: "Vila Mariana", heat: 89, price: 390000, col: 2, row: 2, tall: 1.8 },
      { name: "Saúde", heat: 81, price: 300000, col: 2, row: 0, tall: 1.5 },
      { name: "Penha", heat: 69, price: 190000, col: 3, row: 0, tall: 1.0 },
      { name: "Capela do Socorro", heat: 57, price: 120000, col: 3, row: 2, tall: 0.7 },
    ],
  },
  {
    id: "jau", name: "Jaú", uf: "SP", tagline: "Capital do calçado feminino, a 50 km de Bauru.",
    districts: [
      { name: "Centro", heat: 74, price: 110000, col: 1, row: 1, tall: 1.2 },
      { name: "Jardim América", heat: 70, price: 96000, col: 2, row: 1, tall: 0.8 },
      { name: "Vila Nova", heat: 62, price: 78000, col: 0, row: 1, tall: 0.7 },
      { name: "Jardim Ferreira Dias", heat: 66, price: 85000, col: 1, row: 0, tall: 0.7 },
      { name: "Distrito Industrial", heat: 71, price: 92000, col: 2, row: 2, tall: 0.6 },
      { name: "Jardim São José", heat: 60, price: 74000, col: 0, row: 2, tall: 0.6 },
      { name: "Vila Maria", heat: 64, price: 81000, col: 2, row: 0, tall: 0.7 },
      { name: "Jardim Olímpia", heat: 68, price: 89000, col: 1, row: 2, tall: 0.8 },
    ],
  },
  {
    id: "marilia", name: "Marília", uf: "SP", tagline: "Capital nacional do alimento, polo regional do centro-oeste paulista.",
    districts: [
      { name: "Centro", heat: 78, price: 128000, col: 1, row: 1, tall: 1.5 },
      { name: "Jardim Maria Izabel", heat: 84, price: 168000, col: 2, row: 2, tall: 1.1 },
      { name: "Fragata", heat: 69, price: 94000, col: 0, row: 1, tall: 0.8 },
      { name: "Nova Marília", heat: 63, price: 82000, col: 3, row: 1, tall: 0.7 },
      { name: "Alto Cafezal", heat: 72, price: 105000, col: 1, row: 0, tall: 0.9 },
      { name: "Jardim Aquarius", heat: 80, price: 142000, col: 2, row: 1, tall: 1.0 },
      { name: "Parque das Nações", heat: 65, price: 88000, col: 0, row: 2, tall: 0.7 },
      { name: "Santa Antonieta", heat: 61, price: 79000, col: 3, row: 2, tall: 0.6 },
    ],
  },
  {
    id: "botucatu", name: "Botucatu", uf: "SP", tagline: "Cidade dos bons ares, serra e universidade.",
    districts: [
      { name: "Centro", heat: 76, price: 122000, col: 1, row: 1, tall: 1.3 },
      { name: "Jardim Paraíso", heat: 79, price: 138000, col: 2, row: 1, tall: 0.9 },
      { name: "Vila dos Lavradores", heat: 67, price: 90000, col: 0, row: 1, tall: 0.7 },
      { name: "Rubião Júnior", heat: 71, price: 98000, col: 3, row: 2, tall: 0.8 },
      { name: "Jardim Santa Mônica", heat: 73, price: 104000, col: 2, row: 2, tall: 0.8 },
      { name: "Vila Jardim", heat: 64, price: 84000, col: 1, row: 0, tall: 0.7 },
      { name: "Parque Residencial Serra Negra", heat: 69, price: 95000, col: 0, row: 2, tall: 0.7 },
      { name: "Jardim Dona Nicota", heat: 62, price: 80000, col: 2, row: 0, tall: 0.6 },
    ],
  },
  {
    id: "lins", name: "Lins", uf: "SP", tagline: "Cidade das escolas, no coração da região.",
    districts: [
      { name: "Centro", heat: 72, price: 102000, col: 1, row: 1, tall: 1.1 },
      { name: "Jardim Americano", heat: 70, price: 94000, col: 2, row: 1, tall: 0.8 },
      { name: "Vila Clélia", heat: 63, price: 78000, col: 0, row: 1, tall: 0.6 },
      { name: "Parque Industrial", heat: 66, price: 86000, col: 2, row: 2, tall: 0.6 },
      { name: "Jardim São Luiz", heat: 65, price: 83000, col: 1, row: 2, tall: 0.7 },
      { name: "Vila Ester", heat: 60, price: 74000, col: 0, row: 0, tall: 0.6 },
      { name: "Jardim Linense", heat: 68, price: 90000, col: 2, row: 0, tall: 0.7 },
      { name: "Residencial Santa Maria", heat: 64, price: 82000, col: 1, row: 0, tall: 0.6 },
    ],
  },
  {
    id: "agudos-piratininga", name: "Agudos / Piratininga", uf: "SP", tagline: "As vizinhas de Bauru que crescem junto com a região.",
    districts: [
      { name: "Centro (Agudos)", heat: 70, price: 92000, col: 0, row: 1, tall: 0.9 },
      { name: "Jardim Vienense (Agudos)", heat: 66, price: 84000, col: 1, row: 2, tall: 0.6 },
      { name: "Parque Pampulha (Agudos)", heat: 68, price: 88000, col: 1, row: 0, tall: 0.7 },
      { name: "Centro (Piratininga)", heat: 64, price: 80000, col: 2, row: 1, tall: 0.8 },
      { name: "Jardim Piratininga", heat: 61, price: 74000, col: 3, row: 1, tall: 0.6 },
      { name: "Vale do Sol (Piratininga)", heat: 67, price: 86000, col: 2, row: 2, tall: 0.6 },
      { name: "Distrito Industrial (Agudos)", heat: 69, price: 90000, col: 0, row: 2, tall: 0.5 },
      { name: "Santa Cândida (Agudos)", heat: 62, price: 76000, col: 0, row: 0, tall: 0.6 },
    ],
  },
]

type Building = {
  id: string; district: District; x: number; y: number; w: number; d: number; h: number
  heat: number; price: number; seed: number
}

function rng(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}
function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
  return Math.abs(h)
}

function buildCity(city: City): Building[] {
  const out: Building[] = []
  for (const dist of city.districts) {
    const rand = rng(hash(city.id + dist.name))
    const ox = dist.col * 26, oy = dist.row * 26
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      if (rand() < 0.14) continue // praça / lote vazio
      const heat = Math.max(30, Math.min(99, dist.heat + (rand() - 0.5) * 22))
      const h = (0.8 + rand() * 2.6) * (dist.tall || 1) * (0.55 + heat / 130)
      out.push({
        id: `${city.id}:${dist.name}:${i}-${j}`, district: dist,
        x: ox + i * 4.6 + rand() * 0.7, y: oy + j * 4.6 + rand() * 0.7,
        w: 2.6 + rand() * 1.1, d: 2.6 + rand() * 1.1, h,
        heat: Math.round(heat),
        price: Math.round(dist.price * (0.75 + rand() * 0.7) / 1000) * 1000,
        seed: rand(),
      })
    }
  }
  return out
}

const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
function heatColor(heat: number, light = 0) {
  // frio (azul) -> teal -> verde -> amarelo -> laranja (quente)
  const stops: [number, number, number][] = [[59, 90, 246], [20, 184, 166], [54, 211, 153], [250, 204, 21], [249, 115, 22]]
  const t = Math.max(0, Math.min(1, (heat - 35) / 65)) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(t)), f = t - i
  const c = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f + light))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

type Owned = { id: string; city: string; district: string; paid: number; value: number }

export default function ImovCityPage() {
  const [cityId, setCityId] = useState("bauru")
  const city = CITIES.find((c) => c.id === cityId) || CITIES[0]
  const buildings = useMemo(() => buildCity(city), [city])
  const [selected, setSelected] = useState<Building | null>(null)
  const [budget, setBudget] = useState(500000)
  const [owned, setOwned] = useState<Owned[]>([])
  const [year, setYear] = useState(2026)
  const [mission, setMission] = useState<boolean[]>([false, false, false])
  const [msg, setMsg] = useState("")
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cam = useRef({ yaw: 0.7, pitch: 0.62, zoom: 1, cx: 52, cy: 39 })
  const polys = useRef<{ b: Building; pts: [number, number][] }[]>([])
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)

  useEffect(() => { setSelected(null); setMsg("") }, [cityId])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    let raf = 0
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const W = canvas.clientWidth, H = canvas.clientHeight
      if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const grad = ctx.createLinearGradient(0, 0, 0, H)
      grad.addColorStop(0, "#071426"); grad.addColorStop(1, "#0a1f33")
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H)
      const { yaw, pitch, zoom, cx, cy } = cam.current
      const scale = (Math.min(W, H) / 95) * zoom
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw), cosP = Math.cos(pitch), sinP = Math.sin(pitch)
      const proj = (x: number, y: number, z: number): [number, number, number] => {
        const dx = x - cx, dy = y - cy
        const rx = dx * cosY - dy * sinY, ry = dx * sinY + dy * cosY
        return [W / 2 + rx * scale, H * 0.56 + (ry * sinP - z * 4.2) * scale, ry]
      }
      // chão / ruas
      const ground: [number, number][] = [[-6, -6], [110, -6], [110, 84], [-6, 84]].map(([x, y]) => {
        const p = proj(x, y, 0); return [p[0], p[1]]
      })
      ctx.beginPath(); ground.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath()
      ctx.fillStyle = "#0d2438"; ctx.fill()
      ctx.strokeStyle = "rgba(45,212,191,.25)"; ctx.stroke()
      const sorted = [...buildings].sort((a, b) => {
        const pa = proj(a.x, a.y, 0), pb = proj(b.x, b.y, 0); return pa[2] - pb[2]
      })
      polys.current = []
      const ownedIds = new Set(owned.map((o) => o.id))
      for (const b of sorted) {
        const corners: [number, number, number][] = [
          [b.x, b.y, 0], [b.x + b.w, b.y, 0], [b.x + b.w, b.y + b.d, 0], [b.x, b.y + b.d, 0],
        ]
        const top = corners.map(([x, y]) => proj(x, y, b.h))
        const base = corners.map(([x, y]) => proj(x, y, 0))
        const isSel = selected?.id === b.id, isOwned = ownedIds.has(b.id)
        // faces laterais (todas, painter resolve)
        for (let f = 0; f < 4; f++) {
          const g = (f + 1) % 4
          ctx.beginPath()
          ctx.moveTo(base[f][0], base[f][1]); ctx.lineTo(base[g][0], base[g][1])
          ctx.lineTo(top[g][0], top[g][1]); ctx.lineTo(top[f][0], top[f][1]); ctx.closePath()
          ctx.fillStyle = heatColor(b.heat, f % 2 ? -38 : -18); ctx.fill()
        }
        ctx.beginPath(); top.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath()
        ctx.fillStyle = isSel ? "#ffffff" : heatColor(b.heat, 22); ctx.fill()
        if (isOwned || isSel) { ctx.strokeStyle = isSel ? "#f97316" : "#facc15"; ctx.lineWidth = 2; ctx.stroke() }
        polys.current.push({ b, pts: [...top.map((p): [number, number] => [p[0], p[1]]), ...base.map((p): [number, number] => [p[0], p[1]])] })
      }
      // rótulos dos bairros
      ctx.font = "600 11px system-ui, sans-serif"; ctx.textAlign = "center"
      for (const dist of city.districts) {
        const p = proj(dist.col * 26 + 11, dist.row * 26 + 11, 7.5)
        ctx.fillStyle = "rgba(4,18,32,.72)"
        const label = dist.name.length > 26 ? dist.name.slice(0, 25) + "…" : dist.name
        const tw = ctx.measureText(label).width
        ctx.fillRect(p[0] - tw / 2 - 5, p[1] - 10, tw + 10, 16)
        ctx.fillStyle = "#a5f3fc"; ctx.fillText(label, p[0], p[1] + 2)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [buildings, city, selected, owned])

  const pick = (mx: number, my: number) => {
    // do mais próximo (último desenhado) para o mais distante
    for (let i = polys.current.length - 1; i >= 0; i--) {
      const { b, pts } = polys.current[i]
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
      if (mx >= Math.min(...xs) && mx <= Math.max(...xs) && my >= Math.min(...ys) && my <= Math.max(...ys)) {
        setSelected(b); return
      }
    }
  }

  const buy = () => {
    if (!selected) return
    if (owned.some((o) => o.id === selected.id)) { setMsg("Esse lote já é seu no jogo."); return }
    if (selected.price > budget) { setMsg("Orçamento fictício insuficiente para esse lote. Avance o ano ou escolha um bairro mais frio."); return }
    setBudget(budget - selected.price)
    setOwned([...owned, { id: selected.id, city: city.name, district: selected.district.name, paid: selected.price, value: selected.price }])
    setMsg(`Lote comprado em ${selected.district.name} (${city.name}) por ${fmt(selected.price)} fictícios.`)
  }

  const advanceYear = () => {
    const next = year + 1
    setOwned(owned.map((o) => {
      const rand = rng(hash(o.id + next))
      const districtHeat = CITIES.flatMap((c) => c.districts).find((d) => d.name === o.district)?.heat ?? 65
      // simulação: bairros quentes tendem a subir mais, mas pode cair
      const growth = (districtHeat - 68) / 220 + (rand() - 0.46) * 0.16
      return { ...o, value: Math.max(10000, Math.round(o.value * (1 + growth) / 100) * 100) }
    }))
    setYear(next)
    setMsg(`Ano ${next}: valores simulados recalculados. Simulação educativa — no mundo real, imóvel pode desvalorizar.`)
  }

  const patrimony = budget + owned.reduce((s, o) => s + o.value, 0)
  const oferta = selected ? Math.max(4, Math.round(38 - selected.heat / 3)) : 0
  const valorizacao = selected ? ((selected.heat - 62) / 4).toFixed(1) : "0"

  const card: React.CSSProperties = { background: "rgba(10,31,51,.92)", border: "1px solid rgba(45,212,191,.35)", borderRadius: 16, padding: 16, color: "#e6f4ff" }
  const btn: React.CSSProperties = { background: "#f97316", color: "#fff", border: 0, borderRadius: 999, padding: "10px 18px", fontWeight: 700, cursor: "pointer" }
  const ghost: React.CSSProperties = { ...btn, background: "rgba(45,212,191,.15)", color: "#a5f3fc", border: "1px solid rgba(45,212,191,.5)" }

  return (
    <main>
      <div className="dark-shell">
        <Header />
        <section style={{ maxWidth: 1180, margin: "0 auto", padding: "28px 18px 8px" }}>
          <Eyebrow dark>IMOVCITY · PROTÓTIPO JOGÁVEL</Eyebrow>
          <h1 style={{ color: "#fff", fontSize: "clamp(30px,5vw,52px)", margin: "8px 0" }}>
            Sua cidade, <span style={{ color: "#2dd4bf" }}>jogável.</span>
          </h1>
          <p style={{ color: "#bcd7ea", maxWidth: 760 }}>
            Voe pela cidade, clique num prédio e leia o cruzamento da Imovken: calor, oferta e valorização.
            Compre lotes com orçamento fictício, avance os anos e aprenda a tokenizar — sem sair do jogo.
          </p>
          <p style={{ color: "#facc15", fontWeight: 600 }}>
            ⚠️ Dados de exemplo / simulação educativa. Valores fictícios, sem promessa de retorno ou liquidez.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "14px 0" }} role="tablist" aria-label="Escolher cidade">
            {CITIES.map((c) => (
              <button key={c.id} onClick={() => setCityId(c.id)} style={c.id === cityId ? btn : ghost}>
                {c.name}/{c.uf}
              </button>
            ))}
          </div>
          <p style={{ color: "#8fb8d4", margin: "0 0 10px" }}>{city.tagline} Seu bairro tá no jogo? Se não tiver, peça a expansão no Instagram @imov.ken.</p>
        </section>

        <section style={{ maxWidth: 1180, margin: "0 auto", padding: "0 18px", display: "grid", gridTemplateColumns: "minmax(0,1fr) 340px", gap: 16 }} className="imovcity-grid">
          <div style={{ position: "relative", borderRadius: 18, overflow: "hidden", border: "1px solid rgba(45,212,191,.4)" }}>
            <canvas
              ref={canvasRef}
              style={{ width: "100%", height: 560, display: "block", touchAction: "none", cursor: "grab" }}
              onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; (e.target as HTMLElement).setPointerCapture(e.pointerId) }}
              onPointerMove={(e) => {
                if (!drag.current) return
                const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y
                if (Math.abs(dx) + Math.abs(dy) > 4) drag.current.moved = true
                cam.current.yaw += dx * 0.008
                cam.current.pitch = Math.max(0.25, Math.min(1.15, cam.current.pitch + dy * 0.005))
                drag.current.x = e.clientX; drag.current.y = e.clientY
              }}
              onPointerUp={(e) => {
                if (drag.current && !drag.current.moved) {
                  const r = (e.target as HTMLElement).getBoundingClientRect()
                  pick(e.clientX - r.left, e.clientY - r.top)
                }
                drag.current = null
              }}
              onWheel={(e) => { cam.current.zoom = Math.max(0.55, Math.min(2.6, cam.current.zoom * (e.deltaY < 0 ? 1.1 : 0.9))) }}
            />
            <div style={{ position: "absolute", right: 12, bottom: 12, display: "flex", gap: 6 }}>
              <button style={ghost} aria-label="Aproximar" onClick={() => (cam.current.zoom = Math.min(2.6, cam.current.zoom * 1.25))}>＋</button>
              <button style={ghost} aria-label="Afastar" onClick={() => (cam.current.zoom = Math.max(0.55, cam.current.zoom * 0.8))}>－</button>
              <button style={ghost} aria-label="Girar" onClick={() => (cam.current.yaw += 0.5)}>⟳ Girar</button>
            </div>
            <div style={{ position: "absolute", left: 12, top: 12, ...card, padding: "8px 12px", fontSize: 13 }}>
              🏙️ {city.name}/{city.uf} · arraste para voar · clique num prédio
              <div style={{ marginTop: 6, height: 8, borderRadius: 99, background: "linear-gradient(90deg,#3b5af6,#14b8a6,#36d399,#facc15,#f97316)" }} />
              <div style={{ display: "flex", justifyContent: "space-between", color: "#8fb8d4" }}><span>frio</span><span>calor simulado</span><span>quente</span></div>
            </div>
          </div>

          <aside style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={card}>
              <h3 style={{ margin: "0 0 8px" }}>🎮 Modo investidor</h3>
              <p style={{ margin: "4px 0" }}>Ano: <b>{year}</b> · Caixa fictício: <b>{fmt(budget)}</b></p>
              <p style={{ margin: "4px 0" }}>Lotes: <b>{owned.length}</b> · Patrimônio simulado: <b style={{ color: "#2dd4bf" }}>{fmt(patrimony)}</b></p>
              <button style={{ ...btn, marginTop: 8 }} onClick={advanceYear}>⏩ Avançar 1 ano</button>
              {owned.length > 0 && (
                <ul style={{ margin: "10px 0 0", paddingLeft: 18, color: "#bcd7ea", fontSize: 14 }}>
                  {owned.map((o) => (
                    <li key={o.id}>{o.district} ({o.city}): {fmt(o.paid)} → <b style={{ color: o.value >= o.paid ? "#36d399" : "#f87171" }}>{fmt(o.value)}</b></li>
                  ))}
                </ul>
              )}
              {msg && <p style={{ color: "#facc15", fontSize: 14 }}>{msg}</p>}
            </div>

            <div style={card}>
              <h3 style={{ margin: "0 0 8px" }}>📍 Ficha do lote</h3>
              {selected ? (
                <>
                  <p style={{ margin: "4px 0", fontSize: 18 }}><b>{selected.district.name}</b> · {city.name}/{city.uf}</p>
                  <p style={{ margin: "4px 0" }}>🔥 Calor simulado: <b>{selected.heat}/100</b></p>
                  <p style={{ margin: "4px 0" }}>🏷️ Oferta simulada no entorno: <b>{oferta} imóveis</b></p>
                  <p style={{ margin: "4px 0" }}>📈 Valorização simulada/ano: <b>{valorizacao}%</b> <span style={{ color: "#8fb8d4" }}>(exemplo, pode ser negativa no real)</span></p>
                  <p style={{ margin: "4px 0" }}>💰 Preço fictício do lote: <b>{fmt(selected.price)}</b></p>
                  <button style={{ ...btn, marginTop: 8 }} onClick={buy}>Comprar lote (fictício)</button>
                </>
              ) : (
                <p style={{ color: "#bcd7ea" }}>Clique num prédio da cidade para abrir a ficha com o cruzamento Imovken.</p>
              )}
            </div>

            <div style={card}>
              <h3 style={{ margin: "0 0 8px" }}>🪙 Missão: tokenizar um imóvel</h3>
              {[
                "1. Documentos e matrícula: confira dono, ônus e regularidade do imóvel.",
                "2. Estrutura jurídica: defina como o token representa o ativo, com assessoria legal.",
                "3. Emissão e carteira: crie o token, guarde com segurança e entenda os riscos.",
              ].map((step, i) => (
                <label key={step} style={{ display: "block", margin: "8px 0", color: mission[i] ? "#36d399" : "#bcd7ea", cursor: "pointer" }}>
                  <input type="checkbox" checked={mission[i]} onChange={() => setMission(mission.map((m, j) => (j === i ? !m : m)))} /> {step}
                </label>
              ))}
              {mission.every(Boolean) && <p style={{ color: "#36d399" }}>✅ Missão completa! Na vida real, tokenização exige análise jurídica e não garante liquidez.</p>}
              <button style={{ ...ghost, marginTop: 6 }} onClick={() => navigate("/tokenizacao")}>Aprender na Imovken →</button>
            </div>

            <div style={{ ...card, borderColor: "rgba(249,115,22,.6)" }}>
              <h3 style={{ margin: "0 0 8px" }}>🚀 Jogou? Agora leia o território de verdade</h3>
              <p style={{ color: "#bcd7ea" }}>Conta FREE para explorar, PRO por <b>R$ 9,99/mês</b> para cruzar camadas e comparar oportunidades.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Button onClick={() => navigate("/cadastro")} icon="arrow">Criar conta grátis</Button>
                <button style={ghost} onClick={() => navigate("/assinatura")}>Ver FREE x PRO</button>
              </div>
            </div>
          </aside>
        </section>

        <section style={{ maxWidth: 1180, margin: "0 auto", padding: "22px 18px 40px", color: "#8fb8d4" }}>
          <p>
            Protótipo: cidade procedural inspirada nos bairros reais, não é réplica fiel das ruas. Calor, oferta,
            preços e valorização são <b>dados de exemplo simulados</b> para ensinar a leitura de território — não são
            recomendação de investimento e não prometem retorno ou liquidez. Próximas expansões: mais cidades da região
            e bairros pedidos pela comunidade.
          </p>
          <button style={ghost} onClick={() => navigate("/territorio")}>Abrir o mapa /territorio →</button>
        </section>
      </div>
      <Footer />
      <style>{`@media (max-width: 900px){ .imovcity-grid{ grid-template-columns: 1fr !important; } }`}</style>
    </main>
  )
}
