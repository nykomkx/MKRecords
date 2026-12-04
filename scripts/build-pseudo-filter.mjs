// Recopie les listes de src/lib/pseudoFilter.ts dans la fonction SQL pseudo_is_clean.
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/lib/pseudoFilter.ts', import.meta.url), 'utf8')
const list = (name) => [...src.split(`export const ${name} = [`)[1].split(']')[0].matchAll(/'([^']+)'/g)].map((m) => m[1])
const stretch = (w) => w.split('').map((c) => `${c}+`).join('')
const any = list('BANNED_ANYWHERE').map(stretch).join('|')
const words = list('BANNED_WORDS').map(stretch).join('|')
console.log(`create or replace function public.pseudo_is_clean(p text) returns boolean
 language plpgsql immutable set search_path to 'public'
as $f$
declare n text; compact text; piece text;
begin
  n := translate(lower(p), 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœæ013457!@$8', 'aaaaaaceeeeiiiinooooouuuuyyoaoieastiasb');
  compact := regexp_replace(n, '[^a-z]', '', 'g');
  if compact ~ '(${any})' then return false; end if;
  foreach piece in array array_append(regexp_split_to_array(n, '[^a-z]+'), compact) loop
    if piece ~ '^(${words})$' then return false; end if;
  end loop;
  return true;
end $f$;`)
