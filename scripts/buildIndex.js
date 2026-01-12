/**
 * Build Comprehensive Word-Root-Verse Index
 * 
 * Sources:
 * 1. src/data/versesData.ts (Text of all verses)
 * 2. src/data/quranRoots.json (Root pointers: VerseID:WordIndex)
 * 
 * Outputs:
 * - src/data/indexData.ts containing:
 *   - wordToRoot: Map<Word, Root>
 *   - rootToDerivatives: Map<Root, Word[]>
 *   - rootToVerses: Map<Root, VerseKey[]>
 *   - wordToVerses: Map<Word, VerseKey[]> (for words without roots)
 */

const fs = require('fs');

// --- 1. Load Data ---

console.log('Loading versesData.ts...');
const versesContent = fs.readFileSync('src/data/versesData.ts', 'utf8');

// Robust extraction of verses array
const startMarker = 'export const verses';
const endMarker = 'export const verseMap';
const startIndex = versesContent.indexOf(startMarker);
const endIndex = versesContent.indexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
    console.error('Could not find verses array markers in file');
    process.exit(1);
}

const tableContent = versesContent.substring(startIndex, endIndex);
const arrayStart = tableContent.indexOf('[');
const arrayEnd = tableContent.lastIndexOf(']');
const versesArrayStr = tableContent.substring(arrayStart, arrayEnd + 1);

let verses = [];
try {
    verses = eval('(' + versesArrayStr + ')');
} catch (e) {
    console.error('Failed to eval verses array:', e.message);
    process.exit(1);
}
console.log(`Loaded ${verses.length} verses`);

console.log('Loading quranRoots.json...');
const quranRoots = JSON.parse(fs.readFileSync('src/data/quranRoots.json', 'utf8'));
console.log(`Loaded ${quranRoots.length} roots`);


// --- 2. Build Maps ---

const wordToRoot = {};        // "الرحمن" -> "رحم"
const rootToDerivatives = {}; // "رحم" -> Set("الرحمن", "رحيم")
const rootToVerses = {};      // "رحم" -> Set("1:1", "1:3")
const wordToVerses = {};      // "الرحمن" -> Set("1:1", "55:1")

// Helper to normalize (remove tashkeel and symbols)
// Includes range for Tashkeel, Koranic annotations, and specific symbols like Rub El Hizb
const DIACRITICS_REGEX = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DE\u06E9]/g;

function normalize(text) {
    return text.replace(DIACRITICS_REGEX, '').replace(/[۞۩]/g, '');
}

// Map ID to Verse Object for quick lookup
const verseIdMap = new Map();
const verseKeyToId = new Map();
verses.forEach(v => {
    verseIdMap.set(v.id, v);
    verseKeyToId.set(v.verseKey, v.id);
});

// A. Process Roots (The "Authority" on word meanings)
console.log('Processing roots...');

quranRoots.forEach(rootEntry => {
    const root = rootEntry.name;

    if (!rootToDerivatives[root]) rootToDerivatives[root] = new Set();
    if (!rootToVerses[root]) rootToVerses[root] = new Set();

    // Add root itself as a derivative (good fallback)
    rootToDerivatives[root].add(root);

    rootEntry.occurences.forEach(occ => {
        // Format: "VerseID:WordIndex" OR "VerseID:Idx1,Idx2"
        const parts = occ.split(':');
        // JSON IDs seem to be 0-based relative to our 1-based data, so +1
        const verseId = parseInt(parts[0]) + 1;
        const posStr = parts[1]; // "1" or "1,2"
        const indexes = posStr.split(',').map(Number);

        const verse = verseIdMap.get(verseId);
        if (!verse) return;

        // Add verse ref to root
        rootToVerses[root].add(verse.verseKey);

        // Match words by exact index (0-based)
        const words = verse.text.trim().split(/\s+/);

        indexes.forEach(idx => {
            // idx is 0-based in JSON
            if (idx < words.length) {
                const rawWord = words[idx];
                if (!rawWord) return;

                // Normalize for mapping
                const normWord = normalize(rawWord);

                // Only add if it looks like a valid word (has letters)
                if (normWord.trim().length === 0) return;

                // Link Word -> Root
                wordToRoot[normWord] = root;

                // VALIDATION: Check if word implies a relationship to root (Strong Consonant Overlap)
                if (isRelated(root, normWord)) {
                    rootToDerivatives[root].add(normWord);
                } else {
                    // console.log(`Skipped unrelated: ${root} -> ${normWord}`);
                }
            }
        });
    });
});

