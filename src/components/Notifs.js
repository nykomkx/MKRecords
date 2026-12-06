import { useCallback, useEffect, useRef, useState } from 'react';
import { computeUnlocks } from '../lib/achievements';
import { api } from '../lib/api';
import { computeRankings } from '../lib/rankings';
/*
 * Pastilles de notification du menu du haut (Nicolas, 2026-12-05) :
 * - point rouge sur « Mon profil » quand le joueur a débloqué un titre, un exploit ou une bannière
 *   qu'il n'a pas encore vus ; il disparaît dès qu'il ouvre son profil ;
 * - point rouge avec un nombre sur « Modération » quand il y a des choses à vérifier.
 */
/** Demande aux pastilles de se mettre à jour tout de suite (après une action de modération, un achat…). */
export function refreshNotifs() {
    window.dispatchEvent(new Event('mk-notifs'));
}
const seenKey = (id) => `mk-vu-${id}`;
const PAUSE = 45000; // on ne recompte pas plus d'une fois toutes les 45 s en changeant de page
async function unlockedKeys(id) {
    const [d, progress, all] = await Promise.all([api.getPlayer(id), api.getProgress(id), api.getAllEntries()]);
    if (!d || !progress)
        return null;
    const u = computeUnlocks({ playerId: id, progress, entries: d.entries, allEntries: all, rankings: computeRankings(all) });
    return [
        ...[...u.titles].map((t) => 't:' + t),
        ...[...u.successes].map((s) => 's:' + s),
        ...progress.purchases.map((p) => 'b:' + p.bannerId),
    ];
}
function readSeen(id) {
    try {
        const raw = localStorage.getItem(seenKey(id));
        return raw ? new Set(JSON.parse(raw)) : null;
    }
    catch {
        return null;
    }
}
function saveSeen(id, keys) {
    try {
        localStorage.setItem(seenKey(id), JSON.stringify(keys));
    }
    catch { /* navigateur privé */ }
}
/** true quand le profil a du nouveau. */
export function useProfileDot(session, pathname) {
    const id = session?.profile?.id;
    const onProfile = !!id && pathname === `/joueur/${id}`;
    const [dot, setDot] = useState(false);
    const last = useRef(0);
    const check = useCallback(async (force) => {
        if (!id) {
            setDot(false);
            return;
        }
        if (!force && Date.now() - last.current < PAUSE)
            return;
        last.current = Date.now();
        try {
            const keys = await unlockedKeys(id);
            if (!keys)
                return;
            const seen = readSeen(id);
            // Première fois sur cet appareil : tout ce qu'il a déjà compte comme vu.
            if (!seen || window.location.pathname.endsWith(`/joueur/${id}`)) {
                saveSeen(id, keys);
                setDot(false);
                return;
            }
            setDot(keys.some((k) => !seen.has(k)));
        }
        catch { /* pas grave : on réessaiera à la page suivante */ }
    }, [id]);
    // Sur son propre profil : la pastille s'éteint tout de suite, et ce qu'il voit est noté comme vu.
    useEffect(() => {
        if (onProfile) {
            setDot(false);
            void check(true);
        }
        else
            void check(false);
    }, [pathname, onProfile, check]);
    useEffect(() => {
        const on = () => void check(true);
        window.addEventListener('mk-notifs', on);
        window.addEventListener('mk-profile-wave', on);
        return () => { window.removeEventListener('mk-notifs', on); window.removeEventListener('mk-profile-wave', on); };
    }, [check]);
    return dot && !onProfile;
}
/** Nombre de choses à vérifier dans Modération (0 si rien, ou si ce n'est pas un modérateur). */
export function useModerationCount(session, pathname) {
    const isAdmin = !!session?.profile?.isAdmin;
    const staff = isAdmin || !!session?.profile?.isModerator;
    const [n, setN] = useState(0);
    const last = useRef(0);
    const check = useCallback(async (force) => {
        if (!staff) {
            setN(0);
            return;
        }
        if (!force && Date.now() - last.current < PAUSE)
            return;
        last.current = Date.now();
        const count = async (p, keep = () => true) => {
            try {
                return (await p).filter(keep).length;
            }
            catch {
                return 0;
            }
        };
        const [photos, videos, retours, bans] = await Promise.all([
            count(api.listPending()),
            count(api.listVideos()),
            // Retours des testeurs et bannissements à confirmer : pour Nicolas seul.
            isAdmin ? count(api.listFeedback()) : 0,
            isAdmin ? count(api.listBans(), (b) => !b.confirmed) : 0,
        ]);
        setN(photos + videos + retours + bans);
    }, [staff, isAdmin]);
    useEffect(() => { void check(pathname === '/moderation'); }, [pathname, check]);
    useEffect(() => {
        const on = () => void check(true);
        window.addEventListener('mk-notifs', on);
        return () => window.removeEventListener('mk-notifs', on);
    }, [check]);
    return n;
}
