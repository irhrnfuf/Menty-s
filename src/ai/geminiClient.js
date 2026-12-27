require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const apiKey = process.env.GEMINI_API_KEY;
let geminiClient = null;

if (apiKey && !apiKey.includes('your-gemini-api-key')) {
  geminiClient = new GoogleGenAI({ apiKey });
}

module.exports = { geminiClient };