// Helper: Check if word shares strong consonants with root
function isRelated(root, word) {
    // 1. Remove Weak Letters (Alif, Waw, Ya) + Common Prefixes/Suffixes if needed
    // Simple heuristic: Intersection of "Strong" consonants.

    // Arabic Strong Letter Set (excluding Alif, Waw, Ya, and potentially Lam for Al-)
    // Actually, 'Lam' is part of many roots (e.g. Q-T-L), but 'Al-' is a prefix.
    // We'll trust exact letter matching for now but exclude pure vowels.
    // Root chars in quranRoots check.

    const weak = /['\u0627\u0623\u0625\u0622\u0648\u064A\u0629\u0649\u0621\u0624\u0626]/g; // Alif, Waw, Ya, Hamzas, Ta Marbuta
    // Note: Hamza might be part of root (e.g. Qara'a), but often changes form.
    // Ideally, keep Hamza if it's structural. 
    // Let's try: Remove ONLY long vowels/semi-vowels (Alif, Waw, Ya) if we want to be strict.
    // But 'Waw' is a root radical in 'W-Q-Y'. 'Ya' in 'A-T-Y'.

    // Better Heuristic: 
    // If Root has 'Strong' letters (B, T, Th, J, H, Kh, D, Dh, R, Z, S, Sh, S_emph, D_emph, T_emph, Z_emph, Ain, Ghain, F, Q, K, L, M, N, H),
    // Then Word MUST contain at least one of them.

    const strongConsonantsRegex = /[\u0628\u062A\u062B\u062C\u062D\u062E\u062F\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063A\u0641\u0642\u0643\u0644\u0645\u0646\u0647]/g;

    const rootStrong = root.match(strongConsonantsRegex);

    // If root is ONLY weak letters (rare/impossible?), allow it.
    if (!rootStrong || rootStrong.length === 0) return true;

    const wordStrong = word.match(strongConsonantsRegex) || [];
    const wordStrongSet = new Set(wordStrong);

    // Count matches
    let matches = 0;
    rootStrong.forEach(char => {
        if (wordStrongSet.has(char)) matches++;
    });

    // Require at least 1 strong consonant match.
    // This filters "K-T-B" vs "Q-A-L".
    // It keeps "K-T-B" vs "Y-K-T-B".
    // It keeps "W-Q-Y" (Q) vs "Qi" (Q).
    return matches > 0;
}




// B. Process All Words (for "Extract all single word" & Fallback)
console.log('Indexing all words...');

verses.forEach(verse => {
    const normText = normalize(verse.text);
    const words = normText.split(/\s+/);

    words.forEach(word => {
        if (word.length < 2) return; // Skip single letters

        if (!wordToVerses[word]) wordToVerses[word] = new Set();
        wordToVerses[word].add(verse.verseKey);
    });
});

// 3. Generate Output

// Statistics
console.log(`Indexed ${Object.keys(wordToRoot).length} root-linked words.`);
console.log(`Indexed ${Object.keys(wordToVerses).length} total unique words.`);

let output = `// Comprehensive Quran Word & Root Index
// Generated from quranRoots.json and versesData.ts
// Contains mappings for:
// 1. Root -> Derivatives (All word forms derived from a root)
// 2. Word -> Root (Reverse lookup for search)
// 3. Word -> Verses (For words without roots or fallback)

// Types
export interface RootInfo {
    root: string;
    derivatives: string[];
    verseRefs: string[];
}

// 1. Root -> Derivatives & Verses Map
export const rootDerivatives: Record<string, RootInfo> = {
${Object.entries(rootToDerivatives).map(([root, derivs]) => {
    const verses = Array.from(rootToVerses[root] || []);
    const dList = Array.from(derivs).map(d => '"' + d.replace(/"/g, '\\"') + '"').join(',');
    const vList = verses.slice(0, 100).map(v => '"' + v + '"').join(',');
    return '    "' + root + '": { root: "' + root + '", derivatives: [' + dList + '], verseRefs: [' + vList + '] }';
}).join(',\n')}
};

// 2. Word -> Root Map (Normalized Word -> Root)
export const wordToRoot: Record<string, string> = {
${Object.entries(wordToRoot).map(([w, r]) => `    "${w}": "${r}"`).join(',\n')}
};

// 3. Word -> Verses (Direct Index for all words)
export const wordToVerses: Record<string, string[]> = {
${Object.entries(wordToVerses).map(([w, verses]) => {
    const vList = Array.from(verses).slice(0, 50).map(v => '"' + v + '"').join(',');
    return '    "' + w + '": [' + vList + ']';
}).join(',\n')}
};

// Surah Info
export const surahNames = {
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
`;

fs.writeFileSync('src/data/wordsDataIndex.ts', output);
console.log('Done!');
