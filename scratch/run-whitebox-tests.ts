import {
  validateUsername,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateSearch,
  validateAvatarFile,
} from "../src/lib/validators";
import { formatCompactNumber } from "../src/lib/formatters";
import { mapToCardData, deduplicateByMalId } from "../src/lib/mappers";
import { rateLimit } from "../src/lib/rate-limit";
import { calculateRealtimeRating } from "../src/lib/rating/realtime-rating";
import { preprocessText, countFrequencies } from "../src/lib/stki/tokenizer";
import { stemWord } from "../src/lib/stki/stemmer";
import { isStopword } from "../src/lib/stki/stopwords";
import { STKIEngine } from "../src/lib/stki/engine";
import { STKIDocument } from "../src/lib/stki/types";

export interface TestCaseResult {
  id: string;
  module: string;
  targetFunction: string;
  description: string;
  inputs: any;
  expected: any;
  actual: any;
  passed: boolean;
  durationMs: number;
  pathTested?: string;
}

const results: TestCaseResult[] = [];

function runTest(
  id: string,
  module: string,
  targetFunction: string,
  description: string,
  inputs: any,
  expected: any,
  execFn: () => any,
  pathTested?: string,
) {
  const t0 = performance.now();
  let actual: any;
  let passed = false;
  try {
    actual = execFn();
    passed = JSON.stringify(actual) === JSON.stringify(expected);
  } catch (e: any) {
    actual = `EXCEPTION: ${e.message}`;
    passed = false;
  }
  const t1 = performance.now();
  results.push({
    id,
    module,
    targetFunction,
    description,
    inputs,
    expected,
    actual,
    passed,
    durationMs: Number((t1 - t0).toFixed(4)),
    pathTested,
  });
}

console.log("=== MEMULAI EKSEKUSI PENGUJIAN WHITE-BOX SORAI APP ===\n");

// -------------------------------------------------------------
// 1. MODULE: VALIDATORS (Basis Path & Condition Coverage)
// -------------------------------------------------------------
// validateUsername (V(G)=5):
runTest(
  "TC-VAL-01",
  "Validators",
  "validateUsername",
  "Path 1: String kosong",
  { value: "" },
  "Nama pengguna wajib diisi",
  () => validateUsername(""),
  "Path 1: trimmed == ''",
);
runTest(
  "TC-VAL-02",
  "Validators",
  "validateUsername",
  "Path 1b: String spasi saja",
  { value: "   " },
  "Nama pengguna wajib diisi",
  () => validateUsername("   "),
  "Path 1: trimmed == ''",
);
runTest(
  "TC-VAL-03",
  "Validators",
  "validateUsername",
  "Path 2: Panjang < 3 karakter (Boundary: 2)",
  { value: "ab" },
  "Nama pengguna minimal 3 karakter",
  () => validateUsername("ab"),
  "Path 2: length < 3",
);
runTest(
  "TC-VAL-04",
  "Validators",
  "validateUsername",
  "Path 3: Panjang > 20 karakter (Boundary: 21)",
  { value: "a_very_long_username_exceeding_20_chars" },
  "Nama pengguna maksimal 20 karakter",
  () => validateUsername("a_very_long_username_exceeding_20_chars"),
  "Path 3: length > 20",
);
runTest(
  "TC-VAL-05",
  "Validators",
  "validateUsername",
  "Path 4: Karakter ilegal simbol (!)",
  { value: "user@name!" },
  "Nama pengguna hanya boleh berisi huruf, angka, dan garis bawah",
  () => validateUsername("user@name!"),
  "Path 4: Regex Mismatch",
);
runTest(
  "TC-VAL-06",
  "Validators",
  "validateUsername",
  "Path 5: Username valid alfanumerik + underscore",
  { value: "sorai_user_99" },
  null,
  () => validateUsername("sorai_user_99"),
  "Path 5: Valid Success",
);

