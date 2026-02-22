import React, { useState, useEffect } from 'react';
import { getEmails, processEmail, extractTasks, suggestMeetingTimes } from '../api';

const Inbox = () => {
    const [emails, setEmails] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedEmail, setSelectedEmail] = useState(null);
    const [processingResult, setProcessingResult] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [meetingSuggestions, setMeetingSuggestions] = useState([]);
    const [filter, setFilter] = useState({ category: '', sentiment: '' });

    useEffect(() => {
        loadEmails();
    }, [filter]);

    const loadEmails = async () => {
        setLoading(true);
        try {
            const result = await getEmails(filter);
            setEmails(result.emails || []);
        } catch (error) {
            console.error('Error loading emails:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleProcessEmail = async (email) => {
        try {
            const result = await processEmail(email);
            setProcessingResult(result);
            // Refresh emails
            loadEmails();
            return result;
        } catch (error) {
            console.error('Error processing email:', error);
        }
    };

    const handleExtractTasks = async (email) => {
        try {
            const result = await extractTasks(email);
            setTasks(result.tasks || []);
            return result;
        } catch (error) {
            console.error('Error extracting tasks:', error);
        }
    };

    const handleSuggestMeetings = async (email) => {
        try {
            const result = await suggestMeetingTimes(email);
            setMeetingSuggestions(result.suggestions || []);
            return result;
        } catch (error) {
            console.error('Error suggesting meetings:', error);
        }
    };

    const getUrgencyColor = (level) => {
        switch (level) {
            case 'high': return '#ff4444';
            case 'medium': return '#ffaa00';
            default: return '#4caf50';
        }
    };

    const getSentimentIcon = (sentiment) => {
        switch (sentiment) {
            case 'positive': return '😊';
            case 'negative': return '😟';
            default: return '😐';
        }
    };

    const getSenderTypeIcon = (type) => {
        switch (type) {
            case 'vip': return '⭐';
            case 'internal': return '🏢';
            case 'external': return '🌐';
            default: return '❓';
        }
    };

    return (
        <div style={{ display: 'flex', height: '100vh' }}>
            {/* Email List */}
            <div style={{ width: '40%', borderRight: '1px solid #ccc', overflow: 'auto' }}>
                <div style={{ padding: '20px', borderBottom: '1px solid #ccc' }}>
                    <h2>Inbox</h2>
                    <div style={{ marginBottom: '10px' }}>
                        <select 
                            value={filter.category} 
                            onChange={(e) => setFilter({...filter, category: e.target.value})}
                            style={{ marginRight: '10px', padding: '5px' }}
                        >
                            <option value="">All Categories</option>
                            <option value="Meeting Request">Meeting Request</option>
                            <option value="Urgent">Urgent</option>
                            <option value="Company Info Request">Company Info</option>
                            <option value="Support Request">Support</option>
                            <option value="Invoice/Payment">Invoice</option>
                        </select>
                        <select 
                            value={filter.sentiment} 
                            onChange={(e) => setFilter({...filter, sentiment: e.target.value})}
                            style={{ padding: '5px' }}
                        >
                            <option value="">All Sentiments</option>
                            <option value="positive">Positive</option>
                            <option value="neutral">Neutral</option>
                            <option value="negative">Negative</option>
                        </select>
                    </div>
                    <button onClick={loadEmails}>Refresh</button>
                </div>

                {loading ? (
                    <div style={{ padding: '20px' }}>Loading...</div>
                ) : (
                    <div>
                        {emails.length === 0 ? (
                            <div style={{ padding: '20px' }}>No emails found</div>
                        ) : (
                            emails.map((email) => (
                                <div 
                                    key={email._id}
                                    onClick={() => setSelectedEmail(email)}
                                    style={{
                                        padding: '15px',
                                        borderBottom: '1px solid #eee',
                                        cursor: 'pointer',
                                        background: selectedEmail?._id === email._id ? '#f0f0f0' : 'white',
                                        borderLeft: email.urgency?.level ? `4px solid ${getUrgencyColor(email.urgency.level)}` : 'none'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontWeight: 'bold' }}>
                                            {getSenderTypeIcon(email.sender?.type)} {email.from?.split('<')[0].trim()}
                                        </span>
                                        {email.sentiment && (
                                            <span>{getSentimentIcon(email.sentiment.sentiment)}</span>
                                        )}
                                    </div>
                                    <div style={{ color: '#333', marginTop: '5px' }}>{email.subject}</div>
                                    <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                                        {email.classification?.category} • 
                                        {email.summary?.summary?.substring(0, 50)}...
                                    </div>
                                    {!email.processedAt && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); handleProcessEmail(email); }}
                                            style={{ marginTop: '5px', padding: '3px 8px', fontSize: '11px' }}
                                        >
                                            Process with AI
                                        </button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Email Detail */}
            <div style={{ width: '60%', padding: '20px', overflow: 'auto' }}>
                {selectedEmail ? (
                    <div>
                        <h2>{selectedEmail.subject}</h2>
                        <div style={{ marginBottom: '20px', padding: '10px', background: '#f5f5f5', borderRadius: '5px' }}>
                            <p><strong>From:</strong> {selectedEmail.from}</p>
                            <p><strong>Date:</strong> {new Date(selectedEmail.date).toLocaleString()}</p>
                            {selectedEmail.classification && (
                                <p><strong>Category:</strong> {selectedEmail.classification.category} 
                                   (Confidence: {Math.round(selectedEmail.classification.confidence * 100)}%)</p>
                            )}
                            {selectedEmail.sender && (
                                <p><strong>Sender Type:</strong> {selectedEmail.sender.type}</p>
                            )}
                            {selectedEmail.urgency && (
                                <p><strong>Urgency:</strong> 
                                    <span style={{ color: getUrgencyColor(selectedEmail.urgency.level), fontWeight: 'bold' }}>
                                        {selectedEmail.urgency.level.toUpperCase()}
                                    </span>
                                </p>
                            )}
                            {selectedEmail.sentiment && (
                                <p><strong>Sentiment:</strong> {getSentimentIcon(selectedEmail.sentiment.sentiment)} {selectedEmail.sentiment.sentiment}
                                   {selectedEmail.sentiment.isRisky && ' ⚠️ RISKY'}</p>
                            )}
                        </div>

                        {selectedEmail.summary && (
                            <div style={{ marginBottom: '20px' }}>
                                <h3>Summary</h3>
                                <p>{selectedEmail.summary.summary}</p>
                            </div>
                        )}

                        <div style={{ marginBottom: '20px' }}>
                            <h3>Email Body</h3>
                            <div style={{ whiteSpace: 'pre-wrap', border: '1px solid #ccc', padding: '10px', borderRadius: '5px' }}>
                                {selectedEmail.body}
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                            <button onClick={() => handleExtractTasks(selectedEmail)}>
                                Extract Tasks
                            </button>
                            <button onClick={() => handleSuggestMeetings(selectedEmail)}>
                                Suggest Meeting Times
                            </button>
                            <button onClick={() => handleProcessEmail(selectedEmail)}>
                                Reprocess with AI
                            </button>
                        </div>

                        {/* Extracted Tasks */}
                        {tasks.length > 0 && (
                            <div style={{ marginBottom: '20px' }}>
                                <h3>Extracted Tasks</h3>
                                {tasks.map((task, index) => (
                                    <div key={index} style={{ padding: '10px', border: '1px solid #ccc', marginBottom: '5px', borderRadius: '5px' }}>
                                        <p><strong>Task:</strong> {task.description}</p>
                                        {task.deadline && (
                                            <p><strong>Deadline:</strong> {new Date(task.deadline).toLocaleString()}</p>
                                        )}
                                        {task.priority && (
                                            <p><strong>Priority:</strong> {task.priority}</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Meeting Suggestions */}
                        {meetingSuggestions.length > 0 && (
                            <div style={{ marginBottom: '20px' }}>
                                <h3>Suggested Meeting Times</h3>
                                {meetingSuggestions.map((slot, index) => (
                                    <div key={index} style={{ padding: '10px', border: '1px solid #ccc', marginBottom: '5px', borderRadius: '5px' }}>
                                        <p><strong>Start:</strong> {new Date(slot.start).toLocaleString()}</p>
                                        <p><strong>Duration:</strong> {slot.duration} minutes</p>
                                        <button>Schedule Meeting</button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                        <p>Select an email to view details</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Inbox;
