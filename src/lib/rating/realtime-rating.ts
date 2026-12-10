/**
 * Realtime Anime Rating Calculation Engine
 * 
 * Provides Bayesian / Weighted average recalculation when a user or community
 * rates an anime, providing instant, noticeable, and mathematically sound
 * real-time score updates across the application and between users via Supabase.
 */

import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export interface RatingCalculationResult {
    baseScore: number;
    baseScoredBy: number;
    userScore: number | null;
    calculatedScore: number;
    scoreDelta: number;
    displayScore: string;
    totalScoredBy: number;
    hasUserRated: boolean;
    communityVotesCount: number;
}

export interface UserRatingRecord {
    score: number;
    updatedAt: number;
    title?: string;
    image_url?: string;
    genres?: string[];
}

export interface CommunityRatingsData {
    scores: number[];
    average: number;
    count: number;
}

const RATINGS_STORAGE_KEY = "sorai_user_ratings_v1";
const RATING_CHANGE_EVENT = "sorai:rating-changed";

// Prior confidence weight (W0) determines how responsive the score is to user ratings.
// W0 = 20 allows user ratings to noticeably impact the calculated rating (e.g. +/- 0.05 - 0.25)
const PRIOR_WEIGHT = 20;

/**
 * Retrieve all local user ratings from localStorage.
 */
export function getAllLocalUserRatings(): Record<number, UserRatingRecord> {
    if (typeof window === "undefined") return {};
    try {
        const raw = localStorage.getItem(RATINGS_STORAGE_KEY);
        if (!raw) return {};
        return JSON.parse(raw) || {};
    } catch {
        return {};
    }
}

/**
 * Get the user's rating for a specific anime from localStorage.
 */
export function getLocalUserRating(malId: number): number | null {
    const all = getAllLocalUserRatings();
    return all[malId]?.score ?? null;
}

/**
 * Save or remove a user's rating in localStorage and broadcast the change.
 */
export function setLocalUserRating(
    malId: number,
    score: number | null,
    metadata?: {
        title?: string;
        image_url?: string;
        genres?: string[];
    }
): void {
    if (typeof window === "undefined") return;
    try {
        const all = getAllLocalUserRatings();
        const prevRecord = all[malId];
        const prevScore = prevRecord?.score ?? null;

        if (score === null) {
            delete all[malId];
        } else {
            all[malId] = {
                score,
                updatedAt: Date.now(),
                title: metadata?.title || prevRecord?.title,
                image_url: metadata?.image_url || prevRecord?.image_url,
                genres: metadata?.genres || prevRecord?.genres,
            };
        }

        localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(all));

        // Broadcast event for realtime reactivity in same tab and other components
        window.dispatchEvent(
            new CustomEvent(RATING_CHANGE_EVENT, {
                detail: {
                    malId,
                    score,
                    prevScore,
                    metadata: all[malId],
                },
            })
        );
    } catch (e) {
        console.warn("Could not save local user rating", e);
    }
}

/**
 * Fetch all community ratings for an anime from Supabase.
 */
export async function fetchCommunityRatings(malId: number): Promise<CommunityRatingsData> {
    if (!isSupabaseConfigured()) {
        const local = getLocalUserRating(malId);
        return {
            scores: local ? [local] : [],
            average: local ?? 0,
            count: local ? 1 : 0,
        };
    }

    try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
            .from("user_anime_list")
            .select("score")
            .eq("mal_id", malId)
            .not("score", "is", null);

        if (error || !data) {
            const local = getLocalUserRating(malId);
            return {
                scores: local ? [local] : [],
                average: local ?? 0,
                count: local ? 1 : 0,
            };
        }

        const scores = data
            .map((item: { score: number | null }) => item.score)
            .filter((s): s is number => typeof s === "number" && s >= 1 && s <= 10);

        const count = scores.length;
        const average = count > 0 ? scores.reduce((a, b) => a + b, 0) / count : 0;

        return {
            scores,
            average: Number(average.toFixed(2)),
            count,
        };
    } catch {
        const local = getLocalUserRating(malId);
        return {
            scores: local ? [local] : [],
            average: local ?? 0,
            count: local ? 1 : 0,
        };
    }
}

