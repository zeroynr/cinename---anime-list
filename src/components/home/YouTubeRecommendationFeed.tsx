"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles,
  Flame,
  Compass,
  Star,
  Layers,
  ArrowRight,
  RefreshCw,
  SlidersHorizontal,
  ThumbsUp,
  Tv,
} from "lucide-react";
import AnimeCard from "@/components/AnimeCard";
import AnimeCardSkeleton from "@/components/AnimeCardSkeleton";
import {
  getUserPreferenceProfile,
  fetchPersonalizedRecommendations,
  PersonalizedFeedResult,
  RecommendationShelf,
  GenrePreference,
} from "@/lib/recommendations/user-recommendations";
import { useAuth } from "@/context/AuthContext";
import { AnimeCardData, UserAnimeListItem } from "@/types/anime";
import { getUserAnimeList } from "@/lib/user-anime-list";

interface YouTubeRecommendationFeedProps {
  showSensitive?: boolean;
}

export default function YouTubeRecommendationFeed({
  showSensitive = false,
}: YouTubeRecommendationFeedProps) {
  const { user, supabase, setOpenModal } = useAuth();
  const [feedData, setFeedData] = useState<PersonalizedFeedResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeGenrePill, setActiveGenrePill] = useState<string>("all");
  const [refreshIndex, setRefreshIndex] = useState(0);

  const loadRecommendations = useCallback(async () => {
    setLoading(true);
    try {
      let supabaseItems: UserAnimeListItem[] = [];
      if (user?.id && supabase) {
        try {
          supabaseItems = await getUserAnimeList(supabase, user.id);
        } catch {
          // Fail silently, use local storage ratings
        }
      }

      const profile = getUserPreferenceProfile(supabaseItems);
      const result = await fetchPersonalizedRecommendations(
        profile,
        showSensitive,
      );
      setFeedData(result);
    } catch (err) {
      console.error("Error loading personalized recommendations:", err);
    } finally {
      setLoading(false);
    }
  }, [user?.id, showSensitive]);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations, refreshIndex]);

  // Listen for realtime rating change events
  useEffect(() => {
    const handleRatingChanged = () => {
      // Re-calculate recommendations in real time
      loadRecommendations();
    };

    window.addEventListener("sorai:rating-changed", handleRatingChanged);
    return () => {
      window.removeEventListener("sorai:rating-changed", handleRatingChanged);
    };
  }, [loadRecommendations]);

  const profile = feedData?.profile;
  const hasRated = feedData?.hasRatedContent ?? false;
  const topGenres = profile?.topGenres || [];
  const shelves = feedData?.shelves || [];

  // Filter items when a specific YouTube genre pill is clicked
  const filteredShelves = shelves.filter((shelf) => {
    if (activeGenrePill === "all") return true;
    if (activeGenrePill === "foryou") return shelf.id === "shelf-for-you";
    return (
      shelf.genreName?.toLowerCase() === activeGenrePill.toLowerCase() ||
      shelf.id.includes(activeGenrePill.toLowerCase())
    );
  });

  return (
    <section className="mb-14">
      {/* YouTube-Style Category / Genre Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
        {/* <button
          onClick={() => setActiveGenrePill("all")}
          className={`whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeGenrePill === "all"
              ? "bg-text-primary text-background shadow-md scale-100"
              : "bg-surface hover:bg-surface-alt text-text-secondary border border-border"
          }`}
        >
          <Compass size={13} />
          <span>Semua Rekomendasi</span>
        </button>

        {hasRated && (
          <button
            onClick={() => setActiveGenrePill("foryou")}
            className={`whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeGenrePill === "foryou"
                ? "bg-primary text-white shadow-md shadow-primary/20 scale-100"
                : "bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20"
            }`}
          >
            <Sparkles size={13} />
            <span>Untuk Anda (Berdasarkan Rating)</span>
          </button>
        )} */}
        {/* 
                {topGenres.slice(0, 6).map((genre) => (
                    <button
                        key={genre.id}
                        onClick={() => setActiveGenrePill(genre.name)}
                        className={`whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 ${
                            activeGenrePill.toLowerCase() === genre.name.toLowerCase()
                                ? "bg-text-primary text-background shadow-sm"
                                : "bg-surface hover:bg-surface-alt text-text-secondary border border-border"
                        }`}
                    >
                        <span>{genre.name}</span>
                        <span className="text-[10px] opacity-75">★{genre.averageScore}</span>
                    </button>
                ))} */}

        <button
          onClick={() => setRefreshIndex((prev) => prev + 1)}
          className="whitespace-nowrap p-2 rounded-xl bg-surface hover:bg-surface-alt text-gray-400 hover:text-text-primary border border-border transition-colors ml-auto shrink-0"
          title="Segarkan Rekomendasi"
        >
          <RefreshCw
            size={13}
            className={loading ? "animate-spin text-primary" : ""}
          />
        </button>
      </div>

      {/* If user has not rated any anime yet: Friendly YouTube-style Onboarding Callout */}
      {!loading && !hasRated && (
        <div
          className="mb-8 p-6 rounded-2xl relative overflow-hidden border border-primary/20 transition-all"
          style={{
            background:
              "linear-gradient(135deg, rgba(239, 68, 68, 0.06) 0%, rgba(139, 92, 246, 0.08) 50%, rgba(59, 130, 246, 0.06) 100%)",
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-semibold">
                <Sparkles size={12} />
                <span>Sistem Rekomendasi Pintar (Seperti YouTube)</span>
              </div>
              <h3 className="text-lg md:text-xl font-bold text-text-primary">
                Personalisasikan Beranda Anda Berdasarkan Rating Anime
              </h3>
              <p className="text-xs md:text-sm text-text-secondary leading-relaxed">
                Berikan rating skor <strong>1–10</strong> pada anime yang pernah
                Anda tonton. Algoritma kami akan otomatis mempelajari genre
                kesukaan Anda dan menampilkan feed rekomendasi yang
                dipersonalisasi!
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/browse?type=popular"
                className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5"
              >
                <Star size={13} />
                <span>Coba Rating Anime</span>
              </Link>
              {!user && (
                <button
                  onClick={() => setOpenModal("login")}
                  className="px-4 py-2.5 bg-surface hover:bg-surface-alt border border-border text-text-primary rounded-xl text-xs font-semibold transition-all"
                >
                  Masuk Akun
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Skeletons while loading */}
      {loading && (
        <div className="space-y-8">
          <div>
            <div className="h-6 w-48 skeleton rounded-lg mb-4" />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <AnimeCardSkeleton key={i} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* YouTube-Style Shelves */}
      {!loading && (
        <div className="space-y-10">
          {filteredShelves.map((shelf) => (
            <div key={shelf.id} className="space-y-4">
              {/* Shelf Header */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    {shelf.badge && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-primary/10 text-primary uppercase tracking-wider">
                        {shelf.badge}
                      </span>
                    )}
                    <h3 className="text-text-primary text-[1.4rem] font-bold tracking-tight">
                      {shelf.title}
                    </h3>
                  </div>
                  <p className="text-text-secondary text-xs mt-0.5">
                    {shelf.subtitle}
                  </p>
                </div>

                {shelf.genreName && (
                  <Link
                    href={`/search?genre=${shelf.genreName.toLowerCase()}`}
                    className="text-xs font-medium text-primary hover:text-primary-hover flex items-center gap-1 transition-all"
                  >
                    Jelajahi {shelf.genreName} <ArrowRight size={13} />
                  </Link>
                )}
              </div>

              {/* Shelf Cards Grid (1 baris isi 5 anime di desktop) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-5">
                {shelf.items.map((anime) => (
                  <AnimeCard
                    key={`${shelf.id}-${anime.mal_id}`}
                    anime={anime}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
