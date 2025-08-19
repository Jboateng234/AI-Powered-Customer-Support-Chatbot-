// Filename: index.js
// This is the main file for your Node.js backend server.

// Import necessary packages
const express = require('express');
const cors = require('cors');
const { Pinecone } = require('@pinecone-database/pinecone');
const { OpenAI } = require('openai');
require('dotenv').config(); // To manage environment variables (API keys)

// --- 1. INITIALIZATION ---

// Initialize Express app
const app = express();
app.use(express.json()); // Middleware to parse JSON bodies
app.use(cors()); // Middleware to enable Cross-Origin Resource Sharing

// Check for required API keys from environment variables
if (!process.env.PINECONE_API_KEY || !process.env.OPENAI_API_KEY) {
    console.error("Error: Make sure you have PINECONE_API_KEY and OPENAI_API_KEY in your .env file");
    process.exit(1);
}

// Initialize Pinecone client
const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY,
});

// Initialize OpenAI client
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// Specify the name of your Pinecone index
const pineconeIndexName = 'customer-support-kb'; // Make sure this index exists in your Pinecone project

// --- 2. THE RAG PIPELINE LOGIC ---

/**
 * This is the core function that implements the Retrieval-Augmented Generation (RAG) pipeline.
 * @param {string} userQuery - The question asked by the user.
 * @returns {Promise<string>} - The AI-generated answer.
 */
async function getAiResponse(userQuery) {
    console.log("1. Starting RAG pipeline for query:", userQuery);

    // Step 1: Create an embedding of the user's query using OpenAI.
    // An embedding is a vector (a list of numbers) that represents the semantic meaning of the text.
    console.log("2. Creating embedding for the query...");
    const embeddingResponse = await openai.embeddings.create({
        model: "text-embedding-3-small", // A cost-effective and powerful embedding model
        input: userQuery,
    });
    const queryEmbedding = embeddingResponse.data[0].embedding;
    console.log("3. Embedding created successfully.");

    // Step 2: Query the Pinecone vector database with the embedding.
    // Pinecone will search for vectors in its index that are most similar to the query's vector.
    console.log("4. Querying Pinecone index...");
    const index = pinecone.index(pineconeIndexName);
    const queryResponse = await index.query({
        vector: queryEmbedding,
        topK: 3, // Retrieve the top 3 most relevant documents
        includeMetadata: true, // We need the original text from the metadata
    });
    console.log("5. Pinecone query successful. Found matches:", queryResponse.matches.length);

    // Step 3: Augment the prompt with the retrieved context.
    // We combine the original text from the documents Pinecone found into a single "context".
    const context = queryResponse.matches
        .map(match => match.metadata.text)
        .join("\n\n---\n\n");
    
    console.log("6. Assembling prompt with retrieved context.");

    // This is the prompt template. We instruct the AI to answer the user's question
    // ONLY based on the provided context. This is what reduces hallucinations.
    const prompt = `
        You are a customer support assistant. Answer the user's question based on the
        information provided in the "CONTEXT" section below. If the context does not
        contain the answer, state that you don't have enough information.

        CONTEXT:
        ${context}

        USER'S QUESTION:
        ${userQuery}

        ANSWER:
    `;

    // Step 4: Generate the final response using the OpenAI Chat Completions API.
    console.log("7. Sending final prompt to OpenAI for generation...");
    const chatCompletion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
    });

    const finalAnswer = chatCompletion.choices[0].message.content;
    console.log("8. Received final answer from OpenAI.");
    
    return finalAnswer;
}


// --- 3. API ENDPOINT ---

// Define a POST endpoint at '/api/chat'
app.post('/api/chat', async (req, res) => {
    try {
        const { message } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // Call our RAG pipeline function
        const aiResponse = await getAiResponse(message);
        
        // Send the response back to the frontend
        res.json({ reply: aiResponse });

    } catch (error) {
        console.error("Error in /api/chat endpoint:", error);
        res.status(500).json({ error: 'Failed to get AI response.' });
    }
});


// --- 4. START THE SERVER ---

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log("Ready to receive requests at http://localhost:3001/api/chat");
});
