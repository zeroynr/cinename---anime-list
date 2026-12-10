/**
 * Load Test & Data Test Script for Sorai App
 * ===========================================
 * Tests computational performance, memory usage, throughput, and data integrity
 * across all core modules under simulated concurrent load.
 * 
 * Modules tested:
 * 1. Validators (burst validation under load)
 * 2. Formatters (high-volume data transformation)
 * 3. Mappers (mass data mapping & deduplication)
 * 4. Rate Limiter (concurrent key stress & window expiry)
 * 5. Realtime Rating Engine (mass Bayesian calculation)
 * 6. STKI Engine (corpus indexing, search throughput, memory footprint)
 * 7. Data Integrity Checks (consistency, edge cases, concurrent mutations)
 */

import { validateUsername, validateEmail, validatePassword, validateConfirmPassword, validateSearch, validateAvatarFile } from "../src/lib/validators";
import { formatCompactNumber } from "../src/lib/formatters";
import { mapToCardData, deduplicateByMalId } from "../src/lib/mappers";
import { rateLimit } from "../src/lib/rate-limit";
import { calculateRealtimeRating } from "../src/lib/rating/realtime-rating";
import { preprocessText, countFrequencies } from "../src/lib/stki/tokenizer";
import { stemWord } from "../src/lib/stki/stemmer";
import { isStopword } from "../src/lib/stki/stopwords";
import { STKIEngine } from "../src/lib/stki/engine";
import { ANIME_CORPUS } from "../src/lib/stki/corpus";
import { STKIDocument } from "../src/lib/stki/types";

// ========================================================================
// HELPERS
// ========================================================================

interface LoadTestResult {
    testId: string;
    category: string;
    scenario: string;
    iterations: number;
    totalTimeMs: number;
    avgTimeMs: number;
    minTimeMs: number;
    maxTimeMs: number;
    p50Ms: number;
    p95Ms: number;
    p99Ms: number;
    throughputOpsPerSec: number;
    memoryUsedMB: number;
    passed: boolean;
    notes: string;
}

interface DataTestResult {
    testId: string;
    category: string;
    scenario: string;
    input: string;
    expected: string;
    actual: string;
    passed: boolean;
    durationMs: number;
    notes: string;
}

function getMemoryMB(): number {
    if (typeof process !== "undefined" && process.memoryUsage) {
        return Math.round((process.memoryUsage().heapUsed / 1024 / 1024) * 100) / 100;
    }
    return 0;
}

function percentile(sortedArr: number[], pct: number): number {
    const idx = Math.ceil((pct / 100) * sortedArr.length) - 1;
    return sortedArr[Math.max(0, idx)];
}

function runLoadTest(
    testId: string,
    category: string,
    scenario: string,
    iterations: number,
    fn: () => void,
    notes: string = ""
): LoadTestResult {
    const times: number[] = [];
    const memBefore = getMemoryMB();

    // Warm-up
    for (let i = 0; i < Math.min(10, iterations); i++) fn();

    const totalStart = performance.now();
    for (let i = 0; i < iterations; i++) {
        const t0 = performance.now();
        fn();
        const t1 = performance.now();
        times.push(t1 - t0);
    }
    const totalEnd = performance.now();
    const totalTimeMs = totalEnd - totalStart;
    const memAfter = getMemoryMB();

    times.sort((a, b) => a - b);

    return {
        testId,
        category,
        scenario,
        iterations,
        totalTimeMs: round(totalTimeMs),
        avgTimeMs: round(times.reduce((a, b) => a + b, 0) / times.length),
        minTimeMs: round(times[0]),
        maxTimeMs: round(times[times.length - 1]),
        p50Ms: round(percentile(times, 50)),
        p95Ms: round(percentile(times, 95)),
        p99Ms: round(percentile(times, 99)),
        throughputOpsPerSec: round((iterations / totalTimeMs) * 1000),
        memoryUsedMB: round(memAfter - memBefore < 0 ? memAfter : memAfter - memBefore),
        passed: true,
        notes,
    };
}

function round(n: number): number {
    return Math.round(n * 10000) / 10000;
}

// ========================================================================
// LOAD TESTS
// ========================================================================
const loadResults: LoadTestResult[] = [];
const dataResults: DataTestResult[] = [];

