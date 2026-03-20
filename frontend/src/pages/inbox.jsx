import React, { useState, useEffect } from 'react';
import { getEmails, processEmail, extractTasks, suggestMeetingTimes } from '../api';
import '../styles.css';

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
            case 'high': return 'var(--danger)';
            case 'medium': return 'var(--warning)';
            default: return 'var(--success)';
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
        <div className="main-layout">
            {/* Email List */}
            <div className="sidebar">
                <div className="panel">
                    <h2>Inbox</h2>
                    <div className="form-group mb-md flex gap-sm">
                        <select 
                            value={filter.category} 
                            onChange={(e) => setFilter({...filter, category: e.target.value})}
                            className="flex"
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
                        >
                            <option value="">All Sentiments</option>
                            <option value="positive">Positive</option>
                            <option value="neutral">Neutral</option>
                            <option value="negative">Negative</option>
                        </select>
                    </div>
                    <button className="btn btn-primary" onClick={loadEmails}>
                        Refresh
                    </button>
                </div>

                {loading ? (
                    <div className="panel text-center">Loading...</div>
                ) : (
                    emails.length === 0 ? (
                        <div className="panel text-center">No emails found</div>
                    ) : (
                        emails.map((email) => (
                            <div 
                                key={email._id}
                                className={`list-item ${selectedEmail?._id === email._id ? 'selected' : ''} ${
                                    email.urgency?.level === 'high' ? 'urgency-high' :
                                    email.urgency?.level === 'medium' ? 'urgency-medium' : 'urgency-low'
                                }`}
                                onClick={() => setSelectedEmail(email)}
                            >
                                <div className="flex justify-between align-center">
                                    <span className="flex">
                                        {getSenderTypeIcon(email.sender?.type)} 
                                        <strong className="ml-sm">{email.from?.split('<')[0].trim()}</strong>
                                    </span>
                                    {email.sentiment && (
                                        <span>{getSentimentIcon(email.sentiment.sentiment)}</span>
                                    )}
                                </div>
                                <div>{email.subject}</div>
                                <div className="text-muted">
                                    {email.classification?.category} • 
                                    {email.summary?.summary?.substring(0, 50)}...
                                </div>
                                {!email.processedAt && (
                                    <button 
                                        className="btn mt-sm"
                                        style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}
                                        onClick={(e) => { e.stopPropagation(); handleProcessEmail(email); }}
                                    >
                                        Process with AI
                                    </button>
                                )}
                            </div>
                        ))
                    )
                )}
            </div>

            {/* Email Detail */}
            <div className="content">
                {selectedEmail ? (
                    <>
                        <h2>{selectedEmail.subject}</h2>
                        
                        <div className="panel mb-md">
                            <div className="flex gap-sm mb-sm">
                                <p><strong>From:</strong> {selectedEmail.from}</p>
                            </div>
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
                            <div className="panel mb-md">
                                <h3>Summary</h3>
                                <p>{selectedEmail.summary.summary}</p>
                            </div>
                        )}

                        <div className="panel mb-md">
                            <h3>Email Body</h3>
                            <div className="card p-md" style={{ whiteSpace: 'pre-wrap' }}>
                                {selectedEmail.body}
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-sm mb-md">
                            <button className="btn btn-primary" onClick={() => handleExtractTasks(selectedEmail)}>
                                Extract Tasks
                            </button>
                            <button className="btn btn-primary" onClick={() => handleSuggestMeetings(selectedEmail)}>
                                Suggest Meeting Times
                            </button>
                            <button className="btn btn-primary" onClick={() => handleProcessEmail(selectedEmail)}>
                                Reprocess with AI
                            </button>
                        </div>

                        {/* Extracted Tasks */}
                        {tasks.length > 0 && (
                            <div className="panel mb-md">
                                <h3>Extracted Tasks</h3>
                                {tasks.map((task, index) => (
                                    <div key={index} className="card mb-sm">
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
                            <div className="panel">
                                <h3>Suggested Meeting Times</h3>
                                {meetingSuggestions.map((slot, index) => (
                                    <div key={index} className="card mb-sm">
                                        <p><strong>Start:</strong> {new Date(slot.start).toLocaleString()}</p>
                                        <p><strong>Duration:</strong> {slot.duration} minutes</p>
                                        <button className="btn btn-success">Schedule Meeting</button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex align-center justify-center panel" style={{ height: '400px' }}>
                        <p>Select an email to view details</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Inbox;

