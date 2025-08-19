// Filename: upload-data.js
const { Pinecone } = require('@pinecone-database/pinecone');
const { OpenAI } = require('openai');
require('dotenv').config();

const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const index = pinecone.index('customer-support-kb');

// Your knowledge base documents
const documents = [
  { id: "doc1", text: "Our Smart Thermostat supports Wi-Fi 5 (802.11ac) and is compatible with both 2.4GHz and 5GHz networks." },
  { id: "doc2", text: "The warranty for the Smart Thermostat is 2 years from the date of purchase. It covers manufacturing defects." },
  { id: "doc3", text: "To reset the Smart Thermostat, press and hold the main button for 15 seconds until the screen flashes." },
  { id: "doc4", text: "The mobile app is available for both iOS (version 14 or newer) and Android (version 8.0 or newer)." }
];

async function upload() {
  console.log("Creating embeddings and uploading to Pinecone...");
  for (const doc of documents) {
    const embeddingResponse = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: doc.text,
    });
    const vector = embeddingResponse.data[0].embedding;
    await index.upsert([{
      id: doc.id,
      values: vector,
      metadata: { text: doc.text }
    }]);
    console.log(`Uploaded ${doc.id}`);
  }
  console.log("Upload complete!");
}

upload();