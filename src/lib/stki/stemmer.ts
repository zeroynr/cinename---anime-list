/**
 * Implementation of the classic Martin Porter Stemming Algorithm (1980)
 * Standard in Information Retrieval (STKI) for English word suffix stripping.
 */

// Helper functions for Porter Stemmer
function isConsonant(word: string, i: number): boolean {
    const letter = word[i];
    if (letter === "a" || letter === "e" || letter === "i" || letter === "o" || letter === "u") {
        return false;
    }
    if (letter === "y") {
        if (i === 0) return true;
        return !isConsonant(word, i - 1);
    }
    return true;
}

// Measure m of word: [C](VC)^m[V]
function getMeasure(word: string): number {
    let m = 0;
    let i = 0;
    const len = word.length;

    // skip initial consonants
    while (i < len && isConsonant(word, i)) i++;

    while (i < len) {
        // skip vowels
        while (i < len && !isConsonant(word, i)) i++;
        if (i < len) {
            // skip consonants
            while (i < len && isConsonant(word, i)) i++;
            m++;
        }
    }
    return m;
}

function containsVowel(word: string): boolean {
    for (let i = 0; i < word.length; i++) {
        if (!isConsonant(word, i)) return true;
    }
    return false;
}

function endsWithDoubleConsonant(word: string): boolean {
    const len = word.length;
    if (len < 2) return false;
    if (word[len - 1] !== word[len - 2]) return false;
    return isConsonant(word, len - 1);
}

function cvc(word: string): boolean {
    const len = word.length;
    if (len < 3) return false;
    const last = word[len - 1];
    if (last === "w" || last === "x" || last === "y") return false;
    return (
        isConsonant(word, len - 1) &&
        !isConsonant(word, len - 2) &&
        isConsonant(word, len - 3)
    );
}

export function stemWord(word: string): string {
    let w = word.toLowerCase();
    if (w.length < 3) return w;

    // Step 1a
    if (w.endsWith("sses")) {
        w = w.slice(0, -2);
    } else if (w.endsWith("ies")) {
        w = w.slice(0, -2);
    } else if (!w.endsWith("ss") && w.endsWith("s")) {
        w = w.slice(0, -1);
    }

    // Step 1b
    let step1bSuccess = false;
    if (w.endsWith("eed")) {
        const stem = w.slice(0, -3);
        if (getMeasure(stem) > 0) {
            w = stem + "ee";
        }
    } else if (w.endsWith("ed")) {
        const stem = w.slice(0, -2);
        if (containsVowel(stem)) {
            w = stem;
            step1bSuccess = true;
        }
    } else if (w.endsWith("ing")) {
        const stem = w.slice(0, -3);
        if (containsVowel(stem)) {
            w = stem;
            step1bSuccess = true;
        }
    }

    if (step1bSuccess) {
        if (w.endsWith("at") || w.endsWith("bl") || w.endsWith("iz")) {
            w += "e";
        } else if (endsWithDoubleConsonant(w) && !w.endsWith("l") && !w.endsWith("s") && !w.endsWith("z")) {
            w = w.slice(0, -1);
        } else if (getMeasure(w) === 1 && cvc(w)) {
            w += "e";
        }
    }

    // Step 1c
    if (w.endsWith("y")) {
        const stem = w.slice(0, -1);
        if (containsVowel(stem)) {
            w = stem + "i";
        }
    }

    // Step 2
    const step2Map: [string, string][] = [
        ["ational", "ate"],
        ["tional", "tion"],
        ["enci", "ence"],
        ["anci", "ance"],
        ["izer", "ize"],
        ["abli", "able"],
        ["alli", "al"],
        ["entli", "ent"],
        ["eli", "e"],
        ["ousli", "ous"],
        ["ization", "ize"],
        ["ation", "ate"],
        ["ator", "ate"],
        ["alism", "al"],
        ["iveness", "ive"],
        ["fulness", "ful"],
        ["ousness", "ous"],
        ["aliti", "al"],
        ["iviti", "ive"],
        ["biliti", "ble"],
    ];

    for (const [suffix, replacement] of step2Map) {
        if (w.endsWith(suffix)) {
            const stem = w.slice(0, -suffix.length);
            if (getMeasure(stem) > 0) {
                w = stem + replacement;
            }
            break;
        }
    }

    // Step 3
    const step3Map: [string, string][] = [
        ["icate", "ic"],
        ["ative", ""],
        ["alize", "al"],
        ["iciti", "ic"],
        ["ical", "ic"],
        ["ful", ""],
        ["ness", ""],
    ];

    for (const [suffix, replacement] of step3Map) {
        if (w.endsWith(suffix)) {
            const stem = w.slice(0, -suffix.length);
            if (getMeasure(stem) > 0) {
                w = stem + replacement;
            }
            break;
        }
    }

    // Step 4
    const step4Suffixes = [
        "al", "ance", "ence", "er", "ic", "able", "ible", "ant", "ement",
        "ment", "ent", "ou", "ism", "ate", "iti", "ous", "ive", "ize"
    ];

    for (const suffix of step4Suffixes) {
        if (w.endsWith(suffix)) {
            const stem = w.slice(0, -suffix.length);
            if (getMeasure(stem) > 1) {
                w = stem;
            }
            break;
        }
    }

    if (w.endsWith("ion")) {
        const stem = w.slice(0, -3);
        if (getMeasure(stem) > 1 && (stem.endsWith("s") || stem.endsWith("t"))) {
            w = stem;
        }
    }

    // Step 5a
    if (w.endsWith("e")) {
        const stem = w.slice(0, -1);
        const m = getMeasure(stem);
        if (m > 1 || (m === 1 && !cvc(stem))) {
            w = stem;
        }
    }

    // Step 5b
    if (getMeasure(w) > 1 && endsWithDoubleConsonant(w) && w.endsWith("l")) {
        w = w.slice(0, -1);
    }

    return w;
}
