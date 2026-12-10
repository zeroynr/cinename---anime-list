import { preprocessText, countFrequencies } from "./tokenizer";
import {
    STKIDocument,
    STKISearchResult,
    STKIQueryAnalysis,
    STKICosineBreakdown,
    STKISearchOutput,
    InvertedIndexEntry,
    TermDetail,
} from "./types";
import { ANIME_CORPUS } from "./corpus";

export interface SearchOptions {
    filterType?: string;
    filterGenre?: string;
    filterStatus?: string;
    minSimilarity?: number;
    useStemming?: boolean;
    useStopwordRemoval?: boolean;
    limit?: number;
}

export class STKIEngine {
    private documents: Map<number, STKIDocument> = new Map();
    // Inverted Index: term -> InvertedIndexEntry
    private invertedIndex: Map<string, InvertedIndexEntry> = new Map();
    // Document term weights: docId -> { term: weight }
    private docVectors: Map<number, Record<string, number>> = new Map();
    // Document vector magnitudes (Euclidean norm ||D||): docId -> magnitude
    private docMagnitudes: Map<number, number> = new Map();
    // Matched raw tokens mapping for highlighting
    private docTokenMap: Map<number, Set<string>> = new Map();

    constructor(initialDocs: STKIDocument[] = ANIME_CORPUS) {
        this.indexDocuments(initialDocs);
    }

    /**
     * Index a collection of documents into the Inverted Index and calculate TF-IDF vectors.
     */
    public indexDocuments(docs: STKIDocument[]): void {
        for (const doc of docs) {
            this.documents.set(doc.mal_id, doc);
        }
        this.rebuildIndex();
    }

    /**
     * Add single or multiple documents dynamically (e.g. from API results).
     */
    public addDocuments(docs: STKIDocument[]): void {
        let addedCount = 0;
        for (const doc of docs) {
            if (!this.documents.has(doc.mal_id)) {
                this.documents.set(doc.mal_id, doc);
                addedCount++;
            }
        }
        if (addedCount > 0) {
            this.rebuildIndex();
        }
    }

    /**
     * Get total number of indexed documents in the corpus.
     */
    public getDocumentCount(): number {
        return this.documents.size;
    }

    /**
     * Get total number of unique terms in the vocabulary.
     */
    public getVocabularySize(): number {
        return this.invertedIndex.size;
    }

