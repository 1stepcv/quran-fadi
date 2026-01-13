const fs = require('fs');
const path = require('path');

/**
 * Script to generate wordsDataIndex.ts mapping Arabic roots to their derivatives in the Quran.
 * Strict Logic: 
 * 1. Root letters must appear in order.
 * 2. Extra letters must be from the set "سألتمونيها".
 */

// 1. Data paths
const VERSES_FILE = path.join(__dirname, '../src/data/versesData.ts');
const ROOTS_FILE = path.join(__dirname, '../src/data/quranRoots.json');
const OUTPUT_FILE = path.join(__dirname, '../src/data/wordsDataIndex.ts');

// 2. Constants and Utility: Normalize Arabic text
function normalize(text) {
    if (!text) return '';
    return text
        .replace(/[\u064B-\u0652\u0670\u0640]/g, '') // Remove tashkeel and tatweel
        .replace(/[ءأإآؤئ]/g, 'ا') // Normalize Alif/Hamza to single Alif for easier matching
        .replace(/ى/g, 'ي') // Normalize Alif Maqsura
        .replace(/ة/g, 'ه'); // Normalize Ta Marbuta
}

const ALLOWED_EXTRAS = normalize("سألتتمونيها"); // standard letters of increase
const BLACKLIST_ROOTS = new Set(["ا", "ب", "ل", "و", "ك", "لا", "لما", "في", "عن", "من"]);
const BLACKLIST_WORDS = new Set(["لا", "لما", "في", "من", "عن", "إلى", "على", "ب", "ل", "ك"]);

// 3. Logic: Check if word contains root letters in order AND only allowed extras
function isDerivativeOf(normalizedWord, normalizedRoot) {
    const nw = normalizedWord;
    const nr = normalizedRoot;
    const na = ALLOWED_EXTRAS;

    function check(wIdx, rIdx) {
        if (rIdx === nr.length) {
            for (let i = wIdx; i < nw.length; i++) {
                if (!na.includes(nw[i])) return false;
            }
            return true;
        }
        if (wIdx === nw.length) return false;
        const char = nw[wIdx];
        if (char === nr[rIdx]) {
            if (check(wIdx + 1, rIdx + 1)) return true;
        }
        if (na.includes(char)) {
            if (check(wIdx + 1, rIdx)) return true;
        }
        return false;
    }

    if (nw.length < nr.length) return false;
    return check(0, 0);
}

// 4. Main execution
async function run() {
    console.log('--- Starting Root Extraction to TS ---');

    // Load Verses
    console.log('Loading verses...');
    const versesContent = fs.readFileSync(VERSES_FILE, 'utf8');
    const versesMatch = versesContent.match(/export const verses: Verse\[\] = (\[[\s\S]*\]);/);
    if (!versesMatch) {
        console.error('Could not find verses array in versesData.ts');
        return;
    }
    const verses = JSON.parse(versesMatch[1]);

    // Map of normalizedWord -> { withDiacritics: Set, occurrences: Set }
    const wordInfoMap = new Map();

    console.log('Processing all words in verses...');
    verses.forEach(v => {
        const cleanedText = v.text.replace(/[۩۞ۣ۟۠ۡۢۥۦۧۨ]/g, '');
        const words = cleanedText.split(/\s+/);
        words.forEach(w => {
            const diacritics = w.trim();
            if (!diacritics) return;

            const norm = normalize(diacritics);
            if (BLACKLIST_WORDS.has(norm)) return;

            if (!wordInfoMap.has(norm)) {
                wordInfoMap.set(norm, {
                    withDiacritics: new Set(),
                    occurrences: new Set()
                });
            }
            const info = wordInfoMap.get(norm);
            info.withDiacritics.add(diacritics);
            info.occurrences.add(v.verseKey);
        });
    });

    const uniqueNormalizedWords = Array.from(wordInfoMap.keys());
    console.log(`Found ${uniqueNormalizedWords.length} unique normalized words.`);

    // Load available roots
    console.log('Loading base roots from quranRoots.json...');
    const rootsData = JSON.parse(fs.readFileSync(ROOTS_FILE, 'utf8'));

    const targetRoots = rootsData
        .map(r => r.name)
        .filter(name => name.length >= 2 && !BLACKLIST_ROOTS.has(name));

    // Ensure specific roots are present
    if (!targetRoots.includes("جنن")) targetRoots.push("جنن");
    if (!targetRoots.includes("خلد")) targetRoots.push("خلد");

    console.log(`Processing ${targetRoots.length} roots...`);
    const finalRootMap = {};
    const wordToRootMap = {};

    targetRoots.forEach(root => {
        const normRoot = normalize(root);
        const derivatives = [];
        const allVerseRefs = new Set();
        let totalOccurrencesCount = 0;

        uniqueNormalizedWords.forEach(nw => {
            if (isDerivativeOf(nw, normRoot)) {
                if (!wordToRootMap[nw]) {
                    wordToRootMap[nw] = root;
                }
                const info = wordInfoMap.get(nw);
                const occArr = Array.from(info.occurrences).sort((a, b) => {
                    const [s1, v1] = a.split(':').map(Number);
                    const [s2, v2] = b.split(':').map(Number);
                    return s1 - s2 || v1 - v2;
                });

                derivatives.push({
                    word: nw,
                    withDiacritics: Array.from(info.withDiacritics),
                    occurrences: occArr
                });

                occArr.forEach(ref => allVerseRefs.add(ref));
                totalOccurrencesCount += occArr.length;
            }
        });

        if (derivatives.length > 0) {
            finalRootMap[root] = {
                root: root,
                count: totalOccurrencesCount,
                derivatives: derivatives,
                allVerseRefs: Array.from(allVerseRefs).sort((a, b) => {
                    const [s1, v1] = a.split(':').map(Number);
                    const [s2, v2] = b.split(':').map(Number);
                    return s1 - s2 || v1 - v2;
                })
            };
        }
    });

    // Generate TS content
    console.log('Generating TypeScript content...');
    let tsContent = `// Comprehensive Quran Word & Root Index
// Generated: ${new Date().toISOString()}
// Total Roots: ${Object.keys(finalRootMap).length}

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

export const rootDerivatives: Record<string, RootInfo> = `;

    tsContent += JSON.stringify(finalRootMap, null, 4);
    tsContent += ";\n\n";

    tsContent += `export const wordToRoot: Record<string, string> = `;
    tsContent += JSON.stringify(wordToRootMap, null, 4);
    tsContent += ";\n";

    // Save Output
    console.log(`Saving to ${OUTPUT_FILE}...`);
    fs.writeFileSync(OUTPUT_FILE, tsContent, 'utf8');
    console.log('--- Done! ---');
}

run().catch(console.error);