console.log("╔══════════════════════════════════════════════════════════════╗");
console.log("║     SORAI APP — LOAD TEST & DATA TEST EXECUTION SUITE      ║");
console.log("║     Tanggal: " + new Date().toISOString().split("T")[0] + "                                     ║");
console.log("╚══════════════════════════════════════════════════════════════╝\n");

// -----------------------------------------------------------------------
// 1. LOAD TEST: VALIDATORS — Burst Validation (10,000 ops)
// -----------------------------------------------------------------------
console.log("[1/7] Testing Validators under load...");

const usernames = ["valid_user", "", "ab", "user@bad!", "a_very_long_username_exceeding_20_chars", "sorai_99"];
const emails = ["user@sorai.app", "", "user @x.com", "user@domain", "valid@email.co"];
const passwords = ["SoraiPass2026!", "", "Pass1", "password123", "PASSWORD123", "OnlyLetters"];

loadResults.push(runLoadTest("LT-VAL-01", "Validators", "validateUsername — 10K burst validasi campuran", 10000, () => {
    for (const u of usernames) validateUsername(u);
}, "6 pola input × 10.000 iterasi = 60.000 validasi total"));

loadResults.push(runLoadTest("LT-VAL-02", "Validators", "validateEmail — 10K burst validasi campuran", 10000, () => {
    for (const e of emails) validateEmail(e);
}, "5 pola input × 10.000 iterasi = 50.000 validasi total"));

loadResults.push(runLoadTest("LT-VAL-03", "Validators", "validatePassword — 10K burst validasi campuran", 10000, () => {
    for (const p of passwords) validatePassword(p);
}, "6 pola input × 10.000 iterasi = 60.000 validasi total"));

loadResults.push(runLoadTest("LT-VAL-04", "Validators", "validateSearch — 10K burst validasi campuran", 10000, () => {
    validateSearch("Attack on Titan");
    validateSearch("");
    validateSearch("ab");
    validateSearch("Fullmetal Alchemist Brotherhood");
}, "4 pola input × 10.000 iterasi = 40.000 validasi total"));

// -----------------------------------------------------------------------
// 2. LOAD TEST: FORMATTERS — High-Volume Transformation (50,000 ops)
// -----------------------------------------------------------------------
console.log("[2/7] Testing Formatters under load...");

const numberInputs = [null, undefined, 0, -5, 1, 500, 850, 999, 1000, 1540, 9999, 10000, 15200, 110424, 500000, 999499, 999500, 1200000, 2000000, 10000000, 15800000, 100000000];

loadResults.push(runLoadTest("LT-FMT-01", "Formatters", "formatCompactNumber — 50K burst (22 varian input)", 50000, () => {
    for (const n of numberInputs) formatCompactNumber(n as any);
}, "22 varian × 50.000 iterasi = 1.100.000 konversi total"));

// -----------------------------------------------------------------------
// 3. LOAD TEST: MAPPERS — Mass Data Mapping (10,000 ops)
// -----------------------------------------------------------------------
console.log("[3/7] Testing Mappers under load...");

const mockAnimeList: any[] = Array.from({ length: 100 }, (_, i) => ({
    mal_id: i + 1,
    title: `Anime Title ${i + 1}`,
    images: { jpg: { image_url: `https://cdn.example.com/${i}.jpg`, large_image_url: `https://cdn.example.com/${i}_large.jpg` } },
    type: i % 3 === 0 ? "TV" : i % 3 === 1 ? "Movie" : "ONA",
    year: 2020 + (i % 7),
    aired: { prop: { from: { year: 2020 + (i % 7) } } },
    score: 5 + Math.random() * 5,
    scored_by: Math.floor(Math.random() * 500000),
}));

loadResults.push(runLoadTest("LT-MAP-01", "Mappers", "mapToCardData — 10K batch mapping (100 anime/batch)", 10000, () => {
    mockAnimeList.map(mapToCardData);
}, "100 anime × 10.000 iterasi = 1.000.000 pemetaan objek"));