// validateEmail (V(G)=5):
runTest(
  "TC-VAL-07",
  "Validators",
  "validateEmail",
  "Path 1: Email kosong",
  { value: "" },
  "Email wajib diisi",
  () => validateEmail(""),
  "Path 1: trimmed == ''",
);
runTest(
  "TC-VAL-08",
  "Validators",
  "validateEmail",
  "Path 2: Mengandung spasi",
  { value: "user @example.com" },
  "Masukkan alamat email yang valid",
  () => validateEmail("user @example.com"),
  "Path 2: includes(' ')",
);
runTest(
  "TC-VAL-09",
  "Validators",
  "validateEmail",
  "Path 3: Panjang melebihi 254 char (Boundary: 255)",
  { value: "a".repeat(245) + "@domain.com" },
  "Masukkan alamat email yang valid",
  () => validateEmail("a".repeat(245) + "@domain.com"),
  "Path 3: length > 254",
);
runTest(
  "TC-VAL-10",
  "Validators",
  "validateEmail",
  "Path 4: Format regex tidak valid (tanpa domain TLD)",
  { value: "user@domain" },
  "Masukkan alamat email yang valid",
  () => validateEmail("user@domain"),
  "Path 4: !EMAIL_REGEX",
);
runTest(
  "TC-VAL-11",
  "Validators",
  "validateEmail",
  "Path 5: Format email valid standar",
  { value: "user.dev@sorai.app" },
  null,
  () => validateEmail("user.dev@sorai.app"),
  "Path 5: Valid RFC Match",
);

// validatePassword (V(G)=7):
runTest(
  "TC-VAL-12",
  "Validators",
  "validatePassword",
  "Path 1: Password kosong",
  { value: "" },
  "Kata sandi wajib diisi",
  () => validatePassword(""),
  "Path 1: !value",
);
runTest(
  "TC-VAL-13",
  "Validators",
  "validatePassword",
  "Path 2: Panjang < 8 karakter (Boundary: 7)",
  { value: "Pass123" },
  "Kata sandi minimal 8 karakter",
  () => validatePassword("Pass123"),
  "Path 2: length < 8",
);
runTest(
  "TC-VAL-14",
  "Validators",
  "validatePassword",
  "Path 3: Panjang > 64 karakter (Boundary: 65)",
  { value: "Pass1" + "a".repeat(60) },
  "Kata sandi maksimal 64 karakter",
  () => validatePassword("Pass1" + "a".repeat(60)),
  "Path 3: length > 64",
);
runTest(
  "TC-VAL-15",
  "Validators",
  "validatePassword",
  "Path 4a: Tanpa huruf besar [A-Z]",
  { value: "password123" },
  "Kata sandi harus mengandung minimal satu huruf besar, satu huruf kecil, dan satu angka",
  () => validatePassword("password123"),
  "Path 4: Condition !/[A-Z]/",
);
runTest(
  "TC-VAL-16",
  "Validators",
  "validatePassword",
  "Path 4b: Tanpa huruf kecil [a-z]",
  { value: "PASSWORD123" },
  "Kata sandi harus mengandung minimal satu huruf besar, satu huruf kecil, dan satu angka",
  () => validatePassword("PASSWORD123"),
  "Path 4: Condition !/[a-z]/",
);
runTest(
  "TC-VAL-17",
  "Validators",
  "validatePassword",
  "Path 4c: Tanpa angka [0-9]",
  { value: "PasswordUpper" },
  "Kata sandi harus mengandung minimal satu huruf besar, satu huruf kecil, dan satu angka",
  () => validatePassword("PasswordUpper"),
  "Path 4: Condition !/[0-9]/",
);
runTest(
  "TC-VAL-18",
  "Validators",
  "validatePassword",
  "Path 5: Password kuat valid memenuhi seluruh kondisi",
  { value: "SoraiPass2026!" },
  null,
  () => validatePassword("SoraiPass2026!"),
  "Path 5: Valid Success",
);