    /**
     * Rebuild the entire inverted index and document vectors.
     */
    private rebuildIndex(): void {
        this.invertedIndex.clear();
        this.docVectors.clear();
        this.docMagnitudes.clear();
        this.docTokenMap.clear();

        const N = this.documents.size;
        if (N === 0) return;

        // Temporary storage for raw weighted term frequencies per document
        const docTermFrequencies: Map<number, Record<string, number>> = new Map();

        // 1. Preprocess each document with field weighting
        for (const [docId, doc] of Array.from(this.documents.entries())) {
            const rawTokensSet = new Set<string>();

            // Title has high weight (3.0)
            const titleText = `${doc.title} ${doc.title_english || ""} ${doc.title_japanese || ""}`;
            const titlePrep = preprocessText(titleText);
            const titleFreq = countFrequencies(titlePrep.stemmedTokens);
            titlePrep.tokens.forEach((t) => rawTokensSet.add(t));

            // Genres & Themes have medium weight (2.0)
            const genreText = `${doc.genres.join(" ")} ${(doc.themes || []).join(" ")}`;
            const genrePrep = preprocessText(genreText);
            const genreFreq = countFrequencies(genrePrep.stemmedTokens);
            genrePrep.tokens.forEach((t) => rawTokensSet.add(t));

            // Synopsis has standard weight (1.0)
            const synopsisPrep = preprocessText(doc.synopsis || "");
            const synopsisFreq = countFrequencies(synopsisPrep.stemmedTokens);
            synopsisPrep.tokens.forEach((t) => rawTokensSet.add(t));

            this.docTokenMap.set(docId, rawTokensSet);

            // Combine with field weights
            const combinedWeightedTf: Record<string, number> = {};

            // Title weight 3.0
            for (const [term, freq] of Object.entries(titleFreq)) {
                combinedWeightedTf[term] = (combinedWeightedTf[term] || 0) + freq * 3.0;
            }

            // Genre weight 2.0
            for (const [term, freq] of Object.entries(genreFreq)) {
                combinedWeightedTf[term] = (combinedWeightedTf[term] || 0) + freq * 2.0;
            }

            // Synopsis weight 1.0
            for (const [term, freq] of Object.entries(synopsisFreq)) {
                combinedWeightedTf[term] = (combinedWeightedTf[term] || 0) + freq * 1.0;
            }

            docTermFrequencies.set(docId, combinedWeightedTf);

            // Populate Inverted Index postings
            for (const [term, weightedFreq] of Object.entries(combinedWeightedTf)) {
                if (!this.invertedIndex.has(term)) {
                    this.invertedIndex.set(term, {
                        term,
                        docFrequency: 0,
                        idf: 0,
                        postings: new Map(),
                    });
                }
                const entry = this.invertedIndex.get(term)!;
                entry.postings.set(docId, {
                    docId,
                    tf: weightedFreq,
                    fieldBoostTf: weightedFreq,
                });
            }
        }

        // 2. Compute Document Frequency (DF) and Smooth IDF for each term:
        // IDF(t) = ln((N + 1) / (DF(t) + 1)) + 1
        for (const [term, entry] of Array.from(this.invertedIndex.entries())) {
            const df = entry.postings.size;
            entry.docFrequency = df;
            entry.idf = Math.log((N + 1) / (df + 1)) + 1.0;
        }

        // 3. Compute TF-IDF vectors and Euclidean norms (Magnitudes) for each document
        for (const [docId, termFreqs] of Array.from(docTermFrequencies.entries())) {
            const vector: Record<string, number> = {};
            let sumSquares = 0;

            for (const [term, tf] of Object.entries(termFreqs)) {
                const idf = this.invertedIndex.get(term)?.idf || 1.0;
                // Sub-linear TF scaling: (1 + ln(tf)) * idf
                const tfScaled = 1 + Math.log(tf);
                const weight = tfScaled * idf;
                vector[term] = weight;
                sumSquares += weight * weight;
            }

            this.docVectors.set(docId, vector);
            this.docMagnitudes.set(docId, Math.sqrt(sumSquares));
        }
    }

