// Lecture des temps écrits sur la photo de preuve (dans le téléphone du joueur, outil tesseract.js).
// L'outil (environ 4 Mo) est téléchargé seulement la première fois qu'un joueur ajoute une photo,
// puis gardé par le navigateur. Si quoi que ce soit échoue, on ne lit rien et on ne prévient pas.

import { parseTime } from './rules'
import { rotateSource, type Quad, type Source } from './screenCrop'

type Worker = {
  recognize: (img: HTMLCanvasElement | Blob) => Promise<{ data: { text: string } }>
  setParameters: (p: Record<string, string>) => Promise<unknown>
}
let workerPromise: Promise<Worker> | null = null

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const T = await import('tesseract.js')
      const base = `${location.origin}/ocr`
      const w = await T.createWorker('eng', 1, {
        workerPath: `${base}/worker.min.js`,
        corePath: `${base}/tesseract-core-simd-lstm.wasm.js`, // sans SIMD (très vieux téléphones) : pas de lecture, rien de grave
        langPath: base,
        gzip: true,
      })
      return w as unknown as Worker
    })()
    workerPromise.catch(() => { workerPromise = null })
  }
  return workerPromise
}

// Un seul travail de lecture à la fois (la recherche du sens de la photo et la lecture des temps
// partagent le même outil et ses réglages).
let chain: Promise<unknown> = Promise.resolve()
function serial<T>(f: () => Promise<T>): Promise<T> {
  const p = chain.then(f, f)
  chain = p.catch(() => {})
  return p
}

// Photo en gris et agrandie à 1920 px de large : les chiffres se lisent mieux.
async function grayBig(photo: Blob): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(photo)
  const k = 1920 / img.width
  const c = document.createElement('canvas')
  c.width = 1920
  c.height = Math.round(img.height * k)
  const ctx = c.getContext('2d')!
  ctx.filter = 'grayscale(1)'
  ctx.drawImage(img, 0, 0, c.width, c.height)
  return c
}

// Même photo, en noir et blanc tranché et inversé : le temps du joueur, écrit en blanc sur sa ligne
// surlignée en couleur, devient lisible (les deux autres lectures le ratent souvent).
function contrasted(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = src.width
  c.height = src.height
  const ctx = c.getContext('2d')!
  ctx.drawImage(src, 0, 0)
  const d = ctx.getImageData(0, 0, c.width, c.height)
  const px = d.data
  for (let i = 0; i < px.length; i += 4) {
    const v = px[i] > 170 ? 0 : 255
    px[i] = px[i + 1] = px[i + 2] = v
  }
  ctx.putImageData(d, 0, 0)
  return c
}

export type PhotoTimes = { totals: number[]; lapSum: number | null; own: number[] | null }

// La ligne du joueur dans le classement du jeu est la seule en BLEU FONCÉ (bleu clair = amis, gris = fantômes ;
// règle de Nicolas, 2026-12-05). On repère son bandeau bleu foncé (le pseudo) et on lit le temps juste dessous.
function isDarkBlue(r: number, g: number, b: number): boolean {
  return b > 130 && b - r > 90 && b - g > 60 && g < 120
}

async function ownRow(photo: Blob): Promise<HTMLCanvasElement | null> {
  const img = await createImageBitmap(photo)
  const W = 960
  const k = W / img.width
  const H = Math.round(img.height * k)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, W, H)
  const px = ctx.getImageData(0, 0, W, H).data
  const half = W / 2
  const rows: number[] = []
  for (let y = 0; y < H; y++) {
    let n = 0
    for (let x = half; x < W; x++) {
      const i = (y * W + x) * 4
      if (isDarkBlue(px[i], px[i + 1], px[i + 2])) n++
    }
    rows.push(n)
  }
  // Plus grande bande de lignes bien bleu foncé.
  const thr = 0.15 * half
  let best: [number, number] | null = null
  let start = -1
  for (let y = 0; y <= H; y++) {
    const on = y < H && rows[y] > thr
    if (on && start < 0) start = y
    if (!on && start >= 0) {
      if (!best || y - start > best[1] - best[0]) best = [start, y]
      start = -1
    }
  }
  if (!best || best[1] - best[0] < H * 0.03) return null
  const [y0, y1] = best
  let x0 = W
  let x1 = half
  for (let y = y0; y < y1; y++)
    for (let x = half; x < W; x++) {
      const i = (y * W + x) * 4
      if (isDarkBlue(px[i], px[i + 1], px[i + 2])) { if (x < x0) x0 = x; if (x > x1) x1 = x }
    }
  const h = y1 - y0
  const cx = x0 + Math.round(0.1 * (x1 - x0))
  const cy = y0
  const cw = x1 - cx
  const ch = Math.min(H - cy, Math.round(h * 3.4))
  if (cw < 20 || ch < 10) return null
  const out = document.createElement('canvas')
  out.width = cw * 3
  out.height = ch * 3
  const o = out.getContext('2d')!
  o.filter = 'grayscale(1)'
  o.drawImage(img, cx / k, cy / k, cw / k, ch / k, 0, 0, out.width, out.height)
  return out
}

function times(text: string): number[] {
  const out: number[] = []
  for (const m of text.match(/\d:\d{2}\.\d{3}/g) ?? []) {
    const ms = parseTime(m)
    if (ms !== null) out.push(ms)
  }
  return out
}