// validateConfirmPassword (V(G)=3):
runTest(
  "TC-VAL-19",
  "Validators",
  "validateConfirmPassword",
  "Path 1: Confirm kosong",
  { password: "Pass123", confirm: "" },
  "Harap konfirmasi kata sandi kamu",
  () => validateConfirmPassword("Pass123", ""),
  "Path 1: !confirm",
);
runTest(
  "TC-VAL-20",
  "Validators",
  "validateConfirmPassword",
  "Path 2: Password beda",
  { password: "Pass123", confirm: "Pass456" },
  "Kata sandi tidak cocok",
  () => validateConfirmPassword("Pass123", "Pass456"),
  "Path 2: password !== confirm",
);
runTest(
  "TC-VAL-21",
  "Validators",
  "validateConfirmPassword",
  "Path 3: Password identik",
  { password: "Pass123", confirm: "Pass123" },
  null,
  () => validateConfirmPassword("Pass123", "Pass123"),
  "Path 3: Valid Match",
);

// validateSearch (V(G)=3):
runTest(
  "TC-VAL-22",
  "Validators",
  "validateSearch",
  "Path 1: Kueri kosong",
  { value: "  " },
  "Masukkan kata kunci pencarian",
  () => validateSearch("  "),
  "Path 1: !trimmed",
);
runTest(
  "TC-VAL-23",
  "Validators",
  "validateSearch",
  "Path 2: Kueri < 3 karakter (Boundary: 2)",
  { value: "an" },
  "Masukkan minimal 3 karakter",
  () => validateSearch("an"),
  "Path 2: length < 3",
);
runTest(
  "TC-VAL-24",
  "Validators",
  "validateSearch",
  "Path 3: Kueri valid >= 3 karakter (Boundary: 3)",
  { value: "Attack on Titan" },
  null,
  () => validateSearch("Attack on Titan"),
  "Path 3: Valid Success",
);

// validateAvatarFile (V(G)=3):
const mockFile = (type: string, size: number) => ({ type, size }) as File;
runTest(
  "TC-VAL-25",
  "Validators",
  "validateAvatarFile",
  "Path 1: Format tidak diizinkan (application/pdf)",
  { type: "application/pdf", size: 1024 },
  "Hanya gambar berformat JPG, PNG, atau WebP yang diperbolehkan",
  () => validateAvatarFile(mockFile("application/pdf", 1024)),
  "Path 1: !includes(type)",
);
runTest(
  "TC-VAL-26",
  "Validators",
  "validateAvatarFile",
  "Path 2: Ukuran melebihi 2MB (Boundary: 2MB + 1)",
  { type: "image/png", size: 2 * 1024 * 1024 + 1 },
  "Ukuran gambar maksimal 2MB",
  () => validateAvatarFile(mockFile("image/png", 2 * 1024 * 1024 + 1)),
  "Path 2: size > AVATAR_MAX_SIZE",
);
runTest(
  "TC-VAL-27",
  "Validators",
  "validateAvatarFile",
  "Path 3: File gambar WebP valid 500KB",
  { type: "image/webp", size: 500 * 1024 },
  null,
  () => validateAvatarFile(mockFile("image/webp", 500 * 1024)),
  "Path 3: Valid File",
);

