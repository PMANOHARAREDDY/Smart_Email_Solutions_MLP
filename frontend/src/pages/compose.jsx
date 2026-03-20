import React, { useState } from 'react';
import { generateResponse, getToneSuggestion, sendEmailTest } from '../api.js';

const Compose = () => {
  const [email, setEmail] = useState({
    subject: '',
    body: '',
    from: ''
  });
  const [draftText, setDraftText] = useState('');
  const [ragResult, setRagResult] = useState(null);
  const [toneSuggestions, setToneSuggestions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleGenerateResponse = async () => {
    if (!email.subject || !email.body) {
      alert('Please provide email subject and body');
      return;
    }
    setLoading(true);
    try {
      const result = await generateResponse(email, { signature: 'Best regards' });
      setRagResult(result);
      setDraftText(result.draft);
    } catch (error) {
      console.error('Error generating response:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToneCheck = async () => {
    if (!draftText) {
      alert('Please write a draft first');
      return;
    }
    try {
      const result = await getToneSuggestion(email, draftText);
      setToneSuggestions(result);
    } catch (error) {
      console.error('Error getting tone suggestions:', error);
    }
  };

  const handleSend = async () => {
    if (!draftText) {
      alert('Please generate or write a response first');
      return;
    }
    setLoading(true);
    try {
      await sendEmailTest('recipient@example.com', `Re: ${email.subject}`, draftText);
      setSent(true);
      alert('Email sent successfully!');
    } catch (error) {
      console.error('Error sending email:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="compose-container">
      <h2 className="page-title">Compose Reply</h2>
      
      <div className="grid-panels">
        {/* Original Email */}
        <div className="email-panel">
          <h3 className="panel-title">Original Email</h3>
          <div className="form-group">
            <label className="form-label">From:</label>
            <input 
              type="text" 
              value={email.from}
              onChange={(e) => setEmail({...email, from: e.target.value})}
              placeholder="sender@example.com"
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Subject:</label>
            <input 
              type="text" 
              value={email.subject}
              onChange={(e) => setEmail({...email, subject: e.target.value})}
              className="form-input"
              placeholder="Email subject"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Body:</label>
            <textarea 
              value={email.body}
              onChange={(e) => setEmail({...email, body: e.target.value})}
              className="form-textarea"
              placeholder="Original email content..."
              rows={10}
            />
          </div>
          <button 
            className="btn btn-primary"
            onClick={handleGenerateResponse}
            disabled={loading}
          >
            {loading ? 'Generating...' : 'Generate AI Response'}
          </button>
        </div>

        {/* Draft Response */}
        <div className="email-panel">
          <h3 className="panel-title">Your Response</h3>
          <textarea 
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            className="response-textarea"
            placeholder="Write your response here or use AI-generated draft..."
            rows={15}
          />
          <div className="button-group">
            <button 
              className="btn btn-secondary"
              onClick={handleToneCheck}
              disabled={loading}
            >
              Check Tone
            </button>
            <button 
              className="btn btn-success"
              onClick={handleSend}
              disabled={!draftText || loading}
            >
              Send Email
            </button>
          </div>

          {/* RAG Results */}
          {ragResult && (
            <div className="result-box info-box">
              <h4>AI Context Used</h4>
              <p><strong>Sources:</strong> {ragResult.sources?.length || 0} references</p>
              {ragResult.sources?.map((source, index) => (
                <div key={index} className="source-item">
                  • {source.type}: {source.subject}
                </div>
              ))}
              <h4>Suggested Actions:</h4>
              <ul>
                {ragResult.suggestedActions?.map((action, index) => (
                  <li key={index}>{action}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Tone Suggestions */}
          {toneSuggestions && (
            <div className={`result-box ${toneSuggestions.hasSuggestions ? 'warning-box' : 'success-box'}`}>
              <h4>Tone Analysis</h4>
              <p><strong>Overall Tone:</strong> {toneSuggestions.overallTone}</p>
              {toneSuggestions.hasSuggestions ? (
                <div className="suggestions-list">
                  <p><strong>Suggestions:</strong></p>
                  {toneSuggestions.suggestions.map((suggestion, index) => (
                    <div key={index} className="suggestion-item">
                      <strong>{suggestion.type}</strong>
                      <p><strong>Original:</strong> <span className="original-text">{suggestion.original}</span></p>
                      <p><strong>Suggested:</strong> <span className="suggested-text">{suggestion.suggested}</span></p>
                      <p className="reason"><em>{suggestion.reason}</em></p>
                    </div>
                  ))}
                </div>
              ) : (
                <p>Your tone looks good!</p>
              )}
            </div>
          )}
        </div>
      </div>

      {sent && (
        <div className="result-box success-box">
          Email sent successfully!
        </div>
      )}
    </div>
  );
};

export default Compose;

