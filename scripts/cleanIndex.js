const fs = require('fs');

const inputPath = 'src/data/wordsDataIndex.ts';
const outputPath = 'src/data/wordsDataIndex.ts'; // Overwrite

console.log('Reading ' + inputPath + '...');
let content = fs.readFileSync(inputPath, 'utf8');

// Extraction
const startMarker = 'export const rootDerivatives: Record<string, RootInfo> = ';
const startIndex = content.indexOf(startMarker);

if (startIndex === -1) {
    console.error('Could not find rootDerivatives start marker.');
    process.exit(1);
}

const openBrace = content.indexOf('{', startIndex);

function findMatchingBrace(str, start) {
    let count = 0;
    for (let i = start; i < str.length; i++) {
        if (str[i] === '{') count++;
        else if (str[i] === '}') {
            count--;
            if (count === 0) return i;
        }
    }
    return -1;
}

const closeBrace = findMatchingBrace(content, openBrace);
const jsonStr = content.substring(openBrace, closeBrace + 1);

// STRICT Heuristic Function
function isRelated(root, word) {
    // Strong Consonants: B, T, Th, J, H, Kh, D, Dh, R, Z, S, Sh, S_emph, D_emph, T_emph, Z_emph, Ain, Ghain, F, Q, K, L, M, N, H.
    const strongConsonantsRegex = /[\u0628\u062A\u062B\u062C\u062D\u062E\u062F\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063A\u0641\u0642\u0643\u0644\u0645\u0646\u0647]/g;

    // Normalize word slightly if needed? (Usually handled by build index)
    // root is already normalized.

    const rootStrong = root.match(strongConsonantsRegex) || [];

    if (rootStrong.length === 0) {
        // Root has no strong consonants (e.g. "Aw", "Aya"). 
        // Just require non-empty word match if possible, or lenient.
        // For our purpose, if root is weak, we trust the indexer mostly, or check weak letters.
        return true;
    }

    const wordStrong = word.match(strongConsonantsRegex) || [];
    const wordStrongSet = new Set(wordStrong);

    let matches = 0;
    rootStrong.forEach(char => {
        if (wordStrongSet.has(char)) matches++;
    });

    // Valid Heuristic for "A-D-M" (D, M) vs "Anbi'hum" (N, B, H, M):
    // Root has 2 strong.
    // Anbi'hum has B, H, M. Overlap is M (1).
    // Anbi'hum is NOT Adam. Matches < 2. REJECT.
    //
    // "Adam" (D, M). Word "Adam" (D, M). Matches 2. KEEP.
    // "Uskun" (S, K, N). Root (D, M). Matches 0. REJECT.
    // "La" (L). Root (D, M). Matches 0. REJECT.

    if (rootStrong.length >= 2) {
        return matches >= 2;
    } else {
        return matches >= 1;
    }
}

try {
    const rootDerivatives = eval('(' + jsonStr + ')');

    let removedCount = 0;
    let keptCount = 0;
    const newDerivatives = {};

    Object.keys(rootDerivatives).forEach(root => {
        const info = rootDerivatives[root];
        const originalDerivatives = info.derivatives || [];

        const validDerivatives = originalDerivatives.filter(word => {
            const related = isRelated(root, word);
            if (!related) {
                // Formatting for console log to see what's being removed
                // console.log(`[Rem] ${root} -> ${word}`);
                removedCount++;
            } else {
                keptCount++;
            }
            return related;
        });

        // Always keep the root entry if it has valid derivatives, or if we want to preserve partial data
        if (validDerivatives.length > 0) {
            newDerivatives[root] = {
                ...info,
                derivatives: validDerivatives
            };
        }
    });

    console.log(`Cleaning complete.`);
    console.log(`Removed ${removedCount} unrelated derivatives.`);
    console.log(`Kept ${keptCount} derivatives.`);

    const newJsonStr = JSON.stringify(newDerivatives, null, 4);
    const newContent = content.substring(0, openBrace) + newJsonStr + content.substring(closeBrace + 1);

    fs.writeFileSync(outputPath, newContent, 'utf8');
    console.log('Updated ' + outputPath);

} catch (e) {
    console.error('Error parsing or processing:', e);
}