// -------------------------------------------------------------
// 2. MODULE: FORMATTERS (formatCompactNumber - V(G)=8)
// -------------------------------------------------------------
runTest(
  "TC-FMT-01",
  "Formatters",
  "formatCompactNumber",
  "Boundary: Input null",
  { num: null },
  "",
  () => formatCompactNumber(null),
  "Guard: non-number",
);
runTest(
  "TC-FMT-02",
  "Formatters",
  "formatCompactNumber",
  "Boundary: Input undefined",
  { num: undefined },
  "",
  () => formatCompactNumber(undefined),
  "Guard: non-number",
);
runTest(
  "TC-FMT-03",
  "Formatters",
  "formatCompactNumber",
  "Boundary: Input 0",
  { num: 0 },
  "",
  () => formatCompactNumber(0),
  "Guard: num <= 0",
);
runTest(
  "TC-FMT-04",
  "Formatters",
  "formatCompactNumber",
  "Boundary: Input negatif (-50)",
  { num: -50 },
  "",
  () => formatCompactNumber(-50),
  "Guard: num <= 0",
);
runTest(
  "TC-FMT-05",
  "Formatters",
  "formatCompactNumber",
  "Range < 1k: Angka 850",
  { num: 850 },
  "850",
  () => formatCompactNumber(850),
  "Range: String(num)",
);
runTest(
  "TC-FMT-06",
  "Formatters",
  "formatCompactNumber",
  "Range 1k-9.9k: 1000 bulat (1k)",
  { num: 1000 },
  "1k",
  () => formatCompactNumber(1000),
  "Range: 1k replace .0",
);
runTest(
  "TC-FMT-07",
  "Formatters",
  "formatCompactNumber",
  "Range 1k-9.9k: 1540 desimal (1.5k)",
  { num: 1540 },
  "1.5k",
  () => formatCompactNumber(1540),
  "Range: 1k with decimal",
);
runTest(
  "TC-FMT-08",
  "Formatters",
  "formatCompactNumber",
  "Range 10k-999k: 110424 dibulatkan (110k)",
  { num: 110424 },
  "110k",
  () => formatCompactNumber(110424),
  "Range: Math.round(num/1000)k",
);
runTest(
  "TC-FMT-09",
  "Formatters",
  "formatCompactNumber",
  "Range >= 999.5k (Jutaan < 10M): 1.2M",
  { num: 1200000 },
  "1.2M",
  () => formatCompactNumber(1200000),
  "Range: Millions < 10",
);
runTest(
  "TC-FMT-10",
  "Formatters",
  "formatCompactNumber",
  "Range >= 999.5k: 2000000 bulat (2M)",
  { num: 2000000 },
  "2M",
  () => formatCompactNumber(2000000),
  "Range: Millions replace .0",
);
runTest(
  "TC-FMT-11",
  "Formatters",
  "formatCompactNumber",
  "Range >= 10M: 15800000 dibulatkan (16M)",
  { num: 15800000 },
  "16M",
  () => formatCompactNumber(15800000),
  "Range: Millions >= 10",
);

// -------------------------------------------------------------
// 3. MODULE: MAPPERS (mapToCardData & deduplicateByMalId)
// -------------------------------------------------------------
const mockRawAnime: any = {
  mal_id: 5114,
  title: "Fullmetal Alchemist: Brotherhood",
  images: {
    jpg: {
      image_url: "https://example.com/fma.jpg",
      large_image_url: "https://example.com/fma_large.jpg",
    },
  },
  type: "TV",
  year: null,
  aired: { prop: { from: { year: 2009 } } },
  score: 9.1,
  scored_by: 2000000,
};

runTest(
  "TC-MAP-01",
  "Mappers",
  "mapToCardData",
  "Pemetaan data lengkap dengan fallback year dari aired",
  mockRawAnime,
  {
    mal_id: 5114,
    title: "Fullmetal Alchemist: Brotherhood",
    image_url: "https://example.com/fma_large.jpg",
    type: "TV",
    year: 2009,
    score: 9.1,
    scored_by: 2000000,
  },
  () => mapToCardData(mockRawAnime),
  "Full mapping branch",
);

runTest(
  "TC-MAP-02",
  "Mappers",
  "mapToCardData",
  "Fallback image_url dan null scored_by",
  { mal_id: 1, title: "Anime Null" },
  {
    mal_id: 1,
    title: "Anime Null",
    image_url: "",
    type: undefined,
    year: null,
    score: undefined,
    scored_by: null,
  },
  () => mapToCardData({ mal_id: 1, title: "Anime Null" } as any),
  "Fallback branch",
);

