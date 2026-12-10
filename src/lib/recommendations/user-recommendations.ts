import { getAllLocalUserRatings } from "@/lib/rating/realtime-rating";
import { getAnimeByGenre, getAnimeRecommendations, getTopAnime } from "@/lib/jikan";
import { GENRE_FILTERS } from "@/constants/filters";
import { AnimeCardData, UserAnimeListItem } from "@/types/anime";
import { mapToCardData, deduplicateByMalId } from "@/lib/mappers";
import { ANIME_CORPUS } from "@/lib/stki/corpus";

export interface GenrePreference {
    id: number;
    name: string;
    weight: number;
    count: number;
    averageScore: number;
}

export interface UserPreferenceProfile {
    totalRated: number;
    topGenres: GenrePreference[];
    ratedMalIds: Set<number>;
    highestRatedAnime: Array<{
        mal_id: number;
        title: string;
        score: number;
        genres: string[];
        image_url?: string;
    }>;
}

export interface RecommendationShelf {
    id: string;
    title: string;
    subtitle: string;
    badge?: string;
    genreName?: string;
    items: AnimeCardData[];
}

export interface PersonalizedFeedResult {
    profile: UserPreferenceProfile;
    shelves: RecommendationShelf[];
    allRecommended: AnimeCardData[];
    hasRatedContent: boolean;
}

// Map genre names to Jikan genre IDs
const GENRE_NAME_TO_ID: Record<string, number> = {
    action: 1,
    adventure: 2,
    "avant garde": 5,
    "award winning": 46,
    comedy: 4,
    drama: 8,
    fantasy: 10,
    gourmet: 47,
    horror: 14,
    mystery: 7,
    romance: 22,
    "sci-fi": 24,
    "slice of life": 36,
    sports: 30,
    supernatural: 37,
    suspense: 41,
    shounen: 27,
    shoujo: 25,
    seinen: 42,
    josei: 43,
};

export function getGenreIdByName(name: string): number | null {
    const clean = name.toLowerCase().trim();
    if (GENRE_NAME_TO_ID[clean]) return GENRE_NAME_TO_ID[clean];
    const found = GENRE_FILTERS.find((g) => g.label.toLowerCase() === clean);
    return found && found.value !== "all" ? parseInt(found.value) : null;
}

/**
 * Builds the user's genre preference profile based on rated anime.
 */
export function getUserPreferenceProfile(
    supabaseItems: UserAnimeListItem[] = []
): UserPreferenceProfile {
    const localRatings = getAllLocalUserRatings();
    const ratedMalIds = new Set<number>();
    const genreScorePool: Record<
        string,
        { totalScore: number; weightedSum: number; count: number }
    > = {};

    const highRatedMap = new Map<
        number,
        {
            mal_id: number;
            title: string;
            score: number;
            genres: string[];
            image_url?: string;
        }
    >();

    // 1. Process local ratings
    for (const [malIdStr, record] of Object.entries(localRatings)) {
        const malId = Number(malIdStr);
        if (!record || typeof record.score !== "number") continue;
        ratedMalIds.add(malId);

        let genres: string[] = record.genres || [];
        // Fallback to ANIME_CORPUS if genres were not persisted in record
        if (genres.length === 0) {
            const match = ANIME_CORPUS.find((c) => c.mal_id === malId);
            if (match?.genres) genres = match.genres;
        }

        const title: string = record.title || `Anime #${malId}`;
        const imageUrl: string = record.image_url || "";

        // Process genre weights
        const score = record.score;
        const multiplier =
            score >= 9 ? 3.0 : score >= 8 ? 2.5 : score >= 7 ? 2.0 : score >= 6 ? 1.2 : 0.4;

        genres.forEach((g) => {
            const normalized = g.trim();
            if (!normalized) return;
            if (!genreScorePool[normalized]) {
                genreScorePool[normalized] = { totalScore: 0, weightedSum: 0, count: 0 };
            }
            genreScorePool[normalized].totalScore += score;
            genreScorePool[normalized].weightedSum += score * multiplier;
            genreScorePool[normalized].count += 1;
        });

        if (score >= 7) {
            highRatedMap.set(malId, {
                mal_id: malId,
                title,
                score,
                genres,
                image_url: imageUrl,
            });
        }
    }

    // 2. Process Supabase anime list (if user is logged in)
    for (const item of supabaseItems) {
        if (!item || typeof item.score !== "number") continue;
        ratedMalIds.add(item.mal_id);

        const score = item.score;
        let genres: string[] = [];
        const match = ANIME_CORPUS.find((c) => c.mal_id === item.mal_id);
        if (match?.genres) genres = match.genres;

        if (genres.length > 0) {
            const multiplier =
                score >= 9 ? 3.0 : score >= 8 ? 2.5 : score >= 7 ? 2.0 : score >= 6 ? 1.2 : 0.4;
            genres.forEach((g) => {
                const normalized = g.trim();
                if (!normalized) return;
                if (!genreScorePool[normalized]) {
                    genreScorePool[normalized] = { totalScore: 0, weightedSum: 0, count: 0 };
                }
                genreScorePool[normalized].totalScore += score;
                genreScorePool[normalized].weightedSum += score * multiplier;
                genreScorePool[normalized].count += 1;
            });
        }

        if (score >= 7 && !highRatedMap.has(item.mal_id)) {
            highRatedMap.set(item.mal_id, {
                mal_id: item.mal_id,
                title: item.anime_title,
                score,
                genres,
                image_url: item.anime_image_url || undefined,
            });
        }
    }

    // 3. Compile top genres sorted by average rating score descending, then count/weight
    const topGenres: GenrePreference[] = Object.entries(genreScorePool)
        .map(([name, data]) => {
            const id = getGenreIdByName(name) || 0;
            return {
                id,
                name,
                weight: Math.round(data.weightedSum * 10) / 10,
                count: data.count,
                averageScore: Math.round((data.totalScore / data.count) * 10) / 10,
            };
        })
        .filter((g) => g.id > 0)
        .sort((a, b) => {
            if (b.averageScore !== a.averageScore) {
                return b.averageScore - a.averageScore;
            }
            return b.weight - a.weight;
        });

    const highestRatedAnime = Array.from(highRatedMap.values()).sort(
        (a, b) => b.score - a.score
    );

    return {
        totalRated: ratedMalIds.size,
        topGenres,
        ratedMalIds,
        highestRatedAnime,
    };
}

