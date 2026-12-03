# MK Records

Le classement Time Trial francophone de **Mario Kart World** (150cc), avec une couche RPG : points selon la place, niveaux, rangs et badges.

Projet de fans, non affilié à Nintendo.

## Ce que fait la v1

- Classement par circuit (48 circuits) et classement général.
- Connexion avec Discord ou par e-mail (lien magique), puis pseudo, pays et code ami Switch (unique par compte).
- Envoi de temps. Une photo de l'écran de fin est obligatoire pour entrer dans le top 10 ; elle est réduite automatiquement à moins de 300 Ko sur l'appareil du joueur avant l'envoi.
- Hors top 10 : publié tout de suite. Top 10 : en attente, validé dans la page Modération (du plus rapide au plus lent).
- Points selon la place actuelle (1er = 2 000 … 51e et plus = 25), score recalculé à chaque changement.
- Niveau = meilleur score jamais atteint (+20 % des points pour les temps avec vidéo), 50 niveaux en 7 rangs, 11 badges actifs.

## Comment c'est construit

| Partie | Où |
|---|---|
| Site (React + Vite) | `src/` |
| Règles du jeu (points, niveaux, badges) | `src/lib/rules.ts` |
| Liste des circuits | `src/lib/courses.ts` et `supabase/migrations/0001_init.sql` |
| Base de données, sécurité, calcul des classements | `supabase/migrations/0001_init.sql` |

Sans réglages Supabase, le site tourne en **mode démo** (faux joueurs, rien n'est enregistré).

## Lancer en local

```bash
npm install
npm run dev
```

Pour brancher la vraie base, copier `.env.example` en `.env.local` et remplir `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.

## Mise en ligne (Cloudflare Pages)

- Commande de build : `npm run build`
- Dossier de sortie : `dist`
- Variables d'environnement : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

## Base de données (Supabase)

1. Coller le contenu de `supabase/migrations/0001_init.sql` dans SQL Editor et l'exécuter une fois.
2. Activer les connexions Discord et e-mail dans Authentication.
   (Base déjà installée sur le projet Supabase « MKRecords », réglages publics dans `.env.production`.)
3. Se donner le rôle admin : `update profiles set is_admin = true where pseudo = 'TonPseudo';`

## À venir

Pièces quotidiennes et boutique, raretés, signalements (badge Sentinelle), badge Fidèle, défis de la semaine et titres.