/** Temps lus sur la photo (en millisecondes). totals = temps d'une minute ou plus ;
 *  lapSum = somme des temps au tour lus (le total du joueur quand son détail est affiché) ;
 *  own = temps lus sur la ligne bleu foncé du joueur (null si cette ligne n'a pas été trouvée). */
export function readTimes(photo: Blob): Promise<PhotoTimes> {
  return serial(() => readTimesNow(photo))
}

async function readTimesNow(photo: Blob): Promise<PhotoTimes> {
  try {
    const w = await getWorker()
    // 1. La ligne bleu foncé du joueur, lue à part et en gros.
    let own: number[] | null = null
    const row = await ownRow(photo).catch(() => null)
    if (row) {
      const found = new Set<number>()
      await w.setParameters({ tessedit_char_whitelist: '0123456789:.', tessedit_pageseg_mode: '6' })
      for (const ms of times((await w.recognize(row)).data.text)) if (ms >= 60000) found.add(ms)
      await w.setParameters({ tessedit_char_whitelist: '0123456789:.', tessedit_pageseg_mode: '11' })
      for (const ms of times((await w.recognize(row)).data.text)) if (ms >= 60000) found.add(ms)
      own = [...found]
    }
    // 2. Toute la photo : trois lectures réglées différemment, chacune rattrape ce que l'autre rate.
    const texts: string[] = []
    const big = await grayBig(photo)
    await w.setParameters({ tessedit_char_whitelist: '0123456789:.', tessedit_pageseg_mode: '11' })
    texts.push((await w.recognize(big)).data.text)
    await w.setParameters({ tessedit_char_whitelist: '0123456789:.', tessedit_pageseg_mode: '3' })
    texts.push((await w.recognize(photo)).data.text)
    await w.setParameters({ tessedit_char_whitelist: '0123456789:.', tessedit_pageseg_mode: '6' })
    texts.push((await w.recognize(contrasted(big))).data.text)
    const all = new Set<number>()
    const laps = new Set<number>()
    for (const t of texts)
      for (const ms of times(t)) {
        if (ms >= 60000) all.add(ms)
        else laps.add(ms)
      }
    const lapList = [...laps]
    const lapSum = lapList.length >= 3 ? lapList.reduce((a, b) => a + b, 0) : null
    return { totals: [...all], lapSum, own }
  } catch {
    return { totals: [], lapSum: null, own: null }
  }
}

/** true = le temps est sur la photo, false = il n'y est pas, null = photo illisible (on ne dit rien).
 *  Si la ligne bleu foncé du joueur a été lue, c'est elle qui compte (les autres temps sont ceux des amis et fantômes). */
export function matchesPhoto(r: PhotoTimes | null, timeMs: number | null): boolean | null {
  if (!r || !timeMs) return null
  const elsewhere = r.totals.includes(timeMs) || r.lapSum === timeMs
  if (r.own) {
    if (r.own.length) return r.own.includes(timeMs) || r.lapSum === timeMs
    return elsewhere ? true : null // ligne trouvée mais illisible : on ne prévient pas
  }
  if (!r.totals.length && r.lapSum === null) return null
  return elsewhere
}

/** Cherche dans quel sens la photo se lit le mieux, en lisant les chiffres (temps « 1:52.384 ») dans
 *  chaque sens. Renvoie le quart de tour à faire (90 = vers la droite, 180, 270 = vers la gauche),
 *  0 si la photo est déjà droite, ou null si on ne sait pas (outil indisponible, rien de lisible).
 *  sideways = l'écran trouvé est plus haut que large : on n'essaie alors que les deux sens couchés.
 *  stop() = le joueur a déjà tourné la photo lui-même : on abandonne. */
export function guessTurn(img: Source, zone: Quad | null, sideways: boolean, stop: () => boolean): Promise<number | null> {
  return serial(async () => {
    try {
      if (stop()) return null
      const w = await getWorker()
      // On ne garde que l'écran (s'il a été trouvé), en gris, à 1600 px au plus.
      let sx = 0, sy = 0, sw = img.width, sh = img.height
      if (zone) {
        const xs = zone.map((p) => p.x), ys = zone.map((p) => p.y)
        sx = Math.min(...xs) * img.width
        sy = Math.min(...ys) * img.height
        sw = Math.max(...xs) * img.width - sx
        sh = Math.max(...ys) * img.height - sy
      }
      const k = Math.min(1, 1600 / Math.max(sw, sh))
      const base = document.createElement('canvas')
      base.width = Math.max(8, Math.round(sw * k))
      base.height = Math.max(8, Math.round(sh * k))
      const ctx = base.getContext('2d')!
      ctx.filter = 'grayscale(1)'
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, base.width, base.height)
      await w.setParameters({ tessedit_char_whitelist: '0123456789:.', tessedit_pageseg_mode: '11' })
      const score = async (deg: number) => times((await w.recognize(deg ? rotateSource(base, deg) : base)).data.text).length
      if (!sideways) {
        const s0 = await score(0)
        if (s0 >= 3) return 0 // photo droite : cas le plus courant, on s'arrête là
        let best = 0, bestScore = s0
        for (const deg of [180, 90, 270]) {
          if (stop()) return null
          const s = await score(deg)
          if (s > bestScore) { best = deg; bestScore = s }
        }
        return bestScore >= 2 && best !== 0 ? best : s0 >= 1 ? 0 : null
      }
      const s90 = await score(90)
      if (stop()) return null
      const s270 = await score(270)
      if (Math.max(s90, s270) < 1 || s90 === s270) return null
      return s90 > s270 ? 90 : 270
    } catch {
      return null
    }
  })
}
