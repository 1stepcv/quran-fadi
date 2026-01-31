const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../server/.env') });

const AyahSchema = new mongoose.Schema({
    surahNumber: Number,
    ayahNumber: Number,
    text: String,
    isAnnotated: { type: Boolean, default: false },
    annotations: {
        type: { type: String, enum: ['Muhkam', 'Mutashabih', null], default: null },
        location: { type: String, enum: ['Makki', 'Madani', null], default: null },
        nature: { type: String, enum: ['Material', 'Energy', null], default: null },
        categories: [String],
        topics: [String],
        entities: [String],
        contextTags: [String]
    },
    wordRoots: [{
        word: String,
        root: String,
        wordIndex: Number
    }]
});

// Use flexible collection name if needed, assuming 'ayahs' (Mongoose default)
const Ayah = mongoose.model('Ayah', AyahSchema);

const fixData = async () => {
    try {
        const uri = process.env.MONGODB_URI;
        if (!uri) {
            throw new Error("MONGODB_URI not found in .env");
        }

        console.log("Connecting to MongoDB Atlas...");
        await mongoose.connect(uri);
        console.log("Connected.");

        const verses = [
            { s: 1, a: 1, t: "\u0628\u0650\u0633\u0652\u0645\u0650 \u0671\u0644\u0644\u0651\u064e\u0647\u0650 \u0671\u0644\u0631\u0651\u064e\u062d\u0652\u0645\u064e\u0640\u0670\u0646\u0650 \u0671\u0644\u0631\u0651\u064e\u062d\u0650\u064a\u0645\u0650" },
            { s: 1, a: 2, t: "\u0671\u0644\u0652\u062d\u064e\u0645\u0652\u062f\u064f \u0644\u0650\u0644\u0651\u064e\u0647\u0650 \u0631\u064e\u0628\u0651\u0650 \u0671\u0644\u0652\u0639\u064e\u0640\u0670\u0644\u064e\u0645\u0650\u064a\u0646\u064e" },
            { s: 1, a: 3, t: "\u0671\u0644\u0631\u0651\u064e\u062d\u0652\u0645\u064e\u0640\u0670\u0646\u0650 \u0671\u0644\u0631\u0651\u064e\u062d\u0650\u064a\u0645\u0650" },
            { s: 1, a: 4, t: "\u0645\u064e\u0640\u0670\u0644\u0650\u0643\u0650 \u064a\u064e\u0648\u0652\u0645\u0650 \u0671\u0644\u062f\u0651\u0650\u064a\u0646\u0650" },
            { s: 1, a: 5, t: "\u0625\u0650\u064a\u0651\u064e\u0627\u0643\u064e \u0646\u064e\u0639\u0652\u0628\u064f\u062f\u064f \u0648\u064e\u0625\u0650\u064a\u0651\u064e\u0627\u0643\u064e \u0646\u064e\u0633\u0652\u062a\u064e\u0639\u0650\u064a\u0646\u064f" }
        ];

        console.log("Updating verses...");
        for (const v of verses) {
            const res = await Ayah.updateOne(
                { surahNumber: v.s, ayahNumber: v.a },
                { $set: { text: v.t } },
                { upsert: true }
            );
            console.log(`Updated ${v.s}:${v.a} -> Modified: ${res.modifiedCount}, Upserted: ${res.upsertedCount}`);
        }

        console.log("Fix complete.");
    } catch (err) {
        console.error("Error:", err);
    } finally {
        await mongoose.disconnect();
        console.log("Disconnected.");
    }
};

fixData();
