/**
 * Build Comprehensive Arabic Root-Derivation Map
 * 
 * This script creates a complete mapping of Arabic roots to ALL their derived
 * words in the Quran, ensuring no words are missed.
 * 
 * Sources:
 * 1. src/data/versesData.ts (Full Quran text with diacritics)
 * 2. src/data/quranRoots.json (Root occurrences: VerseID:WordIndex)
 * 
 * Outputs:
 * 1. src/data/rootDerivationsMap.json (Complete JSON map)
 * 2. src/data/wordsDataIndex.ts (TypeScript export for app)
 */

const fs = require('fs');
const path = require('path');

// --- Configuration ---
const VERSES_PATH = 'src/data/versesData.ts';
const ROOTS_PATH = 'src/data/quranRoots.json';
const OUTPUT_JSON = 'src/data/rootDerivationsMap.json';
const OUTPUT_TS = 'src/data/wordsDataIndex.ts';

// --- Arabic Text Processing ---

// Full diacritics regex (Tashkeel, Koranic marks, Tatweel)
const DIACRITICS_REGEX = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

// Quranic symbols (Rub el Hizb, Sajdah marks, etc.)
const QURAN_SYMBOLS_REGEX = /[۞۩ۣۖۗۘۙۚۛۜ۟۠ۡۢۤۥۦ۪ۭۧۨ]/g;

// Small symbols and marks
const EXTRA_MARKS_REGEX = /[\u06DE\u06E9]/g;

/**
 * Normalize Arabic text by removing diacritics and symbols
 * Preserves base letters and Hamza forms
 */
function normalize(text) {
    return text
        .replace(DIACRITICS_REGEX, '')
        .replace(QURAN_SYMBOLS_REGEX, '')
        .replace(EXTRA_MARKS_REGEX, '')
        .trim();
}

/**
 * Further normalize by unifying Hamza forms
 * أ إ آ ء → ا | ؤ → و | ئ → ي
 */
function normalizeHamza(text) {
    return text
        .replace(/[أإآء]/g, 'ا')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي');
}

/**
 * Get normalized form suitable for root matching
 * Removes diacritics AND normalizes Hamza
 */
function normalizeForRoot(text) {
    return normalizeHamza(normalize(text));
}

/**
 * Check if a word is derived from a root
 * The root letters should appear in the word (in order, with possible additions)
 */
function isWordFromRoot(word, root) {
    // Normalize both
    const normWord = normalizeForRoot(word);
    const normRoot = normalizeForRoot(root);

    if (normRoot.length === 0) return false;

    // Check if all root letters appear in the word in order
    let rootIdx = 0;
    for (let i = 0; i < normWord.length && rootIdx < normRoot.length; i++) {
        if (normWord[i] === normRoot[rootIdx]) {
            rootIdx++;
        }
    }

    // Also check reverse (some roots like آدم might match ادم in word)
    if (rootIdx >= normRoot.length) return true;

    // Try with common letter equivalents
    const variants = [
        normRoot,
        normRoot.replace(/ا/g, 'أ'),
        normRoot.replace(/ا/g, 'إ'),
        normRoot.replace(/ا/g, 'آ'),
        normRoot.replace(/ى/g, 'ي'),
        normRoot.replace(/ة/g, 'ه'),
    ];

    for (const variant of variants) {
        rootIdx = 0;
        for (let i = 0; i < normWord.length && rootIdx < variant.length; i++) {
            if (normWord[i] === variant[rootIdx]) {
                rootIdx++;
            }
        }
        if (rootIdx >= variant.length) return true;
    }

    return false;
}

/**
 * Find the correct word for a root in a verse, trying multiple positions
 */
