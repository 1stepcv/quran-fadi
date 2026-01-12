// Debug script to understand quranRoots.json format
const fs = require('fs');

// Load data
const versesContent = fs.readFileSync('src/data/versesData.ts', 'utf8');
const roots = JSON.parse(fs.readFileSync('src/data/quranRoots.json', 'utf8'));

// Parse verses
const arrayStartRegex = /export\s+const\s+verses[^=]*=\s*\[/;
const startMatch = versesContent.match(arrayStartRegex);
const arrayStart = startMatch.index + startMatch[0].length - 1;
let depth = 0, arrayEnd = arrayStart;
for (let i = arrayStart; i < versesContent.length; i++) {
    if (versesContent[i] === '[') depth++;
    if (versesContent[i] === ']') { depth--; if (depth === 0) { arrayEnd = i + 1; break; } }
}
const verses = eval('(' + versesContent.substring(arrayStart, arrayEnd) + ')');
console.log(`Loaded ${verses.length} verses\n`);

// Test آدم root - occurrences: ["37:2", "39:3", "40:5", ...]
const adam = roots.find(r => r.name === 'آدم');
console.log('=== Testing آدم root ===');
console.log('Expected derivatives: ءَادَمَ (Adam) and variants\n');

adam.occurences.slice(0, 5).forEach(occ => {
    const [verseIdx, wordPos] = occ.split(':').map(Number);

    // Try different interpretations
    const verse1 = verses.find(v => v.id === verseIdx);      // verseIdx as-is
    const verse2 = verses.find(v => v.id === verseIdx + 1);  // verseIdx + 1

    console.log(`Occurrence: ${occ}`);

    if (verse2) {
        const cleanText = verse2.text.replace(/[۞۩]/g, '').trim();
        const words = cleanText.split(/\s+/);
        console.log(`  Verse ${verse2.id} (${verse2.verseKey}): ${words.length} words`);
        console.log(`  Text: ${cleanText.substring(0, 80)}...`);
        console.log(`  Word at pos ${wordPos} (0-based): ${words[wordPos] || 'OUT OF BOUNDS'}`);
        console.log(`  Word at pos ${wordPos - 1} (1-based): ${words[wordPos - 1] || 'OUT OF BOUNDS'}`);
        console.log(`  First 6 words: ${words.slice(0, 6).map((w, i) => i + ':' + w.replace(/[\u064B-\u065F]/g, '')).join(' | ')}`);
    }
    console.log();
});

// Also check ابد
console.log('\n=== Testing ابد root ===');
const abd = roots.find(r => r.name === 'ابد');
abd.occurences.slice(0, 3).forEach(occ => {
    const [verseIdx, wordPos] = occ.split(':').map(Number);
    const verse = verses.find(v => v.id === verseIdx + 1);

    console.log(`Occurrence: ${occ}`);
    if (verse) {
        const cleanText = verse.text.replace(/[۞۩]/g, '').trim();
        const words = cleanText.split(/\s+/);
        console.log(`  Verse ${verse.id} (${verse.verseKey})`);
        console.log(`  Word at pos ${wordPos} (0-based): ${words[wordPos] || 'N/A'}`);
        console.log(`  Word at pos ${wordPos - 1} (1-based): ${words[wordPos - 1] || 'N/A'}`);
    }
    console.log();
});
