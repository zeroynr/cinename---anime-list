"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
    Search,
    X,
    Clock,
    TrendingUp,
    Sparkles,
    ArrowUpLeft,
    Tag,
    Star,
    Film,
    ArrowRight,
    CornerDownLeft,
    Loader2,
} from "lucide-react";
import {
    getSearchRecommendations,
    getSearchHistory,
    addSearchHistory,
    removeSearchHistory,
    clearAllSearchHistory,
    SearchSuggestionItem,
} from "@/lib/stki/suggestions";
import { ANIME_CORPUS } from "@/lib/stki/corpus";
import { searchAnime } from "@/lib/jikan";
import { validateSearch } from "@/lib/validators";
import { toast } from "sonner";

/**
 * Re-ranks live anime suggestions so that exact title or prefix matches are prioritized at the very top.
 */
function sortLiveAnimeSuggestions(
    items: SearchSuggestionItem[],
    rawQuery: string
): SearchSuggestionItem[] {
    const q = rawQuery.trim().toLowerCase();
    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    const qNorm = normalize(q);

    return [...items].sort((a, b) => {
        const aTitle = a.title.toLowerCase();
        const bTitle = b.title.toLowerCase();
        const aNorm = normalize(aTitle);
        const bNorm = normalize(bTitle);

        const getScore = (title: string, norm: string, item: SearchSuggestionItem) => {
            let score = 0;
            if (title === q || norm === qNorm) {
                score += 10000;
            } else if (title.startsWith(q) || norm.startsWith(qNorm)) {
                score += 5000;
            } else if (title.includes(` ${q}`) || title.includes(q)) {
                score += 2000;
            }

            if (item.score) {
                score += item.score * 10;
            }
            return score;
        };

        return getScore(bTitle, bNorm, b) - getScore(aTitle, aNorm, a);
    });
}

interface GoogleSearchBarProps {
    variant?: "compact" | "large";
    placeholder?: string;
    defaultValue?: string;
    onSearchSubmit?: (query: string) => void;
    autoFocus?: boolean;
    className?: string;
}

