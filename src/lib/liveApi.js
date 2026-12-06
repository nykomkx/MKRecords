// Mode réel : données stockées dans Supabase.
import { createClient } from '@supabase/supabase-js';
import { ApiError } from './types';
const ERRORS = {
    not_logged_in: 'Tu dois être connecté.',
    no_profile: 'Termine ton inscription avant de poster un temps.',
    banned: 'Ce compte est suspendu.',
    unknown_course: 'Circuit inconnu.',
    too_many: "Trop de temps envoyés aujourd'hui, réessaie demain.",
    bad_proof: 'Photo invalide.',
    not_a_pb: 'Tu as déjà un temps égal ou meilleur sur ce circuit.',
    proof_required: 'Une photo est obligatoire pour entrer dans le top 10.',
    pseudo_taken: 'Ce pseudo est déjà pris.',
    ban_reason_required: 'Écris en quelques mots pourquoi tu bannis ce joueur.',
    pseudo_refused: 'Ce pseudo n’est pas accepté. Choisis-en un autre.',
    pseudo_too_soon: 'Tu as déjà changé de pseudo il y a moins de 3 mois.',
    friend_code_taken: 'Ce code ami est déjà utilisé par un autre compte.',
    forbidden: "Tu n'as pas accès à cette page.",
    not_enough_coins: 'Pas assez de jetons.',
    not_in_shop: 'Cette bannière n’est plus en vente.',
    already_owned: 'Tu l’as déjà.',
    needs_time: 'Poste d’abord un temps sur ce circuit pour acheter son titre.',
    not_owned: 'Tu n’as pas encore cette bannière.',
    needs_courses: 'Il faut avoir posté un temps sur plus de circuits pour acheter cette bannière.',
    unknown_banner: 'Bannière introuvable.',
    review_faster_first: "Un temps plus rapide attend sur ce circuit : vérifie-le d'abord.",
};
function fail(error) {
    const key = Object.keys(ERRORS).find((k) => error?.message.includes(k));
    if (key)
        throw new ApiError(ERRORS[key]);
    if (error?.message.includes('profiles_pseudo'))
        throw new ApiError('Ce pseudo est déjà pris.');
    if (error?.message.includes('check constraint'))
        throw new ApiError('Une des informations est mal écrite.');
    throw new ApiError("Oups, quelque chose n'a pas marché. Réessaie dans un instant.");
}
/* eslint-disable @typescript-eslint/no-explicit-any */
export function createLiveApi(url, anonKey) {
    // Pas de verrou entre onglets : sur téléphone, un ancien onglet endormi pouvait le garder
    // et bloquer la connexion (retour de Discord sans être connecté, ou page blanche).
    const sb = createClient(url, anonKey, {
        // « pkce » : au retour de Discord ou du lien e-mail, l'adresse porte un simple code (?code=…)
        // que le site échange lui-même, au lieu de la connexion complète après le #.
        auth: { flowType: 'pkce', lock: async (_name, _timeout, fn) => fn() },
    });
    const proofUrl = (path) => (path ? sb.storage.from('proofs').getPublicUrl(path).data.publicUrl : null);
    const toEntry = (r) => ({
        timeId: r.time_id,
        courseId: r.course_id,
        rank: r.rank,
        points: r.points,
        timeMs: r.time_ms,
        playerId: r.player_id,
        pseudo: r.pseudo,
        country: r.country,
        peakXp: r.peak_xp,
        videoUrl: r.video_url,
        proofUrl: proofUrl(r.proof_path),
        createdAt: r.created_at,
    });
    const toRanked = (r) => ({
        id: r.id,
        pseudo: r.pseudo,
        country: r.country,
        score: r.score,
        peakXp: r.peak_xp,
        createdAt: r.created_at,
        youtubeUrl: r.youtube_url,
        twitchUrl: r.twitch_url,
        mkcUrl: r.mkc_url,
        position: r.position,
        coursesPlayed: r.courses_played,
        records: r.records,
        top10s: r.top10s,
    });
    const api = {
        mode: 'live',
        async getStats() {
            const [p, t] = await Promise.all([
                sb.from('player_summary').select('id', { count: 'exact', head: true }),
                sb.from('times').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
            ]);
            return { players: p.count ?? 0, times: t.count ?? 0, records: 0 };
        },
        async getGlobalRanking(limit = 100) {
            const { data, error } = await sb.from('player_summary').select('*').order('score', { ascending: false }).order('created_at').limit(limit);
            if (error)
                fail(error);
            return (data ?? []).map(toRanked);
        },
        async getCourseLeaderboard(courseId) {
            const { data, error } = await sb.from('course_leaderboard').select('*').eq('course_id', courseId).order('rank').order('created_at');
            if (error)
                fail(error);
            return (data ?? []).map(toEntry);
        },
        async getAllEntries() {
            const out = [];
            for (let from = 0;; from += 1000) {
                const { data, error } = await sb.from('course_leaderboard').select('*').order('time_id').range(from, from + 999);
                if (error)
                    fail(error);
                out.push(...(data ?? []).map(toEntry));
                if (!data || data.length < 1000)
                    break;
            }
            return out;
        },
        async getRecentRecords(limit = 6) {
            const { data, error } = await sb.from('course_leaderboard').select('*').eq('rank', 1).order('created_at', { ascending: false }).limit(limit);
            if (error)
                fail(error);
            return (data ?? []).map(toEntry);
        },
        async getPlayer(id) {
            const { data: p } = await sb
                .from('profiles')
                .select('id, pseudo, country, score, peak_xp, created_at, youtube_url, twitch_url, mkc_url, banner_id, avatar_url')
                .eq('id', id)
                .maybeSingle();
            if (!p)
                return null;
            const [entries, badges, summary, user] = await Promise.all([
                sb.from('course_leaderboard').select('*').eq('player_id', id),
                sb.from('player_badges').select('badge_id, earned_at').eq('player_id', id),
                sb.from('player_summary').select('position').eq('id', id).maybeSingle(),
                sb.auth.getUser(),
            ]);
            let myTimes = null;
            if (user.data.user?.id === id) {
                const { data } = await sb.from('times').select('id, course_id, time_ms, status, created_at, review_note').eq('player_id', id).order('created_at', { ascending: false });
                myTimes = (data ?? []).map((t) => ({ id: t.id, courseId: t.course_id, timeMs: t.time_ms, status: t.status, createdAt: t.created_at, reviewNote: t.review_note }));
            }
            return {
                player: { id: p.id, pseudo: p.pseudo, country: p.country, score: p.score, peakXp: p.peak_xp, createdAt: p.created_at, youtubeUrl: p.youtube_url, twitchUrl: p.twitch_url, mkcUrl: p.mkc_url, bannerId: p.banner_id, avatarUrl: p.avatar_url },
                position: summary.data?.position ?? null,
                entries: (entries.data ?? []).map(toEntry),
                badges: (badges.data ?? []).map((b) => ({ id: b.badge_id, earnedAt: b.earned_at })),
                myTimes,
            };
        },
        async previewRank(courseId, timeMs) {
            const { data, error } = await sb.rpc('preview_rank', { p_course: courseId, p_time_ms: timeMs });
            if (error)
                fail(error);
            return data;
        },
        async getSession() {
            const { data } = await sb.auth.getSession();
            const user = data.session?.user;
            if (!user)
                return null;
            const { data: prof } = await sb.rpc('my_profile');
            const p = prof;
            // Reprend la photo Discord (elle peut changer d'une connexion à l'autre).
            if (p)
                p.avatar_url = (await sb.rpc('sync_avatar')).data ?? null;
            const profile = p
                ? { id: p.id, pseudo: p.pseudo, country: p.country, score: p.score, peakXp: p.peak_xp, createdAt: p.created_at, youtubeUrl: p.youtube_url, twitchUrl: p.twitch_url, mkcUrl: p.mkc_url, avatarUrl: p.avatar_url, friendCode: p.friend_code, isAdmin: p.is_admin, isModerator: !!p.is_moderator, pseudoChangedAt: p.pseudo_changed_at ?? null, pseudoMustChange: !!p.pseudo_must_change }
                : null;
            return { userId: user.id, email: user.email ?? null, profile };
        },
        onAuthChange(cb) {
            const { data } = sb.auth.onAuthStateChange(() => cb());
            return () => data.subscription.unsubscribe();
        },
        async signInWithDiscord() {
            const { error } = await sb.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: window.location.origin } });
            if (error)
                fail(error);
        },
        async signInWithEmail(email) {
            const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
            if (error)
                fail(error);
        },
        async signOut() {
            await sb.auth.signOut();
        },
        async saveProfile(i) {
            const { error } = await sb.rpc('save_profile', {
                p_pseudo: i.pseudo,
                p_country: i.country,
                p_friend_code: i.friendCode,
                p_youtube: i.youtubeUrl ?? '',
                p_twitch: i.twitchUrl ?? '',
                p_mkc: i.mkcUrl ?? '',
            });
            if (error)
                fail(error);
            await sb.rpc('sync_avatar');
        },
        async submitTime(i) {
            let path = null;
            if (i.photo) {
                const { data: u } = await sb.auth.getUser();
                if (!u.user)
                    throw new ApiError('Tu dois être connecté.');
                path = `${u.user.id}/${i.courseId}-${Date.now()}.jpg`;
                const { error } = await sb.storage.from('proofs').upload(path, i.photo, { contentType: 'image/jpeg' });
                if (error)
                    throw new ApiError("La photo n'a pas pu être envoyée. Réessaie.");
            }
            const { data, error } = await sb.rpc('submit_time', { p_course: i.courseId, p_time_ms: i.timeMs, p_proof_path: path, p_video_url: i.videoUrl ?? '' });
            if (error)
                fail(error);
            const r = data;
            return { status: r.status, rank: r.rank };
        },
        async getWallet() {
            const { data, error } = await sb.rpc('my_wallet');
            if (error)
                fail(error);
            const w = data;
            if (!w)
                return null;
            return { coins: w.coins, owned: w.owned ?? [], equipped: w.equipped, coursesPlayed: w.courses_played, streak: w.streak, pendingVideos: w.pending_videos, played: w.played ?? [], titles: w.titles ?? [], paidToday: w.paid_today ?? 0 };
        },
        async claimSuccesses(ids) {
            // Le serveur recalcule lui-même les exploits du joueur avant de payer (fonction claim-exploits) :
            // la liste envoyée par le site sert seulement à éviter un appel inutile.
            if (!ids.length)
                return 0;
            const { data, error } = await sb.functions.invoke('claim-exploits', { body: {} });
            if (error)
                return 0;
            return data?.coins ?? 0;
        },
        async claimDaily() {
            const { data, error } = await sb.rpc('claim_daily');
            if (error)
                fail(error);
            const r = data;
            return { coins: r?.coins ?? 0, streak: r?.streak ?? 0 };
        },
        async getLoyalty() {
            // Compte la visite du jour (une fois par jour) et renvoie où en est le joueur.
            const { data, error } = await sb.rpc('record_visit');
            if (error)
                fail(error);
            const r = data;
            if (!r)
                return null;
            return { claimedToday: r.claimed_today, streak: r.streak, totalDays: r.total_days };
        },
        async buyBanner(id) {
            // La boutique du moment est calculée sur le site ; la base vérifie le prix, les jetons et les conditions.
            const { error } = await sb.rpc('buy_banner', { p_banner: id });
            if (error)
                fail(error);
        },
        async buyTitle(courseId) {
            const { error } = await sb.rpc('buy_title', { p_course: courseId });
            if (error)
                fail(error);
        },
        async equipBanner(id) {
            const { error } = await sb.rpc('equip_banner', { p_banner: id });
            if (error)
                fail(error);
        },
        async getProgress(id) {
            const [{ data, error }, lost] = await Promise.all([
                sb.rpc('player_progress', { p_player: id }),
                sb.rpc('lost_titles', { p_player: id }),
            ]);
            if (error)
                fail(error);
            if (!data)
                return null;
            return { ...data, lostTitles: lost.data ?? [] };
        },
        async setTitle(id) {
            const { error } = await sb.rpc('set_title', { p_title: id ?? '' });
            if (error)
                fail(error);
        },
        async setShowcase(ids) {
            const { error } = await sb.rpc('set_showcase', { p_ids: ids });
            if (error)
                fail(error);
        },
        async trackEvent(kind, key) {
            await sb.rpc('track_event', { p_kind: kind, p_key: key ?? null });
        },
        async sendFeedback(kind, message, page) {
            const { error } = await sb.rpc('send_feedback', { p_kind: kind, p_message: message, p_page: page });
            if (error)
                fail(error);
        },
        async listFeedback() {
            const { data, error } = await sb.rpc('list_feedback');
            if (error)
                fail(error);
            return (data ?? []).map((r) => ({ id: r.id, kind: r.kind, message: r.message, page: r.page, pseudo: r.pseudo, createdAt: r.created_at }));
        },
        async closeFeedback(id) {
            const { error } = await sb.rpc('close_feedback', { p_id: id });
            if (error)
                fail(error);
        },
        async forceRename(playerId) {
            const { error } = await sb.rpc('force_rename', { p_player: playerId });
            if (error)
                fail(error);
        },
        async banPlayer(playerId, reason) {
            const { error } = await sb.rpc('ban_player', { p_player: playerId, p_reason: reason });
            if (error)
                fail(error);
        },
        async decideBan(playerId, keep) {
            const { error } = await sb.rpc('decide_ban', { p_player: playerId, p_keep: keep });
            if (error)
                fail(error);
        },
        async listBans() {
            const { data, error } = await sb.rpc('list_bans');
            if (error)
                fail(error);
            return (data ?? []).map((r) => ({ id: r.id, pseudo: r.pseudo, reason: r.reason, byPseudo: r.by_pseudo, bannedAt: r.banned_at, confirmed: r.confirmed }));
        },
        async setModerator(playerId, on) {
            const { error } = await sb.rpc('set_moderator', { p_player: playerId, p_on: on });
            if (error)
                fail(error);
        },
        async listModerators() {
            const { data, error } = await sb.rpc('list_moderators');
            if (error)
                fail(error);
            return (data ?? []);
        },
        async listVideos() {
            const { data, error } = await sb.rpc('list_videos');
            if (error)
                fail(error);
            return (data ?? []).map((t) => ({ id: t.id, courseId: t.course_id, timeMs: t.time_ms, playerId: t.player_id, pseudo: t.pseudo, country: t.country, videoUrl: t.video_url, createdAt: t.created_at }));
        },
        async reviewVideo(id, ok) {
            const { error } = await sb.rpc('review_video', { p_id: id, p_ok: ok });
            if (error)
                fail(error);
        },
        async listPending() {
            const { data, error } = await sb.rpc('list_pending');
            if (error)
                fail(error);
            return (data ?? []).map((t) => ({ id: t.id, courseId: t.course_id, timeMs: t.time_ms, playerId: t.player_id, pseudo: t.pseudo, country: t.country, proofUrl: proofUrl(t.proof_path), videoUrl: t.video_url, createdAt: t.created_at }));
        },
        async reviewTime(id, approve, note) {
            const { error } = await sb.rpc('review_time', { p_id: id, p_approve: approve, p_note: note });
            if (error)
                fail(error);
        },
    };
    return api;
}
