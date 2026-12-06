// Recadrage des photos de preuve sur l'écran (télé ou Switch), fait dans le téléphone du joueur :
// rien n'est envoyé ailleurs, et la photo recadrée est plus légère.
// 1) detectScreen devine les 4 coins de l'écran (zone lumineuse la plus grande).
// 2) le joueur peut déplacer les coins (CropEditor).
// 3) warpScreen redresse l'image en 16:9 (photo prise de biais → image droite).

export type Pt = { x: number; y: number } // coordonnées de 0 à 1 dans la photo
export type Quad = [Pt, Pt, Pt, Pt] // haut-gauche, haut-droit, bas-droit, bas-gauche

export type Source = ImageBitmap | HTMLImageElement | HTMLCanvasElement

/** Tourne la photo d'un quart de tour (90 = vers la droite, 270 = vers la gauche, 180 = à l'envers). */
export function rotateSource(img: Source, deg: number): HTMLCanvasElement {
  const d = ((deg % 360) + 360) % 360
  const side = d === 90 || d === 270
  const c = document.createElement('canvas')
  c.width = side ? img.height : img.width
  c.height = side ? img.width : img.height
  const ctx = c.getContext('2d')!
  ctx.translate(c.width / 2, c.height / 2)
  ctx.rotate((d * Math.PI) / 180)
  ctx.drawImage(img, -img.width / 2, -img.height / 2)
  return c
}

/** L'écran trouvé est-il plus haut que large ? Une télé ou une Switch est toujours plus large que haute :
 *  la photo est donc couchée. */
export function isPortraitScreen(img: Source, q: Quad): boolean {
  const len = (a: Pt, b: Pt) => Math.hypot((a.x - b.x) * img.width, (a.y - b.y) * img.height)
  const w = (len(q[0], q[1]) + len(q[3], q[2])) / 2
  const h = (len(q[0], q[3]) + len(q[1], q[2])) / 2
  return h > w * 1.1
}

export const FULL_QUAD: Quad = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
]

const DEFAULT_QUAD: Quad = [
  { x: 0.08, y: 0.08 },
  { x: 0.92, y: 0.08 },
  { x: 0.92, y: 0.92 },
  { x: 0.08, y: 0.92 },
]

/** Devine l'écran. Renvoie un cadre par défaut (léger retrait) si rien de net n'est trouvé.
 *  Idée : une télé ou une Switch a un bord noir. L'image du jeu est donc une grande zone
 *  « pas noire », entourée de noir, qui ne touche pas les bords de la photo. On essaie
 *  plusieurs seuils de noir et on garde la zone la plus grande et la plus rectangulaire. */
export function detectScreen(img: Source): { quad: Quad; found: boolean } {
  const W = 240
  const scale = W / Math.max(img.width, img.height)
  const w = Math.max(8, Math.round(img.width * scale))
  const h = Math.max(8, Math.round(img.height * scale))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, w, h)
  const d = ctx.getImageData(0, 0, w, h).data
  const n = w * h
  const lum = new Uint8Array(n)
  for (let i = 0; i < n; i++) lum[i] = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])

  let best: { quad: Quad; score: number } | null = null
  for (const thr of [30, 45, 60, 80, 100]) {
    const mask = new Uint8Array(n)
    for (let i = 0; i < n; i++) mask[i] = lum[i] > thr ? 1 : 0
    const cand = bestRegion(mask, w, h)
    if (cand && (!best || cand.score > best.score)) best = cand
  }
  if (!best) return { quad: DEFAULT_QUAD, found: false }
  return { quad: best.quad, found: true }
}

// Plus grande zone d'un seul tenant qui ne touche pas le bord de la photo et ressemble à un rectangle.
function bestRegion(mask: Uint8Array, w: number, h: number): { quad: Quad; score: number } | null {
  const n = w * h
  const label = new Int32Array(n).fill(-1)
  const stack = new Int32Array(n)
  let best: { quad: Quad; score: number } | null = null
  let id = 0
  for (let s = 0; s < n; s++) {
    if (!mask[s] || label[s] >= 0) continue
    let top = 0, size = 0, edge = false
    let tl = s, tr = s, br = s, bl = s
    let vTl = Infinity, vTr = -Infinity, vBr = -Infinity, vBl = Infinity
    stack[top++] = s
    label[s] = id
    while (top) {
      const p = stack[--top]
      size++
      const x = p % w, y = (p / w) | 0
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true
      if (x + y < vTl) { vTl = x + y; tl = p }
      if (x + y > vBr) { vBr = x + y; br = p }
      if (x - y > vTr) { vTr = x - y; tr = p }
      if (x - y < vBl) { vBl = x - y; bl = p }
      if (x > 0 && mask[p - 1] && label[p - 1] < 0) { label[p - 1] = id; stack[top++] = p - 1 }
      if (x < w - 1 && mask[p + 1] && label[p + 1] < 0) { label[p + 1] = id; stack[top++] = p + 1 }
      if (y > 0 && mask[p - w] && label[p - w] < 0) { label[p - w] = id; stack[top++] = p - w }
      if (y < h - 1 && mask[p + w] && label[p + w] < 0) { label[p + w] = id; stack[top++] = p + w }
    }
    const thisId = id++
    if (edge || size < n * 0.1) continue
    const pt = (p: number): Pt => ({ x: ((p % w) + 0.5) / w, y: (((p / w) | 0) + 0.5) / h })
    const quad: Quad = [pt(tl), pt(tr), pt(br), pt(bl)]
    const area = quadArea(quad) * n
    if (area < n * 0.1) continue
    // Taux de remplissage du cadre, trous (zones sombres du jeu) compris.
    const filled = filledSize(label, thisId, w, h)
    const fill = filled / area
    if (fill < 0.85 || fill > 1.15) continue
    const score = area * (1 - Math.abs(1 - fill))
    if (!best || score > best.score) best = { quad, score }
  }
  return best
}