    /**
     * Search the corpus using Vector Space Model (VSM) & Cosine Similarity.
     */
    public search(query: string, options: SearchOptions = {}): STKISearchOutput {
        const startTime = performance.now();
        const {
            filterType,
            filterGenre,
            filterStatus,
            minSimilarity = 0.01,
            useStemming = true,
            useStopwordRemoval = true,
            limit = 24,
        } = options;

        if (!query || query.trim().length === 0) {
            return {
                results: [],
                queryAnalysis: {
                    rawQuery: "",
                    cleanedQuery: "",
                    tokens: [],
                    filteredTokens: [],
                    stemmedTokens: [],
                    stopwordsRemoved: [],
                    queryVector: {},
                    queryMagnitude: 0,
                },
                totalCorpusCount: this.documents.size,
                executionTimeMs: 0,
                topCosineBreakdowns: [],
            };
        }

        // 1. Preprocess Query
        const queryPrep = preprocessText(query, {
            useStemming,
            removeStopwords: useStopwordRemoval,
        });

        // If all tokens were filtered as stopwords, fall back to keeping them
        const termsToUse = queryPrep.stemmedTokens.length > 0
            ? queryPrep.stemmedTokens
            : queryPrep.tokens;

        const queryTermFreqs = countFrequencies(termsToUse);

        // 2. Build Query Vector and calculate magnitude ||Q||
        const queryVector: Record<string, number> = {};
        let querySumSquares = 0;
        const totalDocs = this.documents.size;

        for (const [term, tf] of Object.entries(queryTermFreqs)) {
            // Get IDF from index or calculate default if term is unseen
            const indexEntry = this.invertedIndex.get(term);
            const idf = indexEntry
                ? indexEntry.idf
                : Math.log((totalDocs + 1) / 1) + 1.0;

            const tfScaled = 1 + Math.log(tf);
            const weight = tfScaled * idf;
            queryVector[term] = weight;
            querySumSquares += weight * weight;
        }

        const queryMagnitude = Math.sqrt(querySumSquares);

        const queryAnalysis: STKIQueryAnalysis = {
            rawQuery: query,
            cleanedQuery: queryPrep.cleaned,
            tokens: queryPrep.tokens,
            filteredTokens: queryPrep.filteredTokens,
            stemmedTokens: queryPrep.stemmedTokens,
            stopwordsRemoved: queryPrep.stopwordsRemoved,
            queryVector,
            queryMagnitude,
        };

        if (queryMagnitude === 0) {
            return {
                results: [],
                queryAnalysis,
                totalCorpusCount: this.documents.size,
                executionTimeMs: performance.now() - startTime,
                topCosineBreakdowns: [],
            };
        }

        // 3. Compute Cosine Similarity between Query Vector and Document Vectors
        // Score(Q, D) = DotProduct(Q, D) / (||Q|| * ||D||)
        const candidateScores: Map<
            number,
            {
                dotProduct: number;
                matchedTerms: string[];
                termDetails: TermDetail[];
            }
        > = new Map();

        for (const [term, qWeight] of Object.entries(queryVector)) {
            const indexEntry = this.invertedIndex.get(term);
            if (!indexEntry) continue;

            for (const [docId, posting] of Array.from(indexEntry.postings.entries())) {
                const docVec = this.docVectors.get(docId);
                if (!docVec) continue;

                const docWeight = docVec[term] || 0;
                if (docWeight === 0) continue;

                const contribution = qWeight * docWeight;

                if (!candidateScores.has(docId)) {
                    candidateScores.set(docId, {
                        dotProduct: 0,
                        matchedTerms: [],
                        termDetails: [],
                    });
                }

                const cand = candidateScores.get(docId)!;
                cand.dotProduct += contribution;
                cand.matchedTerms.push(term);
                cand.termDetails.push({
                    term,
                    queryWeight: Number(qWeight.toFixed(4)),
                    docWeight: Number(docWeight.toFixed(4)),
                    contribution: Number(contribution.toFixed(4)),
                    tfInDoc: posting.tf,
                    idf: Number(indexEntry.idf.toFixed(4)),
                });
            }
        }

        // 4. Calculate final Cosine Similarity, apply filters, and rank
        const scoredDocs: Array<{
            doc: STKIDocument;
            similarity: number;
            dotProduct: number;
            docMagnitude: number;
            matchedTerms: string[];
            termDetails: TermDetail[];
        }> = [];

        for (const [docId, cand] of Array.from(candidateScores.entries())) {
            const doc = this.documents.get(docId);
            if (!doc) continue;

            // Apply metadata filters if specified
            if (filterType && filterType !== "all" && doc.type?.toLowerCase() !== filterType.toLowerCase()) {
                continue;
            }
            if (
                filterGenre &&
                filterGenre !== "all" &&
                !doc.genres.some((g) => g.toLowerCase() === filterGenre.toLowerCase())
            ) {
                continue;
            }
            if (filterStatus && filterStatus !== "all" && doc.status && doc.status.toLowerCase() !== filterStatus.toLowerCase()) {
                continue;
            }

            const docMag = this.docMagnitudes.get(docId) || 1.0;
            const cosineSim = cand.dotProduct / (queryMagnitude * docMag);

            // Title Exact & Phrase Boost for high search accuracy
            const cleanQ = queryPrep.cleaned.toLowerCase().trim();
            const titleLower = doc.title.toLowerCase();
            const titleEnLower = (doc.title_english || "").toLowerCase();
            const titleJpLower = (doc.title_japanese || "").toLowerCase();

            let titleMatchBonus = 0;
            if (cleanQ.length > 0) {
                if (titleLower === cleanQ || titleEnLower === cleanQ || titleJpLower === cleanQ) {
                    titleMatchBonus = 0.65; // Exact full title match
                } else if (titleLower.startsWith(cleanQ) || titleEnLower.startsWith(cleanQ)) {
                    titleMatchBonus = 0.45; // Title starts with query
                } else if (titleLower.includes(cleanQ) || titleEnLower.includes(cleanQ)) {
                    titleMatchBonus = 0.30; // Title contains query phrase
                } else {
                    // Check token coverage in title
                    const meaningfulTokens = queryPrep.tokens.filter((t) => t.length > 1);
                    if (meaningfulTokens.length > 0) {
                        const matchedCount = meaningfulTokens.filter(
                            (t) => titleLower.includes(t) || titleEnLower.includes(t)
                        ).length;
                        if (matchedCount === meaningfulTokens.length) {
                            titleMatchBonus = 0.25;
                        } else if (matchedCount > 0) {
                            titleMatchBonus = 0.12 * (matchedCount / meaningfulTokens.length);
                        }
                    }
                }
            }

            const combinedScore = cosineSim + titleMatchBonus;

            if (combinedScore >= minSimilarity) {
                scoredDocs.push({
                    doc,
                    similarity: combinedScore,
                    dotProduct: cand.dotProduct,
                    docMagnitude: docMag,
                    matchedTerms: cand.matchedTerms,
                    termDetails: cand.termDetails,
                });
            }
        }

        // Sort descending by Cosine Similarity
        scoredDocs.sort((a, b) => b.similarity - a.similarity);

        // Normalize scores: compute match percentage
        // In VSM cosine similarity is between 0 and 1. We scale for intuitive UI display.
        const maxScore = scoredDocs.length > 0 ? scoredDocs[0].similarity : 1.0;

        const results: STKISearchResult[] = scoredDocs.slice(0, limit).map((item) => {
            // Relative match percentage normalized against top hit with logarithmic smoothing
            const percentage = Math.min(100, Math.max(1, Math.round((item.similarity / maxScore) * 98)));
            const snippet = this.generateSnippet(item.doc.synopsis || "", queryPrep.tokens);

            return {
                mal_id: item.doc.mal_id,
                title: item.doc.title,
                title_english: item.doc.title_english,
                image_url: item.doc.image_url,
                type: item.doc.type,
                year: item.doc.year,
                score: item.doc.score,
                genres: item.doc.genres,
                synopsis: item.doc.synopsis,
                similarityScore: Number(item.similarity.toFixed(4)),
                matchPercentage: percentage,
                matchedTerms: item.matchedTerms,
                termDetails: item.termDetails.sort((a, b) => b.contribution - a.contribution),
                highlightedSnippet: snippet,
            };
        });

        // Provide top 5 breakdowns for explainable IR inspection
        const topCosineBreakdowns: STKICosineBreakdown[] = scoredDocs.slice(0, 5).map((item) => ({
            docId: item.doc.mal_id,
            title: item.doc.title,
            dotProduct: Number(item.dotProduct.toFixed(4)),
            queryMagnitude: Number(queryMagnitude.toFixed(4)),
            docMagnitude: Number(item.docMagnitude.toFixed(4)),
            cosineSimilarity: Number(item.similarity.toFixed(4)),
            matchedTerms: item.matchedTerms,
        }));

        const executionTimeMs = performance.now() - startTime;

        return {
            results,
            queryAnalysis,
            totalCorpusCount: this.documents.size,
            executionTimeMs: Number(executionTimeMs.toFixed(2)),
            topCosineBreakdowns,
        };
    }

