const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const Ayah = require('./models/Ayah');
/* REMOVED SDK Import to bypass SDK issues */
// const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Gemini Models to try in order (only currently available models)
const GEMINI_MODELS = [
    "gemini-2.0-flash-lite",
    "gemini-2.0-flash",
    "gemini-flash-lite-latest",
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-flash-latest"
];

// Helper function to repair malformed JSON
function repairJSON(jsonString) {
    let repaired = jsonString;

    // Remove any trailing commas before ] or }
    repaired = repaired.replace(/,\s*([\]\}])/g, '$1');

    // Try to fix unterminated strings by finding unbalanced quotes
    // Count quotes and if odd, add a closing quote before the last }
    const quoteCount = (repaired.match(/"/g) || []).length;
    if (quoteCount % 2 !== 0) {
        // Find the last } and add a quote before it if needed
        repaired = repaired.replace(/([^"\s])\s*\}\s*$/, '$1"}');
    }

    // Fix common Arabic text issues - ensure arrays are properly closed
    // Look for patterns like ["item1", "item2 (missing close bracket)
    const lines = repaired.split('\n');
    const fixedLines = [];
    let inArray = false;
    let arrayDepth = 0;

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];
        // Track array depth
        for (const char of line) {
            if (char === '[') arrayDepth++;
            if (char === ']') arrayDepth--;
        }
        fixedLines.push(line);
    }
    repaired = fixedLines.join('\n');

    // Ensure proper closing brackets at the end
    // Count brackets
    let openBraces = (repaired.match(/\{/g) || []).length;
    let closeBraces = (repaired.match(/\}/g) || []).length;
    let openBrackets = (repaired.match(/\[/g) || []).length;
    let closeBrackets = (repaired.match(/\]/g) || []).length;

    // Add missing closing brackets
    while (openBrackets > closeBrackets) {
        repaired = repaired.trimEnd();
        if (repaired.endsWith(',')) {
            repaired = repaired.slice(0, -1);
        }
        repaired += ']';
        closeBrackets++;
    }

    while (openBraces > closeBraces) {
        repaired = repaired.trimEnd();
        if (repaired.endsWith(',')) {
            repaired = repaired.slice(0, -1);
        }
        repaired += '}';
        closeBraces++;
    }

    return repaired;
}

// Sleep helper for rate limiting
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Middleware
app.use(cors({
    origin: '*', // For development, allow all origins
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Log API Check
if (process.env.GEMINI_API_KEY) {
    console.log("Gemini API Key loaded: " + process.env.GEMINI_API_KEY.substring(0, 5) + "...");
} else {
    console.error("CRITICAL: GEMINI_API_KEY is NOT set in environment variables.");
}

// Gemini Analysis Route
app.post('/api/gemini/analyze', async (req, res) => {
    const { text, surahNumber, ayahNumber } = req.body;
    console.log(`\n--- Gemini Analysis Request for ${surahNumber}:${ayahNumber} ---`);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: "Server Error: GEMINI_API_KEY not configured" });
    }

    const promptText = `
أنت خبير في هندسة بيانات القرآن، وعلم الوجود (Ontology)، والسنن الكونية.

المهمة: تقديم تحليل متعدد الأبعاد للآية القرآنية التالية (سورة ${surahNumber}, آية ${ayahNumber}): "${text}"

المخرجات: أعد كائن JSON صحيح فقط باللغة العربية، يحتوي على الأبعاد التالية:

{
  "linguistic": {
    "discourse_pattern": "نمط الخطاب (نداء / أمر / نهي / استفهام / إخبار)",
    "morphological_weight": "الوزن الصرفي للكلمات المركزية",
    "numerical_metrics": { "char_count": 0, "word_count": 0 }
  },
  "thematic": {
    "internal_timeline": "الزمن الذاتي (ماضي / حاضر / مستقبل)",
    "target_audience": "المخاطب (المؤمنون / الكافرون / الناس / عام)",
    "argument_type": "نوع الحجة (عقلية / وجدانية / تاريخية)"
  },
  "spatial_emotional": {
    "locations": ["أماكن"],
    "emotional_state": "الحالة الشعورية (طمأنينة / خوف / رجاء / صبر / حزن / فرح...)"
  },
  "relational": {
    "verse_connection": "العلاقة بالآية السابقة",
    "keywords": ["كلمات مفتاحية"],
    "roots": ["جذر", "جذر"]
  },
  "energetic": {
    "frequency_type": "التواتر الطاقي (بناء / حماية / تطهير)",
    "impact_level": "شدة الأثر (عالي / متوسط / منخفض)"
  },
  "social": {
    "interaction_type": "نوع التفاعل الاجتماع",
    "dimension": "البعد (أفقية / عمودية / داخلية)"
  },
  "project_management": {
    "phase": "مرحلة المشروع (نية / تنفيذ / تقييم / استدامة)",
    "resources": ["الموارد"],
    "success_law": "القانون الرباني للنجاح"
  },
  "root_mapping": {
    "binary_opposition": true,
    "functional_derivation": "التمييز بين الثبات والحركة"
  },
  "universal_laws": {
    "law_type": "نوع القانون (السببية / التداول / الوفرة)",
    "formula": "صيغة العلاقة: إذا حدث X يقع Y"
  },
  "semantic_ontology": {
    "abstract_concepts": ["مفاهيم كلية"],
    "natural_entities": ["كيانات طبيعية"],
    "artifacts": ["أدوات ومصنوعات"]
  },
  "dialogue_logic": {
    "argument_category": "فئة الحجة",
    "parties": "أطراف الحوار",
    "tone": "نبرة الخطاب"
  },
  "implementation_filters": {
    "admin_rule": "قاعدة إدارية",
    "crisis_management": "خطوات عملية لتجاوز الأزمة"
  },
  "data_metrics": {
    "linguistic_rarity": "كلمات غريبة/نادرة اذكرها",
    "stats": { "word_count": 0, "char_count": 0 }
  },
  "classification": {
    "verse_type": "محكمة أو متشابهة",
    "revelation_type": "مكية أو مدنية",
    "nature": "طبيعة الآية: طاقية، تشريعية، أخلاقية، إلخ",
    "categories": ["التصنيفات الموضوعية"],
    "entities": ["الكيانات والأسماء المذكورة"],
    "context": "سياق الآية وخلفيتها التاريخية أو الموضوعية",
    "roots": ["الجذور المستخرجة"]
  },
  "wordRoots": [
    {"word": "كل", "root": "ك ل ل", "wordIndex": 0},
    {"word": "كلمات", "root": "ك ل م", "wordIndex": 1},
    {"word": "الآية", "root": "أ ي ي", "wordIndex": 2}
  ]
}

مهم جداً:
- يجب استخراج الجذر لـ **جميع** كلمات الآية دون استثناء في مصفوفة wordRoots
- جميع النصوص يجب أن تكون بالعربية الفصحى
- الجذور تكتب بفراغات بين الأحرف الثلاثة (مثال: ق و ل)
- لا تضف أي نص خارج كائن JSON
- لا تستخدم markdown code blocks
    `;

    let lastError = null;
    let successModel = null;

    // Try models in sequence with retry for rate limiting
    for (const model of GEMINI_MODELS) {
        let retryAttempts = 0;
        const maxRetries = 5;

        while (retryAttempts <= maxRetries) {
            try {
                console.log(`Attempting with model: ${model}${retryAttempts > 0 ? ` (retry ${retryAttempts})` : ''}...`);

                const response = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: promptText }] }],
                            generationConfig: {
                                responseMimeType: "application/json",
                                maxOutputTokens: 8192 // Increased for long verses
                            }
                        })
                    }
                );

                if (!response.ok) {
                    const status = response.status;
                    const errorText = await response.text();
                    console.warn(`Model ${model} failed (${status}): ${errorText.substring(0, 100)}...`);

                    // Handle rate limiting with exponential backoff
                    if (status === 429 && retryAttempts < maxRetries) {
                        const delay = Math.pow(2, retryAttempts + 1) * 1000; // 2s, 4s, 8s
                        console.log(`Rate limited. Waiting ${delay / 1000}s before retry...`);
                        await sleep(delay);
                        retryAttempts++;
                        continue;
                    }

                    // For other errors, try next model
                    lastError = new Error(`${status} ${response.statusText}`);
                    break; // Break retry loop, try next model
                }

                const data = await response.json();
                let textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

                if (!textResponse) {
                    throw new Error("No text returned in response");
                }

                console.log(`SUCCESS: Received response from ${model}`);
                successModel = model;

                // Robust JSON extraction: Find first '{' and last '}'
                const jsonStart = textResponse.indexOf('{');
                const jsonEnd = textResponse.lastIndexOf('}');

                if (jsonStart === -1 || jsonEnd === -1) {
                    console.error(`Invalid format from ${model}: No JSON object found.`);
                    lastError = new Error("No JSON object in response");
                    continue;
                }

                let jsonString = textResponse.substring(jsonStart, jsonEnd + 1);

                try {
                    // First try direct parse
                    let jsonResponse;
                    try {
                        jsonResponse = JSON.parse(jsonString);
                    } catch (parseErr) {
                        // Try to repair the JSON
                        console.log(`Initial parse failed, attempting repair...`);
                        jsonString = repairJSON(jsonString);
                        jsonResponse = JSON.parse(jsonString);
                        console.log(`JSON repaired successfully!`);
                    }
                    console.log(`PARSED: Successfully parsed JSON from ${model}`);

                    // --- Sanitization Step ---
                    // Ensure wordRoots is returned
                    if (!jsonResponse.wordRoots) jsonResponse.wordRoots = [];

                    // Fix common AI formatting errors where it returns array instead of string
                    const ensureString = (val) => {
                        if (Array.isArray(val)) return val.join(', ');
                        if (val === null || val === undefined) return '';
                        return String(val);
                    };

                    const ensureArray = (val) => {
                        if (Array.isArray(val)) return val;
                        if (val === null || val === undefined) return [];
                        return [String(val)];
                    };

                    if (jsonResponse.filters) {
                        const f = jsonResponse.filters;
                        if (f.data_metrics && f.data_metrics.linguistic_rarity) {
                            f.data_metrics.linguistic_rarity = ensureString(f.data_metrics.linguistic_rarity);
                        }
                        if (f.classification) {
                            if (f.classification.categories) f.classification.categories = ensureArray(f.classification.categories);
                            if (f.classification.entities) f.classification.entities = ensureArray(f.classification.entities);
                            if (f.classification.roots) f.classification.roots = ensureArray(f.classification.roots);
                        }
                        if (f.spatial_emotional && f.spatial_emotional.locations) {
                            f.spatial_emotional.locations = ensureArray(f.spatial_emotional.locations);
                        }
                        if (f.relational) {
                            if (f.relational.keywords) f.relational.keywords = ensureArray(f.relational.keywords);
                            if (f.relational.roots) f.relational.roots = ensureArray(f.relational.roots);
                        }
                        if (f.semantic_ontology) {
                            if (f.semantic_ontology.abstract_concepts) f.semantic_ontology.abstract_concepts = ensureArray(f.semantic_ontology.abstract_concepts);
                            if (f.semantic_ontology.natural_entities) f.semantic_ontology.natural_entities = ensureArray(f.semantic_ontology.natural_entities);
                            if (f.semantic_ontology.artifacts) f.semantic_ontology.artifacts = ensureArray(f.semantic_ontology.artifacts);
                        }
                        if (f.project_management && f.project_management.resources) {
                            f.project_management.resources = ensureArray(f.project_management.resources);
                        }


                        // Robust Sanitization for ALL Single-String Fields
                        console.log('DEBUG: Before sanitization parties:', f.dialogue_logic?.parties);

                        const stringFields = [
                            // Dialogue Logic
                            ['dialogue_logic', 'parties'],
                            ['dialogue_logic', 'argument_category'],
                            ['dialogue_logic', 'tone'],
                            // Classification
                            ['classification', 'verse_type'],
                            ['classification', 'revelation_type'],
                            ['classification', 'nature'],
                            ['classification', 'context'],
                            // Linguistic
                            ['linguistic', 'discourse_pattern'],
                            ['linguistic', 'morphological_weight'],
                            // Thematic
                            ['thematic', 'internal_timeline'],
                            ['thematic', 'target_audience'],
                            ['thematic', 'argument_type'],
                            // Spatial & Emotional
                            ['spatial_emotional', 'emotional_state'],
                            // Energetic
                            ['energetic', 'frequency_type'],
                            ['energetic', 'impact_level'],
                            // Social
                            ['social', 'interaction_type'],
                            ['social', 'dimension'],
                            // Universal Laws
                            ['universal_laws', 'law_type'],
                            ['universal_laws', 'formula'],
                            // Project Management
                            ['project_management', 'phase'],
                            ['project_management', 'success_law'],
                            // Relational
                            ['relational', 'verse_connection'],
                            // Implementation
                            ['implementation_filters', 'admin_rule'],
                            ['implementation_filters', 'crisis_management']
                        ];

                        stringFields.forEach(([category, field]) => {
                            if (f[category] && f[category][field]) {
                                const oldVal = f[category][field];
                                f[category][field] = ensureString(f[category][field]);
                                if (field === 'parties') console.log(`DEBUG: Sanitized parties from ${JSON.stringify(oldVal)} to ${f[category][field]}`);
                            }
                        });
                    }
                    // Also check if high-level fields were returned directly (some models flatten the response)
                    if (jsonResponse.data_metrics && jsonResponse.data_metrics.linguistic_rarity) {
                        jsonResponse.data_metrics.linguistic_rarity = ensureString(jsonResponse.data_metrics.linguistic_rarity);
                    }

                    return res.json(jsonResponse);
                } catch (err) {
                    console.error(`PARSE FAILURE from ${model}:`, err.message);
                    console.error("RAW RESPONSE START:", textResponse.substring(0, 500), "...END");
                    lastError = new Error("JSON parsing failed");
                    break; // Try next model
                }
            } catch (err) {
                console.error(`ERROR with model ${model}:`, err.message);
                lastError = err;
                break; // Try next model
            }
        } // end while retryAttempts
    } // end for models

    // If we get here, all models failed
    console.error("All Gemini models failed.");
    res.status(500).json({
        error: "All AI models failed to respond",
        details: lastError ? lastError.message : "Unknown error"
    });
});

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
        const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quran-annotation';
        // Log masked URI for debugging
        console.log('Attempting to connect to:', uri.includes('@') ? uri.replace(/:([^:@]+)@/, ':****@') : uri);

        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 30000  // Wait up to 30 seconds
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

