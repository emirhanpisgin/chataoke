/**
 * Spotify search ranking is relevance-ranked, not literal. A bare title such
 * as "blinding lights" can return a more popular unrelated track first, so the
 * first item is not safe to queue. Score title/artist matches locally and keep
 * provider order only as the fallback when nothing matches.
 */

export interface SearchTrack {
    uri?: string;
    name?: string;
    artists?: Array<{ name?: string }>;
    popularity?: number;
    is_playable?: boolean;
}

function normalizeTokens(value: string): string[] {
    return value
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
}

export function selectBestTrack<T extends SearchTrack>(
    query: string,
    tracks: readonly T[]
): T | null {
    if (tracks.length === 0) return null;

    const queryTokens = normalizeTokens(query);
    if (queryTokens.length === 0) return tracks[0];

    const queryText = queryTokens.join(" ");
    let best: T | null = null;
    let bestScore = Number.NEGATIVE_INFINITY;
    let matched = false;

    for (const track of tracks) {
        const titleTokens = normalizeTokens(track.name ?? "");
        const titleText = titleTokens.join(" ");
        const artistTokens = normalizeTokens(
            (track.artists ?? []).map((artist) => artist.name ?? "").join(" ")
        );

        let score = 0;
        if (titleText === queryText) {
            score += 1000;
        } else if (
            titleText &&
            (titleText.includes(queryText) || queryText.includes(titleText))
        ) {
            score += 200;
        }

        for (const token of queryTokens) {
            if (titleTokens.includes(token)) {
                score += 20;
                matched = true;
            }
            if (artistTokens.includes(token)) {
                score += 12;
                matched = true;
            }
        }

        const popularity = Number(track.popularity);
        if (Number.isFinite(popularity)) {
            score += Math.min(Math.max(popularity, 0), 100) / 100;
        }
        if (track.is_playable === false) {
            score -= 50;
        }

        if (score > bestScore) {
            best = track;
            bestScore = score;
        }
    }

    return matched ? best : tracks[0];
}
