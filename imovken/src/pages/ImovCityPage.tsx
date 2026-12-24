import { useEffect, useMemo, useRef, useState } from "react"
import { Button, Eyebrow, Footer, Header, navigate } from "../ui"

/* ImovCity v2 — protótipo jogável da Imovken.
   Cidade 3D procedural em canvas com visual estilo satélite/entardecer,
   tempo passando mês a mês, aluguéis fictícios, vacância, eventos,
   compra/venda/reforma, fotos do usuário (só no aparelho) e lotes
   adicionados pelo usuário (localStorage). TODOS os valores são dados
   de exemplo / simulação educativa: não são preços reais nem promessa
   de retorno ou liquidez. Nenhum dado sai do navegador. */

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
  heat: number; price: number; rent: number; seed: number; userData?: boolean
}
type UserLot = { id: string; name: string; cityId: string; price: number; rent: number; heat: number }
type Owned = {
  id: string; city: string; district: string; paid: number; value: number
  rent: number; heat: number; level: number; vacantMonths: number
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
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
/* aluguel fictício mensal estimado a partir de preço + calor (simulação) */
const rentFor = (price: number, heat: number) => Math.round(price * (0.0042 + (heat / 100) * 0.0038) / 10) * 10

function buildCity(city: City, userLots: UserLot[]): Building[] {
  const out: Building[] = []
  for (const dist of city.districts) {
    const rand = rng(hash(city.id + dist.name))
    const ox = dist.col * 26, oy = dist.row * 26
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      if (rand() < 0.14) continue // praça / lote vazio
      const heat = Math.max(30, Math.min(99, dist.heat + (rand() - 0.5) * 22))
      const h = (0.8 + rand() * 2.6) * (dist.tall || 1) * (0.55 + heat / 130)
      const price = Math.round(dist.price * (0.75 + rand() * 0.7) / 1000) * 1000
      out.push({
        id: `${city.id}:${dist.name}:${i}-${j}`, district: dist,
        x: ox + i * 4.6 + rand() * 0.7, y: oy + j * 4.6 + rand() * 0.7,
        w: 2.6 + rand() * 1.1, d: 2.6 + rand() * 1.1, h,
        heat: Math.round(heat), price, rent: rentFor(price, heat), seed: rand(),
      })
    }
  }
  // lotes do usuário: nova quadra a leste da cidade, rotulada
  userLots.filter((l) => l.cityId === city.id).forEach((lot, idx) => {
    const rand = rng(hash(lot.id))
    const col = 4 + Math.floor(idx / 3), row = idx % 3
    const dist: District = { name: lot.name, heat: lot.heat, price: lot.price, col, row, tall: 1 }
    out.push({
      id: lot.id, district: dist,
      x: col * 26 + 8 + rand() * 2, y: row * 26 + 8 + rand() * 2,
      w: 5.2, d: 5.2, h: 2.2 + (lot.heat / 100) * 2.4,
      heat: lot.heat, price: lot.price, rent: lot.rent, seed: rand(), userData: true,
    })
  })
  return out
}

function heatRGB(heat: number): [number, number, number] {
  const stops: [number, number, number][] = [[59, 90, 246], [20, 184, 166], [54, 211, 153], [250, 204, 21], [249, 115, 22]]
  const t = clamp((heat - 35) / 65, 0, 1) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(t)), f = t - i
  return stops[i].map((v, k) => v + (stops[i + 1][k] - v) * f) as [number, number, number]
}
const mix = (a: [number, number, number], b: [number, number, number], t: number) =>
  `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(",")})`
/* fachada estilo satélite/entardecer: concreto quente + tinta do calor */
function facadeColors(b: Building): [string, string, string] {
  const heat = heatRGB(b.heat)
  const concrete: [number, number, number][] = [[196, 178, 158], [178, 168, 156], [205, 190, 170], [168, 160, 150], [190, 172, 150]]
  const base = concrete[Math.floor(b.seed * concrete.length) % concrete.length]
  const sun: [number, number, number] = [255, 190, 130] // luz do entardecer
  const lit = mix(base, sun, 0.28)
  const litHeat: [number, number, number] = lit.match(/\d+/g)!.map(Number) as [number, number, number]
  const faceA = mix(litHeat, heat, 0.22)
  const shade: [number, number, number] = [70, 78, 98]
  const faceB = mix(mix(base, shade, 0.45).match(/\d+/g)!.map(Number) as [number, number, number], heat, 0.16)
  const roofBase: [number, number, number] = b.seed > 0.6 ? [128, 116, 104] : [104, 110, 118]
  const roof = mix(roofBase, heat, 0.3)
  return [faceA, faceB, roof]
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
const DEFAULT_CAM = { yaw: 0.7, pitch: 0.62, zoom: 1, cx: 52, cy: 39 }
const INITIAL_BUDGET = 500000
const LS_LOTS = "imovcity-user-lots-v2"
const LS_PHOTOS = "imovcity-photos-v2"
function loadJSON<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback } catch { return fallback }
}

