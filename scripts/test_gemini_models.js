const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '../server/.env' });

async function listModels() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    try {
        // There isn't a direct listModels method in the SDK helper generally exposed this easily, 
        // but let's try a standard model first or use the fallback.
        // Actually, let's just test a simple generation with "gemini-pro"

        console.log("Testing with model: gemini-pro");
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const result = await model.generateContent("Hello");
        console.log("Success with gemini-pro:", result.response.text());
    } catch (error) {
        console.log("Failed with gemini-pro:", error.message);
    }

    try {
        console.log("Testing with model: gemini-1.5-flash");
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent("Hello");
        console.log("Success with gemini-1.5-flash:", result.response.text());
    } catch (error) {
        console.log("Failed with gemini-1.5-flash:", error.message);
    }
}

listModels();
