import React, { useState } from 'react';
import { generateResponse, getToneSuggestion, sendEmailTest } from '../api';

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
            // In production, this would send via backend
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
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
            <h2>Compose Reply</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {/* Original Email */}
                <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
                    <h3>Original Email</h3>
                    <div style={{ marginBottom: '10px' }}>
                        <label style={{ display: 'block', marginBottom: '5px' }}>From:</label>
                        <input 
                            type="text" 
                            value={email.from}
                            onChange={(e) => setEmail({...email, from: e.target.value})}
                            placeholder="sender@example.com"
                            style={{ width: '100%', padding: '8px' }}
                        />
                    </div>
                    <div style={{ marginBottom: '10px' }}>
                        <label style={{ display: 'block', marginBottom: '5px' }}>Subject:</label>
                        <input 
                            type="text" 
                            value={email.subject}
                            onChange={(e) => setEmail({...email, subject: e.target.value})}
                            placeholder="Email subject"
                            style={{ width: '100%', padding: '8px' }}
                        />
                    </div>
                    <div style={{ marginBottom: '10px' }}>
                        <label style={{ display: 'block', marginBottom: '5px' }}>Body:</label>
                        <textarea 
                            value={email.body}
                            onChange={(e) => setEmail({...email, body: e.target.value})}
                            placeholder="Original email content..."
                            rows={10}
                            style={{ width: '100%', padding: '8px' }}
                        />
                    </div>
                    <button 
                        onClick={handleGenerateResponse}
                        disabled={loading}
                        style={{ padding: '10px 20px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px' }}
                    >
                        {loading ? 'Generating...' : 'Generate AI Response'}
                    </button>
                </div>

                {/* Draft Response */}
                <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
                    <h3>Your Response</h3>
                    <textarea 
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        placeholder="Write your response here or use AI-generated draft..."
                        rows={15}
                        style={{ width: '100%', padding: '8px', marginBottom: '10px' }}
                    />
                    
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                        <button 
                            onClick={handleToneCheck}
                            disabled={!draftText}
                            style={{ padding: '10px 20px' }}
                        >
                            Check Tone
                        </button>
                        <button 
                            onClick={handleSend}
                            disabled={!draftText || loading}
                            style={{ padding: '10px 20px', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px' }}
                        >
                            Send Email
                        </button>
                    </div>

                    {/* RAG Results */}
                    {ragResult && (
                        <div style={{ marginTop: '20px', padding: '10px', background: '#f0f8ff', borderRadius: '5px' }}>
                            <h4>AI Context Used</h4>
                            <p><strong>Sources:</strong> {ragResult.sources?.length || 0} references</p>
                            {ragResult.sources?.map((source, index) => (
                                <div key={index} style={{ fontSize: '12px', marginBottom: '5px' }}>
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
                        <div style={{ marginTop: '20px', padding: '10px', background: toneSuggestions.hasSuggestions ? '#fff3cd' : '#d4edda', borderRadius: '5px' }}>
                            <h4>Tone Analysis</h4>
                            <p><strong>Overall Tone:</strong> {toneSuggestions.overallTone}</p>
                            {toneSuggestions.hasSuggestions ? (
                                <div>
                                    <p><strong>Suggestions:</strong></p>
                                    {toneSuggestions.suggestions.map((suggestion, index) => (
                                        <div key={index} style={{ marginBottom: '10px', padding: '5px', background: 'white', borderRadius: '3px' }}>
                                            <p><strong>Type:</strong> {suggestion.type}</p>
                                            <p><strong>Original:</strong> <span style={{ color: 'red' }}>{suggestion.original}</span></p>
                                            <p><strong>Suggested:</strong> <span style={{ color: 'green' }}>{suggestion.suggested}</span></p>
                                            <p><em>{suggestion.reason}</em></p>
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
                <div style={{ marginTop: '20px', padding: '10px', background: '#d4edda', borderRadius: '5px' }}>
                    Email sent successfully!
                </div>
            )}
        </div>
    );
};

export default Compose;
