// Root Service - Handles Arabic word root extraction and lookup
import { rootDerivatives, wordToRoot, RootInfo } from '../data/wordsDataIndex';

// Arabic diacritical marks (tashkeel) to remove for matching
const ARABIC_DIACRITICS = /[\u064B-\u0652\u0670\u06D6-\u06ED]/g;

// Common Arabic prefixes and suffixes
const PREFIXES = ['ال', 'و', 'ف', 'ب', 'ل', 'ك', 'س', 'أ', 'وال', 'فال', 'بال', 'كال', 'لل'];
const SUFFIXES = ['ون', 'ين', 'ان', 'ات', 'ة', 'ه', 'ها', 'هم', 'هن', 'كم', 'كن', 'نا', 'ي', 'ك'];

/**
 * Remove Arabic diacritical marks (tashkeel) from text
 */
export function removeDiacritics(text: string): string {
    return text.replace(ARABIC_DIACRITICS, '');
}

/**
 * Normalize Arabic text for comparison
 * - Remove diacritics
 * - Normalize hamza forms
 * - Normalize alef forms
 */
export function normalizeArabic(text: string): string {
    let normalized = removeDiacritics(text);

    // Normalize various forms of Alef
    normalized = normalized.replace(/[أإآٱ]/g, 'ا');

    // Normalize various forms of Hamza
    normalized = normalized.replace(/[ؤئء]/g, 'ء');

    // Normalize Taa Marbuta to Haa
    normalized = normalized.replace(/ة/g, 'ه');

    // Normalize Alef Maksura to Ya
    normalized = normalized.replace(/ى/g, 'ي');

    return normalized;
}

/**
 * Strip common prefixes from Arabic word
 */
function stripPrefixes(word: string): string {
    let result = word;
    for (const prefix of PREFIXES) {
        if (result.startsWith(prefix) && result.length > prefix.length + 2) {
            result = result.substring(prefix.length);
            break;
        }
    }
    return result;
}

/**
 * Strip common suffixes from Arabic word
 */
function stripSuffixes(word: string): string {
    let result = word;
    for (const suffix of SUFFIXES) {
        if (result.endsWith(suffix) && result.length > suffix.length + 2) {
            result = result.substring(0, result.length - suffix.length);
            break;
        }
    }
    return result;
}

const rootCache = new Map<string, string | null>();

/**
 * Find the root of an Arabic word
 * Returns the trilateral root if found, null otherwise
 */
export function findRoot(word: string): string | null {
    if (rootCache.has(word)) {
        return rootCache.get(word) || null;
    }

    // First, normalize the word
    const normalized = normalizeArabic(word);

    // Try direct lookup first
    if (wordToRoot[word]) {
        rootCache.set(word, wordToRoot[word]);
        return wordToRoot[word];
    }

    if (wordToRoot[normalized]) {
        rootCache.set(word, wordToRoot[normalized]);
        return wordToRoot[normalized];
    }

    // Try stripping prefixes
    const stripped = stripPrefixes(normalized);
    if (wordToRoot[stripped]) {
        rootCache.set(word, wordToRoot[stripped]);
        return wordToRoot[stripped];
    }

    // Try stripping suffixes too
    const fullyStripped = stripSuffixes(stripped);
    if (wordToRoot[fullyStripped]) {
        rootCache.set(word, wordToRoot[fullyStripped]);
        return wordToRoot[fullyStripped];
    }

    // Search through all derivatives for a match
    for (const [root, data] of Object.entries(rootDerivatives)) {
        for (const derivInfo of data.derivatives) {
            const normalizedDerivative = normalizeArabic(derivInfo.word);
            if (normalizedDerivative === normalized ||
                normalizedDerivative === stripped ||
                normalizedDerivative === fullyStripped ||
                derivInfo.word === word) {
                rootCache.set(word, root);
                return root;
            }
        }
    }

    rootCache.set(word, null);
    return null;
}

/**
 * Get root data including all derivatives and verse references
 */
export function getRootData(root: string): RootInfo | null {
    return rootDerivatives[root] || null;
}

/**
 * Get all roots that match a partial query
 */
export function searchRoots(query: string): RootInfo[] {
    const normalizedQuery = normalizeArabic(query);
    const results: RootInfo[] = [];

    for (const [root, data] of Object.entries(rootDerivatives)) {
        // Check if root matches
        if (root.includes(normalizedQuery) || normalizeArabic(root).includes(normalizedQuery)) {
            results.push(data);
            continue;
        }

        // Check if any derivative matches
        for (const derivInfo of data.derivatives) {
            if (normalizeArabic(derivInfo.word).includes(normalizedQuery) || derivInfo.word.includes(query)) {
                results.push(data);
                break;
            }
        }
    }

    return results;
}

/**
 * Get all derivatives of a root
 */
export function getDerivatives(root: string): string[] {
    const data = rootDerivatives[root];
    if (!data) return [];
    return data.derivatives.map(d => d.word);
}

/**
 * Get verse references for a root
 */
export function getVerseRefs(root: string): string[] {
    const data = rootDerivatives[root];
    if (!data) return [];
    return data.allVerseRefs;
}

/**
 * Check if a word contains a specific root
 */
export function wordContainsRoot(word: string, root: string): boolean {
    const wordRoot = findRoot(word);
    return wordRoot === root;
}

/**
 * Get all available roots
 */
export function getAllRoots(): string[] {
    return Object.keys(rootDerivatives);
}

/**
 * Count total occurrences of a root across all verses
 */
export function getRootOccurrenceCount(root: string): number {
    const data = rootDerivatives[root];
    if (!data) return 0;
    return data.allVerseRefs.length;
}
