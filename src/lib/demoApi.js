// Mode démo : fausses données, rien n'est envoyé nulle part. Sert à l'aperçu tant que Supabase n'est pas branché.
import { COURSES, RECORD_TITLES } from './courses';
import { SUCCESS_BY_ID, SUCCESS_COINS } from './achievements';
import { compute } from './engine';
import { PROOF_RANK, nextPseudoChange } from './rules';
import { pseudoIsClean } from './pseudoFilter';
import { ApiError } from './types';
import { REF_TIMES, timeCoins } from './medals';
import { chestCoins, loyaltyFromDays, shiftDay } from './loyalty';
import { BANNER_BY_ID, BANNERS, DEFAULT_BANNER, MIN_COURSES, PRICE, shopItems, TITLE_PRICE, titleSlots } from './banners';
function rng(seed) {
    return () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    };
}
const PSEUDOS = [
    'MaximeLeRapide', 'Kaizo', 'LunaDrift', 'Mistral', 'Pistache', 'TurboTom', 'Zéphyr', 'Nébula', 'Clem_TT', 'Saphir', 'Oxygène',
    'Riko', 'Volt', 'Mirabelle', 'Fennec', 'Gaspard', 'Inès_MK', 'Jojo74', 'Kestrel', 'Lilou', 'Marlou',
    'Nox', 'Orphée', 'Pixel', 'Quentin_R', 'Rafale', 'Sora', 'Tempête', 'Ulysse', 'Vega', 'Wally',
    'Xéna', 'Yuzu', 'Zorro_TT', 'Ambre', 'Bastos', 'Cobalt', 'Dédé', 'Éclipse', 'Flocon', 'Grenat',
    'Hibou', 'Isis', 'Jade', 'Koda', 'Lynx',
];
const COUNTRIES = ['FR', 'FR', 'FR', 'FR', 'BE', 'CH', 'CA', 'FR', 'LU', 'FR', 'MA', 'FR', 'SN'];
const ME = 'demo-me';
const DEMO_BANNERS = ['galaxie', 'classique', 'aurore-feu', 'carbone-bleu', 'acide', 'lingot', 'onyx', 'turbo', 'hiver', 'arrivee', 'supernova'];
function makeData() {
    const r = rng(42);
    const start = Date.parse('2026-11-01T12:00:00Z');
    const players = PSEUDOS.map((pseudo, i) => ({
        id: `p${i}`,
        pseudo,
        country: COUNTRIES[Math.floor(r() * COUNTRIES.length)],
        createdAt: new Date(start + i * 3600000 * 7).toISOString(),
        youtubeUrl: i % 7 === 0 ? 'https://www.youtube.com/' : null,
        twitchUrl: i % 9 === 0 ? 'https://www.twitch.tv/' : null,
        mkcUrl: null,
        peakXp: 0,
        friendCode: `SW-0000-0000-${String(i).padStart(4, '0')}`,
        isAdmin: false,
        banned: false,
    }));
    const times = [];
    let id = 1;
    COURSES.forEach((c, ci) => {
        const base = REF_TIMES[c.id] || 95000 + ((ci * 7919) % 50000);
        players.forEach((p, pi) => {
            const skill = pi / players.length; // les premiers pseudos sont les plus rapides
            if (pi >= 12 && r() > 0.85 - skill * 0.5)
                return; // les 12 premiers ont joué les 48 circuits
            const timeMs = Math.round(base * (1.002 + skill * 0.11 + r() * 0.02));
            times.push({
                id: id++,
                playerId: p.id,
                courseId: c.id,
                timeMs,
                status: 'approved',
                proofUrl: r() < 0.6 ? fakeProof(timeMs) : null,
                videoUrl: r() < 0.12 ? 'https://www.youtube.com/' : null,
                videoOk: true,
                createdAt: new Date(start + r() * 30 * 86400000).toISOString(),
                reviewNote: null,
            });
        });
    });
    return { players, times, nextId: id };
}
// Deux faux retours de testeurs pour l'aperçu de la page Modération.
const feedback = [
    { id: 2, kind: 'bug', message: 'Sur mon téléphone, le bouton Envoyer mon temps est caché par le clavier.', page: '/poster', pseudo: 'Pistache', createdAt: '2026-12-04T10:12:00Z' },
    { id: 1, kind: 'idee', message: 'Ce serait cool de pouvoir comparer mon temps avec celui d’un ami sur un circuit.', page: '/circuit/peach-stadium', pseudo: 'Zéphyr', createdAt: '2026-12-04T09:40:00Z' },
];
export function createDemoApi() {
    const data = makeData();
    let session = null;
    const listeners = new Set();
    const notify = () => listeners.forEach((l) => l());
    const delay = (v) => new Promise((res) => setTimeout(() => res(v), 120));
    const me = () => data.players.find((p) => p.id === ME);
    // Aperçu : Volt est modérateur et a banni Wally ; le bannissement attend la décision de Nyko.
    const mods = new Set(['p11']);
    const bans = new Map([
        ['p29', { reason: 'Raccourci avec un glitch sur Plage Koopa, visible sur sa vidéo.', by: 'Volt', at: new Date(Date.now() - 2 * 3600000).toISOString(), confirmed: false }],
    ]);
    for (const id of bans.keys()) {
        const p = data.players.find((x) => x.id === id);
        if (p)
            p.banned = true;
    }
    // Porte-monnaie de démo : on part de 10 000 jetons pour pouvoir essayer la boutique.
    const purse = { bonus: 10000, spent: 0, owned: [DEFAULT_BANNER], equipped: DEFAULT_BANNER, days: [], claimedDay: '', daily: 0,
        bought: [], titles: [], claimed: new Set(), title: null, showcase: [],
        events: {}, secrets: new Set(), selfViews: 0, bannerChanges: 0 };
    const today = () => new Date().toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' });
    function wallet() {
        const mine = data.times.filter((t) => t.playerId === ME && t.status === 'approved');
        const best = new Map();
        for (const t of mine)
            best.set(t.courseId, Math.min(best.get(t.courseId) ?? Infinity, t.timeMs));
        const tc = timeCoins(mine);
        return {
            paidToday: tc.paidToday,
            coins: purse.bonus + purse.daily + tc.coins + [...purse.claimed].reduce((a, id) => a + (SUCCESS_BY_ID[id] ? SUCCESS_COINS[SUCCESS_BY_ID[id].rar] : 0), 0) - purse.spent, // les preuves (photo/vidéo) sont dans timeCoins
            owned: [...purse.owned],
            equipped: purse.equipped,
            coursesPlayed: best.size,
            streak: loyaltyFromDays(purse.days, false, today()).streak,
            pendingVideos: tc.pendingVideos,
            played: [...best.keys()],
            titles: [...purse.titles],
        };
    }
    const state = () => compute(data.players, data.times);
    const api = {
        mode: 'demo',
        async getStats() {
            const s = state();
            return delay({
                players: s.ranking.length,
                times: data.times.filter((t) => t.status === 'approved').length,
                records: COURSES.length,
            });
        },
        async getGlobalRanking(limit = 100) {
            return delay(state().ranking.slice(0, limit));
        },
        async getCourseLeaderboard(courseId) {
            return delay(state().byCourse.get(courseId) ?? []);
        },
        async getAllEntries() {
            return delay([...state().byCourse.values()].flat());
        },
        async getRecentRecords(limit = 6) {
            const firsts = [...state().byCourse.values()].map((l) => l[0]).filter(Boolean);
            return delay(firsts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit));
        },
        async getPlayer(id) {
            const p = data.players.find((x) => x.id === id);
            if (!p)
                return delay(null);
            const s = state();
            const entries = [...s.byCourse.values()].flat().filter((e) => e.playerId === id);
            const ranked = s.ranking.find((x) => x.id === id);
            return delay({
                player: { ...p, score: s.scores.get(id)?.score ?? 0, bannerId: id === ME ? purse.equipped : DEMO_BANNERS[Number(id.slice(1)) % DEMO_BANNERS.length] },
                position: ranked?.position ?? null,
                entries,
                badges: [...(s.badges.get(id) ?? [])].map((b) => ({ id: b, earnedAt: p.createdAt })),
                myTimes: session?.userId === id
                    ? data.times
                        .filter((t) => t.playerId === id)
                        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                        .map((t) => ({ id: t.id, courseId: t.courseId, timeMs: t.timeMs, status: t.status, createdAt: t.createdAt, reviewNote: t.reviewNote }))
                    : null,
            });
        },
        async previewRank(courseId, timeMs) {
            const list = (state().byCourse.get(courseId) ?? []).filter((e) => e.playerId !== session?.userId);
            return delay(list.filter((e) => e.timeMs < timeMs).length + 1);
        },
        async getSession() {
            if (session) {
                const p = me();
                session = {
                    ...session,
                    profile: p ? { ...p, score: state().scores.get(p.id)?.score ?? 0, friendCode: p.friendCode, isAdmin: true } : null,
                };
            }
            return delay(session);
        },
        onAuthChange(cb) {
            listeners.add(cb);
            return () => listeners.delete(cb);
        },
        async signInWithDiscord() {
            session = { userId: ME, email: null, profile: null };
            notify();
        },
        async signInWithEmail(email) {
            session = { userId: ME, email, profile: null };
            notify();
        },
        async signOut() {
            session = null;
            notify();
        },
        async saveProfile(input) {
            if (!session)
                throw new ApiError('Tu dois être connecté.');
            if (!pseudoIsClean(input.pseudo))
                throw new ApiError('Ce pseudo n’est pas accepté. Choisis-en un autre.');
            const taken = data.players.find((p) => p.id !== ME && p.pseudo.toLowerCase() === input.pseudo.toLowerCase());
            if (taken)
                throw new ApiError('Ce pseudo est déjà pris.');
            const fc = data.players.find((p) => p.id !== ME && p.friendCode === input.friendCode);
            if (fc)
                throw new ApiError('Ce code ami est déjà utilisé par un autre compte.');
            const existing = me();
            if (existing && existing.pseudo.toLowerCase() !== input.pseudo.trim().toLowerCase()) {
                if (!existing.pseudoMustChange && nextPseudoChange(existing.pseudoChangedAt))
                    throw new ApiError('Tu as déjà changé de pseudo il y a moins de 3 mois.');
                existing.pseudoChangedAt = new Date().toISOString();
                existing.pseudoMustChange = false;
            }
            if (existing)
                Object.assign(existing, input);
            else
                data.players.push({
                    id: ME,
                    ...input,
                    createdAt: new Date().toISOString(),
                    peakXp: 0,
                    isAdmin: true,
                    banned: false,
                });
            // Aperçu : le compte de test arrive avec un temps sur les 48 circuits (médailles variées) pour tout essayer.
            if (!existing) {
                const r = rng(7);
                COURSES.forEach((c, i) => {
                    const gap = [0.008, 0.02, 0.04, 0.08, 0.15][i % 5] * (0.6 + r() * 0.4);
                    data.times.push({
                        id: data.nextId++, playerId: ME, courseId: c.id, timeMs: Math.round((REF_TIMES[c.id] || 100000) * (1 + gap)),
                        status: 'approved', proofUrl: null, videoUrl: null, videoOk: false,
                        createdAt: new Date(Date.now() - (48 - i) * 3600000 * 5).toISOString(), reviewNote: null,
                    });
                });
            }
            notify();
        },
        async submitTime(input) {
            if (!me())
                throw new ApiError('Termine ton inscription avant de poster un temps.');
            const rank = await api.previewRank(input.courseId, input.timeMs);
            const needsProof = rank <= PROOF_RANK;
            if (needsProof && !input.photo)
                throw new ApiError('Une photo est obligatoire pour entrer dans le top 10.');
            data.times.push({
                id: data.nextId++,
                playerId: ME,
                courseId: input.courseId,
                timeMs: input.timeMs,
                status: needsProof ? 'pending' : 'approved',
                proofUrl: input.photo ? URL.createObjectURL(input.photo) : null,
                videoUrl: input.videoUrl,
                createdAt: new Date().toISOString(),
                reviewNote: null,
            });
            notify();
            return { status: needsProof ? 'pending' : 'approved', rank };
        },
        async getWallet() {
            return delay(me() ? wallet() : null);
        },
        async claimSuccesses(ids) {
            if (!me())
                return delay(0);
            let n = 0;
            for (const id of ids)
                if (SUCCESS_BY_ID[id] && !purse.claimed.has(id)) {
                    purse.claimed.add(id);
                    n += SUCCESS_COINS[SUCCESS_BY_ID[id].rar];
                }
            if (n)
                notify();
            return delay(n);
        },
        async claimDaily() {
            if (!me())
                return delay({ coins: 0, streak: 0 });
            const l = loyaltyFromDays(purse.days, purse.claimedDay === today(), today());
            if (l.claimedToday)
                return delay({ coins: 0, streak: l.streak });
            purse.claimedDay = today();
            const coins = chestCoins(l.streak, l.totalDays);
            purse.daily += coins;
            notify();
            return delay({ coins, streak: l.streak });
        },
        async getLoyalty() {
            if (!me())
                return delay(null);
            if (!purse.days.includes(today()))
                purse.days.push(today());
            return delay(loyaltyFromDays(purse.days, purse.claimedDay === today(), today()));
        },
        async buyBanner(id) {
            const b = BANNER_BY_ID[id];
            if (!b || !me())
                throw new ApiError('Bannière introuvable.');
            const { featured, slots, mythic } = shopItems();
            if (![...featured, ...slots, mythic].includes(b))
                throw new ApiError('Cette bannière n’est plus en vente.');
            const w = wallet();
            if (w.owned.includes(id))
                throw new ApiError('Tu as déjà cette bannière.');
            if (w.coursesPlayed < MIN_COURSES[b.rar])
                throw new ApiError(`Il faut un temps sur ${MIN_COURSES[b.rar]} circuits pour l’acheter.`);
            if (w.coins < PRICE[b.rar])
                throw new ApiError('Pas assez de jetons.');
            purse.spent += PRICE[b.rar];
            purse.owned.push(id);
            purse.bought.push({ bannerId: id, boughtAt: new Date().toISOString() });
            notify();
            return delay(undefined);
        },
        async buyTitle(courseId) {
            if (!me() || !RECORD_TITLES[courseId])
                throw new ApiError('Titre introuvable.');
            if (!titleSlots().includes(courseId))
                throw new ApiError('Ce titre n’est plus en vente.');
            const w = wallet();
            if (w.titles.includes(courseId))
                throw new ApiError('Tu as déjà ce titre.');
            if (!w.played.includes(courseId))
                throw new ApiError('Poste d’abord un temps sur ce circuit.');
            if (w.coins < TITLE_PRICE)
                throw new ApiError('Pas assez de jetons.');
            purse.spent += TITLE_PRICE;
            purse.titles.push(courseId);
            notify();
            return delay(undefined);
        },
        async equipBanner(id) {
            if (!purse.owned.includes(id))
                throw new ApiError('Tu n’as pas encore cette bannière.');
            if (purse.equipped !== id)
                purse.bannerChanges++;
            purse.equipped = id;
            notify();
            return delay(undefined);
        },
        async getProgress(id) {
            const p = data.players.find((x) => x.id === id);
            if (!p)
                return delay(null);
            const times = data.times
                .filter((t) => t.playerId === id && t.status === 'approved')
                .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
                .map((t) => ({ courseId: t.courseId, timeMs: t.timeMs, createdAt: t.createdAt, video: !!(t.videoUrl && t.videoOk) }));
            if (id === ME) {
                const w = wallet();
                return delay({
                    times, purchases: [...purse.bought], visitDays: purse.days.length, bestStreak: purse.days.length, bestWeekStreak: purse.days.length ? 1 : 0,
                    maxCoins: Math.max(w.coins, ...purse.bought.map(() => w.coins)),
                    events: {
                        ...Object.fromEntries(Object.entries(purse.events).map(([k, v]) => [k, v.size])),
                        self_view: purse.selfViews, banner_change: purse.bannerChanges,
                    },
                    secrets: [...purse.secrets], titleId: purse.title, showcase: [...purse.showcase], titles: [...purse.titles],
                    // Souvenirs pour l'aperçu : Nyko a été Empereur et Seigneur un moment.
                    lostTitles: [
                        { title: 't:Seigneur', since: '2026-11-10T19:00:00Z', until: '2026-11-28T21:30:00Z' },
                        { title: 't:Empereur', since: '2026-11-03T18:00:00Z', until: '2026-11-20T20:15:00Z' },
                    ],
                });
            }
            // Les faux joueurs : un peu de fidélité et un titre au hasard (le site ne montre que ce qui est vraiment débloqué).
            const i = Number(id.slice(1));
            const titleChoices = ['t:Empereur', 't:Champion', 't:Virtuose', 't:Le Métronome', 'c:' + (times[0]?.courseId ?? ''), 't:Touche-à-tout', 't:Rookie'];
            return delay({
                times, purchases: [], visitDays: 20 + ((i * 37) % 90), bestStreak: 5 + ((i * 13) % 40), bestWeekStreak: 3 + ((i * 7) % 20),
                maxCoins: 300 + ((i * 211) % 4000), events: {}, secrets: [], titles: times[0] ? [times[0].courseId] : [],
                titleId: titleChoices[i % titleChoices.length],
                showcase: [['perfection', 'grand-chelem', 'arc'], ['tour-complet', 'mois', 'coupe-doree'], ['premier-or', 'semaine', 'tirelire'], ['legende-retro', 'quinzaine', 'diamant-brut']][i % 4],
            });
        },
        async setTitle(id) {
            purse.title = id;
            notify();
            return delay(undefined);
        },
        async setShowcase(ids) {
            purse.showcase = ids.slice(0, 3);
            notify();
            return delay(undefined);
        },
        async trackEvent(kind, key) {
            var _a, _b, _c;
            if (!me())
                return;
            if (kind === 'secret' && key)
                purse.secrets.add(key);
            else if (kind === 'self_view')
                purse.selfViews = Math.min(50, purse.selfViews + 1);
            else if (kind === 'shop_day')
                ((_a = purse.events).shop_day ?? (_a.shop_day = new Set())).add(today());
            else if (kind === 'champi') {
                const s = ((_b = purse.events).champi ?? (_b.champi = new Set()));
                if (s.size < 3)
                    s.add(String(s.size + 1));
            }
            else if (key && key !== ME)
                ((_c = purse.events)[kind] ?? (_c[kind] = new Set())).add(key);
        },
        async sendFeedback(kind, message, page) {
            feedback.unshift({ id: Date.now(), kind, message: message.slice(0, 1000), page, pseudo: 'Nyko', createdAt: new Date().toISOString() });
            return delay(undefined);
        },
        async listFeedback() {
            return delay([...feedback]);
        },
        async closeFeedback(id) {
            const i = feedback.findIndex((f) => f.id === id);
            if (i >= 0)
                feedback.splice(i, 1);
            return delay(undefined);
        },
        async forceRename(playerId) {
            const p = data.players.find((x) => x.id === playerId);
            if (!p)
                throw new ApiError('Joueur introuvable.');
            p.pseudo = 'Pilote-' + playerId.replace(/-/g, '').slice(0, 6).toUpperCase();
            p.pseudoMustChange = true;
            p.pseudoChangedAt = null;
            notify();
            return delay(undefined);
        },
        async banPlayer(playerId, reason) {
            if (!reason.trim())
                throw new ApiError('Écris en quelques mots pourquoi tu bannis ce joueur.');
            const p = data.players.find((x) => x.id === playerId);
            if (!p)
                throw new ApiError('Joueur introuvable.');
            p.banned = true;
            bans.set(playerId, { reason: reason.trim(), by: 'Nyko', at: new Date().toISOString(), confirmed: true });
            mods.delete(playerId);
            notify();
            return delay(undefined);
        },
        async decideBan(playerId, keep) {
            const p = data.players.find((x) => x.id === playerId);
            const b = bans.get(playerId);
            if (!p || !b)
                throw new ApiError('Joueur introuvable.');
            if (keep)
                b.confirmed = true;
            else {
                p.banned = false;
                bans.delete(playerId);
            }
            notify();
            return delay(undefined);
        },
        async listBans() {
            return delay([...bans].map(([id, b]) => ({ id, pseudo: data.players.find((p) => p.id === id)?.pseudo ?? '?', reason: b.reason, byPseudo: b.by, bannedAt: b.at, confirmed: b.confirmed }))
                .sort((a, b) => Number(a.confirmed) - Number(b.confirmed)));
        },
        async setModerator(playerId, on) {
            if (on)
                mods.add(playerId);
            else
                mods.delete(playerId);
            return delay(undefined);
        },
        async listModerators() {
            return delay([...mods].map((id) => ({ id, pseudo: data.players.find((p) => p.id === id)?.pseudo ?? '?' })));
        },
        async listVideos() {
            return delay(data.times
                .filter((t) => t.videoUrl && !t.videoOk && t.status !== 'rejected')
                .map((t) => {
                const p = data.players.find((x) => x.id === t.playerId);
                return { id: t.id, courseId: t.courseId, timeMs: t.timeMs, playerId: p.id, pseudo: p.pseudo, country: p.country, videoUrl: t.videoUrl, createdAt: t.createdAt };
            }));
        },
        async reviewVideo(id, ok) {
            const t = data.times.find((x) => x.id === id);
            if (t) {
                if (ok)
                    t.videoOk = true;
                else
                    t.videoUrl = null;
            }
            notify();
            return delay(undefined);
        },
        async listPending() {
            return delay(data.times
                .filter((t) => t.status === 'pending')
                .sort((a, b) => a.courseId.localeCompare(b.courseId) || a.timeMs - b.timeMs)
                .map((t) => {
                const p = data.players.find((x) => x.id === t.playerId);
                return { id: t.id, courseId: t.courseId, timeMs: t.timeMs, playerId: p.id, pseudo: p.pseudo, country: p.country, proofUrl: t.proofUrl, videoUrl: t.videoUrl, createdAt: t.createdAt };
            }));
        },
        async reviewTime(id, approve, note) {
            const t = data.times.find((x) => x.id === id);
            if (t && approve && data.times.some((o) => o.status === 'pending' && o.courseId === t.courseId && o.timeMs < t.timeMs))
                throw new ApiError("Un temps plus rapide attend sur ce circuit : vérifie-le d'abord.");
            if (t) {
                t.status = approve ? 'approved' : 'rejected';
                t.reviewNote = note;
            }
            notify();
        },
    };
    // Aperçu (demande de Nicolas, 2026-12-04) : on arrive déjà connecté en tant que Nyko, avec beaucoup de jetons,
    // un temps sur les 48 circuits, une partie des bannières et des titres, et une série de visites.
    // Le reste de la boutique reste à acheter pour pouvoir tester. « Se déconnecter » marche toujours.
    session = { userId: ME, email: null, profile: null };
    void api.saveProfile({ pseudo: 'Nyko', country: 'FR', friendCode: 'SW-1111-2222-3333', youtubeUrl: 'https://www.youtube.com/@NYKOMKX', twitchUrl: 'https://www.twitch.tv/nykomkx', mkcUrl: null });
    purse.bonus = 50000;
    const gift = BANNERS.filter((b) => b.id !== DEFAULT_BANNER && b.rar !== 'mythique').filter((_, i) => i % 2 === 0).slice(0, 16);
    gift.forEach((b, i) => {
        purse.owned.push(b.id);
        purse.bought.push({ bannerId: b.id, boughtAt: new Date(Date.now() - (20 - i) * 86400000).toISOString() });
        purse.spent += PRICE[b.rar];
    });
    purse.equipped = gift.find((b) => b.rar === 'legendaire')?.id ?? gift[0]?.id ?? DEFAULT_BANNER;
    COURSES.filter((_, i) => i % 3 === 0).forEach((c) => { purse.titles.push(c.id); purse.spent += TITLE_PRICE; });
    purse.title = 'c:peach-stadium';
    if (!purse.titles.includes('peach-stadium'))
        purse.titles.push('peach-stadium');
    // Aperçu : 29 jours de visite avant aujourd'hui, série de 6 jours, coffre du jour pas encore ouvert (le 7e jour et le palier des 30 jours tombent ensemble).
    for (let i = 30; i >= 1; i--)
        if (i !== 7)
            purse.days.push(shiftDay(today(), -i));
    purse.daily = 150;
    ['chez-nyko', 'egare', 'coucou'].forEach((k) => purse.secrets.add(k));
    purse.showcase = ['coucou', 'premier-or', 'semaine'];
    return api;
}
/* Fausse photo de preuve pour l'aperçu (aucune image du jeu) : un écran sombre avec le temps. */
function fakeProof(ms) {
    const m = Math.floor(ms / 60000), sec = Math.floor((ms % 60000) / 1000), mil = ms % 1000;
    const t = `${m}:${String(sec).padStart(2, '0')}.${String(mil).padStart(3, '0')}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2a6b"/><stop offset="1" stop-color="#5a1f6e"/></linearGradient></defs><rect width="480" height="270" fill="url(#g)"/><circle cx="400" cy="60" r="90" fill="#ffffff10"/><text x="240" y="120" font-family="Arial" font-size="20" fill="#ffffffaa" text-anchor="middle">PHOTO DE PREUVE (aperçu)</text><text x="240" y="175" font-family="Arial" font-weight="bold" font-size="54" fill="#ffd34d" text-anchor="middle">${t}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
