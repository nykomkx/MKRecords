// Records du monde automatiques (Nicolas, 2026-12-06) : une fois par jour, lit les records du monde 150cc
// sur mkwrs.com et met à jour courses.wr_ms (le Diamant = record du monde + 0,5 %).
// Si le site ne répond pas, change sa page ou donne un temps bizarre, on GARDE les anciens records (jamais vidés).
// Lancée chaque nuit par la base (pg_cron, migration 0020). Chaque passage est noté dans wr_sync_log.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

const SOURCE = 'https://mkwrs.com/mkworld/wrs.php'

/** Nom du circuit sur mkwrs.com → id du circuit chez nous. */
const NAMES: Record<string, string> = {
  'Mario Bros. Circuit': 'mario-bros-circuit',
  'Crown City': 'crown-city',
  'Whistlestop Summit': 'whistlestop-summit',
  'DK Spaceport': 'dk-spaceport',
  'Desert Hills': 'desert-hills',
  'Shy Guy Bazaar': 'shy-guy-bazaar',
  'Wario Stadium': 'wario-stadium',
  'Airship Fortress': 'airship-fortress',
  'DK Pass': 'dk-pass',
  'Starview Peak': 'starview-peak',
  'Sky-High Sundae': 'sky-high-sundae',
  'Wario Shipyard': 'wario-shipyard',
  'Koopa Troopa Beach': 'koopa-troopa-beach',
  'Faraway Oasis': 'faraway-oasis',
  'Peach Stadium': 'peach-stadium',
  'Peach Beach': 'peach-beach',
  'Salty Salty Speedway': 'salty-salty-speedway',
  'Dino Dino Jungle': 'dino-dino-jungle',
  'Great ? Block Ruins': 'great-block-ruins',
  'Cheep Cheep Falls': 'cheep-cheep-falls',
  'Dandelion Depths': 'dandelion-depths',
  'Boo Cinema': 'boo-cinema',
  'Dry Bones Burnout': 'dry-bones-burnout',
  'Moo Moo Meadows': 'moo-moo-meadows',
  'Choco Mountain': 'choco-mountain',
  "Toad's Factory": 'toads-factory',
  "Bowser's Castle": 'bowsers-castle',
  'Acorn Heights': 'acorn-heights',
  'Mario Circuit': 'mario-circuit',
  'Rainbow Road': 'rainbow-road',
  'SNES Mario Circuit 1': 'snes-mario-circuit-1',
  'SNES Mario Circuit 2': 'snes-mario-circuit-2',
  'SNES Mario Circuit 3': 'snes-mario-circuit-3',
  'SNES Ghost Valley 1': 'snes-ghost-valley-1',
  'SNES Ghost Valley 2': 'snes-ghost-valley-2',
  'SNES Ghost Valley 3': 'snes-ghost-valley-3',
  'SNES Choco Island 1': 'snes-choco-island-1',
  'SNES Choco Island 2': 'snes-choco-island-2',
  'SNES Koopa Beach 1': 'snes-koopa-beach-1',
  'SNES Vanilla Lake 1': 'snes-vanilla-lake-1',
  'Mario Bros. Circuit 2': 'mario-bros-circuit-2',
  'Desert Hills 2': 'desert-hills-2',
  'Shy Guy Bazaar 2': 'shy-guy-bazaar-2',
  'Wario Stadium 2': 'wario-stadium-2',
  'Airship Fortress 2': 'airship-fortress-2',
  'DK Pass 2': 'dk-pass-2',
  'Koopa Troopa Beach 2': 'koopa-troopa-beach-2',
  'Salty Salty Speedway 2': 'salty-salty-speedway-2',
}
const key = (s: string) => s.toLowerCase().replace(/&#0?39;|&apos;|’/g, "'").replace(/&amp;/g, '&').replace(/[^a-z0-9?']/g, '')
const BY_KEY = new Map(Object.entries(NAMES).map(([n, id]) => [key(n), id]))

const text = (html: string) =>
  html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

/** Lit le tableau : pour chaque ligne, 1re case = nom du circuit, 1er temps m'ss"mmm de la ligne = record.
 *  On garde la 1re ligne trouvée pour chaque circuit (le 150cc est en haut de la page). */
export function parseRecords(html: string): Map<string, number> {
  const out = new Map<string, number>()
  for (const row of html.split(/<tr[\s>]/i).slice(1)) {
    const cells = row.split(/<t[dh][\s>]/i).slice(1)
    if (cells.length < 2) continue
    const id = BY_KEY.get(key(text('<x ' + cells[0])))
    if (!id || out.has(id)) continue
    const m = text(row).match(/(\d{1,2})\s*'\s*(\d{2})\s*"\s*(\d{3})/)
    if (!m) continue
    out.set(id, (Number(m[1]) * 60 + Number(m[2])) * 1000 + Number(m[3]))
  }
  return out
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

Deno.serve(async () => {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const log = async (ok: boolean, message: string, changes: unknown[] = []) => {
    await admin.from('wr_sync_log').insert({ ok, message, changes })
    return json({ ok, message, changes })
  }

  // Poli avec le site : au plus un passage toutes les 6 heures, même si quelqu'un appelle l'adresse.
  const { data: last } = await admin.from('wr_sync_log').select('ran_at').order('ran_at', { ascending: false }).limit(1).maybeSingle()
  if (last && Date.now() - new Date(last.ran_at).getTime() < 6 * 3600 * 1000) return json({ ok: true, message: 'déjà fait récemment' })

  let html: string
  try {
    const res = await fetch(SOURCE, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; wr-sync/1.0; one request per day)' },
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) return log(false, `site injoignable (code ${res.status}) : anciens records gardés`)
    html = await res.text()
  } catch (e) {
    return log(false, `site injoignable (${String(e).slice(0, 120)}) : anciens records gardés`)
  }

  const found = parseRecords(html)
  if (found.size < 40) return log(false, `page illisible (${found.size}/48 circuits lus) : anciens records gardés`)

  const { data: courses, error } = await admin.from('courses').select('id, wr_ms')
  if (error || !courses) return log(false, 'base illisible : rien changé')

  const changes: { course: string; avant: number | null; apres: number }[] = []
  const refused: string[] = []
  for (const c of courses) {
    const ms = found.get(c.id)
    if (!ms || ms === c.wr_ms) continue
    // Un temps absurde (moins de 30 s, plus de 6 min, ou écart de plus de 8 % avec l'ancien record) est ignoré.
    const absurd = ms < 30_000 || ms > 360_000 || (c.wr_ms && (ms < c.wr_ms * 0.92 || ms > c.wr_ms * 1.08))
    if (absurd) { refused.push(c.id); continue }
    const { error: e2 } = await admin.from('courses').update({ wr_ms: ms }).eq('id', c.id)
    if (e2) refused.push(c.id)
    else changes.push({ course: c.id, avant: c.wr_ms, apres: ms })
  }
  const msg = `${found.size}/48 circuits lus, ${changes.length} record(s) mis à jour` + (refused.length ? `, ignorés : ${refused.join(', ')}` : '')
  return log(true, msg, changes)
})
