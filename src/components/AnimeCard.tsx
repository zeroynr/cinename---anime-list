"use client";

import React from "react";
import Link from "next/link";
import { Star, Users } from "lucide-react";
import { AnimeCardData } from "@/types/anime";
import { useRealtimeRating } from "@/hooks/useRealtimeRating";
import { formatCompactNumber } from "@/lib/formatters";

const typeColors: Record<string, string> = {
    TV: "var(--color-type-tv)",
    Movie: "var(--color-type-movie)",
    OVA: "var(--color-type-ova)",
    Special: "var(--color-type-special)",
    ONA: "var(--color-type-ona)",
    Music: "var(--color-type-music)",
};

interface AnimeCardProps {
    anime: AnimeCardData;
    rank?: number;
}

function AnimeCard({ anime, rank }: AnimeCardProps) {
    const { displayScore, hasUserRated, totalScoredBy } = useRealtimeRating(anime.mal_id, {
        baseScore: anime.score,
        baseScoredBy: anime.scored_by,
    });

    const formattedRaters = formatCompactNumber(totalScoredBy);

    return (
        <Link href={`/anime/${anime.mal_id}`} className="group block">
            <div
                className="rounded-2xl overflow-hidden bg-surface transition-all duration-300  "
                style={{ boxShadow: "var(--shadow-card)" }}
                onMouseEnter={(e) =>
                (e.currentTarget.style.boxShadow =
                    "var(--shadow-card-hover)")
                }
                onMouseLeave={(e) =>
                    (e.currentTarget.style.boxShadow = "var(--shadow-card)")
                }
            >
                {/* Poster */}
                <div className="relative aspect-[2/3] overflow-hidden bg-surface-alt">
                    <img
                        src={anime.image_url}
                        alt={anime.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                    />

                    {/* Type badge */}
                    {anime.type && (
                        <div
                            className="absolute top-2 right-2 px-2 py-0.5 rounded-md text-white text-xs font-medium"
                            style={{
                                backgroundColor: typeColors[anime.type] || "var(--color-primary)",
                            }}
                        >
                            {anime.type}
                        </div>
                    )}

                    {/* Rank badge if specified */}
                    {rank !== undefined && (
                        <div
                            className={`absolute top-2 left-2 flex items-center justify-center font-bold rounded-md shadow-md text-xs px-2 py-0.5 z-10 ${
                                rank === 1
                                    ? "bg-amber-400 text-amber-950 ring-1 ring-amber-300"
                                    : rank === 2
                                    ? "bg-slate-200 text-slate-900 ring-1 ring-slate-100"
                                    : rank === 3
                                    ? "bg-amber-700 text-white ring-1 ring-amber-600"
                                    : "bg-surface/90 backdrop-blur-md text-text-primary border border-border"
                            }`}
                        >
                            <span>#{rank}</span>
                        </div>
                    )}

                    {/* Score badge with Realtime Rating update */}
                    {(anime.score || hasUserRated) && (
                        <div
                            className={`absolute flex items-center gap-1 px-2 py-0.5 rounded-md text-xs transition-colors ${
                                rank !== undefined ? "bottom-2 left-2" : "top-2 left-2"
                            }`}
                            style={{
                                backgroundColor: "var(--color-overlay-badge)",
                                backdropFilter: "blur(4px)",
                                color: hasUserRated ? "#34D399" : "var(--color-star)",
                            }}
                            title={hasUserRated ? "Skor terkalkulasi realtime dengan rating Anda" : undefined}
                        >
                            <Star size={10} fill="currentColor" />
                            <span className="text-white font-medium">{displayScore}</span>
                        </div>
                    )}

                    {/* Subtle bottom gradient on hover to improve badge contrast */}
                    {formattedRaters && (
                        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    )}

                    {/* Total Penilai (raters) badge - revealed at bottom of cover on hover */}
                    {formattedRaters && (
                        <div
                            className="absolute bottom-2 right-2 z-10 flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium text-white/95 shadow-md opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all duration-300 ease-out pointer-events-none"
                            style={{
                                backgroundColor: "var(--color-overlay-badge)",
                                backdropFilter: "blur(4px)",
                                border: "1px solid rgba(255, 255, 255, 0.12)",
                            }}
                            title={`${totalScoredBy.toLocaleString()} total penilai`}
                        >
                            <Users size={11} className="text-gray-300 flex-shrink-0" />
                            <span>{formattedRaters}</span>
                        </div>
                    )}
                </div>

                {/* Info */}
                <div className="p-3">
                    <h3
                        className="text-text-primary truncate mb-1 leading-snug text-[1.15rem] font-medium uppercase"
                        style={{ fontFamily: "var(--font-bebas-neue), sans-serif", letterSpacing: "0.01em" }}
                    >
                        {anime.title}
                    </h3>
                    <div className="flex items-center justify-between">
                        <p className="text-gray-400 text-xs" style={{ fontFamily: "var(--font-nunito-sans), sans-serif" }}>{anime.year ?? "—"}</p>
                    </div>
                </div>
            </div>
        </Link>
    );
}

export default React.memo(AnimeCard);
