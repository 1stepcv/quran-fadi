const https = require('https');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../server/.env') });

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.error("API Key not found in .env");
    process.exit(1);
}

const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

console.log(`Querying: ${url.replace(apiKey, 'HIDDEN_KEY')}`);

https.get(url, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            if (json.models) {
                console.log("\n--- Available Models ---");
                json.models.forEach(m => {
                    if (m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent')) {
                        console.log(`Name: ${m.name}`);
                        console.log(`Display: ${m.displayName}`);
                        console.log(`Desc: ${m.description}`);
                        console.log('---');
                    }
                });
            } else {
                console.log("No models found or error structure:", JSON.stringify(json, null, 2));
            }
        } catch (e) {
            console.error("Parse Error:", e.message);
            console.log("Raw Data:", data);
        }
    });
}).on('error', err => {
    console.error("Network Error:", err.message);
});