/**
 * Calculate the realtime score of an anime based on base Jikan score, user rating, and community votes.
 * 
 * Formula:
 * Calculated = (BaseScore * W0 + Sum(CommunityVotes)) / (W0 + Count(CommunityVotes))
 */
export function calculateRealtimeRating(
    baseScore: number | null | undefined,
    baseScoredBy: number | null | undefined,
    userScore: number | null | undefined,
    communityScores: number[] = []
): RatingCalculationResult {
    const validBaseScore = baseScore ?? 7.0;
    const validBaseCount = typeof baseScoredBy === "number" && baseScoredBy > 0 ? baseScoredBy : 0;

    // Collect all unique votes
    const allVotes = [...communityScores];

    // Ensure current user's rating is represented
    if (userScore !== null && userScore !== undefined && userScore >= 1 && userScore <= 10) {
        if (!allVotes.includes(userScore)) {
            allVotes.push(userScore);
        }
    }

    // If nobody has rated yet, return original score
    if (allVotes.length === 0) {
        return {
            baseScore: validBaseScore,
            baseScoredBy: validBaseCount,
            userScore: null,
            calculatedScore: validBaseScore,
            scoreDelta: 0,
            displayScore: validBaseScore.toFixed(2),
            totalScoredBy: validBaseCount,
            hasUserRated: false,
            communityVotesCount: 0,
        };
    }

    const votesSum = allVotes.reduce((acc, val) => acc + val, 0);
    const votesCount = allVotes.length;

    // Weighted Bayesian calculation
    const weightedSum = validBaseScore * PRIOR_WEIGHT + votesSum;
    const newTotalWeight = PRIOR_WEIGHT + votesCount;
    const calculated = weightedSum / newTotalWeight;
    const delta = calculated - validBaseScore;

    return {
        baseScore: validBaseScore,
        baseScoredBy: validBaseCount,
        userScore: userScore ?? null,
        calculatedScore: Number(calculated.toFixed(2)),
        scoreDelta: Number(delta.toFixed(2)),
        displayScore: calculated.toFixed(2),
        totalScoredBy: validBaseCount + votesCount,
        hasUserRated: userScore !== null && userScore !== undefined && userScore >= 1,
        communityVotesCount: votesCount,
    };
}

/**
 * Subscribe to Supabase Realtime WebSocket changes for a specific anime.
 * Triggers live callback when any user in the world submits or updates their rating.
 */
export function subscribeToSupabaseRealtime(
    malId: number,
    onUpdate: () => void
): () => void {
    if (typeof window === "undefined" || !isSupabaseConfigured()) return () => {};

    try {
        const supabase = getSupabaseClient();
        const channelName = `realtime-anime-${malId}-${Math.random().toString(36).slice(2, 7)}`;
        const channel = supabase
            .channel(channelName)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "user_anime_list",
                    filter: `mal_id=eq.${malId}`,
                },
                () => {
                    onUpdate();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    } catch {
        return () => {};
    }
}

/**
 * Subscribe to local realtime rating change events across components and tabs.
 */
export function subscribeToRatingChanges(
    callback: (event: { malId: number; score: number | null; prevScore: number | null }) => void
): () => void {
    if (typeof window === "undefined") return () => {};

    const handler = (e: Event) => {
        const customEvent = e as CustomEvent;
        if (customEvent.detail) {
            callback(customEvent.detail);
        }
    };

    window.addEventListener(RATING_CHANGE_EVENT, handler);

    // Also listen to storage events from other tabs
    const storageHandler = (e: StorageEvent) => {
        if (e.key === RATINGS_STORAGE_KEY && e.newValue) {
            try {
                window.dispatchEvent(new CustomEvent(RATING_CHANGE_EVENT, { detail: { malId: -1 } }));
            } catch {}
        }
    };
    window.addEventListener("storage", storageHandler);

    return () => {
        window.removeEventListener(RATING_CHANGE_EVENT, handler);
        window.removeEventListener("storage", storageHandler);
    };
}