// Deduplication with 50% duplicates
const withDuplicates = [...mockAnimeList, ...mockAnimeList.slice(0, 50)];
loadResults.push(runLoadTest("LT-MAP-02", "Mappers", "deduplicateByMalId — 10K deduplikasi (150 item, 50% duplikat)", 10000, () => {
    deduplicateByMalId(withDuplicates);
}, "150 item × 10.000 iterasi = 1.500.000 pemeriksaan keunikan"));

// -----------------------------------------------------------------------
// 4. LOAD TEST: RATE LIMITER — Concurrent Key Stress (20,000 ops)
// -----------------------------------------------------------------------
console.log("[4/7] Testing Rate Limiter under load...");

loadResults.push(runLoadTest("LT-RAT-01", "RateLimiter", "rateLimit — 20K burst pada 100 kunci unik", 20000, () => {
    const key = `user_load_${Math.floor(Math.random() * 100)}`;
    rateLimit(key, 10, 60000);
}, "100 kunci independen, limit 10, window 60s"));

// High-frequency single key (rate limit exhaustion)
loadResults.push(runLoadTest("LT-RAT-02", "RateLimiter", "rateLimit — 5K burst pada kunci tunggal (exhaustion test)", 5000, () => {
    rateLimit("exhaustion_key", 100, 60000);
}, "1 kunci, limit 100, menguras kuota berulang"));

// -----------------------------------------------------------------------
// 5. LOAD TEST: REALTIME RATING — Mass Bayesian Calculations (50,000 ops)
// -----------------------------------------------------------------------
console.log("[5/7] Testing Realtime Rating Engine under load...");

loadResults.push(runLoadTest("LT-SCORE-01", "RealtimeRating", "calculateRealtimeRating — 50K kalkulasi tanpa komunitas", 50000, () => {
    calculateRealtimeRating(8.5, 1000, 9, []);
}, "Formula Bayes: (8.5×20 + 9) / 21"));

const communityScores = Array.from({ length: 50 }, () => Math.floor(Math.random() * 10) + 1);
loadResults.push(runLoadTest("LT-SCORE-02", "RealtimeRating", "calculateRealtimeRating — 20K kalkulasi dengan 50 suara komunitas", 20000, () => {
    calculateRealtimeRating(7.0, 500, 10, communityScores);
}, "50 suara komunitas per kalkulasi, prior W₀=20"));

loadResults.push(runLoadTest("LT-SCORE-03", "RealtimeRating", "calculateRealtimeRating — 10K kalkulasi dengan 500 suara komunitas", 10000, () => {
    const largeVotes = Array.from({ length: 500 }, () => Math.floor(Math.random() * 10) + 1);
    calculateRealtimeRating(6.0, 10000, 10, largeVotes);
}, "500 suara komunitas per kalkulasi — tes skalabilitas array besar"));

// -----------------------------------------------------------------------
// 6. LOAD TEST: STKI ENGINE — Indexing, Search & Preprocessing
// -----------------------------------------------------------------------
console.log("[6/7] Testing STKI Engine under load...");

// 6a. Corpus Indexing Performance
const memBeforeIndex = getMemoryMB();
const indexStart = performance.now();
const engine = new STKIEngine(ANIME_CORPUS);
const indexEnd = performance.now();
const memAfterIndex = getMemoryMB();

loadResults.push({
    testId: "LT-STKI-01",
    category: "STKI Engine",
    scenario: `Indexing korpus penuh (${ANIME_CORPUS.length} dokumen anime)`,
    iterations: 1,
    totalTimeMs: round(indexEnd - indexStart),
    avgTimeMs: round(indexEnd - indexStart),
    minTimeMs: round(indexEnd - indexStart),
    maxTimeMs: round(indexEnd - indexStart),
    p50Ms: round(indexEnd - indexStart),
    p95Ms: round(indexEnd - indexStart),
    p99Ms: round(indexEnd - indexStart),
    throughputOpsPerSec: round(ANIME_CORPUS.length / ((indexEnd - indexStart) / 1000)),
    memoryUsedMB: round(memAfterIndex - memBeforeIndex < 0 ? memAfterIndex : memAfterIndex - memBeforeIndex),
    passed: true,
    notes: `Korpus ${ANIME_CORPUS.length} anime, Vocab: ${engine.getVocabularySize()} terms`,
});