runTest(
  "TC-MAP-03",
  "Mappers",
  "deduplicateByMalId",
  "Deduplikasi list dengan elemen duplikat berturut-turut",
  [
    { mal_id: 10, name: "A" },
    { mal_id: 20, name: "B" },
    { mal_id: 10, name: "A_dup" },
    { mal_id: 30, name: "C" },
    { mal_id: 20, name: "B_dup" },
  ],
  [
    { mal_id: 10, name: "A" },
    { mal_id: 20, name: "B" },
    { mal_id: 30, name: "C" },
  ],
  () =>
    deduplicateByMalId([
      { mal_id: 10, name: "A" },
      { mal_id: 20, name: "B" },
      { mal_id: 10, name: "A_dup" },
      { mal_id: 30, name: "C" },
      { mal_id: 20, name: "B_dup" },
    ]),
  "Filter uniqueness",
);

// -------------------------------------------------------------
// 4. MODULE: RATE LIMITER (In-Memory Key/Window Control - V(G)=4)
// -------------------------------------------------------------
runTest(
  "TC-RAT-01",
  "RateLimiter",
  "rateLimit",
  "Request pertama pada key baru (Success, remaining = limit - 1)",
  { key: "user_test_1", limit: 3, windowMs: 1000 },
  { success: true, remaining: 2 },
  () => rateLimit("user_test_1", 3, 1000),
  "Path: Entry Baru",
);
runTest(
  "TC-RAT-02",
  "RateLimiter",
  "rateLimit",
  "Request kedua berurutan (Success, remaining = 1)",
  { key: "user_test_1", limit: 3, windowMs: 1000 },
  { success: true, remaining: 1 },
  () => rateLimit("user_test_1", 3, 1000),
  "Path: Increment Entry",
);
runTest(
  "TC-RAT-03",
  "RateLimiter",
  "rateLimit",
  "Request ketiga mencapai limit (Success, remaining = 0)",
  { key: "user_test_1", limit: 3, windowMs: 1000 },
  { success: true, remaining: 0 },
  () => rateLimit("user_test_1", 3, 1000),
  "Path: Entry Limit Reached",
);
runTest(
  "TC-RAT-04",
  "RateLimiter",
  "rateLimit",
  "Request keempat melebihi kuota (Blocked, success = false)",
  { key: "user_test_1", limit: 3, windowMs: 1000 },
  { success: false, remaining: 0 },
  () => rateLimit("user_test_1", 3, 1000),
  "Path: Exceeded Limit (Blocked)",
);
runTest(
  "TC-RAT-05",
  "RateLimiter",
  "rateLimit",
  "Isolasi key berbeda (Key baru tetap diizinkan)",
  { key: "user_test_2", limit: 3, windowMs: 1000 },
  { success: true, remaining: 2 },
  () => rateLimit("user_test_2", 3, 1000),
  "Path: Independent Key",
);

// -------------------------------------------------------------
// 5. MODULE: REALTIME RATING ENGINE (Bayesian Prior Weighting - V(G)=9)
// Formula: (baseScore * 20 + sum(votes)) / (20 + count(votes))
// -------------------------------------------------------------
runTest(
  "TC-SCORE-01",
  "RealtimeRating",
  "calculateRealtimeRating",
  "Tidak ada voting pengguna/komunitas (Return original base score)",
  {
    baseScore: 8.5,
    baseScoredBy: 1000,
    userScore: null,
    communityScores: [],
  },
  {
    baseScore: 8.5,
    baseScoredBy: 1000,
    userScore: null,
    calculatedScore: 8.5,
    scoreDelta: 0,
    displayScore: "8.50",
    totalScoredBy: 1000,
    hasUserRated: false,
    communityVotesCount: 0,
  },
  () => calculateRealtimeRating(8.5, 1000, null, []),
  "Path: allVotes.length === 0",
);

runTest(
  "TC-SCORE-02",
  "RealtimeRating",
  "calculateRealtimeRating",
  "Satu user memberi nilai 10 pada base score 8.0",
  {
    baseScore: 8.0,
    baseScoredBy: 500,
    userScore: 10,
    communityScores: [],
  },
  {
    baseScore: 8.0,
    baseScoredBy: 500,
    userScore: 10,
    calculatedScore: 8.1,
    scoreDelta: 0.1,
    displayScore: "8.10",
    totalScoredBy: 501,
    hasUserRated: true,
    communityVotesCount: 1,
  },
  () => calculateRealtimeRating(8.0, 500, 10, []),
  "Path: Single user vote calculation",
);