// Taille de la zone en bouchant ses trous (ligne par ligne, du premier au dernier point).
function filledSize(label: Int32Array, id: number, w: number, h: number) {
  let count = 0
  for (let y = 0; y < h; y++) {
    let first = -1, last = -1
    for (let x = 0; x < w; x++) if (label[y * w + x] === id) { if (first < 0) first = x; last = x }
    if (first >= 0) count += last - first + 1
  }
  return count
}

function quadArea(q: Quad) {
  let a = 0
  for (let i = 0; i < 4; i++) {
    const p = q[i], n = q[(i + 1) % 4]
    a += p.x * n.y - n.x * p.y
  }
  return Math.abs(a) / 2
}

/** Le cadre couvre-t-il (presque) toute la photo ? Alors inutile de redresser. */
export function isFull(q: Quad) {
  return quadArea(q) > 0.97
}

// Homographie qui envoie le carré unité (u,v) sur le quadrilatère (en pixels).
function squareToQuad(q: { x: number; y: number }[]) {
  const [p0, p1, p2, p3] = q
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y
  let g = 0, hh = 0
  if (dx3 !== 0 || dy3 !== 0) {
    const den = dx1 * dy2 - dx2 * dy1
    g = (dx3 * dy2 - dx2 * dy3) / den
    hh = (dx1 * dy3 - dx3 * dy1) / den
  }
  return {
    a: p1.x - p0.x + g * p1.x, b: p3.x - p0.x + hh * p3.x, c: p0.x,
    d: p1.y - p0.y + g * p1.y, e: p3.y - p0.y + hh * p3.y, f: p0.y,
    g, h: hh,
  }
}

/** Redresse la zone choisie en image 16:9 (au plus 1920 px de large). */
export function warpScreen(img: Source, q: Quad): HTMLCanvasElement {
  // On travaille sur 2400 px au plus : assez pour lire les chiffres, léger pour le téléphone.
  const k0 = Math.min(1, 2400 / Math.max(img.width, img.height))
  const W0 = Math.round(img.width * k0), H0 = Math.round(img.height * k0)
  const src = document.createElement('canvas')
  src.width = W0
  src.height = H0
  const sctx = src.getContext('2d', { willReadFrequently: true })!
  sctx.drawImage(img, 0, 0, W0, H0)
  const sd = sctx.getImageData(0, 0, W0, H0).data

  const P = q.map((p) => ({ x: p.x * W0, y: p.y * H0 }))
  const len = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
  const span = Math.max(len(P[0], P[1]), len(P[3], P[2]))
  const outW = Math.max(320, Math.min(1920, Math.round(span)))
  const outH = Math.round((outW * 9) / 16)
  const H = squareToQuad(P)

  const out = document.createElement('canvas')
  out.width = outW
  out.height = outH
  const octx = out.getContext('2d')!
  const od = octx.createImageData(outW, outH)
  const o = od.data
  for (let y = 0; y < outH; y++) {
    const v = (y + 0.5) / outH
    for (let x = 0; x < outW; x++) {
      const u = (x + 0.5) / outW
      const z = H.g * u + H.h * v + 1
      let sx = (H.a * u + H.b * v + H.c) / z - 0.5
      let sy = (H.d * u + H.e * v + H.f) / z - 0.5
      sx = Math.min(W0 - 1.001, Math.max(0, sx))
      sy = Math.min(H0 - 1.001, Math.max(0, sy))
      const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0
      const i00 = (y0 * W0 + x0) * 4, i10 = i00 + 4, i01 = i00 + W0 * 4, i11 = i01 + 4
      const k = (y * outW + x) * 4
      for (let ch = 0; ch < 3; ch++) {
        const top = sd[i00 + ch] + (sd[i10 + ch] - sd[i00 + ch]) * fx
        const bot = sd[i01 + ch] + (sd[i11 + ch] - sd[i01 + ch]) * fx
        o[k + ch] = top + (bot - top) * fy
      }
      o[k + 3] = 255
    }
  }
  octx.putImageData(od, 0, 0)
  return out
}
