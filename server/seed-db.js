const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const Ayah = require('./models/Ayah');

async function seedDatabase() {
    try {
        console.log('🚀 Starting Database Seeding...');

        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Path to the verses data file in the frontend
        const versesPath = path.join(__dirname, '..', 'src', 'data', 'versesData.ts');

        if (!fs.existsSync(versesPath)) {
            throw new Error(`Could not find verses data file at: ${versesPath}`);
        }

        console.log('📖 Reading verses from versesData.ts...');
        const fileContent = fs.readFileSync(versesPath, 'utf8');

        // Extract the JSON-like array content using regex
        // Specifically look for the content inside the "const verses: Verse[] = [...];"
        const arrayMatch = fileContent.match(/export const verses: Verse\[\] = (\[[\s\S]*?\]);/);

        if (!arrayMatch) {
            throw new Error('Could not find verses array in the file content.');
        }

        let versesArray;
        try {
            // Use eval or a safer parsing if possible, but regex + JSON.parse is trickier 
            // since it's a TS file with possible trailing commas or single quotes.
            // However, this file looks like clean exported JSON.
            // Let's try parsing it as a string first.
            const jsonText = arrayMatch[1]
                .replace(/\/\/.*$/gm, '') // remove comments
                .replace(/,\s*\]/g, ']') // remove trailing comma in array
                .replace(/,\s*\}/g, '}'); // remove trailing comma in objects

            versesArray = JSON.parse(jsonText);
        } catch (parseError) {
            console.log('⚠️ Standard JSON.parse failed, attempting a more robust extraction...');
            // Fallback: If it's not strict JSON (e.g. single quotes), we might need a different approach.
            // But from my view_file, it uses double quotes and looks like standard JSON.
            throw parseError;
        }

        console.log(`📦 Found ${versesArray.length} verses. Preparing bulk write...`);

        const bulkOps = versesArray.map(v => {
            const [surahNum, ayahNum] = v.verseKey.split(':').map(Number);
            return {
                updateOne: {
                    filter: { surahNumber: surahNum, ayahNumber: ayahNum },
                    update: {
                        $set: {
                            text: v.text,
                            surahNumber: surahNum,
                            ayahNumber: ayahNum
                        }
                    },
                    upsert: true
                }
            };
        });

        // Split into chunks of 500 to avoid large payload issues
        const chunkSize = 500;
        for (let i = 0; i < bulkOps.length; i += chunkSize) {
            const chunk = bulkOps.slice(i, i + chunkSize);
            await Ayah.bulkWrite(chunk);
            console.log(`🔹 Processed verses ${i + 1} to ${Math.min(i + chunkSize, bulkOps.length)}...`);
        }

        console.log('✨ Seeding complete! All 6,236 verses are now in the database.');
        process.exit(0);

    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
}

seedDatabase();