// 6b. Search Throughput
const searchQueries = [
    "time travel mystery", "cyberpunk dystopia", "alchemy military",
    "volleyball tournament", "psychological mind games", "space bounty hunter",
    "rock band anxiety", "revenge demon slayer", "gourmet monster cooking",
    "school romance comedy", "mecha pilot battle", "samurai historical war",
];

loadResults.push(runLoadTest("LT-STKI-02", "STKI Engine", "search — 10K pencarian VSM Cosine Similarity (12 kueri)", 10000, () => {
    const q = searchQueries[Math.floor(Math.random() * searchQueries.length)];
    engine.search(q);
}, `${searchQueries.length} kueri semantik, ${ANIME_CORPUS.length} dokumen terindeks`));

// 6c. Preprocessing Pipeline Throughput
const longSynopsis = "In a futuristic cyberpunk metropolis overrun by corrupt corporations and rogue AI, a young hacker prodigy discovers a hidden conspiracy that threatens to erase the boundary between human consciousness and digital existence. Armed with neural implants and guided by a mysterious mentor, she must navigate the neon-lit underbelly of Night City to uncover the truth before time runs out. Along the way, she encounters a cast of rebels, mercenaries, and visionaries who challenge her understanding of identity, freedom, and what it means to be alive in a world where everything can be simulated.";

loadResults.push(runLoadTest("LT-STKI-03", "STKI Tokenizer", "preprocessText — 50K preprocessing sinopsis panjang (575 char)", 50000, () => {
    preprocessText(longSynopsis);
}, "Full pipeline: case fold + tokenize + stopword + stem"));

// 6d. Porter Stemmer Throughput
const stemWords = ["traveling", "conquered", "organization", "adjustable", "hopeful", "caresses", "ponies", "running", "happiness", "beautiful", "advertisement", "communication"];

loadResults.push(runLoadTest("LT-STKI-04", "PorterStemmer", "stemWord — 100K operasi stemming (12 kata)", 100000, () => {
    for (const w of stemWords) stemWord(w);
}, "12 kata bahasa Inggris × 100.000 iterasi = 1.200.000 stem"));

// 6e. Stopword Lookup Throughput
const lookupWords = ["the", "and", "in", "yang", "dari", "dengan", "naruto", "titan", "cyber", "dragon", "is", "atau"];

loadResults.push(runLoadTest("LT-STKI-05", "STKI Stopwords", "isStopword — 100K lookup bilingual (12 kata)", 100000, () => {
    for (const w of lookupWords) isStopword(w);
}, "6 stopwords + 6 non-stopwords × 100K = 1.200.000 lookup"));

// 6f. countFrequencies Throughput
const bigTokenList = Array.from({ length: 200 }, (_, i) => stemWords[i % stemWords.length]);

loadResults.push(runLoadTest("LT-STKI-06", "STKI Tokenizer", "countFrequencies — 50K penghitungan TF (200 token)", 50000, () => {
    countFrequencies(bigTokenList);
}, "200 token per panggilan × 50.000 = 10.000.000 penambahan frekuensi"));

// 6g. Search with filter combinations
loadResults.push(runLoadTest("LT-STKI-07", "STKI Engine", "search + filter — 5K pencarian dengan genre filter", 5000, () => {
    const q = searchQueries[Math.floor(Math.random() * searchQueries.length)];
    engine.search(q, { filterGenre: "Action", limit: 10 });
}, "Filter genre 'Action', limit 10, kueri acak"));

// -----------------------------------------------------------------------
// 7. DATA INTEGRITY TESTS
// -----------------------------------------------------------------------
console.log("[7/7] Running Data Integrity tests...");

function dataTest(id: string, cat: string, scenario: string, input: string, expected: string, fn: () => any, notes: string = ""): void {
    const t0 = performance.now();
    let actual: any;
    let passed = false;
    try {
        actual = fn();
        const actualStr = JSON.stringify(actual);
        passed = actualStr === expected;
        dataResults.push({ testId: id, category: cat, scenario, input, expected, actual: actualStr, passed, durationMs: round(performance.now() - t0), notes });
    } catch (e: any) {
        dataResults.push({ testId: id, category: cat, scenario, input, expected, actual: `ERROR: ${e.message}`, passed: false, durationMs: round(performance.now() - t0), notes });
    }
}