export default function GoogleSearchBar({
    variant = "compact",
    placeholder = "Telusuri anime atau konsep cerita (misal: time travel, solo leveling)...",
    defaultValue = "",
    onSearchSubmit,
    autoFocus = false,
    className = "",
}: GoogleSearchBarProps) {
    const router = useRouter();
    const [query, setQuery] = useState(defaultValue);
    const [isOpen, setIsOpen] = useState(false);
    const [suggestions, setSuggestions] = useState<SearchSuggestionItem[]>([]);
    const [history, setHistory] = useState<string[]>([]);
    const [activeIndex, setActiveIndex] = useState<number>(-1);
    const [isSearchingApi, setIsSearchingApi] = useState<boolean>(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const apiSearchCache = useRef<Map<string, SearchSuggestionItem[]>>(new Map());
    const queryRef = useRef(query);
    queryRef.current = query;

    // Sync defaultValue when it changes externally
    useEffect(() => {
        if (defaultValue !== undefined) {
            setQuery(defaultValue);
        }
    }, [defaultValue]);

    // Load history on mount
    useEffect(() => {
        setHistory(getSearchHistory());
    }, []);

    // Refresh recommendations whenever query or history changes with live API debounced fetch
    const updateSuggestions = useCallback(
        (searchVal: string, histList: string[]) => {
            const trimmed = searchVal.trim();

            if (!trimmed) {
                // Empty query: Show instant history and trending suggestions
                if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
                const results = getSearchRecommendations("", histList, ANIME_CORPUS, {
                    maxItems: variant === "large" ? 10 : 8,
                });
                setSuggestions(results);
                setActiveIndex(-1);
                setIsSearchingApi(false);
                return;
            }

            // 1. Instant fallback / initial suggestions (0ms)
            const initialResults = getSearchRecommendations(trimmed, histList, ANIME_CORPUS, {
                maxItems: variant === "large" ? 10 : 8,
            });

            // 2. Check if we already cached live API results for this query
            const cached = apiSearchCache.current.get(trimmed.toLowerCase());
            if (cached && cached.length > 0) {
                setSuggestions(cached);
                setActiveIndex(-1);
                setIsSearchingApi(false);
                return;
            }

            // Show instant suggestions while waiting for live API
            setSuggestions(initialResults);
            setActiveIndex(-1);

            // 3. Debounce live API search (250ms) for queries with >= 2 chars
            if (trimmed.length < 2) {
                setIsSearchingApi(false);
                return;
            }

            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = setTimeout(async () => {
                setIsSearchingApi(true);
                try {
                    const res = await searchAnime(trimmed, 1, 6, false);
                    if (queryRef.current.trim().toLowerCase() !== trimmed.toLowerCase()) return; // Stale check

                    const rawAnime = res.data || [];
                    // Filter out explicit adult/hentai content
                    const filteredAnime = rawAnime.filter((a) => {
                        const r = (a.rating || "").toLowerCase();
                        return !r.includes("hentai") && !r.startsWith("rx");
                    });

                    // Map to SearchSuggestionItem anime entity cards
                    const liveAnimeCards: SearchSuggestionItem[] = filteredAnime.map((a) => {
                        const sub = [
                            a.type || "Anime",
                            a.year ? String(a.year) : null,
                            a.genres?.slice(0, 2).map((g) => g.name).join(", "),
                        ]
                            .filter(Boolean)
                            .join(" • ");

                        return {
                            id: `live-${a.mal_id}`,
                            type: "anime" as const,
                            title: a.title,
                            subtitle: sub,
                            query: a.title,
                            mal_id: a.mal_id,
                            image_url: a.images?.jpg?.image_url || a.images?.webp?.image_url,
                            score: a.score,
                            year: a.year,
                            animeType: a.type,
                            genres: a.genres?.map((g) => g.name),
                        };
                    });

                    // Sort so exact match is #1
                    const sortedAnimeCards = sortLiveAnimeSuggestions(liveAnimeCards, trimmed);

                    // Matching search history
                    const matchingHist: SearchSuggestionItem[] = histList
                        .filter((h) => h.toLowerCase().includes(trimmed.toLowerCase()))
                        .slice(0, 2)
                        .map((h) => ({
                            id: `hist-${h}`,
                            type: "history" as const,
                            title: h,
                            subtitle: "Riwayat Pencarian Anda",
                            query: h,
                            matchedPrefix: trimmed.toLowerCase(),
                        }));

                    // Candidate text query autocomplete suggestions
                    const candidateTitles: string[] = [];
                    for (const a of filteredAnime) {
                        if (a.title && !candidateTitles.includes(a.title)) candidateTitles.push(a.title);
                        if (a.title_english && !candidateTitles.includes(a.title_english)) {
                            candidateTitles.push(a.title_english);
                        }
                    }

                    const queryItems: SearchSuggestionItem[] = candidateTitles
                        .filter((t) => !sortedAnimeCards.some((a) => a.title.toLowerCase() === t.toLowerCase()))
                        .slice(0, variant === "large" ? 4 : 3)
                        .map((t) => {
                            let matchedPrefix = "";
                            let completionText = t;
                            if (t.toLowerCase().startsWith(trimmed.toLowerCase())) {
                                matchedPrefix = t.slice(0, trimmed.length);
                                completionText = t.slice(trimmed.length);
                            }
                            return {
                                id: `query-${t}`,
                                type: "query" as const,
                                title: t,
                                subtitle: "Pencarian Anime",
                                query: t,
                                matchedPrefix,
                                completionText,
                            };
                        });

                    const merged = [
                        ...matchingHist,
                        ...sortedAnimeCards.slice(0, variant === "large" ? 5 : 4),
                        ...queryItems,
                    ].slice(0, variant === "large" ? 10 : 8);

                    if (merged.length > 0) {
                        apiSearchCache.current.set(trimmed.toLowerCase(), merged);
                        setSuggestions(merged);
                    }
                } catch {
                    // Keep fallback suggestions if API fails
                } finally {
                    setIsSearchingApi(false);
                }
            }, 250);
        },
        [variant]
    );

    useEffect(() => {
        updateSuggestions(query, history);
        return () => {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        };
    }, [query, history, updateSuggestions]);

    // Handle click outside to close dropdown
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
                setActiveIndex(-1);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Execute search submission
    const handleExecuteSearch = (targetQuery: string) => {
        const clean = targetQuery.trim();
        const err = validateSearch(clean);
        if (err) {
            toast.warning("Kueri terlalu pendek", { description: err });
            return;
        }

        addSearchHistory(clean);
        setHistory(getSearchHistory());
        setIsOpen(false);
        setActiveIndex(-1);

        if (onSearchSubmit) {
            onSearchSubmit(clean);
        } else {
            router.push(`/search?q=${encodeURIComponent(clean)}`);
        }
    };

    // Form submit handler
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < suggestions.length) {
            handleSelectSuggestion(suggestions[activeIndex]);
        } else {
            handleExecuteSearch(query);
        }
    };

    // Selecting a recommendation item
    const handleSelectSuggestion = (item: SearchSuggestionItem) => {
        if (item.type === "anime" && item.mal_id) {
            // Direct Anime Navigation (Google Instant Entity Card)
            addSearchHistory(item.title);
            setHistory(getSearchHistory());
            setIsOpen(false);
            router.push(`/anime/${item.mal_id}`);
        } else {
            setQuery(item.query);
            handleExecuteSearch(item.query);
        }
    };

    // Remove single history item
    const handleRemoveHistory = (e: React.MouseEvent, histQuery: string) => {
        e.stopPropagation();
        removeSearchHistory(histQuery);
        const updated = getSearchHistory();
        setHistory(updated);
    };

    // Clear all history
    const handleClearAllHistory = (e: React.MouseEvent) => {
        e.stopPropagation();
        clearAllSearchHistory();
        setHistory([]);
    };

    // Keyboard navigation (Google style: Up/Down arrow, Enter, Escape, Tab)
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            setIsOpen(true);
            return;
        }

        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((prev) => (prev + 1 >= suggestions.length ? 0 : prev + 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
        } else if (e.key === "Escape") {
            setIsOpen(false);
            setActiveIndex(-1);
        } else if (e.key === "Tab") {
            // Tab to autocomplete query into input (like Google)
            if (activeIndex >= 0 && activeIndex < suggestions.length) {
                e.preventDefault();
                setQuery(suggestions[activeIndex].query);
            }
        }
    };

    // Separate recommendations by category for Google-style layout
    const historyItems = suggestions.filter((s) => s.type === "history");
    const animeItems = suggestions.filter((s) => s.type === "anime");
    const queryAndTagItems = suggestions.filter((s) => s.type !== "history" && s.type !== "anime");

    const isLarge = variant === "large";

    return (
        <div ref={containerRef} className={`relative w-full ${className}`}>
            <form onSubmit={handleSubmit} className="relative w-full">
                {/* Search Input Box (Google pill style) */}
                <div
                    className={`relative flex items-center w-full transition-all duration-200 ${
                        isLarge
                            ? "h-14 px-5 rounded-2xl md:rounded-3xl bg-surface border-2 shadow-lg"
                            : "h-10 px-3.5 rounded-xl md:rounded-2xl bg-surface-hover border shadow-sm"
                    } ${
                        isOpen
                            ? "border-primary/80 ring-2 ring-primary/20 bg-surface shadow-xl"
                            : "border-border hover:border-gray-400/50"
                    }`}
                >
                    {/* Google Search Icon or Live API Loading Spinner */}
                    {isSearchingApi ? (
                        <Loader2
                            size={isLarge ? 20 : 16}
                            className="shrink-0 text-primary animate-spin"
                        />
                    ) : (
                        <Search
                            size={isLarge ? 20 : 16}
                            className={`shrink-0 transition-colors ${
                                isOpen ? "text-primary" : "text-gray-400"
                            }`}
                        />
                    )}

                    {/* Input Field */}
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setIsOpen(true);
                        }}
                        onFocus={() => {
                            setIsOpen(true);
                            setHistory(getSearchHistory());
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder={placeholder}
                        maxLength={100}
                        autoFocus={autoFocus}
                        autoComplete="off"
                        spellCheck="false"
                        className={`w-full bg-transparent border-none outline-none text-text-primary placeholder:text-gray-400/80 transition-all ${
                            isLarge ? "pl-3.5 pr-20 text-base md:text-lg" : "pl-2.5 pr-14 text-sm"
                        }`}
                    />

                    {/* Action buttons on the right of input */}
                    <div className="absolute right-3 flex items-center gap-1.5 shrink-0">
                        {query && (
                            <button
                                type="button"
                                onClick={() => {
                                    setQuery("");
                                    inputRef.current?.focus();
                                    updateSuggestions("", history);
                                }}
                                className="p-1 rounded-full text-gray-400 hover:text-text-primary hover:bg-surface-alt transition-colors"
                                title="Hapus teks"
                            >
                                <X size={isLarge ? 16 : 14} />
                            </button>
                        )}

                        {isLarge ? (
                            <button
                                type="submit"
                                className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
                            >
                                <span>Cari</span>
                                <CornerDownLeft size={13} />
                            </button>
                        ) : (
                            <span className="hidden sm:flex text-[10px] text-gray-400 font-mono px-1.5 py-0.5 rounded border border-border bg-surface-alt/70">
                                ↵
                            </span>
                        )}
                    </div>
                </div>
            </form>

            {/* Google-Style Autocomplete & Recommendations Dropdown */}
            {isOpen && suggestions.length > 0 && (
                <div
                    className={`absolute left-0 right-0 top-full mt-2 z-50 bg-surface rounded-2xl md:rounded-3xl border border-border/80 shadow-2xl overflow-hidden backdrop-blur-md animate-in fade-in-0 zoom-in-95 duration-150`}
                >
                    <div className="max-h-[460px] overflow-y-auto py-2 divide-y divide-border/40 scrollbar-thin">
                        {/* SECTION 1: SEARCH HISTORY (Google Recent Searches) */}
                        {historyItems.length > 0 && (
                            <div className="py-1.5">
                                <div className="flex items-center justify-between px-4 py-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                                    <span className="flex items-center gap-1.5">
                                        <Clock size={12} className="text-gray-400" />
                                        Riwayat Penelusuran
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleClearAllHistory}
                                        className="text-[10px] lowercase text-primary hover:underline hover:text-primary-hover cursor-pointer"
                                    >
                                        Hapus Semua
                                    </button>
                                </div>
                                {historyItems.map((item) => {
                                    const overallIndex = suggestions.findIndex((s) => s.id === item.id);
                                    const isSelected = activeIndex === overallIndex;

                                    return (
                                        <div
                                            key={item.id}
                                            onClick={() => handleSelectSuggestion(item)}
                                            onMouseEnter={() => setActiveIndex(overallIndex)}
                                            className={`group flex items-center justify-between px-4 py-2 cursor-pointer transition-colors ${
                                                isSelected ? "bg-primary/10 text-primary" : "hover:bg-surface-alt text-text-primary"
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <Clock
                                                    size={15}
                                                    className={`shrink-0 ${
                                                        isSelected ? "text-primary" : "text-gray-400"
                                                    }`}
                                                />
                                                <span className="text-sm truncate font-medium">
                                                    {item.title}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={(e) => handleRemoveHistory(e, item.query)}
                                                    className="p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-surface transition-colors"
                                                    title="Hapus dari riwayat"
                                                >
                                                    <X size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* SECTION 2: DIRECT ANIME ENTITY RECOMMENDATIONS (Google Instant Entity Cards) */}
                        {animeItems.length > 0 && (
                            <div className="py-2">
                                <div className="px-4 py-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <Sparkles size={12} className="text-primary" />
                                    Rekomendasi Anime Instan
                                </div>
                                <div className="space-y-1 px-2 pt-1">
                                    {animeItems.map((item) => {
                                        const overallIndex = suggestions.findIndex((s) => s.id === item.id);
                                        const isSelected = activeIndex === overallIndex;

                                        return (
                                            <div
                                                key={item.id}
                                                onClick={() => handleSelectSuggestion(item)}
                                                onMouseEnter={() => setActiveIndex(overallIndex)}
                                                className={`flex items-center justify-between gap-3 p-2.5 rounded-xl cursor-pointer transition-all ${
                                                    isSelected
                                                        ? "bg-primary/10 border border-primary/20 shadow-sm"
                                                        : "hover:bg-surface-alt border border-transparent"
                                                }`}
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    {/* Anime Poster Thumbnail */}
                                                    <div className="w-10 h-14 rounded-lg overflow-hidden bg-surface-alt shrink-0 relative shadow-sm">
                                                        {item.image_url ? (
                                                            <img
                                                                src={item.image_url}
                                                                alt={item.title}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center bg-surface-alt text-gray-400">
                                                                <Film size={16} />
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="min-w-0">
                                                        <h4 className="text-sm font-semibold text-text-primary truncate group-hover:text-primary">
                                                            {item.title}
                                                        </h4>
                                                        <p className="text-xs text-gray-400 truncate mt-0.5">
                                                            {item.subtitle}
                                                        </p>
                                                        {item.score && (
                                                            <div className="flex items-center gap-1 mt-1 text-[11px] text-amber-500 font-medium">
                                                                <Star size={11} className="fill-amber-500" />
                                                                <span>{item.score}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="shrink-0 flex items-center gap-2">
                                                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-primary px-2 py-1 rounded-lg bg-primary/10">
                                                        Lihat Detail
                                                        <ArrowRight size={11} />
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* SECTION 3: QUERY & TRENDING AUTOCOMPLETE SUGGESTIONS */}
                        {queryAndTagItems.length > 0 && (
                            <div className="py-1.5">
                                {query.trim() === "" && (
                                    <div className="px-4 py-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                                        <TrendingUp size={12} className="text-amber-500" />
                                        Tren Penelusuran Anime
                                    </div>
                                )}
                                {queryAndTagItems.map((item) => {
                                    const overallIndex = suggestions.findIndex((s) => s.id === item.id);
                                    const isSelected = activeIndex === overallIndex;

                                    return (
                                        <div
                                            key={item.id}
                                            onClick={() => handleSelectSuggestion(item)}
                                            onMouseEnter={() => setActiveIndex(overallIndex)}
                                            className={`flex items-center justify-between px-4 py-2 cursor-pointer transition-colors ${
                                                isSelected ? "bg-primary/10 text-primary" : "hover:bg-surface-alt text-text-primary"
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                {item.type === "trending" ? (
                                                    <TrendingUp
                                                        size={15}
                                                        className={`shrink-0 ${
                                                            isSelected ? "text-primary" : "text-amber-500"
                                                        }`}
                                                    />
                                                ) : item.type === "genre" ? (
                                                    <Tag
                                                        size={15}
                                                        className={`shrink-0 ${
                                                            isSelected ? "text-primary" : "text-indigo-400"
                                                        }`}
                                                    />
                                                ) : (
                                                    <Search
                                                        size={15}
                                                        className={`shrink-0 ${
                                                            isSelected ? "text-primary" : "text-gray-400"
                                                        }`}
                                                    />
                                                )}

                                                <div className="text-sm truncate">
                                                    {item.matchedPrefix ? (
                                                        <span>
                                                            <span className="text-text-secondary">
                                                                {item.matchedPrefix}
                                                            </span>
                                                            <span className="font-semibold text-text-primary">
                                                                {item.completionText}
                                                            </span>
                                                        </span>
                                                    ) : (
                                                        <span className="font-medium text-text-primary">
                                                            {item.title}
                                                        </span>
                                                    )}
                                                    {item.subtitle && (
                                                        <span className="text-xs text-gray-400 ml-2">
                                                            &bull; {item.subtitle}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Fill query shortcut icon */}
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setQuery(item.query);
                                                    inputRef.current?.focus();
                                                }}
                                                className="p-1 rounded-md text-gray-400 hover:text-text-primary hover:bg-surface transition-colors"
                                                title="Isi ke kolom pencarian"
                                            >
                                                <ArrowUpLeft size={14} />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Google-style Footer Hint */}
                    <div className="px-4 py-2 bg-surface-alt/70 border-t border-border/60 flex items-center justify-between text-[11px] text-gray-400">
                        <div className="flex items-center gap-2">
                            <span>Gunakan</span>
                            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface font-mono text-[10px]">
                                ↑
                            </kbd>
                            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface font-mono text-[10px]">
                                ↓
                            </kbd>
                            <span>untuk navigasi</span>
                            <span className="mx-1">&bull;</span>
                            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface font-mono text-[10px]">
                                ↵ Enter
                            </kbd>
                            <span>untuk memilih</span>
                        </div>
                        <span className="hidden sm:inline font-medium text-primary">
                            Sorai Google Search Engine
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
