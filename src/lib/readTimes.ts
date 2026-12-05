// Lecture des temps écrits sur la photo de preuve (dans le téléphone du joueur, outil tesseract.js).
// L'outil (environ 4 Mo) est téléchargé seulement la première fois qu'un joueur ajoute une photo,
// puis gardé par le navigateur. Si quoi que ce soit échoue, on ne lit rien et on ne prévient pas.

import { parseTime } from './rules'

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

export type PhotoTimes = { totals: number[]; lapSum: number | null }

/** Temps lus sur la photo (en millisecondes). totals = temps d'une minute ou plus ;
 *  lapSum = somme des temps au tour lus (le total du joueur quand son détail est affiché). */
export async function readTimes(photo: Blob): Promise<PhotoTimes> {
  try {
    const w = await getWorker()
    const texts: string[] = []
    // Trois lectures réglées différemment : chacune rattrape ce que l'autre rate.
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
      for (const m of t.match(/\d:\d{2}\.\d{3}/g) ?? []) {
        const ms = parseTime(m)
        if (ms === null) continue
        if (ms >= 60000) all.add(ms)
        else laps.add(ms)
      }
    const lapList = [...laps]
    const lapSum = lapList.length >= 3 ? lapList.reduce((a, b) => a + b, 0) : null
    return { totals: [...all], lapSum }
  } catch {
    return { totals: [], lapSum: null }
  }
}

/** true = le temps est sur la photo, false = il n'y est pas, null = photo illisible (on ne dit rien). */
export function matchesPhoto(r: PhotoTimes | null, timeMs: number | null): boolean | null {
  if (!r || !timeMs || (!r.totals.length && r.lapSum === null)) return null
  return r.totals.includes(timeMs) || r.lapSum === timeMs
}
