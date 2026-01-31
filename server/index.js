const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const Ayah = require('./models/Ayah');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory fallback data when MongoDB is not available
let useInMemoryMode = false;
let inMemoryAyahs = [
    { _id: '1', surahNumber: 1, ayahNumber: 1, text: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ", isAnnotated: false },
    { _id: '2', surahNumber: 1, ayahNumber: 2, text: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ", isAnnotated: false },
    { _id: '3', surahNumber: 1, ayahNumber: 3, text: "ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ", isAnnotated: false },
    { _id: '4', surahNumber: 1, ayahNumber: 4, text: "مَـٰلِكِ يَوْمِ ٱلدِّينِ", isAnnotated: false },
    { _id: '5', surahNumber: 1, ayahNumber: 5, text: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", isAnnotated: false },
    { _id: '6', surahNumber: 1, ayahNumber: 6, text: "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ", isAnnotated: false },
    { _id: '7', surahNumber: 1, ayahNumber: 7, text: "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ", isAnnotated: false }
];

// Disable Mongoose buffering - fail fast if DB not connected
mongoose.set('bufferCommands', false);

// Try MongoDB connection - if it fails, use in-memory mode
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quran-annotation', {
            serverSelectionTimeoutMS: 3000  // Fail fast after 3 seconds
        });
        console.log('MongoDB Connected');
    } catch (err) {
        console.error('MongoDB Connection Error:', err.message);
        console.log('⚠️  Running in IN-MEMORY mode (data will not persist)');
        useInMemoryMode = true;
    }
};

// Connect to DB before starting
connectDB();

// Routes

// 1. Get Next Untagged Ayah
app.get('/api/ayah/next', async (req, res) => {
    try {
        // In-memory mode fallback
        if (useInMemoryMode) {
            const ayah = inMemoryAyahs.find(a => !a.isAnnotated);
            if (!ayah) {
                return res.status(200).json({ message: 'All Ayahs annotated!', completed: true });
            }
            return res.json(ayah);
        }

        // Find the first ayah where isAnnotated is false or doesn't exist
        // Sort by surah/ayah to get them sequentially
        const ayah = await Ayah.findOne({ isAnnotated: { $ne: true } })
            .sort({ surahNumber: 1, ayahNumber: 1 });

        if (!ayah) {
            // If no unannotated ayah found, check if we have ANY ayahs.
            // If DB is empty, we might need to seed.
            const count = await Ayah.countDocuments();
            if (count === 0) {
                // Auto-seed if empty
                const initialVerses = [
                    { surahNumber: 1, ayahNumber: 1, text: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ" },
                    { surahNumber: 1, ayahNumber: 2, text: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ" },
                    { surahNumber: 1, ayahNumber: 3, text: "ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ" },
                    { surahNumber: 1, ayahNumber: 4, text: "مَـٰلِكِ يَوْمِ ٱلدِّينِ" },
                    { surahNumber: 1, ayahNumber: 5, text: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ" }
                ];
                await Ayah.insertMany(initialVerses);
                const firstAyah = await Ayah.findOne().sort({ surahNumber: 1, ayahNumber: 1 });
                return res.json(firstAyah);
            }
            return res.status(200).json({ message: 'All Ayahs annotated!', completed: true });
        }

        res.json(ayah);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Get Specific Ayah by ID (surah and ayah number) or _id
app.get('/api/ayah/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // In-memory mode fallback
        if (useInMemoryMode) {
            let ayah;
            if (id.includes(':')) {
                const [surah, ayahNum] = id.split(':');
                ayah = inMemoryAyahs.find(a => a.surahNumber === parseInt(surah) && a.ayahNumber === parseInt(ayahNum));
            } else {
                ayah = inMemoryAyahs.find(a => a._id === id);
            }
            if (!ayah) return res.status(404).json({ message: 'Ayah not found' });
            return res.json(ayah);
        }

        let query;
        // Check if id looks like "2:255"
        if (id.includes(':')) {
            const [surah, ayah] = id.split(':');
            query = { surahNumber: parseInt(surah), ayahNumber: parseInt(ayah) };
        } else {
            query = { _id: id };
        }

        const ayah = await Ayah.findOne(query);
        if (!ayah) return res.status(404).json({ message: 'Ayah not found' });
        res.json(ayah);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Save Annotation
app.post('/api/ayah/:id/annotate', async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Ensure we mark it as annotated
        updateData.isAnnotated = true;

        // In-memory mode fallback
        if (useInMemoryMode) {
            const index = inMemoryAyahs.findIndex(a => a._id === id);
            if (index === -1) return res.status(404).json({ message: 'Ayah not found' });
            inMemoryAyahs[index] = { ...inMemoryAyahs[index], ...updateData };
            return res.json(inMemoryAyahs[index]);
        }

        const ayah = await Ayah.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true, upsert: false }
        );

        if (!ayah) return res.status(404).json({ message: 'Ayah not found' });
        res.json(ayah);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. Get Tag Suggestions
app.get('/api/tags/suggestions', async (req, res) => {
    try {
        // In-memory mode fallback
        if (useInMemoryMode) {
            // Return empty suggestions in memory mode
            return res.json({ categories: [], topics: [], entities: [] });
        }

        // Aggregation to get unique values from arrays
        const suggestions = await Ayah.aggregate([
            {
                $project: {
                    categories: 1,
                    topics: 1,
                    entities: 1
                }
            },
            {
                $group: {
                    _id: null,
                    allCategories: { $addToSet: "$categories" },
                    allTopics: { $addToSet: "$topics" },
                    allEntities: { $addToSet: "$entities" }
                }
            }
        ]);

        // Flutter arrays
        const result = {
            categories: [],
            topics: [],
            entities: []
        };

        if (suggestions.length > 0) {
            // Flatten helper
            const flatten = (arr) => [...new Set(arr.flat(Infinity))].filter(Boolean);

            result.categories = flatten(suggestions[0].allCategories);
            result.topics = flatten(suggestions[0].allTopics);
            result.entities = flatten(suggestions[0].allEntities);
        }

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Seeding Endpoint (Dev only - strictly to be secured in prod)
// Accepts an array of verses to populate the DB
app.post('/api/seed', async (req, res) => {
    try {
        const verses = req.body.verses; // Expect array of { surahNumber, ayahNumber, text }
        if (!Array.isArray(verses)) {
            return res.status(400).json({ message: 'Invalid data format' });
        }

        // Bulk write for performance
        const ops = verses.map(v => ({
            updateOne: {
                filter: { surahNumber: v.surahNumber, ayahNumber: v.ayahNumber },
                update: { $setOnInsert: { text: v.text, isAnnotated: false } }, // Only insert if not exists
                upsert: true
            }
        }));

        if (ops.length > 0) {
            await Ayah.bulkWrite(ops);
        }

        res.json({ message: `Processed ${ops.length} verses` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