export default function ImovCityPage() {
  const [cityId, setCityId] = useState("bauru")
  const city = CITIES.find((c) => c.id === cityId) || CITIES[0]
  const [userLots, setUserLots] = useState<UserLot[]>(() => loadJSON<UserLot[]>(LS_LOTS, []))
  const [photos, setPhotos] = useState<Record<string, string>>(() => loadJSON<Record<string, string>>(LS_PHOTOS, {}))
  const buildings = useMemo(() => buildCity(city, userLots), [city, userLots])
  const [selected, setSelected] = useState<Building | null>(null)
  const [budget, setBudget] = useState(INITIAL_BUDGET)
  const [owned, setOwned] = useState<Owned[]>([])
  const [year, setYear] = useState(2026)
  const [month, setMonth] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [totalRent, setTotalRent] = useState(0)
  const [events, setEvents] = useState<string[]>([])
  const [mission, setMission] = useState<boolean[]>([false, false, false])
  const [msg, setMsg] = useState("")
  const [form, setForm] = useState({ name: "", price: "", rent: "", heat: "70" })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cam = useRef({ ...DEFAULT_CAM })
  const polys = useRef<{ b: Building; minX: number; maxX: number; minY: number; maxY: number }[]>([])
  const drag = useRef<{ x: number; y: number; startX: number; startY: number; moved: boolean; t: number } | null>(null)
  const velocity = useRef({ yaw: 0, pitch: 0 })
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ dist: number; active: boolean }>({ dist: 0, active: false })
  const drawRef = useRef<() => void>(() => {})
  const labelWidths = useRef(new Map<string, number>())
  const ownedIds = useMemo(() => new Set(owned.map((o) => o.id)), [owned])
  const ownedById = useMemo(() => new Map(owned.map((o) => [o.id, o])), [owned])
  const buildingColors = useMemo(
    () => new Map(buildings.map((b) => [b.id, facadeColors(b)] as const)),
    [buildings],
  )
  /* textura de solo estilo satélite: manchas de vegetação/terra, árvores */
  const groundTexture = useMemo(() => {
    const rand = rng(hash(city.id + "solo"))
    const patches = Array.from({ length: 260 }, () => ({
      x: -6 + rand() * 150, y: -6 + rand() * 92, r: 2 + rand() * 7,
      tone: rand(), a: 0.1 + rand() * 0.22,
    }))
    const trees = Array.from({ length: 320 }, () => ({
      x: -4 + rand() * 146, y: -4 + rand() * 88, r: 0.35 + rand() * 0.55, tone: rand(),
    }))
    return { patches, trees }
  }, [city.id])
  const invalidate = () => drawRef.current()

  useEffect(() => { setSelected(null); setMsg("") }, [cityId])
  useEffect(() => { try { localStorage.setItem(LS_LOTS, JSON.stringify(userLots)) } catch { /* aparelho sem espaço */ } }, [userLots])
  useEffect(() => { try { localStorage.setItem(LS_PHOTOS, JSON.stringify(photos)) } catch { /* foto grande demais p/ salvar; fica na sessão */ } }, [photos])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    let raf = 0
    let visible = true

    const draw = (now: number) => {
      const W = canvas.clientWidth, H = canvas.clientHeight
      if (!W || !H) return
      const dpr = Math.min(1.75, window.devicePixelRatio || 1)
      const pxW = Math.round(W * dpr), pxH = Math.round(H * dpr)
      if (canvas.width !== pxW || canvas.height !== pxH) { canvas.width = pxW; canvas.height = pxH }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // céu de entardecer + sol baixo
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, "#1b2a52"); sky.addColorStop(0.45, "#4a3560")
      sky.addColorStop(0.72, "#a85a44"); sky.addColorStop(1, "#2a1e33")
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H)
      const sun = ctx.createRadialGradient(W * 0.82, H * 0.3, 4, W * 0.82, H * 0.3, H * 0.55)
      sun.addColorStop(0, "rgba(255,190,110,.85)"); sun.addColorStop(0.25, "rgba(249,115,22,.35)"); sun.addColorStop(1, "rgba(249,115,22,0)")
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H)
      const { yaw, pitch, zoom, cx, cy } = cam.current
      const scale = (Math.min(W, H) / 95) * zoom
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw), sinP = Math.sin(pitch)
      const proj = (x: number, y: number, z: number): [number, number, number] => {
        const dx = x - cx, dy = y - cy
        const rx = dx * cosY - dy * sinY, ry = dx * sinY + dy * cosY
        return [W / 2 + rx * scale, H * 0.58 + (ry * sinP - z * 4.2) * scale, ry]
      }
      const maxX = buildings.some((b) => b.userData) ? 146 : 110
      const groundPts: [number, number][] = [[-8, -8], [maxX, -8], [maxX, 86], [-8, 86]].map(([x, y]) => {
        const p = proj(x, y, 0); return [p[0], p[1]] as [number, number]
      })
      const poly = (pts: [number, number][], fill: string) => {
        ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath()
        ctx.fillStyle = fill; ctx.fill()
      }
      // solo: base terra/vegetação escura de satélite ao entardecer
      poly(groundPts, "#2e3d2c")
      for (const p of groundTexture.patches) {
        const c = proj(p.x, p.y, 0)
        if (c[0] < -60 || c[0] > W + 60 || c[1] < -40 || c[1] > H + 40) continue
        const tones = ["rgba(74,104,58,", "rgba(112,96,62,", "rgba(52,84,66,", "rgba(96,84,58,"]
        ctx.beginPath()
        ctx.ellipse(c[0], c[1], p.r * scale, p.r * scale * sinP * 0.62, -yaw, 0, Math.PI * 2)
        ctx.fillStyle = `${tones[Math.floor(p.tone * tones.length) % tones.length]}${p.a})`; ctx.fill()
      }
      // quadras: calçadas claras sob os prédios
      for (const dist of city.districts) {
        const ox = dist.col * 26, oy = dist.row * 26
        const pts: [number, number][] = [[ox - 1.4, oy - 1.4], [ox + 24.4, oy - 1.4], [ox + 24.4, oy + 24.4], [ox - 1.4, oy + 24.4]]
          .map(([x, y]) => { const p = proj(x, y, 0); return [p[0], p[1]] as [number, number] })
        poly(pts, "rgba(148,140,124,.5)")
      }
      // ruas de asfalto com faixa central
      const street = (x1: number, y1: number, x2: number, y2: number, width: number, dash: boolean) => {
        const a = proj(x1, y1, 0), b = proj(x2, y2, 0)
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1])
        ctx.strokeStyle = "#33363d"; ctx.lineWidth = Math.max(1.5, width * scale); ctx.stroke()
        if (dash) {
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1])
          ctx.strokeStyle = "rgba(250,204,21,.65)"; ctx.lineWidth = Math.max(1, scale * 0.16)
          ctx.setLineDash([6, 7]); ctx.stroke(); ctx.setLineDash([])
        }
      }
      for (let gx = -1.4; gx <= maxX; gx += 26) street(gx, -8, gx, 86, 2.6, true)
      for (let gy = -1.4; gy <= 86; gy += 26) street(-8, gy, maxX, gy, 2.6, true)
      for (let gx = 3.2; gx < maxX; gx += 4.6) street(gx, -2, gx, 80, 0.7, false)
      for (let gy = 3.2; gy < 84; gy += 4.6) street(-2, gy, maxX - 4, gy, 0.7, false)
      // árvores
      for (const t of groundTexture.trees) {
        const c = proj(t.x, t.y, 0)
        if (c[0] < -10 || c[0] > W + 10 || c[1] < -10 || c[1] > H + 10) continue
        const r = Math.max(1.4, t.r * scale)
        ctx.beginPath(); ctx.ellipse(c[0] + r * 0.7, c[1] + r * 0.35, r, r * 0.45, 0, 0, Math.PI * 2)
        ctx.fillStyle = "rgba(20,26,20,.45)"; ctx.fill()
        ctx.beginPath(); ctx.arc(c[0], c[1] - r * 0.55, r, 0, Math.PI * 2)
        ctx.fillStyle = t.tone > 0.5 ? "#3f6b3a" : "#54804a"; ctx.fill()
        ctx.beginPath(); ctx.arc(c[0] - r * 0.3, c[1] - r * 0.85, r * 0.55, 0, Math.PI * 2)
        ctx.fillStyle = "rgba(140,180,90,.55)"; ctx.fill()
      }
      // carrinhos nas avenidas (vida na cidade)
      const carColors = ["#e8e8ec", "#c23b2e", "#2e6bc2", "#f2c14e", "#9aa3ad"]
      for (let i = 0; i < 14; i++) {
        const lane = (i % 4) * 26 - 1.4 + (i % 2 ? 0.7 : -0.7)
        const speed = 0.004 + (i % 5) * 0.0012
        const pos = ((now * speed + i * 37) % 110) - 8
        const horiz = i % 2 === 0
        const p = horiz ? proj(pos, lane, 0) : proj(lane, pos * 0.82, 0)
        if (p[0] < -20 || p[0] > W + 20 || p[1] < 0 || p[1] > H) continue
        const s = Math.max(2, scale * 0.85)
        ctx.fillStyle = carColors[i % carColors.length]
        ctx.fillRect(p[0] - s, p[1] - s * 0.32, s * 2, s * 0.64)
        ctx.fillStyle = "rgba(255,230,160,.95)"
        ctx.fillRect(p[0] + s * 0.75, p[1] - s * 0.18, s * 0.3, s * 0.36)
      }
      const sorted = [...buildings].sort((a, b) => proj(a.x, a.y, 0)[2] - proj(b.x, b.y, 0)[2])
      polys.current = []
      for (const b of sorted) {
        const own = ownedById.get(b.id)
        const lvl = own?.level ?? 0
        const bh = b.h * (1 + lvl * 0.07)
        const corners: [number, number][] = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.d], [b.x, b.y + b.d]]
        const top = corners.map(([x, y]) => proj(x, y, bh))
        const base = corners.map(([x, y]) => proj(x, y, 0))
        let minX = Infinity, maxXp = -Infinity, minY = Infinity, maxY = -Infinity
        for (const p of [...top, ...base]) {
          minX = Math.min(minX, p[0]); maxXp = Math.max(maxXp, p[0])
          minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1])
        }
        if (maxXp < 0 || minX > W || maxY < 0 || minY > H) continue
        // sombra longa do entardecer
        const sh = corners.map(([x, y]) => proj(x + bh * 0.55, y + bh * 0.3, 0))
        poly(sh.map((p) => [p[0], p[1]] as [number, number]), "rgba(24,20,34,.42)")
        const isSel = selected?.id === b.id
        const colors = buildingColors.get(b.id)
        for (let f = 0; f < 4; f++) {
          const g = (f + 1) % 4
          ctx.beginPath()
          ctx.moveTo(base[f][0], base[f][1]); ctx.lineTo(base[g][0], base[g][1])
          ctx.lineTo(top[g][0], top[g][1]); ctx.lineTo(top[f][0], top[f][1]); ctx.closePath()
          ctx.fillStyle = colors ? colors[f % 2] : "#8a7f72"; ctx.fill()
          // janelas: acesas quentes / escuras, determinísticas por prédio
          const floors = clamp(Math.round(bh * 1.6), 2, 9)
          const cols = 3
          const faceW = Math.hypot(base[g][0] - base[f][0], base[g][1] - base[f][1])
          if (faceW > 14 && scale > 2.2) {
            for (let fl = 0; fl < floors; fl++) for (let colI = 0; colI < cols; colI++) {
              const u = (colI + 0.5) / cols, v = (fl + 0.55) / (floors + 0.4)
              const bx = base[f][0] + (base[g][0] - base[f][0]) * u
              const by = base[f][1] + (base[g][1] - base[f][1]) * u
              const tx = top[f][0] + (top[g][0] - top[f][0]) * u
              const ty = top[f][1] + (top[g][1] - top[f][1]) * u
              const wx = bx + (tx - bx) * v, wy = by + (ty - by) * v
              const litWin = rng(hash(b.id) + fl * 31 + colI * 7 + f * 101)() > 0.45
              const ws = Math.max(1.3, scale * 0.34)
              ctx.fillStyle = litWin ? "rgba(255,205,120,.95)" : "rgba(28,38,56,.85)"
              ctx.fillRect(wx - ws / 2, wy - ws / 2, ws, ws * 1.25)
            }
          }
        }
        // telhado com caixa d'água / ar-condicionado
        poly(top.map((p) => [p[0], p[1]] as [number, number]), isSel ? "#ffffff" : colors ? colors[2] : "#6b7280")
        const cxp = top.reduce((s, p) => s + p[0], 0) / 4, cyp = top.reduce((s, p) => s + p[1], 0) / 4
        const rs = Math.max(2, scale * 0.8)
        ctx.fillStyle = "rgba(60,64,72,.9)"; ctx.fillRect(cxp - rs / 2, cyp - rs / 2, rs, rs * 0.7)
        if (own || isSel || b.userData) {
          ctx.beginPath(); top.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath()
          ctx.strokeStyle = isSel ? "#f97316" : b.userData ? "#2dd4bf" : "#facc15"; ctx.lineWidth = 2; ctx.stroke()
        }
        if (own) {
          ctx.font = "700 13px system-ui, sans-serif"; ctx.textAlign = "center"
          ctx.fillText(own.vacantMonths > 0 ? "🏚️" : lvl > 0 ? "⭐" : "🏠", cxp, cyp - rs - 4)
        } else if (b.userData) {
          ctx.font = "700 12px system-ui, sans-serif"; ctx.textAlign = "center"
          ctx.fillText("📌", cxp, cyp - rs - 4)
        }
        polys.current.push({ b, minX, maxX: maxXp, minY, maxY })
      }
      // rótulos dos bairros + lotes do usuário
      ctx.font = "600 11px system-ui, sans-serif"; ctx.textAlign = "center"
      const labels = [
        ...city.districts.map((d) => ({ name: d.name, x: d.col * 26 + 11, y: d.row * 26 + 11 })),
        ...buildings.filter((b) => b.userData).map((b) => ({ name: `📌 ${b.district.name}`, x: b.x + b.w / 2, y: b.y + b.d / 2 })),
      ]
      for (const dist of labels) {
        const p = proj(dist.x, dist.y, 7.5)
        if (p[0] < -80 || p[0] > W + 80 || p[1] < 0 || p[1] > H) continue
        const label = dist.name.length > 28 ? dist.name.slice(0, 27) + "…" : dist.name
        let tw = labelWidths.current.get(label)
        if (tw === undefined) { tw = ctx.measureText(label).width; labelWidths.current.set(label, tw) }
        ctx.fillStyle = "rgba(10,16,34,.72)"; ctx.fillRect(p[0] - tw / 2 - 5, p[1] - 10, tw + 10, 16)
        ctx.fillStyle = "#a5f3fc"; ctx.fillText(label, p[0], p[1] + 2)
      }
      // vinheta quente
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75)
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(16,10,26,.42)")
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H)
    }

    const loop = (t: number) => {
      raf = 0
      if (!visible || document.hidden) return
      const v = velocity.current
      if (!drag.current && (Math.abs(v.yaw) > 0.00002 || Math.abs(v.pitch) > 0.00002)) {
        cam.current.yaw += v.yaw * 16.7
        cam.current.pitch = clamp(cam.current.pitch + v.pitch * 16.7, 0.25, 1.15)
        v.yaw *= 0.94; v.pitch *= 0.94
      }
      draw(t)
      raf = requestAnimationFrame(loop) // cidade viva: carros + luz
    }
    const schedule = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop) }
    drawRef.current = schedule
    schedule()
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) schedule()
      else if (raf) { cancelAnimationFrame(raf); raf = 0 }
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
  }, [buildings, buildingColors, city, selected, ownedById, groundTexture])

  const pick = (mx: number, my: number) => {
    for (let i = polys.current.length - 1; i >= 0; i--) {
      const { b, minX, maxX, minY, maxY } = polys.current[i]
      if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) { setSelected(b); return }
    }
    setSelected(null)
  }
  const zoomBy = (factor: number) => { cam.current.zoom = clamp(cam.current.zoom * factor, 0.5, 2.8); invalidate() }
  const resetCamera = () => { cam.current = { ...DEFAULT_CAM }; velocity.current = { yaw: 0, pitch: 0 }; invalidate() }
  const pushEvents = (list: string[]) => { if (list.length) setEvents((prev) => [...list, ...prev].slice(0, 7)) }

  const buy = () => {
    if (!selected) return
    if (ownedIds.has(selected.id)) { setMsg("Esse lote já é seu no jogo."); return }
    if (selected.price > budget) { setMsg("Caixa fictício insuficiente. Avance meses recebendo aluguéis ou escolha um bairro mais frio."); return }
    setBudget(budget - selected.price)
    setOwned([...owned, {
      id: selected.id, city: city.name, district: selected.district.name,
      paid: selected.price, value: selected.price, rent: selected.rent,
      heat: selected.heat, level: 0, vacantMonths: 0,
    }])
    setMsg(`🏠 Lote comprado em ${selected.district.name} (${city.name}) por ${fmt(selected.price)} fictícios. Aluguel simulado de ${fmt(selected.rent)}/mês a partir do próximo mês.`)
    pushEvents([`🏠 Comprou lote em ${selected.district.name} por ${fmt(selected.price)} fictícios.`])
  }
  const sell = () => {
    if (!selected) return
    const own = ownedById.get(selected.id)
    if (!own) return
    setBudget(budget + own.value)
    setOwned(owned.filter((o) => o.id !== own.id))
    setMsg(`💸 Lote em ${own.district} vendido por ${fmt(own.value)} fictícios (simulação).`)
    pushEvents([`💸 Vendeu lote em ${own.district} por ${fmt(own.value)} fictícios.`])
  }
  const improveCost = (o: Owned) => Math.round(o.value * 0.08 / 100) * 100
  const improve = () => {
    if (!selected) return
    const own = ownedById.get(selected.id)
    if (!own) return
    if (own.level >= 5) { setMsg("Reforma máxima (nível 5) já atingida nesse lote."); return }
    const cost = improveCost(own)
    if (cost > budget) { setMsg(`Reforma custa ${fmt(cost)} fictícios e seu caixa não cobre agora.`); return }
    setBudget(budget - cost)
    setOwned(owned.map((o) => o.id === own.id
      ? { ...o, level: o.level + 1, rent: Math.round(o.rent * 1.18 / 10) * 10, value: Math.round(o.value * 1.06 / 100) * 100, vacantMonths: 0 }
      : o))
    setMsg(`🔨 Reforma nível ${own.level + 1} em ${own.district}: aluguel simulado sobe p/ ${fmt(Math.round(own.rent * 1.18 / 10) * 10)}/mês.`)
    pushEvents([`🔨 Reformou ${own.district} (nível ${own.level + 1}) por ${fmt(cost)} fictícios.`])
  }

  const advanceMonths = (n: number) => {
    let cash = budget, rentTotal = 0
    let list = owned.map((o) => ({ ...o }))
    let y = year, m = month
    const log: string[] = []
    for (let step = 0; step < n; step++) {
      m++; if (m > 11) { m = 0; y++ }
      let income = 0, expenses = 0
      list = list.map((o) => {
        const rand = rng(hash(o.id + y + "-" + m))
        const growth = (o.heat - 66) / 2600 + (rand() - 0.47) * 0.014
        const value = Math.max(10000, Math.round(o.value * (1 + growth) / 100) * 100)
        if (o.vacantMonths > 0) {
          const left = o.vacantMonths - 1
          if (left === 0) log.push(`🔑 ${MONTHS[m]}/${y}: ${o.district} alugou de novo (simulação).`)
          return { ...o, value, vacantMonths: left }
        }
        income += o.rent
        let vacantMonths = 0
        const roll = rand()
        if (roll < 0.055) { vacantMonths = 1 + Math.floor(rand() * 2); log.push(`🏚️ ${MONTHS[m]}/${y}: inquilino saiu de ${o.district} — vacância simulada de ${vacantMonths} mês(es), sem aluguel.`)}
        else if (roll < 0.1) { const cost = Math.round(o.rent * (0.5 + rand()) / 10) * 10; expenses += cost; log.push(`🛠️ ${MONTHS[m]}/${y}: manutenção em ${o.district} custou ${fmt(cost)} fictícios.`)}
        else if (roll > 0.96) { const bonus = Math.round(o.rent * 0.3 / 10) * 10; income += bonus; log.push(`🎉 ${MONTHS[m]}/${y}: bairro ${o.district} esquentou — bônus simulado de ${fmt(bonus)}.`)}
        return { ...o, value, vacantMonths }
      })
      cash += income - expenses
      rentTotal += income
      if (n === 1) log.push(income > 0
        ? `💰 ${MONTHS[m]}/${y}: aluguéis fictícios de ${fmt(income)} entraram no caixa${expenses ? ` (−${fmt(expenses)} de custos)` : ""}.`
        : `📅 ${MONTHS[m]}/${y}: nenhum aluguel entrou (sem lote ocupado).`)
    }
    if (n > 1) log.push(`⏩ ${n} meses passaram: ${fmt(rentTotal)} fictícios de aluguéis no período (simulação).`)
    setBudget(cash); setOwned(list); setYear(y); setMonth(m)
    setTotalRent((t) => t + rentTotal)
    pushEvents(log.reverse())
    setMsg(list.length
      ? `${MONTHS[m]}/${y}: caixa fictício em ${fmt(cash)}. Aluguéis e eventos são simulação educativa — no real, vacância e custos variam.`
      : `${MONTHS[m]}/${y}: compre um lote p/ começar a receber aluguel fictício todo mês.`)
  }
  const advanceRef = useRef(advanceMonths)
  advanceRef.current = advanceMonths
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => advanceRef.current(1), 1400)
    return () => clearInterval(id)
  }, [playing])

  const resetGame = () => {
    setBudget(INITIAL_BUDGET); setOwned([]); setYear(2026); setMonth(0)
    setTotalRent(0); setEvents([]); setSelected(null); setPlaying(false)
    setMsg("Jogo reiniciado: caixa fictício de volta a R$ 500 mil. Fotos e lotes que você adicionou continuam salvos no aparelho.")
  }

  /* foto do lote: lê, reduz e guarda só no navegador (sem servidor) */
  const onPhoto = (file: File | undefined) => {
    if (!file || !selected) return
    if (!file.type.startsWith("image/")) { setMsg("Escolha um arquivo de imagem p/ a foto do lote."); return }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxSide = 900
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height))
        const c = document.createElement("canvas")
        c.width = Math.round(img.width * ratio); c.height = Math.round(img.height * ratio)
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height)
        setPhotos((prev) => ({ ...prev, [selected.id]: c.toDataURL("image/jpeg", 0.82) }))
        setMsg("📸 Foto salva na ficha do lote — fica só neste aparelho, nada foi enviado p/ servidor.")
        pushEvents([`📸 Foto adicionada ao lote em ${selected.district.name} (só no aparelho).`])
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }
  const removePhoto = () => {
    if (!selected) return
    setPhotos((prev) => { const next = { ...prev }; delete next[selected.id]; return next })
    setMsg("Foto removida do aparelho.")
  }

  const addUserLot = () => {
    const name = form.name.trim()
    const price = Number(form.price.replace(/\D/g, ""))
    const rent = Number(form.rent.replace(/\D/g, ""))
    const heat = clamp(Number(form.heat) || 70, 30, 99)
    if (name.length < 3) { setMsg("Dê um nome ao seu lote/bairro (mín. 3 letras)."); return }
    if (!price || price < 1000) { setMsg("Informe um preço fictício válido p/ o lote (ex.: 180000)."); return }
    const lot: UserLot = {
      id: `user:${Date.now().toString(36)}`, name, cityId, price,
      rent: rent > 0 ? rent : rentFor(price, heat), heat,
    }
    setUserLots([...userLots, lot])
    setForm({ name: "", price: "", rent: "", heat: "70" })
    setMsg(`📌 "${name}" entrou no jogo em ${city.name} como dado do usuário (salvo só neste aparelho). Toque no prédio com 📌 p/ comprar e jogar.`)
    pushEvents([`📌 Lote do usuário "${name}" adicionado em ${city.name}.`])
  }
  const removeUserLot = (id: string) => {
    setUserLots(userLots.filter((l) => l.id !== id))
    if (selected?.id === id) setSelected(null)
    setMsg("Lote do usuário removido do aparelho.")
  }

  const patrimony = budget + owned.reduce((s, o) => s + o.value, 0)
  const result = patrimony - INITIAL_BUDGET
  const monthlyIncome = owned.filter((o) => o.vacantMonths === 0).reduce((s, o) => s + o.rent, 0)
  const rank = patrimony >= 900000 ? "🏆 Magnata do território" : patrimony >= 700000 ? "🌆 Investidor regional"
    : patrimony >= 580000 ? "🏢 Carteira crescendo" : patrimony >= 520000 ? "🏠 Primeiros aluguéis" : "🌱 Começando no jogo"
  const selectedOwned = selected ? ownedById.get(selected.id) : undefined
  const canAfford = !!selected && selected.price <= budget
  const missionDone = mission.filter(Boolean).length
  const nextMissionStep = mission.findIndex((m) => !m)
  const oferta = selected ? Math.max(4, Math.round(38 - selected.heat / 3)) : 0
  const valorizacao = selected ? ((selected.heat - 62) / 4).toFixed(1) : "0"
  const gameMissions = [
    { label: "Comprar o 1º lote", done: owned.length > 0 || totalRent > 0 },
    { label: "Receber aluguel fictício", done: totalRent > 0 },
    { label: "Reformar um prédio (nível 1+)", done: owned.some((o) => o.level > 0) },
    { label: "Ter 3 lotes ao mesmo tempo", done: owned.length >= 3 },
    { label: "Subir foto ou adicionar seu lote", done: Object.keys(photos).length > 0 || userLots.length > 0 },
    { label: "Patrimônio simulado acima de R$ 580 mil", done: patrimony > 580000 },
  ]
  const gameDone = gameMissions.filter((m) => m.done).length

  const card: React.CSSProperties = { background: "rgba(10,31,51,.92)", border: "1px solid rgba(45,212,191,.35)", borderRadius: 16, padding: 16, color: "#e6f4ff" }
  const btn: React.CSSProperties = { background: "#f97316", color: "#fff", border: 0, borderRadius: 999, padding: "10px 18px", fontWeight: 700, cursor: "pointer" }
  const ghost: React.CSSProperties = { ...btn, background: "rgba(45,212,191,.15)", color: "#a5f3fc", border: "1px solid rgba(45,212,191,.5)" }
  const controlBtn: React.CSSProperties = { ...ghost, minWidth: 44, minHeight: 44, padding: "8px 12px", fontSize: 16, background: "rgba(7,20,38,.88)" }
  const badge: React.CSSProperties = { display: "inline-block", background: "rgba(250,204,21,.16)", color: "#facc15", border: "1px solid rgba(250,204,21,.55)", borderRadius: 999, padding: "2px 10px", fontSize: 12, fontWeight: 700, letterSpacing: 0.4 }
  const userBadge: React.CSSProperties = { ...badge, background: "rgba(45,212,191,.16)", color: "#2dd4bf", border: "1px solid rgba(45,212,191,.6)" }
  const statBox: React.CSSProperties = { background: "rgba(45,212,191,.08)", border: "1px solid rgba(45,212,191,.22)", borderRadius: 12, padding: "8px 10px" }
  const statLabel: React.CSSProperties = { display: "block", color: "#8fb8d4", fontSize: 12 }
  const barTrack: React.CSSProperties = { height: 8, borderRadius: 99, background: "rgba(143,184,212,.22)", overflow: "hidden" }
  const input: React.CSSProperties = { width: "100%", boxSizing: "border-box", background: "rgba(7,20,38,.9)", color: "#e6f4ff", border: "1px solid rgba(45,212,191,.45)", borderRadius: 10, padding: "10px 12px", minHeight: 44, fontSize: 15 }
  const fieldLabel: React.CSSProperties = { display: "block", color: "#bcd7ea", fontSize: 13, margin: "10px 0 4px" }

  return (
    <main>
      <div className="dark-shell">
        <Header />
        <section style={{ maxWidth: 1180, margin: "0 auto", padding: "28px 18px 8px" }}>
          <Eyebrow dark>IMOVCITY V2 · PROTÓTIPO JOGÁVEL</Eyebrow>
          <h1 style={{ color: "#fff", fontSize: "clamp(30px,5vw,52px)", margin: "8px 0" }}>
            Sua cidade, <span style={{ color: "#2dd4bf" }}>jogável.</span>
          </h1>
          <p style={{ color: "#bcd7ea", maxWidth: 780 }}>
            Cidade estilo satélite ao entardecer, tempo passando mês a mês: compre lotes, receba
            aluguéis fictícios, enfrente vacância, reforme prédios, suba fotos dos seus imóveis e
            adicione seu próprio bairro ao jogo.
          </p>
          <p style={{ color: "#facc15", fontWeight: 600 }}>
            ⚠️ Dados de exemplo / simulação educativa. Valores fictícios, sem promessa de retorno ou liquidez.
            Fotos e lotes que você adiciona ficam só neste aparelho.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "14px 0" }} role="tablist" aria-label="Escolher cidade">
            {CITIES.map((c) => (
              <button key={c.id} onClick={() => setCityId(c.id)} aria-pressed={c.id === cityId} style={{ ...(c.id === cityId ? btn : ghost), minHeight: 44 }}>
                {c.name}/{c.uf}
              </button>
            ))}
          </div>
          <p style={{ color: "#8fb8d4", margin: "0 0 10px" }}>{city.tagline} Seu bairro não tá no jogo? Adicione ele no formulário aqui do lado 📌</p>
        </section>

        <section style={{ maxWidth: 1180, margin: "0 auto", padding: "0 18px", display: "grid", gridTemplateColumns: "minmax(0,1fr) 340px", gap: 16 }} className="imovcity-grid">
          <div style={{ position: "relative", borderRadius: 18, overflow: "hidden", border: "1px solid rgba(45,212,191,.4)" }}>
            <canvas
              ref={canvasRef}
              className="imovcity-canvas"
              tabIndex={0}
              role="application"
              aria-label={`Cidade 3D simulada de ${city.name} ao entardecer. Arraste para girar, roda do mouse ou pinça para zoom, toque num prédio para abrir a ficha. Teclado: setas giram, mais e menos dão zoom, zero restaura a câmera.`}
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
                  velocity.current = { yaw: 0, pitch: 0 }
                } else {
                  invalidate()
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
              🌇 {city.name}/{city.uf} · satélite simulado · {MONTHS[month]}/{year}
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
              <p style={{ margin: "8px 0 0", color: "#2dd4bf", fontWeight: 700 }}>{rank}</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
                <div style={statBox}><span style={statLabel}>Tempo do jogo</span><b style={{ fontSize: 18 }}>{MONTHS[month]}/{year}</b></div>
                <div style={statBox}><span style={statLabel}>Caixa fictício</span><b style={{ fontSize: 18 }}>{fmt(budget)}</b></div>
                <div style={statBox}><span style={statLabel}>Aluguel fictício/mês</span><b style={{ fontSize: 18, color: "#36d399" }}>{fmt(monthlyIncome)}</b></div>
                <div style={statBox}><span style={statLabel}>Patrimônio simulado</span><b style={{ fontSize: 18, color: "#2dd4bf" }}>{fmt(patrimony)}</b></div>
              </div>
              <p style={{ margin: "8px 0 0", fontSize: 13, color: "#8fb8d4" }}>
                {owned.length} lote(s) · aluguéis fictícios recebidos: <b style={{ color: "#36d399" }}>{fmt(totalRent)}</b> ·
                resultado vs. R$ 500 mil:{" "}
                <b style={{ color: result >= 0 ? "#36d399" : "#f87171" }}>{result >= 0 ? "+" : "−"}{fmt(Math.abs(result))}</b>{" "}
                (pode cair — não é promessa)
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                <button style={{ ...btn, minHeight: 44 }} onClick={() => setPlaying(!playing)} aria-pressed={playing}>
                  {playing ? "⏸️ Pausar tempo" : "▶️ Tempo passando"}
                </button>
                <button style={{ ...ghost, minHeight: 44 }} onClick={() => advanceMonths(1)}>⏩ +1 mês</button>
                <button style={{ ...ghost, minHeight: 44 }} onClick={() => advanceMonths(12)}>⏭️ +1 ano</button>
                <button style={{ ...ghost, minHeight: 44 }} onClick={resetGame}>↺ Reiniciar</button>
              </div>
              {events.length > 0 && (
                <ul aria-live="polite" style={{ margin: "12px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 6, fontSize: 13.5, color: "#bcd7ea" }}>
                  {events.map((ev, i) => (
                    <li key={i} style={{ background: "rgba(45,212,191,.07)", border: "1px solid rgba(45,212,191,.18)", borderRadius: 10, padding: "7px 10px" }}>{ev}</li>
                  ))}
                </ul>
              )}
              {owned.length > 0 ? (
                <ul style={{ margin: "12px 0 0", paddingLeft: 18, color: "#bcd7ea", fontSize: 14 }}>
                  {owned.map((o) => (
                    <li key={o.id} style={{ margin: "5px 0" }}>
                      {o.vacantMonths > 0 ? "🏚️" : o.level > 0 ? "⭐" : "🏠"} {o.district} ({o.city}){o.level > 0 ? ` · reforma nv.${o.level}` : ""}:{" "}
                      <b style={{ color: o.value >= o.paid ? "#36d399" : "#f87171" }}>{fmt(o.value)}</b>{" "}
                      <span style={{ color: "#8fb8d4" }}>
                        · aluguel {fmt(o.rent)}/mês{o.vacantMonths > 0 ? ` · vago por ${o.vacantMonths} mês(es)` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: "10px 0 0", fontSize: 14, color: "#8fb8d4" }}>Nenhum lote ainda: toque num prédio, compre e aperte ▶️ p/ ver os aluguéis fictícios entrando mês a mês.</p>
              )}
              {msg && (
                <p role="status" aria-live="polite" style={{ color: "#facc15", fontSize: 14, background: "rgba(250,204,21,.1)", border: "1px solid rgba(250,204,21,.35)", borderRadius: 12, padding: "8px 10px" }}>{msg}</p>
              )}
            </div>

            <div style={card} className="imovcity-ficha">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0 }}>📍 Ficha do lote</h3>
                {selected && (
                  <button style={{ ...ghost, minWidth: 44, minHeight: 44, padding: "6px 12px" }} aria-label="Fechar a ficha do lote" onClick={() => setSelected(null)}>✕ Fechar</button>
                )}
              </div>
              {selected ? (
                <>
                  <p style={{ margin: "10px 0 6px", fontSize: 19 }}><b>{selected.district.name}</b> · {city.name}/{city.uf}</p>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span style={badge}>SIMULAÇÃO · valores fictícios</span>
                    {selected.userData && <span style={userBadge}>📌 DADO DO USUÁRIO</span>}
                    {selectedOwned && <span style={userBadge}>🏠 SEU LOTE{selectedOwned.level > 0 ? ` · REFORMA NV.${selectedOwned.level}` : ""}</span>}
                  </div>
                  {photos[selected.id] ? (
                    <figure style={{ margin: "12px 0 0" }}>
                      <img src={photos[selected.id]} alt={`Foto enviada por você do lote em ${selected.district.name}`}
                        style={{ width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 12, border: "1px solid rgba(45,212,191,.45)", display: "block" }} />
                      <figcaption style={{ color: "#8fb8d4", fontSize: 12, marginTop: 5 }}>
                        📸 Sua foto — guardada só neste aparelho, sem envio p/ servidor.
                      </figcaption>
                    </figure>
                  ) : null}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                    <label style={{ ...ghost, minHeight: 44, display: "inline-flex", alignItems: "center", cursor: "pointer" }}>
                      📸 {photos[selected.id] ? "Trocar foto" : "Subir foto do lote"}
                      <input type="file" accept="image/*" style={{ display: "none" }}
                        onChange={(e) => { onPhoto(e.target.files?.[0]); e.target.value = "" }} />
                    </label>
                    {photos[selected.id] && (
                      <button style={{ ...ghost, minHeight: 44 }} onClick={removePhoto}>🗑️ Remover foto</button>
                    )}
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                      <span>🔥 Calor simulado</span><b>{selected.heat}/100</b>
                    </div>
                    <div style={{ ...barTrack, marginTop: 6 }} role="meter" aria-label="Calor simulado" aria-valuemin={0} aria-valuemax={100} aria-valuenow={selected.heat}>
                      <div style={{ height: "100%", width: `${selected.heat}%`, background: "linear-gradient(90deg,#3b5af6,#14b8a6,#36d399,#facc15,#f97316)" }} />
                    </div>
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
                      <dt style={{ color: "#bcd7ea" }}>💰 {selectedOwned ? "Valor simulado atual" : "Preço fictício do lote"}</dt>
                      <dd style={{ margin: 0 }}><b style={{ fontSize: 17 }}>{fmt(selectedOwned ? selectedOwned.value : selected.price)}</b></dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <dt style={{ color: "#bcd7ea" }}>🔑 Aluguel fictício/mês</dt>
                      <dd style={{ margin: 0 }}><b style={{ color: "#36d399" }}>{fmt(selectedOwned ? selectedOwned.rent : selected.rent)}</b>
                        {selectedOwned && selectedOwned.vacantMonths > 0 && <span style={{ color: "#facc15", fontSize: 12 }}> · vago {selectedOwned.vacantMonths} mês(es)</span>}
                      </dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <dt style={{ color: "#bcd7ea" }}>👛 Seu caixa fictício</dt><dd style={{ margin: 0 }}><b>{fmt(budget)}</b></dd>
                    </div>
                  </dl>
                  {selectedOwned ? (
                    <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
                      <button style={{ ...btn, minHeight: 48, width: "100%", opacity: selectedOwned.level >= 5 || improveCost(selectedOwned) > budget ? 0.55 : 1 }}
                        onClick={improve} disabled={selectedOwned.level >= 5 || improveCost(selectedOwned) > budget}>
                        {selectedOwned.level >= 5 ? "⭐ Reforma máxima (nível 5)" : `🔨 Reformar p/ nível ${selectedOwned.level + 1} — ${fmt(improveCost(selectedOwned))} fictícios (+18% aluguel simulado)`}
                      </button>
                      <button style={{ ...ghost, minHeight: 48, width: "100%" }} onClick={sell}>
                        💸 Vender lote por {fmt(selectedOwned.value)} fictícios
                      </button>
                    </div>
                  ) : (
                    <>
                      <button style={{ ...btn, marginTop: 14, minHeight: 48, width: "100%", opacity: canAfford ? 1 : 0.55, cursor: canAfford ? "pointer" : "not-allowed" }}
                        onClick={buy} disabled={!canAfford}>
                        {canAfford ? `Comprar lote por ${fmt(selected.price)} fictícios` : "Sem caixa fictício suficiente"}
                      </button>
                      {!canAfford && (
                        <p style={{ color: "#facc15", fontSize: 13, margin: "8px 0 0" }}>
                          Faltam {fmt(selected.price - budget)} fictícios. Deixe o tempo passar recebendo aluguéis ou escolha um bairro mais frio.
                        </p>
                      )}
                    </>
                  )}
                </>
              ) : (
                <p style={{ color: "#bcd7ea" }}>Toque ou clique num prédio da cidade para abrir a ficha: calor, oferta, aluguel fictício, foto do lote e compra/reforma/venda — tudo simulado.</p>
              )}
            </div>

            <div style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0 }}>🏆 Missões do jogo</h3>
                <span style={badge}>{gameDone} de {gameMissions.length}</span>
              </div>
              <div style={{ ...barTrack, marginTop: 10 }} role="progressbar" aria-label="Progresso das missões do jogo" aria-valuemin={0} aria-valuemax={gameMissions.length} aria-valuenow={gameDone}>
                <div style={{ height: "100%", width: `${(gameDone / gameMissions.length) * 100}%`, background: "#36d399", transition: "width .3s" }} />
              </div>
              <ul style={{ margin: "10px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 6, fontSize: 14 }}>
                {gameMissions.map((m) => (
                  <li key={m.label} style={{ color: m.done ? "#36d399" : "#bcd7ea" }}>
                    {m.done ? "✅" : "⬜"} <span style={{ textDecoration: m.done ? "line-through" : "none" }}>{m.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div style={card}>
              <h3 style={{ margin: "0 0 4px" }}>📌 Adicione seu lote / bairro</h3>
              <p style={{ color: "#bcd7ea", fontSize: 14, margin: 0 }}>
                Suba os dados do seu imóvel ou bairro p/ <b>{city.name}</b> e jogue com ele.
                Fica salvo só neste aparelho, rotulado como dado do usuário.
              </p>
              <label style={fieldLabel} htmlFor="imovcity-lot-name">Nome do lote / bairro</label>
              <input id="imovcity-lot-name" style={input} placeholder="Ex.: Minha casa no Jardim X" maxLength={48}
                value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <label style={fieldLabel} htmlFor="imovcity-lot-price">Preço fictício (R$)</label>
              <input id="imovcity-lot-price" style={input} inputMode="numeric" placeholder="Ex.: 180000"
                value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              <label style={fieldLabel} htmlFor="imovcity-lot-rent">Aluguel fictício/mês (R$, opcional)</label>
              <input id="imovcity-lot-rent" style={input} inputMode="numeric" placeholder="Vazio = estimativa pelo calor"
                value={form.rent} onChange={(e) => setForm({ ...form, rent: e.target.value })} />
              <label style={fieldLabel} htmlFor="imovcity-lot-heat">Calor do bairro: {form.heat}/100</label>
              <input id="imovcity-lot-heat" type="range" min={30} max={99} value={form.heat}
                onChange={(e) => setForm({ ...form, heat: e.target.value })}
                style={{ width: "100%", accentColor: "#f97316", minHeight: 44 }} />
              <button style={{ ...btn, minHeight: 48, width: "100%", marginTop: 8 }} onClick={addUserLot}>
                📌 Adicionar ao jogo em {city.name}
              </button>
              {userLots.length > 0 && (
                <ul style={{ margin: "12px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 6, fontSize: 14, color: "#bcd7ea" }}>
                  {userLots.map((l) => (
                    <li key={l.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <span>📌 {l.name} ({CITIES.find((c) => c.id === l.cityId)?.name}) · {fmt(l.price)} · {fmt(l.rent)}/mês</span>
                      <button style={{ ...ghost, minHeight: 44, padding: "6px 12px" }} aria-label={`Remover lote ${l.name}`} onClick={() => removeUserLot(l.id)}>🗑️</button>
                    </li>
                  ))}
                </ul>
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
                <label key={step} style={{
                  display: "flex", gap: 10, alignItems: "flex-start", minHeight: 44,
                  margin: "8px 0", padding: "9px 10px", borderRadius: 12, cursor: "pointer",
                  color: mission[i] ? "#36d399" : "#bcd7ea",
                  background: i === nextMissionStep ? "rgba(45,212,191,.1)" : "transparent",
                  border: i === nextMissionStep ? "1px solid rgba(45,212,191,.5)" : "1px solid transparent",
                }}>
                  <input type="checkbox" checked={mission[i]}
                    onChange={() => setMission(mission.map((m, j) => (j === i ? !m : m)))}
                    style={{ width: 20, height: 20, marginTop: 1, flexShrink: 0, accentColor: "#2dd4bf" }} />
                  <span>
                    {i === nextMissionStep && <b style={{ color: "#2dd4bf" }}>Próximo passo: </b>}
                    <span style={{ textDecoration: mission[i] ? "line-through" : "none" }}>{step}</span>
                    {mission[i] && " ✓"}
                  </span>
                </label>
              ))}
              {mission.every(Boolean)
                ? <p style={{ color: "#36d399" }}>✅ Missão completa! Na vida real, tokenização exige análise jurídica e não garante liquidez nem retorno.</p>
                : <p style={{ color: "#8fb8d4", fontSize: 13, margin: "4px 0 8px" }}>Trilha educativa, sem emissão real de token.</p>}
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
            Protótipo v2: cidade procedural estilo satélite inspirada nos bairros reais, não é réplica fiel das ruas.
            Calor, oferta, preços, aluguéis, vacância e valorização são <b>dados de exemplo simulados</b> para ensinar
            a leitura de território — não são recomendação de investimento e não prometem retorno ou liquidez.
            Fotos e lotes adicionados por você ficam <b>só neste aparelho</b> (navegador), sem envio para servidor.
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