runTest(
  "TC-SCORE-03",
  "RealtimeRating",
  "calculateRealtimeRating",
  "Fallback baseScore null (default to 7.0) & baseScoredBy undefined",
  {
    baseScore: null,
    baseScoredBy: undefined,
    userScore: 9,
    communityScores: [],
  },
  {
    baseScore: 7.0,
    baseScoredBy: 0,
    userScore: 9,
    calculatedScore: 7.1,
    scoreDelta: 0.1,
    displayScore: "7.10",
    totalScoredBy: 1,
    hasUserRated: true,
    communityVotesCount: 1,
  },
  () => calculateRealtimeRating(null, undefined, 9, []),
  "Path: Fallback default score",
);

runTest(
  "TC-SCORE-04",
  "RealtimeRating",
  "calculateRealtimeRating",
  "Komunitas 4 pemilih skor tinggi",
  {
    baseScore: 6.0,
    baseScoredBy: 100,
    userScore: 10,
    communityScores: [10, 10, 9, 9],
  },
  {
    baseScore: 6.0,
    baseScoredBy: 100,
    userScore: 10,
    calculatedScore: 6.58,
    scoreDelta: 0.58,
    displayScore: "6.58",
    totalScoredBy: 104,
    hasUserRated: true,
    communityVotesCount: 4,
  },
  () => calculateRealtimeRating(6.0, 100, 10, [10, 10, 9, 9]),
  "Path: Multi-community votes",
);

// -------------------------------------------------------------
// 6. MODULE: STKI - STOPWORDS FILTERING
// -------------------------------------------------------------
runTest(
  "TC-STKI-STOP-01",
  "STKI Stopwords",
  "isStopword",
  "Deteksi Stopword Bahasa Inggris (the, and, in)",
  "the",
  true,
  () => isStopword("the"),
  "EN Stopword Set",
);
runTest(
  "TC-STKI-STOP-02",
  "STKI Stopwords",
  "isStopword",
  "Deteksi Stopword Bahasa Indonesia (yang, dan, di)",
  "yang",
  true,
  () => isStopword("yang"),
  "ID Stopword Set",
);
runTest(
  "TC-STKI-STOP-03",
  "STKI Stopwords",
  "isStopword",
  "Bukan stopword (anime, naruto, cyber)",
  "naruto",
  false,
  () => isStopword("naruto"),
  "Non-stopword Term",
);

// -------------------------------------------------------------
// 7. MODULE: STKI - TEXT PREPROCESSING & TOKENIZER (V(G)=7)
// -------------------------------------------------------------
runTest(
  "TC-STKI-TOK-01",
  "STKI Tokenizer",
  "preprocessText",
  "Kueri kosong atau non-string",
  "",
  {
    raw: "",
    cleaned: "",
    tokens: [],
    filteredTokens: [],
    stemmedTokens: [],
    stopwordsRemoved: [],
  },
  () => preprocessText(""),
  "Path: !text guard",
);

runTest(
  "TC-STKI-TOK-02",
  "STKI Tokenizer",
  "preprocessText",
  "Pipeline lengkap: Case folding, tanda baca, stopword & stemming",
  "The Hunter is Traveling in Tokyo!",
  {
    raw: "The Hunter is Traveling in Tokyo!",
    cleaned: "the hunter is traveling in tokyo",
    tokens: ["the", "hunter", "is", "traveling", "in", "tokyo"],
    filteredTokens: ["hunter", "traveling", "tokyo"],
    stemmedTokens: ["hunter", "travel", "tokyo"],
    stopwordsRemoved: ["the", "is", "in"],
  },
  () => preprocessText("The Hunter is Traveling in Tokyo!"),
  "Path: Complete Preprocessing",
);

runTest(
  "TC-STKI-TOK-03",
  "STKI Tokenizer",
  "countFrequencies",
  "Penghitungan Term Frequency (TF)",
  ["anime", "action", "anime", "action", "anime"],
  {
    anime: 3,
    action: 2,
  },
  () => countFrequencies(["anime", "action", "anime", "action", "anime"]),
  "Path: TF counter loop",
);

