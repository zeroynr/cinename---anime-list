import { ANIME_CORPUS } from "./corpus";
import { STKIDocument } from "./types";

export type SuggestionType = "history" | "anime" | "query" | "genre" | "theme" | "trending";

export interface SearchSuggestionItem {
    id: string;
    type: SuggestionType;
    title: string;
    subtitle?: string;
    query: string; // The query string to search for when clicked
    matchedPrefix?: string;
    completionText?: string;
    mal_id?: number;
    image_url?: string;
    score?: number | null;
    year?: number | null;
    animeType?: string | null;
    genres?: string[];
}

const SEARCH_HISTORY_KEY = "sorai_search_history_v1";
const MAX_HISTORY_ITEMS = 8;

/**
 * Retrieve recent search queries from localStorage.
 */
export function getSearchHistory(): string[] {
    if (typeof window === "undefined") return [];
    try {
        const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
    } catch {
        return [];
    }
}

/**
 * Add a query to search history in localStorage.
 */
export function addSearchHistory(query: string): void {
    if (typeof window === "undefined") return;
    const clean = query.trim();
    if (!clean || clean.length < 2) return;

    try {
        const history = getSearchHistory().filter((item) => item.toLowerCase() !== clean.toLowerCase());
        history.unshift(clean);
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS)));
    } catch (e) {
        console.warn("Could not save search history", e);
    }
}

/**
 * Remove a specific query from search history.
 */
export function removeSearchHistory(query: string): void {
    if (typeof window === "undefined") return;
    try {
        const history = getSearchHistory().filter((item) => item.toLowerCase() !== query.toLowerCase());
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history));
    } catch (e) {
        console.warn("Could not remove search history", e);
    }
}

/**
 * Clear all search history.
 */
export function clearAllSearchHistory(): void {
    if (typeof window === "undefined") return;
    try {
        localStorage.removeItem(SEARCH_HISTORY_KEY);
    } catch (e) {
        console.warn("Could not clear search history", e);
    }
}

// Curated Popular / Trending search suggestions
const TRENDING_SUGGESTIONS: Array<{ query: string; subtitle: string; category?: string }> = [
    { query: "Frieren: Beyond Journey's End", subtitle: "Top Rated • Fantasi Petualangan", category: "Trending" },
    { query: "Attack on Titan", subtitle: "Aksi Spektakuler • Shingeki no Kyojin", category: "Trending" },
    { query: "Steins;Gate", subtitle: "Sci-Fi • Penjelajahan Waktu", category: "Trending" },
    { query: "Solo Leveling", subtitle: "Aksi Dungeon • Shadow Monarch", category: "Trending" },
    { query: "Cyberpunk: Edgerunners", subtitle: "Sci-Fi Distopia • Night City", category: "Trending" },
    { query: "Jujutsu Kaisen", subtitle: "Dark Fantasy • Roh Kutukan", category: "Trending" },
    { query: "Fullmetal Alchemist: Brotherhood", subtitle: "Petualangan Klasik • Alkimia", category: "Trending" },
    { query: "Bocchi the Rock!", subtitle: "Musik • Band Komedi", category: "Trending" },
];

/**
 * Generate Google-style intelligent search recommendations.
 * Combines:
 * 1. User History (if matches or on empty input)
 * 2. Direct Anime entity matches (with poster thumbnail, score, year)
 * 3. Title/Query autocomplete suggestions with bold completion
 * 4. Genre / Theme suggestions
 * 5. Trending suggestions when input is empty
 */
