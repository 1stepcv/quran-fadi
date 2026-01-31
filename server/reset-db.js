require('dotenv').config();
const mongoose = require('mongoose');
const Ayah = require('./models/Ayah');

async function resetDatabase() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const result = await Ayah.updateMany({}, { $set: { isAnnotated: false } });
        console.log('Reset complete! Cleared annotations from', result.modifiedCount, 'ayahs.');

        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

resetDatabase();