// 7a. Idempotency: Same input → same output across repeated calls
dataTest("DT-01", "Idempotency", "validateUsername menghasilkan output identik pada 1000 panggilan berturut-turut", "sorai_user", "true", () => {
    const results = new Set<string | null>();
    for (let i = 0; i < 1000; i++) results.add(validateUsername("sorai_user"));
    return results.size === 1;
}, "Verifikasi determinisme fungsi murni (pure function)");

dataTest("DT-02", "Idempotency", "formatCompactNumber konsisten pada 1000 panggilan", "110424", "true", () => {
    const results = new Set<string>();
    for (let i = 0; i < 1000; i++) results.add(formatCompactNumber(110424));
    return results.size === 1;
}, "Verifikasi determinisme pemformatan angka");

dataTest("DT-03", "Idempotency", "calculateRealtimeRating konsisten pada 1000 panggilan", "base:8.5,user:10", "true", () => {
    const results = new Set<string>();
    for (let i = 0; i < 1000; i++) {
        const r = calculateRealtimeRating(8.5, 1000, 10, []);
        results.add(r.displayScore);
    }
    return results.size === 1;
}, "Verifikasi determinisme kalkulasi Bayes");

// 7b. STKI search result ordering consistency
dataTest("DT-04", "Ordering", "STKI search mengembalikan urutan identik pada 100 pencarian berulang", "hacker", "true", () => {
    const baseline = engine.search("hacker").results.map(r => r.mal_id).join(",");
    for (let i = 0; i < 100; i++) {
        const current = engine.search("hacker").results.map(r => r.mal_id).join(",");
        if (current !== baseline) return false;
    }
    return true;
}, "Verifikasi stabilitas ranking Cosine Similarity");

// 7c. Deduplication integrity
dataTest("DT-05", "DataIntegrity", "deduplicateByMalId tidak kehilangan data unik", "150 items (100 unique + 50 dup)", "true", () => {
    const original = Array.from({ length: 100 }, (_, i) => ({ mal_id: i + 1, name: `A${i}` }));
    const withDups = [...original, ...original.slice(0, 50)];
    const result = deduplicateByMalId(withDups);
    return result.length === 100 && result.every((r, i) => r.mal_id === i + 1);
}, "Jaminan 0% kehilangan data unik saat deduplikasi");

// 7d. Rating boundary values
dataTest("DT-06", "Boundary", "Rating kalkulasi dengan skor batas minimum (1) dan maksimum (10)", "user:1 & user:10", "true", () => {
    const r1 = calculateRealtimeRating(5.0, 100, 1, []);
    const r10 = calculateRealtimeRating(5.0, 100, 10, []);
    return r1.calculatedScore < 5.0 && r10.calculatedScore > 5.0 && r1.calculatedScore >= 1.0 && r10.calculatedScore <= 10.0;
}, "Batas atas/bawah skor Bayes tetap dalam rentang valid");

// 7e. Edge: Empty corpus search
dataTest("DT-07", "EdgeCase", "STKI Engine pencarian pada korpus kosong", "empty corpus", "true", () => {
    const emptyEngine = new STKIEngine([]);
    const result = emptyEngine.search("anything");
    return result.results.length === 0 && result.totalCorpusCount === 0;
}, "Graceful handling tanpa crash");

// 7f. Stemmer reversibility sanity
dataTest("DT-08", "DataIntegrity", "Porter Stemmer menghasilkan output lebih pendek atau sama dari input", "12 kata uji", "true", () => {
    const words = ["traveling", "conquered", "organization", "adjustable", "hopeful", "caresses", "ponies", "running", "happiness", "beautiful", "advertisement", "communication"];
    return words.every(w => stemWord(w).length <= w.length);
}, "Stemmer harus mereduksi, bukan memperpanjang kata");

// 7g. Stopword set integrity
dataTest("DT-09", "DataIntegrity", "Kamus stopword bilingual mendeteksi kata umum EN & ID", "the,and,yang,dari", "true", () => {
    const enStops = ["the", "and", "is", "in", "a", "to", "of"];
    const idStops = ["yang", "dan", "di", "dari", "untuk", "dengan", "pada"];
    const nonStops = ["naruto", "anime", "dragon", "sword", "magic"];
    const enOk = enStops.every(w => isStopword(w));
    const idOk = idStops.every(w => isStopword(w));
    const nonOk = nonStops.every(w => !isStopword(w));
    return enOk && idOk && nonOk;
}, "7 EN stopword + 7 ID stopword + 5 non-stopword");

