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

const Ayah = mongoose.model('Ayah', AyahSchema);

const checkAnnotation = async () => {
    try {
        const uri = process.env.MONGODB_URI;
        if (!uri) throw new Error("MONGODB_URI not found");

        console.log("Connecting to verify annotation...");
        await mongoose.connect(uri);

        // Check Ayah 1:1
        const ayah = await Ayah.findOne({ surahNumber: 1, ayahNumber: 1 });

        if (ayah) {
            console.log("\n--- RESULT ---");
            console.log(`Ayah: ${ayah.surahNumber}:${ayah.ayahNumber}`);
            console.log(`Is Annotated: ${ayah.isAnnotated}`);

            if (ayah.isAnnotated || (ayah.annotations && Object.keys(ayah.annotations).length > 0)) {
                console.log("\nSaved Details:");
                console.log(JSON.stringify(ayah.annotations, null, 2));
                if (ayah.wordRoots && ayah.wordRoots.length > 0) {
                    console.log("\nWord Roots:");
                    console.log(JSON.stringify(ayah.wordRoots, null, 2));
                }
                console.log("\n✅ VERIFICATION: Data is successfully saved in MongoDB Atlas!");
            } else {
                console.log("\n❌ No annotations found yet. It might not have been saved.");
            }
        } else {
            console.log("Ayah 1:1 not found in DB.");
        }

    } catch (err) {
        console.error("Error:", err);
    } finally {
        await mongoose.disconnect();
    }
};

checkAnnotation();
