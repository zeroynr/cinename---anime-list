import { isStopword } from "./stopwords";
import { stemWord } from "./stemmer";
import { STKITokenInfo } from "./types";

export interface PreprocessOptions {
    useStemming?: boolean;
    removeStopwords?: boolean;
    minTokenLength?: number;
}

/**
 * Text preprocessing pipeline for STKI:
 * 1. Case Folding: Lowercases text and normalizes whitespace
 * 2. Tokenization: Splits into alphanumeric words
 * 3. Stopword Removal: Filters out non-informative words
 * 4. Stemming: Reduces tokens to basic morphological root using Porter Stemmer
 */
export function preprocessText(text: string, options: PreprocessOptions = {}): STKITokenInfo {
    const {
        useStemming = true,
        removeStopwords = true,
        minTokenLength = 2
    } = options;

    if (!text || typeof text !== "string") {
        return {
            raw: "",
            cleaned: "",
            tokens: [],
            filteredTokens: [],
            stemmedTokens: [],
            stopwordsRemoved: [],
        };
    }

    // 1. Case folding & punctuation stripping (keeping alphanumeric and spaces)
    const cleaned = text
        .toLowerCase()
        // Replace punctuation, special chars, symbols with space
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    // 2. Tokenization
    const rawTokens = cleaned.length > 0 ? cleaned.split(" ") : [];
    const validTokens = rawTokens.filter((token) => token.length >= minTokenLength);

    // 3. Stopword Filtering
    const filteredTokens: string[] = [];
    const stopwordsRemoved: string[] = [];

    for (const token of validTokens) {
        if (removeStopwords && isStopword(token)) {
            stopwordsRemoved.push(token);
        } else {
            filteredTokens.push(token);
        }
    }

    // 4. Stemming
    const stemmedTokens = filteredTokens.map((token) => {
        return useStemming ? stemWord(token) : token;
    });

    return {
        raw: text,
        cleaned,
        tokens: validTokens,
        filteredTokens,
        stemmedTokens,
        stopwordsRemoved,
    };
}

/**
 * Extracts term frequencies (TF) from a list of tokens.
 */
export function countFrequencies(tokens: string[]): Record<string, number> {
    const freq: Record<string, number> = {};
    for (const token of tokens) {
        freq[token] = (freq[token] || 0) + 1;
    }
    return freq;
}