// -------------------------------------------------------------
// 8. MODULE: STKI - PORTER STEMMER (Morfologi Kata Bahasa Inggris)
// -------------------------------------------------------------
runTest(
  "TC-STEM-01",
  "PorterStemmer",
  "stemWord",
  "Step 1a: Akhiran 'sses' (caresses -> caress)",
  "caresses",
  "caress",
  () => stemWord("caresses"),
  "Step 1a: sses -> ss",
);
runTest(
  "TC-STEM-02",
  "PorterStemmer",
  "stemWord",
  "Step 1a: Akhiran 'ies' (ponies -> poni)",
  "ponies",
  "poni",
  () => stemWord("ponies"),
  "Step 1a: ies -> i",
);
runTest(
  "TC-STEM-03",
  "PorterStemmer",
  "stemWord",
  "Step 1a: Akhiran 's' biasa (cats -> cat)",
  "cats",
  "cat",
  () => stemWord("cats"),
  "Step 1a: s -> ''",
);
runTest(
  "TC-STEM-04",
  "PorterStemmer",
  "stemWord",
  "Step 1b: Akhiran 'ing' (traveling -> travel)",
  "traveling",
  "travel",
  () => stemWord("traveling"),
  "Step 1b: ing -> stem",
);
runTest(
  "TC-STEM-05",
  "PorterStemmer",
  "stemWord",
  "Step 1b: Akhiran 'ed' (conquered -> conquer)",
  "conquered",
  "conquer",
  () => stemWord("conquered"),
  "Step 1b: ed -> stem",
);
runTest(
  "TC-STEM-06",
  "PorterStemmer",
  "stemWord",
  "Step 1c: Akhiran 'y' preceded by vowel (happy -> happi)",
  "happy",
  "happi",
  () => stemWord("happy"),
  "Step 1c: y -> i",
);
// Step 2 + Step 4 Cascading: 'organization' -> Step 2 ('ization'->'ize' => 'organize') -> Step 4 ('ize' stripped when m > 1 => 'organ')
runTest(
  "TC-STEM-07",
  "PorterStemmer",
  "stemWord",
  "Step 2 & Step 4: Reduksi bertingkat 'organization' -> 'organ'",
  "organization",
  "organ",
  () => stemWord("organization"),
  "Step 2 + Step 4 Cascading",
);
runTest(
  "TC-STEM-08",
  "PorterStemmer",
  "stemWord",
  "Step 3: Akhiran 'ful' (hopeful -> hope)",
  "hopeful",
  "hope",
  () => stemWord("hopeful"),
  "Step 3: ful -> ''",
);
runTest(
  "TC-STEM-09",
  "PorterStemmer",
  "stemWord",
  "Step 4: Akhiran 'able' (adjustable -> adjust)",
  "adjustable",
  "adjust",
  () => stemWord("adjustable"),
  "Step 4: able -> stem",
);
runTest(
  "TC-STEM-10",
  "PorterStemmer",
  "stemWord",
  "Kata pendek (< 3 karakter di-bypass)",
  "an",
  "an",
  () => stemWord("an"),
  "Guard: w.length < 3",
);