function findRootWordInVerse(words, targetPos, root) {
    // Try the target position first (1-based, so subtract 1)
    const idx = targetPos - 1;

    if (idx >= 0 && idx < words.length) {
        if (isWordFromRoot(words[idx], root)) {
            return { word: words[idx], index: idx };
        }
    }

    // If not found, search nearby positions (-2 to +2)
    for (let offset = -2; offset <= 2; offset++) {
        if (offset === 0) continue; // Already checked
        const tryIdx = idx + offset;
        if (tryIdx >= 0 && tryIdx < words.length) {
            if (isWordFromRoot(words[tryIdx], root)) {
                return { word: words[tryIdx], index: tryIdx };
            }
        }
    }

    // Last resort: search entire verse
    for (let i = 0; i < words.length; i++) {
        if (isWordFromRoot(words[i], root)) {
            return { word: words[i], index: i };
        }
    }

    return null;
}

// --- Load Data ---

console.log('📖 Loading Quran verses...');
const versesContent = fs.readFileSync(VERSES_PATH, 'utf8');

// Extract verses array from TypeScript file
// Find the start: "export const verses: Verse[] = ["
const arrayStartRegex = /export\s+const\s+verses[^=]*=\s*\[/;
const startMatch = versesContent.match(arrayStartRegex);

if (!startMatch) {
    console.error('❌ Could not find verses array start');
    process.exit(1);
}

const arrayStart = startMatch.index + startMatch[0].length - 1; // Position of '['

// Find matching closing bracket by counting depth
let depth = 0;
let arrayEnd = arrayStart;

for (let i = arrayStart; i < versesContent.length; i++) {
    if (versesContent[i] === '[') depth++;
    if (versesContent[i] === ']') {
        depth--;
        if (depth === 0) {
            arrayEnd = i + 1;
            break;
        }
    }
}

const versesArrayStr = versesContent.substring(arrayStart, arrayEnd);
console.log(`📏 Extracted array string length: ${versesArrayStr.length} chars`);

let verses = [];
try {
    verses = eval('(' + versesArrayStr + ')');
} catch (e) {
    console.error('❌ Failed to parse verses:', e.message);
    // Debug: show first 500 chars
    console.log('First 500 chars:', versesArrayStr.substring(0, 500));
    process.exit(1);
}
console.log(`✅ Loaded ${verses.length} verses`);

console.log('📖 Loading root data...');
const quranRoots = JSON.parse(fs.readFileSync(ROOTS_PATH, 'utf8'));
console.log(`✅ Loaded ${quranRoots.length} roots`);

// --- Build Maps ---

// Quick verse lookup by ID
const verseById = new Map();
verses.forEach(v => {
    verseById.set(v.id, v);
});

// Main data structures
const rootMap = {};           // root → { derivatives: [...], verseRefs: [...] }
const wordToRootMap = {};     // normalized word → root
const allWordsInQuran = {};   // Every unique word → verse refs

// Statistics
let totalWordsExtracted = 0;
let missingWords = 0;

console.log('\n🔍 Processing roots and extracting derivatives...\n');

quranRoots.forEach((rootEntry, rootIndex) => {
    const root = rootEntry.name;
    const expectedCount = parseInt(rootEntry.count) || 0;

    if (!rootMap[root]) {
        rootMap[root] = {
            root: root,
            count: expectedCount,
            derivatives: {},  // normalized word → { diacritizedForms: Set, verses: Set }
            allVerseRefs: new Set()
        };
    }

    let extractedCount = 0;

    rootEntry.occurences.forEach(occ => {
        // Parse occurrence format: "VerseID:WordIndex" or "VerseID:Idx1,Idx2"
        const parts = occ.split(':');
        if (parts.length < 2) return;

        // Verse ID in JSON is 0-based, our verses are 1-based
        const verseId = parseInt(parts[0]) + 1;
        const wordIndexes = parts[1].split(',').map(Number);

        const verse = verseById.get(verseId);
        if (!verse) {
            missingWords++;
            return;
        }

        // Split verse into words - IMPORTANT: remove Quranic symbols first (۞ ۩ etc.)
        // These symbols appear in text but are NOT counted in quranRoots.json word indices
        const cleanText = verse.text.replace(/[۞۩]/g, '').trim();
        const words = cleanText.split(/\s+/);

        wordIndexes.forEach(idx => {
            // Use smart word finder that validates against root
            const found = findRootWordInVerse(words, idx, root);

            if (!found) {
                missingWords++;
                return;
            }

            const rawWord = found.word;
            if (!rawWord || rawWord.length === 0) return;

            // Get normalized form (without diacritics)
            const normWord = normalize(rawWord);
            if (normWord.length === 0) return;

            // Track this derivative
            if (!rootMap[root].derivatives[normWord]) {
                rootMap[root].derivatives[normWord] = {
                    diacritizedForms: new Set(),
                    verses: new Set()
                };
            }

            rootMap[root].derivatives[normWord].diacritizedForms.add(rawWord);
            rootMap[root].derivatives[normWord].verses.add(verse.verseKey);
            rootMap[root].allVerseRefs.add(verse.verseKey);

            // Map word → root
            wordToRootMap[normWord] = root;

            extractedCount++;
            totalWordsExtracted++;
        });
    });

    // Progress indicator every 100 roots
    if ((rootIndex + 1) % 100 === 0) {
        process.stdout.write(`  Processed ${rootIndex + 1}/${quranRoots.length} roots...\r`);
    }
});

console.log(`\n✅ Processed all ${quranRoots.length} roots`);
console.log(`📊 Total word occurrences extracted: ${totalWordsExtracted}`);
console.log(`⚠️  Missing/invalid references: ${missingWords}`);

// --- Extract ALL words from Quran (for completeness) ---

console.log('\n📝 Indexing all words in Quran...');

verses.forEach(verse => {
    const words = verse.text.trim().split(/\s+/);
    words.forEach(rawWord => {
        const normWord = normalize(rawWord);
        if (normWord.length < 2) return;  // Skip single letters

        if (!allWordsInQuran[normWord]) {
            allWordsInQuran[normWord] = {
                diacritizedForms: new Set(),
                verses: new Set()
            };
        }
        allWordsInQuran[normWord].diacritizedForms.add(rawWord);
        allWordsInQuran[normWord].verses.add(verse.verseKey);
    });
});

const totalUniqueWords = Object.keys(allWordsInQuran).length;
const wordsWithRoots = Object.keys(wordToRootMap).length;
console.log(`✅ Total unique words in Quran: ${totalUniqueWords}`);
console.log(`✅ Words mapped to roots: ${wordsWithRoots}`);
console.log(`📊 Coverage: ${((wordsWithRoots / totalUniqueWords) * 100).toFixed(1)}%`);

// --- Generate JSON Output ---

console.log('\n📄 Generating JSON output...');

// Convert Sets to Arrays for JSON
const jsonOutput = {
    metadata: {
        generatedAt: new Date().toISOString(),
        totalRoots: Object.keys(rootMap).length,
        totalUniqueWords: totalUniqueWords,
        wordsWithRoots: wordsWithRoots,
        totalWordOccurrences: totalWordsExtracted
    },
    roots: {}
};

Object.entries(rootMap).forEach(([root, data]) => {
    jsonOutput.roots[root] = {
        root: data.root,
        count: data.count,
        derivatives: Object.entries(data.derivatives).map(([word, info]) => ({
            word: word,
            withDiacritics: Array.from(info.diacritizedForms),
            occurrences: Array.from(info.verses)
        })),
        allVerseRefs: Array.from(data.allVerseRefs)
    };
});

fs.writeFileSync(OUTPUT_JSON, JSON.stringify(jsonOutput, null, 2), 'utf8');
console.log(`✅ Saved: ${OUTPUT_JSON}`);

// --- Generate TypeScript Output ---

console.log('\n📄 Generating TypeScript output...');

let tsOutput = `// Comprehensive Quran Word & Root Index
// Generated: ${new Date().toISOString()}
// Total Roots: ${Object.keys(rootMap).length}
// Total Unique Words: ${totalUniqueWords}
// Words Mapped to Roots: ${wordsWithRoots}

// Types
export interface DerivativeInfo {
    word: string;
    withDiacritics: string[];
    occurrences: string[];
}

export interface RootInfo {
    root: string;
    count: number;
    derivatives: DerivativeInfo[];
    allVerseRefs: string[];
}

// 1. Root → Derivatives Map
export const rootDerivatives: Record<string, RootInfo> = {
`;

Object.entries(rootMap).forEach(([root, data]) => {
    const derivs = Object.entries(data.derivatives).map(([word, info]) => {
        const diacForms = Array.from(info.diacritizedForms)
            .map(w => `"${w.replace(/"/g, '\\"')}"`)
            .join(', ');
        const verses = Array.from(info.verses).slice(0, 50)
            .map(v => `"${v}"`)
            .join(', ');
        return `        { word: "${word}", withDiacritics: [${diacForms}], occurrences: [${verses}] }`;
    }).join(',\n');

    const allVerses = Array.from(data.allVerseRefs).slice(0, 100)
        .map(v => `"${v}"`)
        .join(', ');

    tsOutput += `    "${root}": {
        root: "${root}",
        count: ${data.count},
        derivatives: [
${derivs}
        ],
        allVerseRefs: [${allVerses}]
    },
`;
});

tsOutput += `};

// 2. Word → Root Map (for reverse lookup)
export const wordToRoot: Record<string, string> = {
`;

Object.entries(wordToRootMap).forEach(([word, root]) => {
    tsOutput += `    "${word}": "${root}",\n`;
});

tsOutput += `};

// 3. Word → Verses Map (for words without known roots)
export const wordToVerses: Record<string, string[]> = {
`;

Object.entries(allWordsInQuran).forEach(([word, info]) => {
    const verses = Array.from(info.verses).slice(0, 50)
        .map(v => `"${v}"`)
        .join(', ');
    tsOutput += `    "${word}": [${verses}],\n`;
});

tsOutput += `};

// 4. Surah Names
export const surahNames: Record<number, { arabic: string; english: string }> = {
    1: { arabic: 'الفاتحة', english: 'Al-Fatiha' },
    2: { arabic: 'البقرة', english: 'Al-Baqarah' },
    3: { arabic: 'آل عمران', english: 'Ali Imran' },
    4: { arabic: 'النساء', english: 'An-Nisa' },
    5: { arabic: 'المائدة', english: 'Al-Maidah' },
    6: { arabic: 'الأنعام', english: 'Al-Anam' },
    7: { arabic: 'الأعراف', english: 'Al-Araf' },
    8: { arabic: 'الأنفال', english: 'Al-Anfal' },
    9: { arabic: 'التوبة', english: 'At-Tawbah' },
    10: { arabic: 'يونس', english: 'Yunus' },
    11: { arabic: 'هود', english: 'Hud' },
    12: { arabic: 'يوسف', english: 'Yusuf' },
    13: { arabic: 'الرعد', english: 'Ar-Rad' },
    14: { arabic: 'إبراهيم', english: 'Ibrahim' },
    15: { arabic: 'الحجر', english: 'Al-Hijr' },
    16: { arabic: 'النحل', english: 'An-Nahl' },
    17: { arabic: 'الإسراء', english: 'Al-Isra' },
    18: { arabic: 'الكهف', english: 'Al-Kahf' },
    19: { arabic: 'مريم', english: 'Maryam' },
    20: { arabic: 'طه', english: 'Ta-Ha' },
    21: { arabic: 'الأنبياء', english: 'Al-Anbiya' },
    22: { arabic: 'الحج', english: 'Al-Hajj' },
    23: { arabic: 'المؤمنون', english: 'Al-Muminun' },
    24: { arabic: 'النور', english: 'An-Nur' },
    25: { arabic: 'الفرقان', english: 'Al-Furqan' },
    26: { arabic: 'الشعراء', english: 'Ash-Shuara' },
    27: { arabic: 'النمل', english: 'An-Naml' },
    28: { arabic: 'القصص', english: 'Al-Qasas' },
    29: { arabic: 'العنكبوت', english: 'Al-Ankabut' },
    30: { arabic: 'الروم', english: 'Ar-Rum' },
    31: { arabic: 'لقمان', english: 'Luqman' },
    32: { arabic: 'السجدة', english: 'As-Sajdah' },
    33: { arabic: 'الأحزاب', english: 'Al-Ahzab' },
    34: { arabic: 'سبأ', english: 'Saba' },
    35: { arabic: 'فاطر', english: 'Fatir' },
    36: { arabic: 'يس', english: 'Ya-Sin' },
    37: { arabic: 'الصافات', english: 'As-Saffat' },
    38: { arabic: 'ص', english: 'Sad' },
    39: { arabic: 'الزمر', english: 'Az-Zumar' },
    40: { arabic: 'غافر', english: 'Ghafir' },
    41: { arabic: 'فصلت', english: 'Fussilat' },
    42: { arabic: 'الشورى', english: 'Ash-Shura' },
    43: { arabic: 'الزخرف', english: 'Az-Zukhruf' },
    44: { arabic: 'الدخان', english: 'Ad-Dukhan' },
    45: { arabic: 'الجاثية', english: 'Al-Jathiyah' },
    46: { arabic: 'الأحقاف', english: 'Al-Ahqaf' },
    47: { arabic: 'محمد', english: 'Muhammad' },
    48: { arabic: 'الفتح', english: 'Al-Fath' },
    49: { arabic: 'الحجرات', english: 'Al-Hujurat' },
    50: { arabic: 'ق', english: 'Qaf' },
    51: { arabic: 'الذاريات', english: 'Adh-Dhariyat' },
    52: { arabic: 'الطور', english: 'At-Tur' },
    53: { arabic: 'النجم', english: 'An-Najm' },
    54: { arabic: 'القمر', english: 'Al-Qamar' },
    55: { arabic: 'الرحمن', english: 'Ar-Rahman' },
    56: { arabic: 'الواقعة', english: 'Al-Waqiah' },
    57: { arabic: 'الحديد', english: 'Al-Hadid' },
    58: { arabic: 'المجادلة', english: 'Al-Mujadilah' },
    59: { arabic: 'الحشر', english: 'Al-Hashr' },
    60: { arabic: 'الممتحنة', english: 'Al-Mumtahanah' },
    61: { arabic: 'الصف', english: 'As-Saf' },
    62: { arabic: 'الجمعة', english: 'Al-Jumuah' },
    63: { arabic: 'المنافقون', english: 'Al-Munafiqun' },
    64: { arabic: 'التغابن', english: 'At-Taghabun' },
    65: { arabic: 'الطلاق', english: 'At-Talaq' },
    66: { arabic: 'التحريم', english: 'At-Tahrim' },
    67: { arabic: 'الملك', english: 'Al-Mulk' },
    68: { arabic: 'القلم', english: 'Al-Qalam' },
    69: { arabic: 'الحاقة', english: 'Al-Haqqah' },
    70: { arabic: 'المعارج', english: 'Al-Maarij' },
    71: { arabic: 'نوح', english: 'Nuh' },
    72: { arabic: 'الجن', english: 'Al-Jinn' },
    73: { arabic: 'المزمل', english: 'Al-Muzzammil' },
    74: { arabic: 'المدثر', english: 'Al-Muddaththir' },
    75: { arabic: 'القيامة', english: 'Al-Qiyamah' },
    76: { arabic: 'الإنسان', english: 'Al-Insan' },
    77: { arabic: 'المرسلات', english: 'Al-Mursalat' },
    78: { arabic: 'النبأ', english: 'An-Naba' },
    79: { arabic: 'النازعات', english: 'An-Naziat' },
    80: { arabic: 'عبس', english: 'Abasa' },
    81: { arabic: 'التكوير', english: 'At-Takwir' },
    82: { arabic: 'الانفطار', english: 'Al-Infitar' },
    83: { arabic: 'المطففين', english: 'Al-Mutaffifin' },
    84: { arabic: 'الانشقاق', english: 'Al-Inshiqaq' },
    85: { arabic: 'البروج', english: 'Al-Buruj' },
    86: { arabic: 'الطارق', english: 'At-Tariq' },
    87: { arabic: 'الأعلى', english: 'Al-Ala' },
    88: { arabic: 'الغاشية', english: 'Al-Ghashiyah' },
    89: { arabic: 'الفجر', english: 'Al-Fajr' },
    90: { arabic: 'البلد', english: 'Al-Balad' },
    91: { arabic: 'الشمس', english: 'Ash-Shams' },
    92: { arabic: 'الليل', english: 'Al-Layl' },
    93: { arabic: 'الضحى', english: 'Ad-Duha' },
    94: { arabic: 'الشرح', english: 'Ash-Sharh' },
    95: { arabic: 'التين', english: 'At-Tin' },
    96: { arabic: 'العلق', english: 'Al-Alaq' },
    97: { arabic: 'القدر', english: 'Al-Qadr' },
    98: { arabic: 'البينة', english: 'Al-Bayyinah' },
    99: { arabic: 'الزلزلة', english: 'Az-Zalzalah' },
    100: { arabic: 'العاديات', english: 'Al-Adiyat' },
    101: { arabic: 'القارعة', english: 'Al-Qariah' },
    102: { arabic: 'التكاثر', english: 'At-Takathur' },
    103: { arabic: 'العصر', english: 'Al-Asr' },
    104: { arabic: 'الهمزة', english: 'Al-Humazah' },
    105: { arabic: 'الفيل', english: 'Al-Fil' },
    106: { arabic: 'قريش', english: 'Quraysh' },
    107: { arabic: 'الماعون', english: 'Al-Maun' },
    108: { arabic: 'الكوثر', english: 'Al-Kawthar' },
    109: { arabic: 'الكافرون', english: 'Al-Kafirun' },
    110: { arabic: 'النصر', english: 'An-Nasr' },
    111: { arabic: 'المسد', english: 'Al-Masad' },
    112: { arabic: 'الإخلاص', english: 'Al-Ikhlas' },
    113: { arabic: 'الفلق', english: 'Al-Falaq' },
    114: { arabic: 'الناس', english: 'An-Nas' },
};

// 5. Helper Functions

/**
 * Remove Arabic diacritics from text
 */
export function removeDiacritics(text: string): string {
    return text.replace(/[\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u06D6-\\u06ED\\u0640۞۩ۖۗۘۙۚۛۜ]/g, '');
}

/**
 * Get all derivatives of a root
 */
export function getDerivatives(root: string): DerivativeInfo[] {
    return rootDerivatives[root]?.derivatives || [];
}

/**
 * Find the root of a word
 */
export function findRoot(word: string): string | null {
    const normalized = removeDiacritics(word);
    return wordToRoot[normalized] || null;
}

/**
 * Search by root: returns all derivatives and their verses
 */
export function searchByRoot(root: string): { word: string; verses: string[] }[] {
    const rootInfo = rootDerivatives[root];
    if (!rootInfo) return [];
    
    return rootInfo.derivatives.map(d => ({
        word: d.word,
        verses: d.occurrences
    }));
}
`;

fs.writeFileSync(OUTPUT_TS, tsOutput, 'utf8');
console.log(`✅ Saved: ${OUTPUT_TS}`);

// --- Summary Report ---

console.log('\n' + '='.repeat(50));
console.log('📊 SUMMARY REPORT');
console.log('='.repeat(50));
console.log(`Total Arabic Roots:      ${Object.keys(rootMap).length}`);
console.log(`Total Unique Words:      ${totalUniqueWords}`);
console.log(`Words Mapped to Roots:   ${wordsWithRoots}`);
console.log(`Root Coverage:           ${((wordsWithRoots / totalUniqueWords) * 100).toFixed(1)}%`);
console.log(`Total Word Occurrences:  ${totalWordsExtracted}`);
console.log(`Missing References:      ${missingWords}`);
console.log('='.repeat(50));

// Sample roots for verification
console.log('\n📋 Sample Root Verification:');
['كتب', 'علم', 'قول', 'امن', 'رحم'].forEach(root => {
    const info = rootMap[root];
    if (info) {
        const derivCount = Object.keys(info.derivatives).length;
        console.log(`  ${root}: ${derivCount} unique derivatives, ${info.allVerseRefs.size} verse refs`);
    } else {
        console.log(`  ${root}: NOT FOUND`);
    }
});

console.log('\n✨ Done! Root-derivation map generated successfully.');
