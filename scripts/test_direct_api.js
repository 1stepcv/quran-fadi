const https = require('https');
require('dotenv').config({ path: '../server/.env' });

const apiKey = process.env.GEMINI_API_KEY;
const textToAnalyze = "Hello, this is a test.";

// Combinations to test
const tests = [
    { model: "gemini-1.5-flash", version: "v1beta" },
    { model: "gemini-1.5-pro", version: "v1beta" },
    { model: "gemini-pro", version: "v1beta" },
    { model: "gemini-pro", version: "v1" },
    { model: "gemini-2.0-flash-exp", version: "v1beta" }
];

async function runTests() {
    console.log(`API Key: ${apiKey ? apiKey.substring(0, 10) + '...' : 'Missing'}`);

    for (const t of tests) {
        console.log(`\n--- Testing ${t.model} (${t.version}) ---`);
        const url = `https://generativelanguage.googleapis.com/${t.version}/models/${t.model}:generateContent?key=${apiKey}`;

        const data = JSON.stringify({
            contents: [{ parts: [{ text: textToAnalyze }] }]
        });

        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': data.length
            }
        };

        await new Promise((resolve) => {
            const req = https.request(url, options, (res) => {
                let body = '';
                res.on('data', (d) => body += d);
                res.on('end', () => {
                    console.log(`Status: ${res.statusCode}`);
                    if (res.statusCode === 200) {
                        try {
                            const json = JSON.parse(body);
                            const text = json.candidates?.[0]?.content?.parts?.[0]?.text; // Correct path
                            console.log("SUCCESS! Response:", text ? text.substring(0, 50) + "..." : "No text found");
                        } catch (e) {
                            console.log("Response Parse Error");
                        }
                    } else {
                        console.log("Error Body:", body.substring(0, 200));
                    }
                    resolve();
                });
            });

            req.on('error', (e) => {
                console.error("Network Error:", e);
                resolve();
            });

            req.write(data);
            req.end();
        });
    }
}

runTests();