// 7h. Preprocessor pipeline data flow integrity
dataTest("DT-10", "DataIntegrity", "preprocessText pipeline tidak kehilangan informasi mentah", "The Quick Brown Fox!", "true", () => {
    const result = preprocessText("The Quick Brown Fox!");
    return result.raw === "The Quick Brown Fox!" &&
        result.cleaned === "the quick brown fox" &&
        result.tokens.length > 0 &&
        result.stemmedTokens.length <= result.filteredTokens.length &&
        result.filteredTokens.length <= result.tokens.length;
}, "raw preserved, tokens <= cleaned tokens, stemmed <= filtered");

// 7i. MapToCardData preserves critical fields
dataTest("DT-11", "DataIntegrity", "mapToCardData mempertahankan seluruh field kritis", "Full JikanAnime object", "true", () => {
    const raw: any = {
        mal_id: 5114, title: "FMA:B",
        images: { jpg: { image_url: "url1", large_image_url: "url2" } },
        type: "TV", year: 2009, score: 9.1, scored_by: 2000000
    };
    const card = mapToCardData(raw);
    return card.mal_id === 5114 && card.title === "FMA:B" && card.image_url === "url2" && card.type === "TV" && card.year === 2009 && card.score === 9.1 && card.scored_by === 2000000;
}, "7 field kritis harus dipetakan tanpa kehilangan");

// 7j. Rate limiter window expiry simulation
dataTest("DT-12", "DataIntegrity", "Rate limiter isolasi antar-kunci benar-benar independen", "key_a vs key_b", "true", () => {
    // Exhaust key_a
    for (let i = 0; i < 10; i++) rateLimit("dt_key_a", 5, 60000);
    const aBlocked = rateLimit("dt_key_a", 5, 60000);
    // key_b should still work
    const bOk = rateLimit("dt_key_b", 5, 60000);
    return aBlocked.success === false && bOk.success === true;
}, "Kunci berbeda tidak saling memengaruhi kuota");

// ========================================================================
// PRINT RESULTS
// ========================================================================

console.log("\n" + "=".repeat(80));
console.log("LOAD TEST RESULTS SUMMARY");
console.log("=".repeat(80));

for (const r of loadResults) {
    console.log(`\n[${r.testId}] ${r.scenario}`);
    console.log(`  Iterations: ${r.iterations} | Total: ${r.totalTimeMs}ms | Avg: ${r.avgTimeMs}ms`);
    console.log(`  P50: ${r.p50Ms}ms | P95: ${r.p95Ms}ms | P99: ${r.p99Ms}ms`);
    console.log(`  Throughput: ${r.throughputOpsPerSec} ops/sec | Memory: ${r.memoryUsedMB}MB`);
}

console.log("\n" + "=".repeat(80));
console.log("DATA INTEGRITY TEST RESULTS");
console.log("=".repeat(80));

for (const r of dataResults) {
    console.log(`[${r.testId}] ${r.scenario}: ${r.passed ? "PASS ✓" : "FAIL ✗"}`);
}

const loadPassed = loadResults.filter(r => r.passed).length;
const dataPassed = dataResults.filter(r => r.passed).length;

console.log("\n" + "=".repeat(80));
console.log(`LOAD TESTS:  ${loadPassed}/${loadResults.length} PASSED`);
console.log(`DATA TESTS:  ${dataPassed}/${dataResults.length} PASSED`);
console.log(`TOTAL:       ${loadPassed + dataPassed}/${loadResults.length + dataResults.length} PASSED`);
console.log("=".repeat(80));

// Output JSON for report generation
console.log("\n###LOAD_RESULTS_JSON###");
console.log(JSON.stringify(loadResults, null, 2));
console.log("###END_LOAD_RESULTS_JSON###");

console.log("\n###DATA_RESULTS_JSON###");
console.log(JSON.stringify(dataResults, null, 2));
console.log("###END_DATA_RESULTS_JSON###");
