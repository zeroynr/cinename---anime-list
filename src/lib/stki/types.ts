export interface STKIDocument {
    id: number;
    mal_id: number;
    title: string;
    title_english?: string | null;
    title_japanese?: string | null;
    synopsis: string | null;
    genres: string[];
    themes?: string[];
    demographics?: string[];
    type: string | null;
    year: number | null;
    score: number | null;
    image_url: string;
    status?: string | null;
}

export interface STKITokenInfo {
    raw: string;
    cleaned: string;
    tokens: string[];
    filteredTokens: string[];
    stemmedTokens: string[];
    stopwordsRemoved: string[];
}

export interface TermPosting {
    docId: number;
    tf: number;              // Raw or normalized frequency in doc
    fieldBoostTf: number;    // Field weighted frequency (title x3, genres x2, synopsis x1)
}

export interface InvertedIndexEntry {
    term: string;
    docFrequency: number;    // DF (number of docs containing term)
    idf: number;             // Inverse Document Frequency
    postings: Map<number, TermPosting>; // docId -> posting
}

export interface TermDetail {
    term: string;
    queryWeight: number;
    docWeight: number;
    contribution: number;
    tfInDoc: number;
    idf: number;
}

export interface STKISearchResult {
    mal_id: number;
    title: string;
    title_english?: string | null;
    image_url: string;
    type: string | null;
    year: number | null;
    score: number | null;
    genres: string[];
    synopsis: string | null;
    // STKI specific attributes
    similarityScore: number;     // Cosine Similarity 0..1
    matchPercentage: number;     // 0..100%
    matchedTerms: string[];
    termDetails: TermDetail[];
    highlightedSnippet?: string;
}

export interface STKIQueryAnalysis {
    rawQuery: string;
    cleanedQuery: string;
    tokens: string[];
    filteredTokens: string[];
    stemmedTokens: string[];
    stopwordsRemoved: string[];
    queryVector: Record<string, number>;
    queryMagnitude: number;
}

export interface STKICosineBreakdown {
    docId: number;
    title: string;
    dotProduct: number;
    queryMagnitude: number;
    docMagnitude: number;
    cosineSimilarity: number;
    matchedTerms: string[];
}

export interface STKISearchOutput {
    results: STKISearchResult[];
    queryAnalysis: STKIQueryAnalysis;
    totalCorpusCount: number;
    executionTimeMs: number;
    topCosineBreakdowns: STKICosineBreakdown[];
}
