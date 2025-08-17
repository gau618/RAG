const API_BASE_URL = 'http://127.0.0.1:8000';

export const api = {
  askQuestion: async (question, sessionId) => {
    const response = await fetch(`${API_BASE_URL}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, session_id: sessionId }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to get answer');
    }
    
    return response.json();
  },

  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error('Failed to upload document');
    }
    
    return response.json();
  }
};
