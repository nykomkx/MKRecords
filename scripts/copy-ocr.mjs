// Copie dans public/ocr les fichiers de l'outil de lecture des temps (tesseract.js) :
// ils sont servis par le site lui-même et téléchargés seulement quand un joueur ajoute une photo.
import { cpSync, mkdirSync } from 'node:fs'

const out = 'public/ocr'
mkdirSync(out, { recursive: true })
const files = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  ['node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz'],
]
for (const [from, to] of files) cpSync(from, `${out}/${to}`)
