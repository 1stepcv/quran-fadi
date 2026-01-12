const fs = require('fs');

console.log('Loading versesData.ts...');
const versesContent = fs.readFileSync('src/data/versesData.ts', 'utf8');

const startMarker = 'export const verses';
const endMarker = 'export const verseMap';
const startIndex = versesContent.indexOf(startMarker);
const endIndex = versesContent.indexOf(endMarker);
const tableContent = versesContent.substring(startIndex, endIndex);
const arrayStart = tableContent.indexOf('[');
const arrayEnd = tableContent.lastIndexOf(']');
const versesArrayStr = tableContent.substring(arrayStart, arrayEnd + 1);

let verses = [];
try {
    verses = eval('(' + versesArrayStr + ')');
} catch (e) {
    console.error(e);
}

const targetKey = "6:74";
const verse = verses.find(v => v.verseKey === targetKey);

if (verse) {
    console.log(`Verse ${targetKey} ID: ${verse.id}`);
    console.log(`Raw Text: "${verse.text}"`);
    const words = verse.text.trim().split(/\s+/);
    console.log('Split Words:');
    words.forEach((w, i) => console.log(`${i}: "${w}"`));
} else {
    console.log('Verse not found');
}