    /**
     * Generate an excerpt snippet from synopsis highlighting matched terms.
     */
    private generateSnippet(synopsis: string, queryTokens: string[]): string {
        if (!synopsis) return "";
        if (!queryTokens || queryTokens.length === 0) {
            return synopsis.length > 160 ? synopsis.slice(0, 157) + "..." : synopsis;
        }

        const sentences = synopsis.split(/(?<=[.?!])\s+/);
        let bestSentence = sentences[0] || synopsis;
        let maxMatches = -1;

        const lowerTokens = queryTokens.map((t) => t.toLowerCase());

        for (const s of sentences) {
            const sLower = s.toLowerCase();
            let matches = 0;
            for (const t of lowerTokens) {
                if (sLower.includes(t)) matches++;
            }
            if (matches > maxMatches) {
                maxMatches = matches;
                bestSentence = s;
            }
        }

        // Truncate to reasonable length
        if (bestSentence.length > 200) {
            bestSentence = bestSentence.slice(0, 197) + "...";
        }

        return bestSentence;
    }
}

// Global Singleton Instance for fast reuse across the application
let globalSTKIEngine: STKIEngine | null = null;

export function getSTKIEngine(): STKIEngine {
    if (!globalSTKIEngine) {
        globalSTKIEngine = new STKIEngine(ANIME_CORPUS);
    }
    return globalSTKIEngine;
}
