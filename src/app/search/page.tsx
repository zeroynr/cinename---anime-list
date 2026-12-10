"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
    LayoutGrid,
    ListFilter,
    X,
    SearchX,
} from "lucide-react";
import AnimeCard from "@/components/AnimeCard";
import AnimeGridSkeleton from "@/components/AnimeGridSkeleton";
import Pagination from "@/components/Pagination";
import FilterBar, { ActiveFilters, DEFAULT_FILTERS } from "@/components/FilterBar";
import GoogleSearchBar from "@/components/search/GoogleSearchBar";
import { searchAnime, JikanError } from "@/lib/jikan";
import {
    TYPE_FILTERS,
    STATUS_FILTERS,
    GENRE_FILTERS,
    DEMOGRAPHIC_FILTERS,
} from "@/constants/filters";
import { mapToCardData, deduplicateByMalId } from "@/lib/mappers";
import { AnimeCardData } from "@/types/anime";
import { JikanAnime } from "@/types/jikan";
import { useAuth } from "@/context/AuthContext";

type ViewMode = "grid" | "detailed";

/**
 * Smart re-ranking to guarantee that exact title, English title,
 * Japanese Romaji, or synonym matches are boosted to the very top (#1).
 */
function reRankAnimeResults(items: JikanAnime[], query: string): JikanAnime[] {
    const q = query.trim().toLowerCase();
    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    const qNorm = normalize(q);

    return [...items].sort((a, b) => {
        const aTitle = a.title.toLowerCase();
        const bTitle = b.title.toLowerCase();
        const aEng = (a.title_english || "").toLowerCase();
        const bEng = (b.title_english || "").toLowerCase();
        const aJap = (a.title_japanese || "").toLowerCase();
        const bJap = (b.title_japanese || "").toLowerCase();

        const scoreItem = (
            title: string,
            eng: string,
            jap: string,
            item: JikanAnime
        ) => {
            let score = 0;
            const allTitles = [title, eng, jap].filter(Boolean);

            // 1. Exact match on any title format
            if (allTitles.some((t) => t === q || normalize(t) === qNorm)) {
                score += 10000;
                if (title === q || eng === q || normalize(title) === qNorm || normalize(eng) === qNorm) {
                    score += 2000;
                }
            }

            // 2. Starts with query
            if (title.startsWith(q) || eng.startsWith(q)) {
                score += 5000;
            } else if (allTitles.some((t) => t.startsWith(q))) {
                score += 3000;
            }

            // 3. Contains query as full word or substring
            if (title.includes(` ${q} `) || title.includes(` ${q}`) || title.startsWith(`${q} `)) {
                score += 2000;
            } else if (allTitles.some((t) => t.includes(q))) {
                score += 1000;
            }

            // 4. TV / Movie format priority over minor PVs / specials
            if (item.type === "TV") score += 500;
            else if (item.type === "Movie") score += 400;
            else if (item.type === "ONA") score += 300;
            else if (item.type === "OVA") score += 200;

            // 5. Popularity / members tie-breaker
            if (item.members) {
                score += Math.min(Math.log10(item.members) * 50, 350);
            }

            // 6. Score rating tie-breaker
            if (item.score) {
                score += item.score * 10;
            }

            return score;
        };

        const scoreA = scoreItem(aTitle, aEng, aJap, a);
        const scoreB = scoreItem(bTitle, bEng, bJap, b);

        return scoreB - scoreA;
    });
}

function SearchContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { profile } = useAuth();
    const query = searchParams.get("q") || "";
    const urlPage = parseInt(searchParams.get("page") || "1");
    const urlTypeFilter = searchParams.get("filter") || "all";
    const urlGenreFilter = searchParams.get("genre") || "all";
    const urlDemographic = searchParams.get("demographic") || "all";
    const urlStatus = searchParams.get("status") || "all";
    const showSensitive = profile?.show_sensitive_content ?? false;

    const [viewMode, setViewMode] = useState<ViewMode>("grid");
    const [results, setResults] = useState<AnimeCardData[]>([]);
    const [currentPage, setCurrentPage] = useState(urlPage);
    const [totalPages, setTotalPages] = useState(1);
    const [totalMatchesCount, setTotalMatchesCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [filters, setFilters] = useState<ActiveFilters>({
        type: urlTypeFilter,
        genre: urlGenreFilter,
        demographic: urlDemographic,
        status: urlStatus,
    });

    const debounceRef = useRef<ReturnType<typeof setTimeout>>();
    const prevQueryRef = useRef(query);

    // 15 items per page = exactly 3 complete rows of 5 anime on large screens
    const DISPLAY_LIMIT = 15;

    const buildUrl = useCallback(
        (overrides: { filters?: ActiveFilters; page?: number }) => {
            const params = new URLSearchParams();
            if (query) params.set("q", query);

            const f = overrides.filters ?? filters;
            const p = overrides.page ?? currentPage;

            if (f.type && f.type !== "all") params.set("filter", f.type);
            if (f.genre && f.genre !== "all") params.set("genre", f.genre);
            if (f.demographic && f.demographic !== "all") params.set("demographic", f.demographic);
            if (f.status && f.status !== "all") params.set("status", f.status);
            if (p > 1) params.set("page", String(p));

            return `/search?${params.toString()}`;
        },
        [query, filters, currentPage]
    );

    const executeSearch = useCallback(
        async (page: number, activeFilters: ActiveFilters = filters) => {
            if (!query) {
                setResults([]);
                setTotalPages(1);
                setTotalMatchesCount(0);
                return;
            }

            setLoading(true);
            setError(null);

            const apiType = activeFilters.type === "all" ? undefined : activeFilters.type;
            const apiGenre = activeFilters.genre === "all" ? undefined : activeFilters.genre;
            const apiDemographic =
                activeFilters.demographic === "all" ? undefined : activeFilters.demographic;
            const apiStatus = activeFilters.status === "all" ? undefined : activeFilters.status;
            const genreIds = [apiGenre, apiDemographic].filter(Boolean).join(",") || undefined;

            try {
                // Fetch without restrictive sfw parameter to keep legitimate R-17+ anime (Claymore, Berserk, Cyberpunk, etc.) visible
                const data = await searchAnime(
                    query,
                    page,
                    DISPLAY_LIMIT,
                    false,
                    apiType,
                    genreIds,
                    apiStatus
                );

                let rawList = data.data || [];
                // Only filter out explicit adult/hentai content when sensitive content is disabled
                if (!showSensitive) {
                    rawList = rawList.filter((a) => {
                        const r = (a.rating || "").toLowerCase();
                        if (r.includes("hentai") || r.startsWith("rx")) return false;
                        if (a.genres?.some((g) => g.name.toLowerCase() === "hentai")) return false;
                        return true;
                    });
                }

                // Re-rank results so exact title matches appear at the very top (#1)
                const reRanked = reRankAnimeResults(rawList, query);
                const mapped = reRanked.map(mapToCardData);
                const unique = deduplicateByMalId(mapped);
                setResults(unique);
                setTotalPages(data.pagination?.last_visible_page || 1);
                setCurrentPage(data.pagination?.current_page || page);
                setTotalMatchesCount(data.pagination?.items?.total ?? unique.length);
            } catch (err) {
                if (err instanceof JikanError && err.status === 429) {
                    setError(err.message);
                } else {
                    setError("Gagal mencari anime. Silakan coba kembali.");
                }
            } finally {
                setLoading(false);
            }
        },
        [query, showSensitive, filters]
    );

    // Effect on query / sensitive toggle changes
    useEffect(() => {
        if (prevQueryRef.current !== query) {
            prevQueryRef.current = query;
            setCurrentPage(1);
            setFilters({ ...DEFAULT_FILTERS });
            executeSearch(1, { ...DEFAULT_FILTERS });
        } else {
            executeSearch(urlPage, filters);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, showSensitive]);

    const handleFilterChange = (newFilters: ActiveFilters) => {
        setFilters(newFilters);
        setCurrentPage(1);
        executeSearch(1, newFilters);
        router.push(buildUrl({ filters: newFilters, page: 1 }), { scroll: false });
    };

    const handlePageChange = (page: number) => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setCurrentPage(page);
            executeSearch(page, filters);
            router.push(buildUrl({ page }), { scroll: false });
            window.scrollTo({ top: 0, behavior: "smooth" });
        }, 300);
    };

    return (
        <main className="max-w-container mx-auto px-6 md:px-10 py-10">
            {/* Search Header */}
            <div className="mb-8">
                {!query ? (
                    <div className="text-center max-w-2xl mx-auto py-10">
                        <h1 className="text-3xl md:text-4xl font-extrabold text-text-primary tracking-tight mb-3">
                            Cari <span className="text-primary font-logo">Anime</span>
                        </h1>
                        <p className="text-text-secondary text-sm md:text-base mb-6 max-w-lg mx-auto">
                            Temukan ribuan anime favorit Anda dengan sistem Google Search Engine cerdas Sorai.
                        </p>
                        <div className="max-w-xl mx-auto">
                            <GoogleSearchBar
                                variant="large"
                                placeholder="Telusuri anime, karakter, atau genre..."
                                autoFocus
                                onSearchSubmit={(val) => {
                                    router.push(`/search?q=${encodeURIComponent(val)}`);
                                }}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex flex-col md:flex-row md:items-center gap-4">
                            <div className="flex-1 max-w-2xl">
                                <GoogleSearchBar
                                    variant="compact"
                                    defaultValue={query}
                                    placeholder="Telusuri anime..."
                                    onSearchSubmit={(val) => {
                                        router.push(`/search?q=${encodeURIComponent(val)}`);
                                    }}
                                />
                            </div>
                        </div>

                        {/* Search Metrics Bar */}
                        <div className="flex items-center justify-between text-xs text-text-secondary px-1">
                            {!loading && (
                                <span>
                                    Menampilkan {results.length} hasil untuk &ldquo;{query}&rdquo;
                                    {totalMatchesCount > 0 ? ` (dari total ${totalMatchesCount})` : ""}
                                </span>
                            )}

                            {/* View Mode Switcher */}
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-400 hidden sm:inline">Tampilan:</span>
                                <div className="flex items-center bg-surface-alt/80 p-1 rounded-xl border border-border/60">
                                    <button
                                        onClick={() => setViewMode("grid")}
                                        className={`p-1.5 rounded-lg transition-colors ${
                                            viewMode === "grid"
                                                ? "bg-surface text-primary shadow-sm"
                                                : "text-gray-400 hover:text-text-primary"
                                        }`}
                                        title="Tampilan Grid Poster"
                                    >
                                        <LayoutGrid size={15} />
                                    </button>
                                    <button
                                        onClick={() => setViewMode("detailed")}
                                        className={`p-1.5 rounded-lg transition-colors ${
                                            viewMode === "detailed"
                                                ? "bg-surface text-primary shadow-sm"
                                                : "text-gray-400 hover:text-text-primary"
                                        }`}
                                        title="Tampilan List Detail"
                                    >
                                        <ListFilter size={15} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Filter Bar */}
            {query && (
                <div className="mb-8">
                    <FilterBar
                        filters={filters}
                        onChange={handleFilterChange}
                        visibleFilters={["genre", "demographic", "type", "status"]}
                        typeOptions={TYPE_FILTERS}
                        genreOptions={GENRE_FILTERS}
                        demographicOptions={DEMOGRAPHIC_FILTERS}
                        statusOptions={STATUS_FILTERS}
                    />
                </div>
            )}

            {/* Error Banner */}
            {error && (
                <div className="mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-center">
                    <p className="text-red-400 text-sm mb-2">{error}</p>
                    <button
                        onClick={() => executeSearch(currentPage, filters)}
                        className="text-xs px-4 py-2 rounded-xl text-white bg-primary hover:bg-primary-hover transition-colors"
                    >
                        Coba Lagi
                    </button>
                </div>
            )}

            {/* Results Display */}
            {loading ? (
                <div className="mb-10">
                    <AnimeGridSkeleton count={15} />
                </div>
            ) : results.length > 0 ? (
                <>
                    {/* View Mode: Grid View (1 Baris Isi 5 Anime di Desktop) */}
                    {viewMode === "grid" && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-5 mb-10">
                            {results.map((anime) => (
                                <AnimeCard key={anime.mal_id} anime={anime} />
                            ))}
                        </div>
                    )}

                    {/* View Mode: Detailed List View */}
                    {viewMode === "detailed" && (
                        <div className="space-y-4 mb-10">
                            {results.map((anime) => (
                                <div
                                    key={anime.mal_id}
                                    className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-surface border border-border hover:border-primary/40 transition-all"
                                >
                                    <div className="w-24 sm:w-28 flex-shrink-0">
                                        <Link
                                            href={`/anime/${anime.mal_id}`}
                                            className="block aspect-[2/3] rounded-xl overflow-hidden bg-surface-alt"
                                        >
                                            <img
                                                src={anime.image_url}
                                                alt={anime.title}
                                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                                                loading="lazy"
                                            />
                                        </Link>
                                    </div>

                                    <div className="flex-1 flex flex-col justify-between">
                                        <div>
                                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                                <Link
                                                    href={`/anime/${anime.mal_id}`}
                                                    className="text-text-primary hover:text-primary font-bold text-base transition-colors"
                                                >
                                                    {anime.title}
                                                </Link>
                                            </div>

                                            <div className="flex items-center gap-2 text-xs text-text-secondary mb-3">
                                                {anime.type && (
                                                    <span className="px-2 py-0.5 rounded bg-surface-alt font-medium">
                                                        {anime.type}
                                                    </span>
                                                )}
                                                {anime.year && <span>{anime.year}</span>}
                                                {anime.score && <span>&bull; Skor: ★ {anime.score}</span>}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                    />
                </>
            ) : query ? (
                <div className="text-center py-20">
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 bg-primary-light">
                        <SearchX size={28} className="text-primary" />
                    </div>
                    <h3 className="text-text-primary mb-2 text-[1.1rem] font-semibold">
                        Tidak ada anime yang ditemukan
                    </h3>
                    <p className="text-text-secondary text-sm max-w-md mx-auto mb-6">
                        Tidak ada anime yang cocok dengan kata kunci &ldquo;{query}&rdquo;. Coba periksa ejaan atau gunakan kata kunci lain.
                    </p>
                </div>
            ) : null}
        </main>
    );
}

export default function SearchPage() {
    return (
        <div className="min-h-screen bg-background">
            <Suspense
                fallback={
                    <main className="max-w-container mx-auto px-6 md:px-10 py-10">
                        <AnimeGridSkeleton count={15} />
                    </main>
                }
            >
                <SearchContent />
            </Suspense>
        </div>
    );
}
