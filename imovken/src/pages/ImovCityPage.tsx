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

const DEFAULT_CAM = { yaw: 0.7, pitch: 0.62, zoom: 1, cx: 52, cy: 39 }
const INITIAL_BUDGET = 500000
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

export default function ImovCityPage() {
  const [cityId, setCityId] = useState("bauru")
  const city = CITIES.find((c) => c.id === cityId) || CITIES[0]
  const buildings = useMemo(() => buildCity(city), [city])
  const [selected, setSelected] = useState<Building | null>(null)
  const [budget, setBudget] = useState(INITIAL_BUDGET)
  const [owned, setOwned] = useState<Owned[]>([])
  const [year, setYear] = useState(2026)
  const [mission, setMission] = useState<boolean[]>([false, false, false])
  const [msg, setMsg] = useState("")
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cam = useRef({ ...DEFAULT_CAM })
  const polys = useRef<{ b: Building; minX: number; maxX: number; minY: number; maxY: number }[]>([])
  const drag = useRef<{ x: number; y: number; startX: number; startY: number; moved: boolean; t: number } | null>(null)
  const velocity = useRef({ yaw: 0, pitch: 0 }) // rad/ms, p/ inércia leve ao soltar
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ dist: number; active: boolean }>({ dist: 0, active: false })
  const drawRef = useRef<() => void>(() => {})
  const labelWidths = useRef(new Map<string, number>())
  const ownedIds = useMemo(() => new Set(owned.map((o) => o.id)), [owned])
  // cores pré-calculadas: heatColor não roda de novo a cada frame
  const buildingColors = useMemo(
    () => new Map(buildings.map((b) => [b.id, [heatColor(b.heat, -18), heatColor(b.heat, -38), heatColor(b.heat, 22)] as const])),
    [buildings],
  )
  const invalidate = () => drawRef.current()

  useEffect(() => { setSelected(null); setMsg("") }, [cityId])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    let raf = 0
    let dirty = true
    let visible = true
    let last = 0
    let gradient: CanvasGradient | null = null
    let gradientH = 0

    const draw = () => {
      const W = canvas.clientWidth, H = canvas.clientHeight
      if (!W || !H) return
      // DPR limitado: nítido sem custo de telas 3x
      const dpr = Math.min(1.75, window.devicePixelRatio || 1)
      const pxW = Math.round(W * dpr), pxH = Math.round(H * dpr)
      if (canvas.width !== pxW || canvas.height !== pxH) { canvas.width = pxW; canvas.height = pxH }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (!gradient || gradientH !== H) {
        gradient = ctx.createLinearGradient(0, 0, 0, H)
        gradient.addColorStop(0, "#071426"); gradient.addColorStop(1, "#0a1f33")
        gradientH = H
      }
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, W, H)
      const { yaw, pitch, zoom, cx, cy } = cam.current
      const scale = (Math.min(W, H) / 95) * zoom
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw), sinP = Math.sin(pitch)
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
      for (const b of sorted) {
        const corners: [number, number, number][] = [
          [b.x, b.y, 0], [b.x + b.w, b.y, 0], [b.x + b.w, b.y + b.d, 0], [b.x, b.y + b.d, 0],
        ]
        const top = corners.map(([x, y]) => proj(x, y, b.h))
        const base = corners.map(([x, y]) => proj(x, y, 0))
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
        for (const p of [...top, ...base]) {
          if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]
          if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]
        }
        if (maxX < 0 || minX > W || maxY < 0 || minY > H) continue // fora da tela: não desenha nem clica
        const isSel = selected?.id === b.id, isOwned = ownedIds.has(b.id)
        const colors = buildingColors.get(b.id)
        // faces laterais (todas, painter resolve)
        for (let f = 0; f < 4; f++) {
          const g = (f + 1) % 4
          ctx.beginPath()
          ctx.moveTo(base[f][0], base[f][1]); ctx.lineTo(base[g][0], base[g][1])
          ctx.lineTo(top[g][0], top[g][1]); ctx.lineTo(top[f][0], top[f][1]); ctx.closePath()
          ctx.fillStyle = colors ? colors[f % 2] : heatColor(b.heat, f % 2 ? -38 : -18); ctx.fill()
        }
        ctx.beginPath(); top.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath()
        ctx.fillStyle = isSel ? "#ffffff" : colors ? colors[2] : heatColor(b.heat, 22); ctx.fill()
        if (isOwned || isSel) { ctx.strokeStyle = isSel ? "#f97316" : "#facc15"; ctx.lineWidth = 2; ctx.stroke() }
        polys.current.push({ b, minX, maxX, minY, maxY })
      }
      // rótulos dos bairros (largura medida uma vez por nome)
      ctx.font = "600 11px system-ui, sans-serif"; ctx.textAlign = "center"
      for (const dist of city.districts) {
        const p = proj(dist.col * 26 + 11, dist.row * 26 + 11, 7.5)
        if (p[0] < -80 || p[0] > W + 80 || p[1] < 0 || p[1] > H) continue
        const label = dist.name.length > 26 ? dist.name.slice(0, 25) + "…" : dist.name
        let tw = labelWidths.current.get(label)
        if (tw === undefined) { tw = ctx.measureText(label).width; labelWidths.current.set(label, tw) }
        ctx.fillStyle = "rgba(4,18,32,.72)"
        ctx.fillRect(p[0] - tw / 2 - 5, p[1] - 10, tw + 10, 16)
        ctx.fillStyle = "#a5f3fc"; ctx.fillText(label, p[0], p[1] + 2)
      }
    }

    // Desenho sob demanda: sem RAF ocioso. O loop só roda p/ inércia
    // ou quando algo muda (arraste, zoom, seleção, resize, cidade).
    const loop = (t: number) => {
      raf = 0
      if (!visible || document.hidden) { last = 0; return }
      const dt = last ? Math.min(50, t - last) : 16.7
      last = t
      const v = velocity.current
      const gliding = !drag.current && (Math.abs(v.yaw) > 0.00002 || Math.abs(v.pitch) > 0.00002)
      if (gliding) {
        cam.current.yaw += v.yaw * dt
        const nextPitch = clamp(cam.current.pitch + v.pitch * dt, 0.25, 1.15)
        if (nextPitch === 0.25 || nextPitch === 1.15) v.pitch = 0
        cam.current.pitch = nextPitch
        const decay = Math.pow(0.94, dt / 16.7)
        v.yaw *= decay; v.pitch *= decay
        dirty = true
      }
      if (dirty) { draw(); dirty = false }
      if (gliding) raf = requestAnimationFrame(loop)
      else last = 0
    }
    const schedule = () => {
      dirty = true
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop)
    }
    drawRef.current = schedule
    schedule()

    // Pausa fora da tela / aba oculta; retoma ao voltar
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) schedule()
      else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0 }
    }, { threshold: 0.01 })
    io.observe(canvas)
    const ro = new ResizeObserver(schedule)
    ro.observe(canvas)
    const onVisibility = () => { if (!document.hidden) schedule() }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      io.disconnect(); ro.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      if (drawRef.current === schedule) drawRef.current = () => {}
    }
  }, [buildings, buildingColors, city, selected, ownedIds])

  const pick = (mx: number, my: number) => {
    // do mais próximo (último desenhado) para o mais distante
    for (let i = polys.current.length - 1; i >= 0; i--) {
      const { b, minX, maxX, minY, maxY } = polys.current[i]
      if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) {
        setSelected(b); return
      }
    }
    setSelected(null) // toque no vazio fecha a ficha
  }

  const zoomBy = (factor: number) => {
    cam.current.zoom = clamp(cam.current.zoom * factor, 0.55, 2.6)
    invalidate()
  }
  const resetCamera = () => {
    cam.current = { ...DEFAULT_CAM }
    velocity.current = { yaw: 0, pitch: 0 }
    invalidate()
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
    setMsg(owned.length
      ? `Ano ${next}: valores simulados recalculados. Simulação educativa — no mundo real, imóvel pode desvalorizar.`
      : `Ano ${next}: você ainda não tem lote no jogo. Clique num prédio e compre com o orçamento fictício para ver a simulação andar.`)
  }

  const resetGame = () => {
    setBudget(INITIAL_BUDGET); setOwned([]); setYear(2026); setSelected(null)
    setMsg("Jogo reiniciado: orçamento fictício de volta a R$ 500 mil. Nenhum dinheiro real envolvido.")
  }

  const patrimony = budget + owned.reduce((s, o) => s + o.value, 0)
  const result = patrimony - INITIAL_BUDGET
  const selectedOwned = !!selected && ownedIds.has(selected.id)
  const canAfford = !!selected && selected.price <= budget
  const missionDone = mission.filter(Boolean).length
  const nextMissionStep = mission.findIndex((m) => !m)
  const oferta = selected ? Math.max(4, Math.round(38 - selected.heat / 3)) : 0
  const valorizacao = selected ? ((selected.heat - 62) / 4).toFixed(1) : "0"

  const card: React.CSSProperties = { background: "rgba(10,31,51,.92)", border: "1px solid rgba(45,212,191,.35)", borderRadius: 16, padding: 16, color: "#e6f4ff" }
  const btn: React.CSSProperties = { background: "#f97316", color: "#fff", border: 0, borderRadius: 999, padding: "10px 18px", fontWeight: 700, cursor: "pointer" }
  const ghost: React.CSSProperties = { ...btn, background: "rgba(45,212,191,.15)", color: "#a5f3fc", border: "1px solid rgba(45,212,191,.5)" }
  const controlBtn: React.CSSProperties = { ...ghost, minWidth: 44, minHeight: 44, padding: "8px 12px", fontSize: 16, background: "rgba(7,20,38,.88)" }
  const badge: React.CSSProperties = { display: "inline-block", background: "rgba(250,204,21,.16)", color: "#facc15", border: "1px solid rgba(250,204,21,.55)", borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 700, letterSpacing: 0.4 }
  const statBox: React.CSSProperties = { background: "rgba(45,212,191,.08)", border: "1px solid rgba(45,212,191,.22)", borderRadius: 12, padding: "8px 10px" }
  const statLabel: React.CSSProperties = { display: "block", color: "#8fb8d4", fontSize: 12 }
  const barTrack: React.CSSProperties = { height: 8, borderRadius: 99, background: "rgba(143,184,212,.22)", overflow: "hidden" }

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
              <button key={c.id} onClick={() => setCityId(c.id)} aria-pressed={c.id === cityId} style={{ ...(c.id === cityId ? btn : ghost), minHeight: 44 }}>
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
              className="imovcity-canvas"
              tabIndex={0}
              role="application"
              aria-label={`Cidade 3D simulada de ${city.name}. Arraste para girar, use a roda do mouse ou pinça para zoom, clique ou toque num prédio para abrir a ficha. No teclado: setas giram, mais e menos dão zoom, zero restaura a câmera.`}
              style={{ width: "100%", height: 560, display: "block", touchAction: "none", cursor: "grab" }}
              onPointerDown={(e) => {
                pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
                ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
                ;(e.target as HTMLElement).style.cursor = "grabbing"
                velocity.current = { yaw: 0, pitch: 0 }
                if (pointers.current.size === 2) {
                  const [a, b] = [...pointers.current.values()]
                  pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), active: true }
                  if (drag.current) drag.current.moved = true
                } else {
                  drag.current = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false, t: performance.now() }
                }
              }}
              onPointerMove={(e) => {
                if (!pointers.current.has(e.pointerId)) return
                pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
                if (pointers.current.size === 2) {
                  const [a, b] = [...pointers.current.values()]
                  const dist = Math.hypot(a.x - b.x, a.y - b.y)
                  if (pinch.current.dist > 0 && dist > 0) zoomBy(dist / pinch.current.dist)
                  pinch.current.dist = dist
                  return
                }
                if (!drag.current) return
                const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y
                if (Math.hypot(e.clientX - drag.current.startX, e.clientY - drag.current.startY) > 6) drag.current.moved = true
                const now = performance.now()
                const dt = Math.max(1, now - drag.current.t)
                const dYaw = dx * 0.008, dPitch = dy * 0.005
                cam.current.yaw += dYaw
                cam.current.pitch = clamp(cam.current.pitch + dPitch, 0.25, 1.15)
                // velocidade suavizada p/ inércia leve ao soltar
                velocity.current.yaw = clamp(velocity.current.yaw * 0.6 + (dYaw / dt) * 0.4, -0.012, 0.012)
                velocity.current.pitch = clamp(velocity.current.pitch * 0.6 + (dPitch / dt) * 0.4, -0.008, 0.008)
                drag.current.x = e.clientX; drag.current.y = e.clientY; drag.current.t = now
                invalidate()
              }}
              onPointerUp={(e) => {
                pointers.current.delete(e.pointerId)
                ;(e.target as HTMLElement).style.cursor = "grab"
                if (pointers.current.size < 2) pinch.current.dist = 0
                if (pointers.current.size > 0) {
                  // sobrou um dedo da pinça: reancora o arraste p/ não dar salto
                  const [rest] = [...pointers.current.values()]
                  drag.current = { x: rest.x, y: rest.y, startX: rest.x, startY: rest.y, moved: true, t: performance.now() }
                  return
                }
                const wasPinch = pinch.current.active
                pinch.current.active = false
                if (drag.current && !drag.current.moved && !wasPinch) {
                  velocity.current = { yaw: 0, pitch: 0 }
                  const r = (e.target as HTMLElement).getBoundingClientRect()
                  pick(e.clientX - r.left, e.clientY - r.top)
                } else if (performance.now() - (drag.current?.t ?? 0) > 90) {
                  velocity.current = { yaw: 0, pitch: 0 } // segurou parado: sem deslize
                } else {
                  invalidate() // solta com inércia
                }
                drag.current = null
              }}
              onPointerCancel={(e) => {
                pointers.current.delete(e.pointerId)
                pinch.current = { dist: 0, active: false }
                velocity.current = { yaw: 0, pitch: 0 }
                drag.current = null
                ;(e.target as HTMLElement).style.cursor = "grab"
              }}
              onWheel={(e) => zoomBy(e.deltaY < 0 ? 1.1 : 0.9)}
              onKeyDown={(e) => {
                const step = 0.18
                if (e.key === "ArrowLeft") cam.current.yaw -= step
                else if (e.key === "ArrowRight") cam.current.yaw += step
                else if (e.key === "ArrowUp") cam.current.pitch = clamp(cam.current.pitch - 0.08, 0.25, 1.15)
                else if (e.key === "ArrowDown") cam.current.pitch = clamp(cam.current.pitch + 0.08, 0.25, 1.15)
                else if (e.key === "+" || e.key === "=") { zoomBy(1.2); return }
                else if (e.key === "-") { zoomBy(0.85); return }
                else if (e.key === "0") { resetCamera(); return }
                else return
                e.preventDefault()
                velocity.current = { yaw: 0, pitch: 0 }
                invalidate()
              }}
            />
            <div style={{ position: "absolute", right: 12, bottom: 12, display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
              <button style={controlBtn} aria-label="Aproximar (zoom mais)" title="Aproximar" onClick={() => zoomBy(1.25)}>＋</button>
              <button style={controlBtn} aria-label="Afastar (zoom menos)" title="Afastar" onClick={() => zoomBy(0.8)}>－</button>
              <button style={controlBtn} aria-label="Girar a câmera" title="Girar" onClick={() => { cam.current.yaw += 0.5; invalidate() }}>⟳</button>
              <button style={{ ...controlBtn, fontSize: 13, fontWeight: 700 }} aria-label="Restaurar a câmera para a vista inicial" title="Restaurar câmera" onClick={resetCamera}>⌂ Vista inicial</button>
            </div>
            <div style={{ position: "absolute", left: 12, bottom: 12, ...card, padding: "7px 11px", fontSize: 12.5, pointerEvents: "none", maxWidth: "calc(100% - 24px)" }} className="imovcity-hint">
              ✋ Arraste p/ girar · 🔍 roda ou pinça p/ zoom · 👆 toque num prédio p/ ficha
            </div>
            <div style={{ position: "absolute", left: 12, top: 12, ...card, padding: "8px 12px", fontSize: 13, pointerEvents: "none" }}>
              🏙️ {city.name}/{city.uf} · cidade simulada
              <div style={{ marginTop: 6, height: 8, borderRadius: 99, background: "linear-gradient(90deg,#3b5af6,#14b8a6,#36d399,#facc15,#f97316)" }} />
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, color: "#8fb8d4" }}><span>frio</span><span>calor simulado</span><span>quente</span></div>
            </div>
          </div>

          <aside style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0 }}>🎮 Modo investidor</h3>
                <span style={badge}>SIMULAÇÃO · R$ fictício</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
                <div style={statBox}><span style={statLabel}>Ano do jogo</span><b style={{ fontSize: 18 }}>{year}</b></div>
                <div style={statBox}><span style={statLabel}>Caixa fictício</span><b style={{ fontSize: 18 }}>{fmt(budget)}</b></div>
                <div style={statBox}><span style={statLabel}>Lotes comprados</span><b style={{ fontSize: 18 }}>{owned.length}</b></div>
                <div style={statBox}><span style={statLabel}>Patrimônio simulado</span><b style={{ fontSize: 18, color: "#2dd4bf" }}>{fmt(patrimony)}</b></div>
              </div>
              <div style={{ ...barTrack, marginTop: 10 }} role="progressbar" aria-label="Caixa fictício restante" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamp(budget / INITIAL_BUDGET, 0, 1) * 100)}>
                <div style={{ height: "100%", width: `${clamp(budget / INITIAL_BUDGET, 0, 1) * 100}%`, background: "#2dd4bf", transition: "width .3s" }} />
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "#8fb8d4" }}>
                Resultado simulado vs. os R$ 500 mil iniciais:{" "}
                <b style={{ color: result >= 0 ? "#36d399" : "#f87171" }}>{result >= 0 ? "+" : "−"}{fmt(Math.abs(result))} fictícios</b>
                {" "}(pode cair — não é promessa de retorno)
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                <button style={{ ...btn, minHeight: 44 }} onClick={advanceYear}>⏩ Avançar 1 ano</button>
                <button style={{ ...ghost, minHeight: 44 }} onClick={resetGame}>↺ Reiniciar jogo</button>
              </div>
              {owned.length > 0 ? (
                <ul style={{ margin: "10px 0 0", paddingLeft: 18, color: "#bcd7ea", fontSize: 14 }}>
                  {owned.map((o) => {
                    const delta = o.paid ? ((o.value - o.paid) / o.paid) * 100 : 0
                    return (
                      <li key={o.id} style={{ margin: "4px 0" }}>
                        {o.district} ({o.city}): {fmt(o.paid)} →{" "}
                        <b style={{ color: o.value >= o.paid ? "#36d399" : "#f87171" }}>{fmt(o.value)}</b>{" "}
                        <span style={{ color: "#8fb8d4" }}>({delta >= 0 ? "+" : ""}{delta.toFixed(1)}% simulado)</span>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p style={{ margin: "10px 0 0", fontSize: 14, color: "#8fb8d4" }}>Nenhum lote ainda: toque num prédio, abra a ficha e compre com o orçamento fictício.</p>
              )}
              {msg && (
                <p role="status" aria-live="polite" style={{ color: "#facc15", fontSize: 14, background: "rgba(250,204,21,.1)", border: "1px solid rgba(250,204,21,.35)", borderRadius: 12, padding: "8px 10px" }}>{msg}</p>
              )}
            </div>

            <div style={card} className="imovcity-ficha">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0 }}>📍 Ficha do lote</h3>
                {selected && (
                  <button
                    style={{ ...ghost, minWidth: 44, minHeight: 44, padding: "6px 12px" }}
                    aria-label="Fechar a ficha do lote"
                    onClick={() => setSelected(null)}
                  >✕ Fechar</button>
                )}
              </div>
              {selected ? (
                <>
                  <p style={{ margin: "10px 0 6px", fontSize: 19 }}><b>{selected.district.name}</b> · {city.name}/{city.uf}</p>
                  <span style={badge}>SIMULAÇÃO · valores fictícios de exemplo</span>
                  <div style={{ marginTop: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                      <span>🔥 Calor simulado</span><b>{selected.heat}/100</b>
                    </div>
                    <div style={{ ...barTrack, marginTop: 6 }} role="meter" aria-label="Calor simulado" aria-valuemin={0} aria-valuemax={100} aria-valuenow={selected.heat}>
                      <div style={{ height: "100%", width: `${selected.heat}%`, background: "linear-gradient(90deg,#3b5af6,#14b8a6,#36d399,#facc15,#f97316)" }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", color: "#8fb8d4", fontSize: 12, marginTop: 4 }}><span>frio</span><span>quente</span></div>
                  </div>
                  <dl style={{ margin: "12px 0 0", display: "grid", gap: 8, fontSize: 15 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <dt style={{ color: "#bcd7ea" }}>🏷️ Oferta simulada no entorno</dt><dd style={{ margin: 0 }}><b>{oferta} imóveis</b></dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <dt style={{ color: "#bcd7ea" }}>📈 Valorização simulada/ano</dt>
                      <dd style={{ margin: 0, textAlign: "right" }}><b>{valorizacao}%</b> <span style={{ color: "#8fb8d4", fontSize: 12 }}>(exemplo; no real pode ser negativa)</span></dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <dt style={{ color: "#bcd7ea" }}>💰 Preço fictício do lote</dt><dd style={{ margin: 0 }}><b style={{ fontSize: 17 }}>{fmt(selected.price)}</b></dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <dt style={{ color: "#bcd7ea" }}>👛 Seu caixa fictício</dt><dd style={{ margin: 0 }}><b>{fmt(budget)}</b></dd>
                    </div>
                  </dl>
                  <button
                    style={{ ...btn, marginTop: 14, minHeight: 48, width: "100%", opacity: selectedOwned || !canAfford ? 0.55 : 1, cursor: selectedOwned || !canAfford ? "not-allowed" : "pointer" }}
                    onClick={buy}
                    disabled={selectedOwned || !canAfford}
                  >
                    {selectedOwned ? "✓ Esse lote já é seu no jogo" : canAfford ? `Comprar lote por ${fmt(selected.price)} fictícios` : "Sem caixa fictício suficiente"}
                  </button>
                  {!selectedOwned && !canAfford && (
                    <p style={{ color: "#facc15", fontSize: 13, margin: "8px 0 0" }}>
                      Faltam {fmt(selected.price - budget)} fictícios. Escolha um bairro mais frio ou reinicie o jogo.
                    </p>
                  )}
                </>
              ) : (
                <p style={{ color: "#bcd7ea" }}>Toque ou clique num prédio da cidade para abrir a ficha com o cruzamento Imovken (calor, oferta e valorização — tudo simulado).</p>
              )}
            </div>

            <div style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0 }}>🪙 Missão: tokenizar um imóvel</h3>
                <span style={badge}>{missionDone} de 3 passos</span>
              </div>
              <div style={{ ...barTrack, marginTop: 10 }} role="progressbar" aria-label="Progresso da missão de tokenização" aria-valuemin={0} aria-valuemax={3} aria-valuenow={missionDone}>
                <div style={{ height: "100%", width: `${(missionDone / 3) * 100}%`, background: "#36d399", transition: "width .3s" }} />
              </div>
              {[
                "1. Documentos e matrícula: confira dono, ônus e regularidade do imóvel.",
                "2. Estrutura jurídica: defina como o token representa o ativo, com assessoria legal.",
                "3. Emissão e carteira: crie o token, guarde com segurança e entenda os riscos.",
              ].map((step, i) => (
                <label
                  key={step}
                  style={{
                    display: "flex", gap: 10, alignItems: "flex-start", minHeight: 44,
                    margin: "8px 0", padding: "9px 10px", borderRadius: 12, cursor: "pointer",
                    color: mission[i] ? "#36d399" : "#bcd7ea",
                    background: i === nextMissionStep ? "rgba(45,212,191,.1)" : "transparent",
                    border: i === nextMissionStep ? "1px solid rgba(45,212,191,.5)" : "1px solid transparent",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={mission[i]}
                    onChange={() => setMission(mission.map((m, j) => (j === i ? !m : m)))}
                    style={{ width: 20, height: 20, marginTop: 1, flexShrink: 0, accentColor: "#2dd4bf" }}
                  />
                  <span>
                    {i === nextMissionStep && <b style={{ color: "#2dd4bf" }}>Próximo passo: </b>}
                    <span style={{ textDecoration: mission[i] ? "line-through" : "none" }}>{step}</span>
                    {mission[i] && " ✓"}
                  </span>
                </label>
              ))}
              {mission.every(Boolean)
                ? <p style={{ color: "#36d399" }}>✅ Missão completa! Na vida real, tokenização exige análise jurídica e não garante liquidez nem retorno.</p>
                : <p style={{ color: "#8fb8d4", fontSize: 13, margin: "4px 0 8px" }}>Marque cada passo conforme aprende. É uma trilha educativa, sem emissão real de token.</p>}
              <button style={{ ...ghost, marginTop: 6, minHeight: 44 }} onClick={() => navigate("/tokenizacao")}>Aprender na Imovken →</button>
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
      <style>{`
        .imovcity-canvas:focus-visible{ outline: 3px solid #2dd4bf; outline-offset: -3px; }
        @media (max-width: 900px){
          .imovcity-grid{ grid-template-columns: 1fr !important; }
          .imovcity-ficha{ order: -1; }
          .imovcity-canvas{ height: 460px !important; }
          .imovcity-hint{ bottom: 68px !important; right: 12px; }
        }
        @media (max-width: 640px){
          .imovcity-canvas{ height: 420px !important; }
        }
      `}</style>
    </main>
  )
}
