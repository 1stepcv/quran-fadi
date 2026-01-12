// Quran Service - Handles verse lookups and searches
import { verses, verseMap, Verse } from '../data/versesData';
import { surahNames, rootDerivatives } from '../data/wordsDataIndex';
import { removeDiacritics, normalizeArabic } from './rootService';

export interface VerseWithInfo extends Verse {
    surahName: string;
    surahNameAr: string;
    surahNumber: number;
    ayahNumber: number;
}

/**
 * Get a verse by its key (e.g., "2:255")
 */
export function getVerse(verseKey: string): VerseWithInfo | null {
    const verse = verseMap[verseKey];
    if (!verse) return null;

    const [surahNum, ayahNum] = verseKey.split(':').map(Number);
    const surahInfo = surahNames[surahNum as keyof typeof surahNames] || { arabic: '', english: '' };

    return {
        ...verse,
        surahName: surahInfo.english,
        surahNameAr: surahInfo.arabic,
        surahNumber: surahNum,
        ayahNumber: ayahNum,
    };
}

/**
 * Get the next or previous verse
 */
export function getAdjacentVerse(verseKey: string, direction: 'next' | 'prev'): VerseWithInfo | null {
    // Efficient Array-based adjacency using the sorted verses array
    const currentIndex = verses.findIndex(v => v.verseKey === verseKey);
    if (currentIndex === -1) return null;

    const adjacentIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (adjacentIndex >= 0 && adjacentIndex < verses.length) {
        return getVerse(verses[adjacentIndex].verseKey);
    }

    return null;
}

/**
 * Get all verses containing a specific root
 */
export function getVersesByRoot(root: string): VerseWithInfo[] {
    const rootData = rootDerivatives[root];
    if (!rootData) return [];

    return rootData.verseRefs
        .map(ref => getVerse(ref))
        .filter((v): v is VerseWithInfo => v !== null);
}

/**
 * Search for verses containing a specific word or phrase
 */
export function searchVerses(query: string): VerseWithInfo[] {
    const normalizedQuery = normalizeArabic(query);
    const queryWithoutDiacritics = removeDiacritics(query);

    return verses
        .filter(verse => {
            const normalizedText = normalizeArabic(verse.text);
            const textWithoutDiacritics = removeDiacritics(verse.text);

            return normalizedText.includes(normalizedQuery) ||
                textWithoutDiacritics.includes(queryWithoutDiacritics) ||
                verse.text.includes(query);
        })
        .map(verse => {
            const [surahNum, ayahNum] = verse.verseKey.split(':').map(Number);
            const surahInfo = surahNames[surahNum as keyof typeof surahNames] || { arabic: '', english: '' };

            return {
                ...verse,
                surahName: surahInfo.english,
                surahNameAr: surahInfo.arabic,
                surahNumber: surahNum,
                ayahNumber: ayahNum,
            };
        });
}

/**
 * Get all verses from a specific surah
 */
export function getVersesBySurah(surahNumber: number): VerseWithInfo[] {
    return verses
        .filter(verse => verse.verseKey.startsWith(`${surahNumber}:`))
        .map(verse => {
            const [surahNum, ayahNum] = verse.verseKey.split(':').map(Number);
            const surahInfo = surahNames[surahNum as keyof typeof surahNames] || { arabic: '', english: '' };

            return {
                ...verse,
                surahName: surahInfo.english,
                surahNameAr: surahInfo.arabic,
                surahNumber: surahNum,
                ayahNumber: ayahNum,
            };
        });
}

/**
 * Get surah information
 */
export function getSurahInfo(surahNumber: number): { arabic: string; english: string } | null {
    return surahNames[surahNumber as keyof typeof surahNames] || null;
}

/**
 * Get all surah names
 */
export function getAllSurahs(): Array<{ number: number; arabic: string; english: string }> {
    return Object.entries(surahNames).map(([num, info]) => ({
        number: parseInt(num),
        arabic: info.arabic,
        english: info.english,
    }));
}

/**
 * Highlight root derivatives in verse text
 * Returns text with markers for highlighting
 */
export function getVerseWithHighlights(
    verseKey: string,
    root: string
): { text: string; highlights: Array<{ start: number; end: number }> } | null {
    const verse = verseMap[verseKey];
    if (!verse) return null;

    const rootData = rootDerivatives[root];
    if (!rootData) return { text: verse.text, highlights: [] };

    const highlights: Array<{ start: number; end: number }> = [];
    const normalizedText = normalizeArabic(verse.text);

    // Find positions of derivatives in the text
    for (const derivative of rootData.derivatives) {
        const normalizedDerivative = normalizeArabic(derivative);
        let pos = 0;

        while ((pos = normalizedText.indexOf(normalizedDerivative, pos)) !== -1) {
            // Find the corresponding position in original text
            // This is approximate due to diacritics
            highlights.push({
                start: pos,
                end: pos + normalizedDerivative.length,
            });
            pos += normalizedDerivative.length;
        }
    }

    return { text: verse.text, highlights };
}

/**
 * Get statistics about the Quran data
 */
export function getQuranStats(): {
    totalVerses: number;
    totalSurahs: number;
    totalRoots: number;
} {
    return {
        totalVerses: verses.length,
        totalSurahs: Object.keys(surahNames).length,
        totalRoots: Object.keys(rootDerivatives).length,
    };
}

/**
 * Group verses by derivative word
 */
export function groupVersesByDerivative(
    root: string
): Record<string, VerseWithInfo[]> {
    const rootData = rootDerivatives[root];
    if (!rootData) return {};

    const groups: Record<string, VerseWithInfo[]> = {};

    for (const derivative of rootData.derivatives) {
        const matchingVerses: VerseWithInfo[] = [];

        for (const verseRef of rootData.verseRefs) {
            const verse = getVerse(verseRef);
            if (!verse) continue;

            const normalizedVerse = normalizeArabic(verse.text);
            const normalizedDerivative = normalizeArabic(derivative);

            if (normalizedVerse.includes(normalizedDerivative)) {
                matchingVerses.push(verse);
            }
        }

        if (matchingVerses.length > 0) {
            groups[derivative] = matchingVerses;
        }
    }

    return groups;
}

/**
 * Get verses for a list of keywords (e.g. Names of Allah)
 * Optimized for batch processing
 */
export function getGroupsForKeywords(
    keywords: string[]
): Record<string, VerseWithInfo[]> {
    const groups: Record<string, VerseWithInfo[]> = {};
    const normalizedKeywords = keywords.map(k => ({
        original: k,
        normalized: normalizeArabic(k),
        noDiacritics: removeDiacritics(k)
    }));

    // Single pass through all verses
    for (const verse of verses) {
        const normalizedVerse = normalizeArabic(verse.text);
        const verseNoDiacritics = removeDiacritics(verse.text);

        // Check against each keyword
        for (const kw of normalizedKeywords) {
            // Check for match
            const isMatch = normalizedVerse.includes(kw.normalized) ||
                verseNoDiacritics.includes(kw.noDiacritics) ||
                verse.text.includes(kw.original);

            if (isMatch) {
                if (!groups[kw.original]) {
                    groups[kw.original] = [];
                }

                const [surahNum, ayahNum] = verse.verseKey.split(':').map(Number);
                const surahInfo = surahNames[surahNum as keyof typeof surahNames] || { arabic: '', english: '' };

                groups[kw.original].push({
                    ...verse,
                    surahName: surahInfo.english,
                    surahNameAr: surahInfo.arabic,
                    surahNumber: surahNum,
                    ayahNumber: ayahNum,
                });
            }
        }
    }

    return groups;
}
