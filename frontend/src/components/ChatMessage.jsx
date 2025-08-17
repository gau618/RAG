import React from 'react';
import { LoadingSpinner } from './LoadingSpinner';

export const ChatMessage = ({ message, isLoading }) => {
  const { type, content, timestamp } = message;

  return (
    <div className={`message message-${type}`}>
      <div className="message-avatar">
        {type === 'user' ? (
          <div className="avatar-user">You</div>
        ) : (
          <div className="avatar-ai">AI</div>
        )}
      </div>
      <div className="message-content">
        {isLoading && type === 'assistant' ? (
          <div className="typing-indicator">
            <LoadingSpinner size="small" />
            <span>Thinking...</span>
          </div>
        ) : (
          <div className="message-text">{content}</div>
        )}
        <div className="message-time">
          {timestamp?.toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
};