export function getSearchRecommendations(
    input: string,
    history: string[] = [],
    corpus: STKIDocument[] = ANIME_CORPUS,
    options: { maxItems?: number } = {}
): SearchSuggestionItem[] {
    const rawTrimmed = input.trim();
    const queryLower = rawTrimmed.toLowerCase();
    const maxItems = options.maxItems || 8;

    // SCENARIO 1: Empty input -> Show Search History & Trending Suggestions (like Google focus state)
    if (!queryLower) {
        const results: SearchSuggestionItem[] = [];

        // 1. Add recent search history
        for (const hist of history.slice(0, 4)) {
            results.push({
                id: `hist-${hist}`,
                type: "history",
                title: hist,
                subtitle: "Riwayat Penelusuran",
                query: hist,
            });
        }

        // 2. Add trending / popular anime searches
        for (const trend of TRENDING_SUGGESTIONS) {
            if (results.length >= maxItems) break;
            if (!results.some((r) => r.query.toLowerCase() === trend.query.toLowerCase())) {
                results.push({
                    id: `trend-${trend.query}`,
                    type: "trending",
                    title: trend.query,
                    subtitle: trend.subtitle,
                    query: trend.query,
                });
            }
        }

        return results.slice(0, maxItems);
    }

    // SCENARIO 2: User has typed something -> Intelligent Predictive Autocomplete & Entities
    const suggestions: SearchSuggestionItem[] = [];

    // 1. Matching History first (Google shows matching recent queries with clock icon)
    for (const hist of history) {
        if (hist.toLowerCase().includes(queryLower)) {
            suggestions.push({
                id: `hist-${hist}`,
                type: "history",
                title: hist,
                subtitle: "Riwayat Pencarian Anda",
                query: hist,
                matchedPrefix: queryLower,
            });
            if (suggestions.length >= 2) break;
        }
    }

    // 2. Direct Anime Entities (Matches with high relevance -> rich cards like Google Instant Entity)
    const directAnimeMatches: Array<{ doc: STKIDocument; priority: number; matchedField: string }> = [];

    for (const doc of corpus) {
        const titleLower = doc.title.toLowerCase();
        const engLower = (doc.title_english || "").toLowerCase();
        const japLower = (doc.title_japanese || "").toLowerCase();

        // Exact match or prefix match on title
        if (titleLower === queryLower || engLower === queryLower) {
            directAnimeMatches.push({ doc, priority: 100, matchedField: doc.title });
        } else if (titleLower.startsWith(queryLower)) {
            directAnimeMatches.push({ doc, priority: 80, matchedField: doc.title });
        } else if (engLower.startsWith(queryLower)) {
            directAnimeMatches.push({ doc, priority: 75, matchedField: doc.title_english || doc.title });
        } else if (titleLower.includes(` ${queryLower}`) || engLower.includes(` ${queryLower}`)) {
            directAnimeMatches.push({ doc, priority: 60, matchedField: doc.title });
        } else if (titleLower.includes(queryLower) || engLower.includes(queryLower) || japLower.includes(queryLower)) {
            directAnimeMatches.push({ doc, priority: 40, matchedField: doc.title });
        }
    }

    // Sort by priority and score
    directAnimeMatches.sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        return (b.doc.score || 0) - (a.doc.score || 0);
    });

    // Add top 2-3 direct anime matches as entity preview cards
    const topAnimes = directAnimeMatches.slice(0, 3);
    for (const match of topAnimes) {
        const doc = match.doc;
        const sub = [doc.type || "Anime", doc.year ? String(doc.year) : null, doc.genres?.slice(0, 2).join(", ")]
            .filter(Boolean)
            .join(" • ");

        suggestions.push({
            id: `anime-${doc.mal_id}`,
            type: "anime",
            title: doc.title,
            subtitle: sub,
            query: doc.title,
            mal_id: doc.mal_id,
            image_url: doc.image_url,
            score: doc.score,
            year: doc.year,
            animeType: doc.type,
            genres: doc.genres,
        });
    }

    // 3. Query Autocomplete Suggestions (Text completions with bold prefix/remaining)
    // Gather candidate phrases from anime titles and English titles
    const candidatePhrases: Set<string> = new Set();

    for (const match of directAnimeMatches) {
        candidatePhrases.add(match.doc.title);
        if (match.doc.title_english && match.doc.title_english !== match.doc.title) {
            candidatePhrases.add(match.doc.title_english);
        }
    }

    // Also gather matching genres or themes
    const matchingGenres: Set<string> = new Set();
    for (const doc of corpus) {
        for (const g of doc.genres || []) {
            if (g.toLowerCase().includes(queryLower)) {
                matchingGenres.add(g);
            }
        }
        for (const t of doc.themes || []) {
            if (t.toLowerCase().includes(queryLower)) {
                matchingGenres.add(t);
            }
        }
    }

    // Add candidate phrases as text suggestions
    for (const phrase of Array.from(candidatePhrases)) {
        if (suggestions.length >= maxItems) break;

        // Skip if already in anime previews with same title
        if (suggestions.some((s) => s.type === "anime" && s.title.toLowerCase() === phrase.toLowerCase())) {
            continue;
        }

        let matchedPrefix = "";
        let completionText = phrase;

        if (phrase.toLowerCase().startsWith(queryLower)) {
            matchedPrefix = phrase.slice(0, queryLower.length);
            completionText = phrase.slice(queryLower.length);
        }

        suggestions.push({
            id: `query-${phrase}`,
            type: "query",
            title: phrase,
            subtitle: "Pencarian Anime",
            query: phrase,
            matchedPrefix,
            completionText,
        });
    }

    // 4. Add Matching Genres / Themes
    for (const tag of Array.from(matchingGenres)) {
        if (suggestions.length >= maxItems) break;
        suggestions.push({
            id: `tag-${tag}`,
            type: "genre",
            title: `${tag} Anime`,
            subtitle: "Kategori & Tema Cerita",
            query: tag,
        });
    }

    // 5. If we still have slots and no exact match, add semantic query expansions
    if (suggestions.length < 4) {
        for (const trend of TRENDING_SUGGESTIONS) {
            if (suggestions.length >= maxItems) break;
            if (
                trend.query.toLowerCase().includes(queryLower) &&
                !suggestions.some((s) => s.query.toLowerCase() === trend.query.toLowerCase())
            ) {
                suggestions.push({
                    id: `trend-${trend.query}`,
                    type: "trending",
                    title: trend.query,
                    subtitle: trend.subtitle,
                    query: trend.query,
                });
            }
        }
    }

    return suggestions.slice(0, maxItems);
}
