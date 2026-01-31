const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const AyahSchema = new mongoose.Schema({
    surahNumber: Number,
    ayahNumber: Number,
    text: String,
    isAnnotated: Boolean,
    annotations: Object,
    wordRoots: Array
});

const Ayah = mongoose.model('Ayah', AyahSchema);

const dumpData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        // Fetch all verses that have been annotated OR are just seed data
        const allVerses = await Ayah.find({}).sort({ surahNumber: 1, ayahNumber: 1 });

        const output = {
            totalVerses: allVerses.length,
            annotatedCount: allVerses.filter(v => v.isAnnotated).length,
            data: allVerses
        };

        const outputPath = path.join(__dirname, '..', 'current_db_data.json');
        fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf8');

        console.log(`Successfully saved database dump to: ${outputPath}`);
        console.log(`Total Verses: ${output.totalVerses}`);
        console.log(`Annotated Verses (Saved by you): ${output.annotatedCount}`);

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.disconnect();
    }
};

dumpData();
