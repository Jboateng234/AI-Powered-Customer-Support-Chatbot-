import React, { useState, useRef, useEffect } from 'react';

// Main App Component
export default function App() {
  // State to hold the list of chat messages
  const [messages, setMessages] = useState([
    { text: "Hello! I'm your AI customer support assistant. How can I help you today?", sender: 'ai' }
  ]);
  // State for the user's current input
  const [userInput, setUserInput] = useState('');
  // State to track if the AI is currently "thinking"
  const [isLoading, setIsLoading] = useState(false);

  // Ref to the chat container for auto-scrolling
  const chatContainerRef = useRef(null);

  // Effect to scroll to the bottom of the chat on new messages
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Function to handle sending a message
  const handleSendMessage = async () => {
    if (userInput.trim() === '' || isLoading) return;

    // Add user's message to the chat
    const newMessages = [...messages, { text: userInput, sender: 'user' }];
    setMessages(newMessages);
    const currentUserInput = userInput;
    setUserInput('');
    setIsLoading(true);

    try {
      // --- API Call to Your Backend ---
      // This fetch request sends the user's message to your Node.js server.
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: currentUserInput }),
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const data = await response.json();

      // Add the AI's reply to the chat
      setMessages(prevMessages => [...prevMessages, { text: data.reply, sender: 'ai' }]);

    } catch (error) {
      console.error("Failed to fetch AI response:", error);
      // Show an error message in the chat
      setMessages(prevMessages => [...prevMessages, { text: "Sorry, I'm having trouble connecting. Please try again later.", sender: 'ai' }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle key press for sending with "Enter"
  const handleKeyPress = (event) => {
    if (event.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <div className="bg-gray-900 text-white flex flex-col items-center justify-center min-h-screen font-sans p-4">
      <div className="w-full max-w-2xl h-[80vh] bg-gray-800 rounded-xl shadow-2xl flex flex-col">
        {/* Header */}
        <header className="bg-gray-900/50 p-4 border-b border-gray-700 text-center rounded-t-xl">
          <h1 className="text-2xl font-bold text-cyan-400">AI Support Chat</h1>
          <p className="text-sm text-gray-400">Powered by RAG & Serverless</p>
        </header>

        {/* Chat Messages Container */}
        <div ref={chatContainerRef} className="flex-1 p-6 overflow-y-auto">
          {messages.map((msg, index) => (
            <div key={index} className={`flex mb-4 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`rounded-2xl px-4 py-2 max-w-md ${msg.sender === 'user' ? 'bg-cyan-600' : 'bg-gray-700'}`}>
                <p className="text-white">{msg.text}</p>
              </div>
            </div>
          ))}
          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex justify-start mb-4">
              <div className="bg-gray-700 rounded-2xl px-4 py-2">
                <div className="flex items-center space-x-2">
                  <span className="h-2 w-2 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                  <span className="h-2 w-2 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                  <span className="h-2 w-2 bg-cyan-400 rounded-full animate-bounce"></span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-gray-900/50 border-t border-gray-700 rounded-b-xl">
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask a question about our products..."
              className="flex-1 bg-gray-700 border border-gray-600 text-white rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              disabled={isLoading}
            />
            <button
              onClick={handleSendMessage}
              disabled={isLoading}
              className="bg-cyan-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-cyan-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