// 2. Get Previous Ayah
app.get('/api/ayah/:id/prev', async (req, res) => {
    try {
        const { id } = req.params;

        // Find current ayah first
        let currentAyah;
        if (useInMemoryMode) {
            currentAyah = inMemoryAyahs.find(a => a._id === id);
        } else {
            currentAyah = await Ayah.findById(id);
        }

        if (!currentAyah) return res.status(404).json({ message: 'Current Ayah not found' });

        if (useInMemoryMode) {
            // Memory mode: find by surah/ayah compare
            // Sort them if not sorted
            const sorted = [...inMemoryAyahs].sort((a, b) => (a.surahNumber * 1000 + a.ayahNumber) - (b.surahNumber * 1000 + b.ayahNumber));
            const index = sorted.findIndex(a => a._id === id);
            if (index <= 0) return res.status(404).json({ message: 'No previous ayah found' });
            return res.json(sorted[index - 1]);
        }

        // MongoDB: Find the closest annotated ayah before this one
        const prevAyah = await Ayah.findOne({
            $or: [
                { surahNumber: currentAyah.surahNumber, ayahNumber: { $lt: currentAyah.ayahNumber } },
                { surahNumber: { $lt: currentAyah.surahNumber } }
            ]
        }).sort({ surahNumber: -1, ayahNumber: -1 });

        if (!prevAyah) return res.status(404).json({ message: 'No previous ayah found' });
        res.json(prevAyah);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Advanced Search - Search by filter criteria
app.post('/api/ayah/advanced-search', async (req, res) => {
    try {
        const filters = req.body.filters || {};
        const page = parseInt(req.body.page) || 1;
        const limit = parseInt(req.body.limit) || 50;
        const skip = (page - 1) * limit;

        // Build MongoDB query from filters
        const query = { isAnnotated: true }; // Only search annotated verses

        // Linguistic filters
        if (filters.discourse_pattern) {
            query['filters.linguistic.discourse_pattern'] = { $regex: filters.discourse_pattern, $options: 'i' };
        }

        // Thematic filters
        if (filters.internal_timeline) {
            query['filters.thematic.internal_timeline'] = { $regex: filters.internal_timeline, $options: 'i' };
        }
        if (filters.target_audience) {
            query['filters.thematic.target_audience'] = { $regex: filters.target_audience, $options: 'i' };
        }
        if (filters.argument_type) {
            query['filters.thematic.argument_type'] = { $regex: filters.argument_type, $options: 'i' };
        }

        // Spatial & Emotional filters
        if (filters.emotional_state) {
            query['filters.spatial_emotional.emotional_state'] = { $regex: filters.emotional_state, $options: 'i' };
        }
        if (filters.location) {
            query['filters.spatial_emotional.locations'] = { $regex: filters.location, $options: 'i' };
        }

        // Energetic filters
        if (filters.frequency_type) {
            query['filters.energetic.frequency_type'] = { $regex: filters.frequency_type, $options: 'i' };
        }
        if (filters.impact_level) {
            query['filters.energetic.impact_level'] = { $regex: filters.impact_level, $options: 'i' };
        }

        // Social filters
        if (filters.interaction_type) {
            query['filters.social.interaction_type'] = { $regex: filters.interaction_type, $options: 'i' };
        }
        if (filters.dimension) {
            query['filters.social.dimension'] = { $regex: filters.dimension, $options: 'i' };
        }

        // Classification filters
        if (filters.verse_type) {
            query['filters.classification.verse_type'] = { $regex: filters.verse_type, $options: 'i' };
        }
        if (filters.revelation_type) {
            query['filters.classification.revelation_type'] = { $regex: filters.revelation_type, $options: 'i' };
        }
        if (filters.nature) {
            query['filters.classification.nature'] = { $regex: filters.nature, $options: 'i' };
        }
        if (filters.category) {
            query['filters.classification.categories'] = { $regex: filters.category, $options: 'i' };
        }

        // Dialogue logic filters
        if (filters.tone) {
            query['filters.dialogue_logic.tone'] = { $regex: filters.tone, $options: 'i' };
        }
        if (filters.parties) {
            query['filters.dialogue_logic.parties'] = { $regex: filters.parties, $options: 'i' };
        }

        // Universal laws filters
        if (filters.law_type) {
            query['filters.universal_laws.law_type'] = { $regex: filters.law_type, $options: 'i' };
        }

        // Project management filters
        if (filters.phase) {
            query['filters.project_management.phase'] = { $regex: filters.phase, $options: 'i' };
        }

        // Keyword/root search
        if (filters.keyword) {
            query['filters.relational.keywords'] = { $regex: filters.keyword, $options: 'i' };
        }
        if (filters.root) {
            query['$or'] = [
                { 'filters.relational.roots': { $regex: filters.root, $options: 'i' } },
                { 'wordRoots.root': { $regex: filters.root, $options: 'i' } }
            ];
        }

        console.log('Advanced search query:', JSON.stringify(query, null, 2));

        // Execute query
        const [verses, total] = await Promise.all([
            Ayah.find(query)
                .select('surahNumber ayahNumber text filters wordRoots')
                .sort({ surahNumber: 1, ayahNumber: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Ayah.countDocuments(query)
        ]);

        res.json({
            verses,
            total,
            page,
            totalPages: Math.ceil(total / limit),
            hasMore: skip + verses.length < total
        });
    } catch (err) {
        console.error('Advanced search error:', err);
        res.status(500).json({ error: err.message });
    }
});

// 3. Get Filter Options - Returns all unique values for each filter field
app.get('/api/ayah/filter-options', async (req, res) => {
    console.log('GET /api/ayah/filter-options - Request received');
    try {
        // Aggregate unique values from all filter fields
        const aggregation = await Ayah.aggregate([
            { $match: { isAnnotated: true } },
            {
                $group: {
                    _id: null,
                    // Linguistic
                    discourse_patterns: { $addToSet: '$filters.linguistic.discourse_pattern' },
                    // Thematic
                    internal_timelines: { $addToSet: '$filters.thematic.internal_timeline' },
                    target_audiences: { $addToSet: '$filters.thematic.target_audience' },
                    argument_types: { $addToSet: '$filters.thematic.argument_type' },
                    // Spatial & Emotional
                    emotional_states: { $addToSet: '$filters.spatial_emotional.emotional_state' },
                    // Energetic
                    frequency_types: { $addToSet: '$filters.energetic.frequency_type' },
                    impact_levels: { $addToSet: '$filters.energetic.impact_level' },
                    // Social
                    interaction_types: { $addToSet: '$filters.social.interaction_type' },
                    dimensions: { $addToSet: '$filters.social.dimension' },
                    // Classification
                    verse_types: { $addToSet: '$filters.classification.verse_type' },
                    revelation_types: { $addToSet: '$filters.classification.revelation_type' },
                    natures: { $addToSet: '$filters.classification.nature' },
                    // Dialogue logic
                    tones: { $addToSet: '$filters.dialogue_logic.tone' },
                    parties: { $addToSet: '$filters.dialogue_logic.parties' },
                    // Universal laws
                    law_types: { $addToSet: '$filters.universal_laws.law_type' },
                    // Project management
                    phases: { $addToSet: '$filters.project_management.phase' }
                }
            }
        ]);

        // Clean up the results (remove null/empty values)
        const cleanArray = (arr) => arr ? arr.filter(v => v && v.trim && v.trim() !== '') : [];

        const options = aggregation.length > 0 ? {
            linguistic: {
                discourse_pattern: cleanArray(aggregation[0].discourse_patterns)
            },
            thematic: {
                internal_timeline: cleanArray(aggregation[0].internal_timelines),
                target_audience: cleanArray(aggregation[0].target_audiences),
                argument_type: cleanArray(aggregation[0].argument_types)
            },
            spatial_emotional: {
                emotional_state: cleanArray(aggregation[0].emotional_states)
            },
            energetic: {
                frequency_type: cleanArray(aggregation[0].frequency_types),
                impact_level: cleanArray(aggregation[0].impact_levels)
            },
            social: {
                interaction_type: cleanArray(aggregation[0].interaction_types),
                dimension: cleanArray(aggregation[0].dimensions)
            },
            classification: {
                verse_type: cleanArray(aggregation[0].verse_types),
                revelation_type: cleanArray(aggregation[0].revelation_types),
                nature: cleanArray(aggregation[0].natures)
            },
            dialogue_logic: {
                tone: cleanArray(aggregation[0].tones),
                parties: cleanArray(aggregation[0].parties)
            },
            universal_laws: {
                law_type: cleanArray(aggregation[0].law_types)
            },
            project_management: {
                phase: cleanArray(aggregation[0].phases)
            }
        } : {};

        // Get count of annotated verses
        const annotatedCount = await Ayah.countDocuments({ isAnnotated: true });

        res.json({
            options,
            annotatedCount
        });
    } catch (err) {
        console.error('Filter options error:', err);
        res.status(500).json({ error: err.message });
    }
});

// 4. Get Specific Ayah by ID (surah and ayah number) or _id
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
        console.log('DEBUG: Incoming annotation data for parties:', updateData.filters?.dialogue_logic?.parties);

        // Sanitize: convert any arrays to comma-separated strings for String-type schema fields
        const ensureStr = (val) => {
            if (Array.isArray(val)) return val.join(', ');
            if (val === null || val === undefined) return '';
            return String(val);
        };

        if (updateData.filters) {
            const f = updateData.filters;
            const stringFields = [
                ['dialogue_logic', 'parties'],
                ['dialogue_logic', 'argument_category'],
                ['dialogue_logic', 'tone'],
                ['classification', 'verse_type'],
                ['classification', 'revelation_type'],
                ['classification', 'nature'],
                ['classification', 'context'],
                ['linguistic', 'discourse_pattern'],
                ['linguistic', 'morphological_weight'],
                ['thematic', 'internal_timeline'],
                ['thematic', 'target_audience'],
                ['thematic', 'argument_type'],
                ['spatial_emotional', 'emotional_state'],
                ['energetic', 'frequency_type'],
                ['energetic', 'impact_level'],
                ['social', 'interaction_type'],
                ['social', 'dimension'],
                ['universal_laws', 'law_type'],
                ['universal_laws', 'formula'],
                ['project_management', 'phase'],
                ['project_management', 'success_law'],
                ['relational', 'verse_connection'],
                ['implementation_filters', 'admin_rule'],
                ['implementation_filters', 'crisis_management'],
                ['data_metrics', 'linguistic_rarity'],
                ['root_mapping', 'functional_derivation'],
            ];
            stringFields.forEach(([category, field]) => {
                if (f[category] && f[category][field] !== undefined) {
                    f[category][field] = ensureStr(f[category][field]);
                }
            });
        }

        // Ensure we mark it as annotated
        updateData.isAnnotated = true;

        console.log(`💾 Saving annotation for ID: ${id}...`);

        // In-memory mode fallback
        if (useInMemoryMode) {
            const index = inMemoryAyahs.findIndex(a => a._id === id);
            if (index === -1) {
                console.error(`❌ Ayah with ID ${id} not found in memory during save.`);
                return res.status(404).json({ message: 'Ayah not found' });
            }
            inMemoryAyahs[index] = { ...inMemoryAyahs[index], ...updateData };
            console.log(`✅ Ayah ${inMemoryAyahs[index].surahNumber}:${inMemoryAyahs[index].ayahNumber} saved in memory.`);
            return res.json(inMemoryAyahs[index]);
        }

        const ayah = await Ayah.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true, upsert: false }
        );

        if (!ayah) {
            console.error(`❌ Ayah with ID ${id} not found during save.`);
            return res.status(404).json({ message: 'Ayah not found' });
        }

        console.log(`✅ Ayah ${ayah.surahNumber}:${ayah.ayahNumber} marked as isAnnotated: ${ayah.isAnnotated}`);
        res.json(ayah);
    } catch (err) {
        console.error(`💥 Error saving annotation:`, err.message);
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
                update: {
                    $set: { text: v.text },
                    $setOnInsert: { isAnnotated: false }
                },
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

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
