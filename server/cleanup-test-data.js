const mongoose = require('mongoose');
require('dotenv').config();

const AyahSchema = new mongoose.Schema({
    text: String
});
const Ayah = mongoose.model('Ayah', AyahSchema);

async function cleanup() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const result = await Ayah.deleteMany({ text: 'TEST_DB_CONNECTION_VERIFICATION' });
        console.log(`Deleted ${result.deletedCount} test entries.`);

        await mongoose.disconnect();
        console.log('Disconnected from MongoDB');
    } catch (err) {
        console.error('Error:', err);
    }
}

cleanup();
