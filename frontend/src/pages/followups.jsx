import React, { useState, useEffect } from 'react';
import { getEmails } from '../api';

const FollowUps = () => {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadFollowUps();
    }, []);

    const loadFollowUps = async () => {
        setLoading(true);
        try {
            // Get all emails and filter for those with tasks or follow-ups
            const result = await getEmails({ limit: 100 });
            const emails = result.emails || [];
            
            const allTasks = [];
            emails.forEach(email => {
                // Add tasks from email
                if (email.tasks && email.tasks.length > 0) {
                    email.tasks.forEach(task => {
                        allTasks.push({
                            ...task,
                            emailId: email._id,
                            emailSubject: email.subject,
                            from: email.from,
                            type: 'task'
                        });
                    });
                }
                
                // Add follow-up items
                if (email.followUp && email.followUp.followUpNeeded) {
                    allTasks.push({
                        emailId: email._id,
                        emailSubject: email.subject,
                        from: email.from,
                        reason: email.followUp.reason,
                        priority: email.followUp.priority,
                        type: 'follow-up',
                        deadline: email.date
                    });
                }
            });
            
            // Sort by priority and deadline
            allTasks.sort((a, b) => {
                const priorityOrder = { high: 0, medium: 1, low: 2 };
                if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                    return priorityOrder[a.priority] - priorityOrder[b.priority];
                }
                return new Date(a.deadline || 0) - new Date(b.deadline || 0);
            });
            
            setTasks(allTasks);
        } catch (error) {
            console.error('Error loading follow-ups:', error);
        } finally {
            setLoading(false);
        }
    };

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high': return '#ff4444';
            case 'medium': return '#ffaa00';
            default: return '#4caf50';
        }
    };

    const getTypeIcon = (type) => {
        return type === 'task' ? '✓' : '↩';
    };

    const isOverdue = (deadline) => {
        if (!deadline) return false;
        return new Date(deadline) < new Date();
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px' }}>
            <h2>Follow-ups & Tasks</h2>
            
            <div style={{ marginBottom: '20px' }}>
                <button onClick={loadFollowUps}>Refresh</button>
            </div>

            {loading ? (
                <div>Loading...</div>
            ) : tasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                    <p>No pending follow-ups or tasks!</p>
                    <p style={{ color: '#666' }}>All caught up ✓</p>
                </div>
            ) : (
                <div>
                    {/* Summary Stats */}
                    <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
                        <div style={{ padding: '15px', background: '#ff4444', color: 'white', borderRadius: '8px', flex: 1 }}>
                            <h3>{tasks.filter(t => t.priority === 'high').length}</h3>
                            <p>High Priority</p>
                        </div>
                        <div style={{ padding: '15px', background: '#ffaa00', color: 'white', borderRadius: '8px', flex: 1 }}>
                            <h3>{tasks.filter(t => t.priority === 'medium').length}</h3>
                            <p>Medium Priority</p>
                        </div>
                        <div style={{ padding: '15px', background: '#4caf50', color: 'white', borderRadius: '8px', flex: 1 }}>
                            <h3>{tasks.filter(t => t.priority === 'low' || !t.priority).length}</h3>
                            <p>Low Priority</p>
                        </div>
                    </div>

                    {/* Task List */}
                    {tasks.map((task, index) => (
                        <div 
                            key={index}
                            style={{
                                padding: '15px',
                                border: '1px solid #ccc',
                                borderRadius: '8px',
                                marginBottom: '10px',
                                borderLeft: `4px solid ${getPriorityColor(task.priority)}`,
                                background: isOverdue(task.deadline) ? '#fff0f0' : 'white'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                <div>
                                    <span style={{ marginRight: '10px', fontSize: '18px' }}>
                                        {getTypeIcon(task.type)}
                                    </span>
                                    <span style={{ 
                                        padding: '2px 8px', 
                                        borderRadius: '3px', 
                                        fontSize: '11px',
                                        background: getPriorityColor(task.priority),
                                        color: 'white'
                                    }}>
                                        {task.priority?.toUpperCase() || 'MEDIUM'}
                                    </span>
                                    {task.type === 'task' && (
                                        <span style={{ marginLeft: '10px', color: '#666', fontSize: '12px' }}>
                                            TASK
                                        </span>
                                    )}
                                    {task.type === 'follow-up' && (
                                        <span style={{ marginLeft: '10px', color: '#666', fontSize: '12px' }}>
                                            FOLLOW-UP
                                        </span>
                                    )}
                                </div>
                                {task.deadline && (
                                    <div style={{ 
                                        color: isOverdue(task.deadline) ? 'red' : '#666',
                                        fontSize: '14px'
                                    }}>
                                        {isOverdue(task.deadline) && '⚠️ '}
                                        {new Date(task.deadline).toLocaleDateString()}
                                    </div>
                                )}
                            </div>
                            
                            <div style={{ marginTop: '10px' }}>
                                {task.type === 'task' ? (
                                    <p style={{ fontSize: '16px' }}>{task.description}</p>
                                ) : (
                                    <p style={{ fontSize: '16px' }}>{task.reason}</p>
                                )}
                            </div>
                            
                            <div style={{ marginTop: '10px', fontSize: '14px', color: '#666' }}>
                                <p><strong>From:</strong> {task.from}</p>
                                <p><strong>Subject:</strong> {task.emailSubject}</p>
                            </div>
                            
                            <div style={{ marginTop: '10px', display: 'flex', gap: '10px' }}>
                                <button style={{ padding: '5px 10px' }}>Mark Complete</button>
                                <button style={{ padding: '5px 10px' }}>View Email</button>
                                <button style={{ padding: '5px 10px' }}>Snooze</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default FollowUps;
