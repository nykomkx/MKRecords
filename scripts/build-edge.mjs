// Copie le code des exploits du site dans la fonction serveur claim-exploits,
// pour que la base calcule les exploits exactement comme le site (anti-triche).
// À relancer après chaque changement des exploits : node scripts/build-edge.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const FILES = ['achievements', 'courses', 'medals', 'banners', 'types', 'rankings', 'rules', 'loyalty']
const out = 'supabase/functions/claim-exploits/lib'
mkdirSync(out, { recursive: true })
for (const f of FILES) {
  const src = readFileSync(`src/lib/${f}.ts`, 'utf8').replace(/from '\.\/([a-zA-Z]+)'/g, "from './$1.ts'")
  writeFileSync(`${out}/${f}.ts`, '// Copie automatique de src/lib (scripts/build-edge.mjs) : ne pas modifier ici.\n' + src)
}
console.log('ok', FILES.length, 'fichiers')
