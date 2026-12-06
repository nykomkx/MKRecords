// Calcul des classements en mémoire (utilisé par le mode démo).
// En vrai, c'est la base de données qui fait ce calcul (voir supabase/migrations).
import { COURSES, CUPS } from './courses';
import { pointsForRank, VIDEO_BONUS } from './rules';
export function compute(players, times) {
    const pById = new Map(players.map((p) => [p.id, p]));
    const best = new Map();
    for (const t of times) {
        const p = pById.get(t.playerId);
        if (t.status !== 'approved' || !p || p.banned)
            continue;
        const key = `${t.playerId}|${t.courseId}`;
        const cur = best.get(key);
        if (!cur || t.timeMs < cur.timeMs || (t.timeMs === cur.timeMs && t.createdAt < cur.createdAt))
            best.set(key, t);
    }
    const byCourse = new Map();
    for (const c of COURSES)
        byCourse.set(c.id, []);
    for (const t of best.values()) {
        const p = pById.get(t.playerId);
        byCourse.get(t.courseId)?.push({
            timeId: t.id,
            courseId: t.courseId,
            rank: 0,
            points: 0,
            timeMs: t.timeMs,
            playerId: p.id,
            pseudo: p.pseudo,
            country: p.country,
            peakXp: 0,
            videoUrl: t.videoOk ? t.videoUrl : null,
            proofUrl: t.proofUrl,
            createdAt: t.createdAt,
        });
    }
    const scores = new Map();
    for (const p of players)
        scores.set(p.id, { score: 0, levelXp: 0 });
    for (const list of byCourse.values()) {
        list.sort((a, b) => a.timeMs - b.timeMs || a.createdAt.localeCompare(b.createdAt));
        list.forEach((e, i) => {
            e.rank = i > 0 && list[i - 1].timeMs === e.timeMs ? list[i - 1].rank : i + 1;
            e.points = pointsForRank(e.rank);
            const s = scores.get(e.playerId);
            s.score += e.points;
            s.levelXp += e.points + (e.videoUrl ? Math.round(e.points * VIDEO_BONUS) : 0);
        });
    }
    // Le niveau suit le meilleur score jamais atteint.
    for (const p of players)
        p.peakXp = Math.max(p.peakXp, scores.get(p.id).levelXp);
    for (const list of byCourse.values())
        for (const e of list)
            e.peakXp = pById.get(e.playerId).peakXp;
    const all = [...byCourse.values()].flat();
    const ranking = players
        .filter((p) => !p.banned && scores.get(p.id).score > 0)
        .map((p) => {
        const mine = all.filter((e) => e.playerId === p.id);
        return {
            id: p.id,
            pseudo: p.pseudo,
            country: p.country,
            createdAt: p.createdAt,
            youtubeUrl: p.youtubeUrl,
            twitchUrl: p.twitchUrl,
            mkcUrl: p.mkcUrl,
            score: scores.get(p.id).score,
            peakXp: p.peakXp,
            position: 0,
            coursesPlayed: mine.length,
            records: mine.filter((e) => e.rank === 1).length,
            top10s: mine.filter((e) => e.rank <= 10).length,
        };
    })
        .sort((a, b) => b.score - a.score || a.createdAt.localeCompare(b.createdAt));
    ranking.forEach((r, i) => (r.position = i > 0 && ranking[i - 1].score === r.score ? ranking[i - 1].position : i + 1));
    // Badges (état actuel ; la vraie base les garde pour toujours une fois gagnés).
    const badges = new Map();
    const pioneers = new Set([...players].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(0, 100).map((p) => p.id));
    for (const p of players) {
        const set = new Set();
        const mine = all.filter((e) => e.playerId === p.id);
        const ranks = new Map(mine.map((e) => [e.courseId, e.rank]));
        if (mine.length >= 1)
            set.add('premier_tour');
        if (mine.length >= 10)
            set.add('touriste');
        if (mine.length >= COURSES.length)
            set.add('grand_tour');
        if (mine.some((e) => e.rank <= 50))
            set.add('top50');
        if (mine.some((e) => e.rank <= 10))
            set.add('top10');
        if (mine.some((e) => e.rank <= 3))
            set.add('podium');
        if (mine.some((e) => e.rank === 1))
            set.add('record');
        if (mine.filter((e) => e.rank <= 10).length >= 10)
            set.add('collectionneur');
        if (CUPS.some((cup) => cup.courses.every((c) => (ranks.get(c) ?? 999) <= 10)))
            set.add('roi_coupe');
        const videos = times.filter((t) => t.playerId === p.id && t.status === 'approved' && t.videoUrl).length;
        if (videos >= 5)
            set.add('cameraman');
        if (pioneers.has(p.id))
            set.add('pionnier');
        badges.set(p.id, set);
    }
    return { byCourse, scores, ranking, badges };
}