/**
 * Fetches personalized YouTube-style recommendations based on user genre preferences.
 * Seamlessly combines ALL rated anime and top genres instead of letting the newest rating overwrite others.
 * All shelf items are strictly sorted by score/rating descending to ensure neat, organized presentation.
 * Formatted in multiples of 5 (10 items = 2 complete rows of 5 cards) to fit clean 5-column grids.
 */
export async function fetchPersonalizedRecommendations(
    profile: UserPreferenceProfile,
    showSensitive: boolean = false
): Promise<PersonalizedFeedResult> {
    const shelves: RecommendationShelf[] = [];
    const allCollected: AnimeCardData[] = [];
    const seenMalIds = new Set<number>(profile.ratedMalIds);

    // Target per shelf is 10 items (exactly 2 complete rows of 5 cards)
    const ITEMS_PER_SHELF = 10;

    // Case 1: User has rated anime & we identified their top genres
    if (profile.totalRated > 0 && profile.topGenres.length > 0) {
        const topGenres = profile.topGenres.slice(0, 3);
        const topGenre1 = topGenres[0];
        const topGenre2 = topGenres.length > 1 ? topGenres[1] : null;
        const topGenre3 = topGenres.length > 2 ? topGenres[2] : null;

        // Shelf 1: "Rekomendasi Untuk Anda" (Multi-Genre Combined Blended Shelf)
        // Combines anime from user's top genres into a single balanced shelf, sorted neatly by rating
        try {
            const genrePromises = topGenres.map((g, idx) =>
                getAnimeByGenre(g.id, 16, idx + 1, !showSensitive, undefined, "score", "desc").catch(() => null)
            );
            const genreResults = await Promise.all(genrePromises);

            const genreCardPools: AnimeCardData[][] = genreResults.map((res) =>
                (res?.data || [])
                    .filter((item) => !seenMalIds.has(item.mal_id))
                    .map(mapToCardData)
            );

            // Collect balanced candidate representations across top genres
            const candidatePool: AnimeCardData[] = [];
            const maxLen = Math.max(...genreCardPools.map((p) => p.length), 0);
            for (let i = 0; i < maxLen; i++) {
                for (let g = 0; g < genreCardPools.length; g++) {
                    const item = genreCardPools[g][i];
                    if (
                        item &&
                        !candidatePool.some((x) => x.mal_id === item.mal_id) &&
                        !seenMalIds.has(item.mal_id)
                    ) {
                        candidatePool.push(item);
                    }
                }
            }

            // CRITICAL: Urutkan rating secara rapi menurun (skor tertinggi ke terendah)
            candidatePool.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
            const forYouCombined = candidatePool.slice(0, ITEMS_PER_SHELF);
            forYouCombined.forEach((item) => seenMalIds.add(item.mal_id));

            if (forYouCombined.length > 0) {
                const genreLabels = topGenres.map((g) => g.name).join(", ");
                shelves.push({
                    id: "shelf-for-you",
                    title: "Rekomendasi Untuk Anda",
                    subtitle: `Kombinasi preferensi rating Anda pada genre ${genreLabels} (diurutkan rating tertinggi)`,
                    badge: "✨ Rekomendasi Teratas",
                    genreName: topGenre1.name,
                    items: forYouCombined,
                });
                allCollected.push(...forYouCombined);
            }
        } catch (e) {
            console.warn("Error fetching Shelf 1 combined recommendations:", e);
        }

        // Shelf 2: "Berdasarkan Gabungan Anime Favorit Anda" (Cross-Anime Collaborative Shelf)
        // Fetches recommendations for multiple rated anime (up to 3) and combines them neatly!
        if (profile.highestRatedAnime.length > 0) {
            const topRatedAnimes = profile.highestRatedAnime.slice(0, 3);
            try {
                const recPromises = topRatedAnimes.map((a) =>
                    getAnimeRecommendations(a.mal_id).catch(() => [])
                );
                const recResults = await Promise.all(recPromises);

                const candidateLists: AnimeCardData[][] = recResults.map((recs) =>
                    (recs || [])
                        .filter((r) => r.entry && !seenMalIds.has(r.entry.mal_id))
                        .map((r) => {
                            const corpusMatch = ANIME_CORPUS.find((c) => c.mal_id === r.entry.mal_id);
                            return {
                                mal_id: r.entry.mal_id,
                                title: r.entry.title,
                                image_url:
                                    r.entry.images?.jpg?.large_image_url ||
                                    r.entry.images?.jpg?.image_url ||
                                    "",
                                type: corpusMatch?.type || "TV",
                                year: corpusMatch?.year || null,
                                score: corpusMatch?.score || null,
                            };
                        })
                );

                // Collect recommendations across top rated anime
                const recPool: AnimeCardData[] = [];
                const maxRecLen = Math.max(...candidateLists.map((l) => l.length), 0);
                for (let i = 0; i < maxRecLen; i++) {
                    for (let c = 0; c < candidateLists.length; c++) {
                        const item = candidateLists[c][i];
                        if (
                            item &&
                            !recPool.some((x) => x.mal_id === item.mal_id) &&
                            !seenMalIds.has(item.mal_id)
                        ) {
                            recPool.push(item);
                        }
                    }
                }

                // Urutkan anime rekomendasi berdasarkan skor tertinggi
                recPool.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
                const combinedRecItems = recPool.slice(0, ITEMS_PER_SHELF);
                combinedRecItems.forEach((item) => seenMalIds.add(item.mal_id));

                if (combinedRecItems.length > 0) {
                    const titlesJoined = topRatedAnimes.map((a) => a.title).join(", ");
                    shelves.push({
                        id: "shelf-similar-combined",
                        title:
                            topRatedAnimes.length > 1
                                ? "Berdasarkan Gabungan Anime Favorit Anda"
                                : `Karena Anda Memberi Rating Tinggi pada ${topRatedAnimes[0].title}`,
                        subtitle:
                            topRatedAnimes.length > 1
                                ? `Rekomendasi anime pilihan dari anime favorit Anda: ${titlesJoined}`
                                : `Penggemar ${topRatedAnimes[0].title} (Rating Anda: ★${topRatedAnimes[0].score}) juga menyukai anime berikut`,
                        badge:
                            topRatedAnimes.length > 1
                                ? `🎯 Kombinasi ${topRatedAnimes.length} Anime Favorit`
                                : `★ Rating Anda: ${topRatedAnimes[0].score}/10`,
                        items: combinedRecItems,
                    });
                    allCollected.push(...combinedRecItems);
                }
            } catch (e) {
                console.warn("Error fetching combined anime recommendations:", e);
            }
        }

        // Shelf 3: "Karena Anda Menyukai [Top Genre 1]" - Diurutkan rapi berdasarkan rating
        try {
            if (topGenre1?.id) {
                const genreRes = await getAnimeByGenre(topGenre1.id, 20, 1, !showSensitive, undefined, "score", "desc");
                const genreItems = (genreRes.data || [])
                    .filter((item) => !seenMalIds.has(item.mal_id))
                    .map(mapToCardData)
                    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
                    .slice(0, ITEMS_PER_SHELF);

                genreItems.forEach((item) => {
                    seenMalIds.add(item.mal_id);
                    allCollected.push(item);
                });

                if (genreItems.length > 0) {
                    shelves.push({
                        id: `shelf-genre-${topGenre1.id}`,
                        title: `Karena Anda Menyukai ${topGenre1.name}`,
                        subtitle: `Anime dengan rating tertinggi dalam genre ${topGenre1.name} (Rata-rata skor Anda: ★${topGenre1.averageScore})`,
                        badge: `🔥 Top Genre #1`,
                        genreName: topGenre1.name,
                        items: genreItems,
                    });
                }
            }
        } catch (e) {
            console.warn("Error fetching Shelf 3 recommendations:", e);
        }

        // Shelf 4: "Berdasarkan Minat Anda pada [Top Genre 2]" - Diurutkan rapi berdasarkan rating
        if (topGenre2 && topGenre2.id) {
            try {
                const genreRes2 = await getAnimeByGenre(topGenre2.id, 20, 1, !showSensitive, undefined, "score", "desc");
                const genreItems2 = (genreRes2.data || [])
                    .filter((item) => !seenMalIds.has(item.mal_id))
                    .map(mapToCardData)
                    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
                    .slice(0, ITEMS_PER_SHELF);

                genreItems2.forEach((item) => {
                    seenMalIds.add(item.mal_id);
                    allCollected.push(item);
                });

                if (genreItems2.length > 0) {
                    shelves.push({
                        id: `shelf-genre-${topGenre2.id}`,
                        title: `Berdasarkan Minat Anda pada ${topGenre2.name}`,
                        subtitle: `Rekomendasi anime berating tinggi genre ${topGenre2.name} (Rata-rata skor Anda: ★${topGenre2.averageScore})`,
                        badge: `⚡ Top Genre #2`,
                        genreName: topGenre2.name,
                        items: genreItems2,
                    });
                }
            } catch (e) {
                console.warn("Error fetching Shelf 4 recommendations:", e);
            }
        }

        // Shelf 5: "Eksplorasi Genre [Top Genre 3]" - Diurutkan rapi berdasarkan rating
        if (topGenre3 && topGenre3.id) {
            try {
                const genreRes3 = await getAnimeByGenre(topGenre3.id, 20, 1, !showSensitive, undefined, "score", "desc");
                const genreItems3 = (genreRes3.data || [])
                    .filter((item) => !seenMalIds.has(item.mal_id))
                    .map(mapToCardData)
                    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
                    .slice(0, ITEMS_PER_SHELF);

                genreItems3.forEach((item) => {
                    seenMalIds.add(item.mal_id);
                    allCollected.push(item);
                });

                if (genreItems3.length > 0) {
                    shelves.push({
                        id: `shelf-genre-${topGenre3.id}`,
                        title: `Eksplorasi Genre ${topGenre3.name}`,
                        subtitle: `Anime pilihan berating tinggi genre ${topGenre3.name} sesuai preferensi Anda`,
                        badge: `🌟 Top Genre #3`,
                        genreName: topGenre3.name,
                        items: genreItems3,
                    });
                }
            } catch (e) {
                console.warn("Error fetching Shelf 5 recommendations:", e);
            }
        }
    }

    // Fallback if no shelves were created or user hasn't rated anything yet:
    // Curate from Top Popular anime, sorted neatly by rating
    if (shelves.length === 0) {
        try {
            const popularRes = await getTopAnime("bypopularity", 20, 1, undefined, !showSensitive);
            const popularItems = (popularRes.data || [])
                .map(mapToCardData)
                .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
                .slice(0, ITEMS_PER_SHELF);

            shelves.push({
                id: "shelf-trending-curated",
                title: "Rekomendasi Populer & Pilihan Kurator",
                subtitle: "Beri rating 1–10 pada anime yang telah Anda tonton untuk membuka feed rekomendasi personal!",
                badge: "🧭 Eksplorasi",
                items: popularItems,
            });

            allCollected.push(...popularItems);
        } catch {
            // Fail silently
        }
    }

    return {
        profile,
        shelves,
        allRecommended: deduplicateByMalId(allCollected),
        hasRatedContent: profile.totalRated > 0,
    };
}

