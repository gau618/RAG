import { useState, useCallback } from 'react';
import { api } from '../services/api';

export const useChat = () => {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionId] = useState(() => `session_${Date.now()}`);

  const addMessage = useCallback((message) => {
    setMessages(prev => [...prev, { ...message, id: Date.now() }]);
  }, []);

  const askQuestion = useCallback(async (question) => {
    if (!question.trim()) return;

    // Add user message
    addMessage({
      type: 'user',
      content: question,
      timestamp: new Date()
    });

    setIsLoading(true);
    setError('');

    try {
      const data = await api.askQuestion(question, sessionId);
      
      // Add AI response
      addMessage({
        type: 'assistant',
        content: data.answer,
        timestamp: new Date()
      });
    } catch (err) {
      setError(err.message);
      addMessage({
        type: 'error',
        content: `Error: ${err.message}`,
        timestamp: new Date()
      });
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, addMessage]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setError('');
  }, []);

  return {
    messages,
    isLoading,
    error,
    askQuestion,
    clearChat,
    addMessage
  };
};
