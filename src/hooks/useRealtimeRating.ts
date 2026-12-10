"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
    calculateRealtimeRating,
    getLocalUserRating,
    setLocalUserRating,
    subscribeToRatingChanges,
    fetchCommunityRatings,
    subscribeToSupabaseRealtime,
    RatingCalculationResult,
} from "@/lib/rating/realtime-rating";

interface UseRealtimeRatingOptions {
    baseScore?: number | null;
    baseScoredBy?: number | null;
    userScore?: number | null;
}

export function useRealtimeRating(malId: number, options: UseRealtimeRatingOptions = {}) {
    const { baseScore, baseScoredBy, userScore: propUserScore } = options;

    // Retrieve initial user rating from prop or local storage
    const [currentUserScore, setCurrentUserScore] = useState<number | null>(() => {
        if (propUserScore !== undefined && propUserScore !== null) {
            return propUserScore;
        }
        return getLocalUserRating(malId);
    });

    // Community votes retrieved from Supabase (ratings from all users)
    const [communityScores, setCommunityScores] = useState<number[]>([]);

    // Load community votes on mount and refresh
    const loadCommunityScores = useCallback(async () => {
        if (!malId) return;
        const res = await fetchCommunityRatings(malId);
        setCommunityScores(res.scores);
    }, [malId]);

    useEffect(() => {
        loadCommunityScores();
    }, [loadCommunityScores]);

    // Sync with external prop if it updates (e.g. from Supabase user_anime_list)
    useEffect(() => {
        if (propUserScore !== undefined) {
            setCurrentUserScore(propUserScore);
            if (propUserScore !== null) {
                setLocalUserRating(malId, propUserScore);
            }
        }
    }, [propUserScore, malId]);

    // Calculate rating in real-time combining base benchmark + community votes + user rating
    const ratingResult = useMemo<RatingCalculationResult>(() => {
        return calculateRealtimeRating(baseScore, baseScoredBy, currentUserScore, communityScores);
    }, [baseScore, baseScoredBy, currentUserScore, communityScores]);

    // 1. Listen to local rating change events (same user in other tabs or components)
    useEffect(() => {
        const unsubscribe = subscribeToRatingChanges((evt) => {
            if (evt.malId === malId || evt.malId === -1) {
                const fresh = getLocalUserRating(malId);
                setCurrentUserScore(fresh);
                loadCommunityScores();
            }
        });

        return () => unsubscribe();
    }, [malId, loadCommunityScores]);

    // 2. Listen to Supabase Realtime WebSocket changes (ratings from OTHER users)
    useEffect(() => {
        const unsubscribeSupabase = subscribeToSupabaseRealtime(malId, () => {
            loadCommunityScores();
        });

        return () => unsubscribeSupabase();
    }, [malId, loadCommunityScores]);

    // Function to submit a new rating
    const setRating = useCallback(
        (newScore: number | null) => {
            setCurrentUserScore(newScore);
            setLocalUserRating(malId, newScore);
            loadCommunityScores();
        },
        [malId, loadCommunityScores]
    );

    return {
        ...ratingResult,
        setRating,
    };
}