// -------------------------------------------------------------
// 9. MODULE: STKI - INVERTED INDEX & VECTOR SPACE MODEL ENGINE
// -------------------------------------------------------------
const sampleCorpus: STKIDocument[] = [
  {
    id: 1,
    mal_id: 101,
    title: "Cyber City Adventures",
    synopsis:
      "In a futuristic cyberpunk metropolis, a lone cyborg hacker fights corrupt corporations.",
    genres: ["Sci-Fi", "Action"],
    type: "TV",
    status: "Finished Airing",
    year: 2024,
    score: 8.0,
    image_url: "https://example.com/101.jpg",
  },
  {
    id: 2,
    mal_id: 102,
    title: "Cooking Dungeon Fantasy",
    synopsis:
      "Adventurers delve into a mysterious dungeon to slay monsters and cook delicious gourmet meals.",
    genres: ["Fantasy", "Gourmet"],
    type: "TV",
    status: "Finished Airing",
    year: 2023,
    score: 7.5,
    image_url: "https://example.com/102.jpg",
  },
  {
    id: 3,
    mal_id: 103,
    title: "Hacker Chronicles",
    synopsis:
      "A brilliant young hacker exposes dark secrets hidden inside high-tech server networks.",
    genres: ["Sci-Fi", "Mystery"],
    type: "TV",
    status: "Finished Airing",
    year: 2025,
    score: 8.5,
    image_url: "https://example.com/103.jpg",
  },
];
const engine = new STKIEngine(sampleCorpus);

runTest(
  "TC-STKI-ENG-01",
  "STKI Engine",
  "getDocumentCount",
  "Jumlah dokumen korpus terindeks",
  {},
  3,
  () => engine.getDocumentCount(),
  "Indexing verify",
);
runTest(
  "TC-STKI-ENG-02",
  "STKI Engine",
  "getVocabularySize",
  "Kosakata Inverted Index terbentuk (> 0)",
  {},
  true,
  () => engine.getVocabularySize() > 10,
  "Inverted Index size",
);

// Test search: Kueri "hacker cyberpunk" memeringkatkan Doc 103 dan Doc 101 ke dalam top 2
const searchRes1 = engine.search("hacker cyberpunk");
runTest(
  "TC-STKI-ENG-03",
  "STKI Engine",
  "search",
  "Pencarian 'hacker cyberpunk' mengambil dokumen relevan dalam Top 2",
  "hacker cyberpunk",
  true,
  () => {
    const topIds = searchRes1.results.map((r) => r.mal_id);
    return topIds.includes(101) && topIds.includes(103) && topIds[0] === 103;
  },
  "Vector Space Cosine Ranking + Title Weight 3.0x",
);

// Test filter genre:
const searchFiltered = engine.search("hacker", { filterGenre: "Mystery" });
runTest(
  "TC-STKI-ENG-04",
  "STKI Engine",
  "search",
  "Filter Genre 'Mystery' hanya menyaring doc 103",
  { query: "hacker", filterGenre: "Mystery" },
  [103],
  () => {
    return searchFiltered.results.map((r) => r.mal_id);
  },
  "Filtered Search Path",
);

// Test query analysis (Explainable IR):
const searchAnalysis = engine.search("cooking monsters in dungeon");
runTest(
  "TC-STKI-ENG-05",
  "STKI Engine",
  "search.queryAnalysis",
  "Inspeksi TF-IDF kueri mengekstraksi terms valid",
  "cooking monsters in dungeon",
  true,
  () => {
    const analysis = searchAnalysis.queryAnalysis;
    return (
      analysis.stemmedTokens.length >= 3 &&
      analysis.stemmedTokens.some((t) => t === "cook" || t === "dungeon")
    );
  },
  "Query Analysis TF-IDF Breakdown",
);

// Test empty query guard:
const searchEmpty = engine.search("   ");
runTest(
  "TC-STKI-ENG-06",
  "STKI Engine",
  "search",
  "Guard pencarian kueri kosong",
  "   ",
  0,
  () => searchEmpty.results.length,
  "Empty Query Branch",
);

// Print Summary
console.log("\n=======================================================");
console.log(`TOTAL TEST CASES EXECUTED: ${results.length}`);
const passedCount = results.filter((r) => r.passed).length;
const failedCount = results.filter((r) => !r.passed).length;
console.log(`PASSED: ${passedCount}`);
console.log(`FAILED: ${failedCount}`);
console.log(
  `SUCCESS RATE: ${((passedCount / results.length) * 100).toFixed(2)}%`,
);
console.log("=======================================================\n");

// Export results as JSON to stdout for collection
console.log("###RESULTS_JSON_START###");
console.log(JSON.stringify(results, null, 2));
console.log("###RESULTS_JSON_END###");
