import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { FileUpload } from './components/FileUpload';
import { Sidebar } from './components/Sidebar';
import { useChat } from './hooks/useChat';
import './styles/Chat.css';

const App = () => {
  const { messages, isLoading, askQuestion, clearChat, addMessage } = useChat();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showUpload, setShowUpload] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleUploadSuccess = (message, isError = false) => {
    addMessage({
      type: isError ? 'error' : 'system',
      content: message,
      timestamp: new Date()
    });
    if (!isError) {
      setShowUpload(false);
    }
  };

  const handleNewChat = () => {
    clearChat();
    setShowUpload(true);
  };

  return (
    <div className="app">
      <Sidebar
        onNewChat={handleNewChat}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        isOpen={sidebarOpen}
      />
      
      <div className="main-content">
        <div className="chat-header">
          <h1>AI Document Assistant</h1>
        </div>

        <div className="chat-container">
          {showUpload && (
            <div className="upload-section">
              <FileUpload onUploadSuccess={handleUploadSuccess} />
            </div>
          )}

          <div className="messages-container">
            {messages.length === 0 ? (
              <div className="welcome-message">
                <h2>Welcome to AI Document Assistant</h2>
                <p>Upload a PDF document and start asking questions!</p>
              </div>
            ) : (
              messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))
            )}
            
            {isLoading && (
              <ChatMessage
                message={{ type: 'assistant', content: '', timestamp: new Date() }}
                isLoading={true}
              />
            )}
            
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-container">
            <ChatInput onSendMessage={askQuestion} isLoading={isLoading} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
