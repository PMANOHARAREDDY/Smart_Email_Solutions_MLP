/**
 * Follow-up Service for Smart Email Solutions
 * Handles task extraction, date/deadline detection, and follow-up management
 */

const natural = require('natural');

// Initialize NLP tools
const tokenizer = new natural.WordTokenizer();

// Common action words for task detection
const ACTION_WORDS = [
    'send', 'complete', 'finish', 'submit', 'review', 'approve', 'reject',
    'schedule', 'call', 'meet', 'discuss', 'update', 'prepare', 'create',
    'write', 'read', 'check', 'verify', 'confirm', 'reply', 'respond',
    'follow', 'buy', 'order', 'pay', 'invoice', 'process', 'handle',
    'fix', 'resolve', 'answer', 'deliver', 'provide', 'share', 'forward'
];

// Time-related keywords
const TIME_KEYWORDS = {
    today: 0,
    tomorrow: 1,
    'next week': 7,
    'this week': 3,
    'end of week': 5,
    'eow': 5,
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
    sunday: 7,
    'next monday': 8,
    'next tuesday': 9,
    'next wednesday': 10,
    'next thursday': 11,
    'next friday': 12
};

// Priority keywords
const PRIORITY_KEYWORDS = {
    high: ['urgent', 'asap', 'critical', 'important', 'priority', 'immediately', 'emergency'],
    medium: ['soon', 'whenever', 'when possible'],
    low: ['when you can', 'when you have time', 'no rush', 'whenever convenient']
};

/**
 * Extract tasks from email content
 */
function extractTasks(email) {
    try {
        const { subject, body, from, date } = email;
        const text = `${subject} ${body}`;
        const tasks = [];
        
        // Split into sentences
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
        
        for (const sentence of sentences) {
            const lowerSentence = sentence.toLowerCase();
            
            // Check for action verbs
            const hasAction = ACTION_WORDS.some(action => lowerSentence.includes(action));
            
            // Check for task indicators
            const taskIndicators = [
                'please', 'could you', 'would you', 'need to', 'must', 'should',
                'required', 'action needed', 'task', 'follow up', 'reminder',
                'don\'t forget', 'remember to', 'kindly'
            ];
            
            const hasIndicator = taskIndicators.some(indicator => lowerSentence.includes(indicator));
            
            if (hasAction || hasIndicator) {
                const task = {
                    description: sentence.trim(),
                    rawText: sentence.trim(),
                    confidence: hasIndicator ? 0.8 : 0.5,
                    source: 'email'
                };
                
                // Extract deadline
                const deadline = extractDeadline(sentence, date);
                if (deadline) {
                    task.deadline = deadline.date;
                    task.deadlineText = deadline.text;
                    task.isOverdue = new Date(deadline.date) < new Date();
                }
                
                // Extract priority
                const priority = extractPriority(sentence);
                if (priority) {
                    task.priority = priority;
                }
                
                tasks.push(task);
            }
        }
        
        // Remove duplicates
        const uniqueTasks = [];
        const seenDescriptions = new Set();
        
        for (const task of tasks) {
            const normalizedDesc = task.description.toLowerCase().substring(0, 50);
            if (!seenDescriptions.has(normalizedDesc)) {
                seenDescriptions.add(normalizedDesc);
                uniqueTasks.push(task);
            }
        }
        
        return {
            tasks: uniqueTasks,
            count: uniqueTasks.length,
            emailId: email.messageId,
            extractedAt: new Date().toISOString()
        };
    } catch (error) {
        console.error('Error extracting tasks:', error);
        return {
            tasks: [],
            error: error.message
        };
    }
}

/**
 * Extract deadline from text
 */
function extractDeadline(text, emailDate) {
    try {
        const lowerText = text.toLowerCase();
        const baseDate = emailDate ? new Date(emailDate) : new Date();
        
        // Check for specific date patterns
        const datePatterns = [
            /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/,
            /(\d{1,2})-(\d{1,2})-(\d{2,4})/,
            /(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+(\d{2,4})?/i
        ];
        
        for (const pattern of datePatterns) {
            const match = text.match(pattern);
            if (match) {
                const dateStr = match[0];
                const parsedDate = new Date(dateStr);
                if (!isNaN(parsedDate.getTime())) {
                    return {
                        date: parsedDate.toISOString(),
                        text: dateStr
                    };
                }
            }
        }
        
        // Check for relative time keywords
        for (const [keyword, days] of Object.entries(TIME_KEYWORDS)) {
            if (lowerText.includes(keyword)) {
                const deadline = new Date(baseDate);
                deadline.setDate(deadline.getDate() + days);
                return {
                    date: deadline.toISOString(),
                    text: keyword
                };
            }
        }
        
        // Check for "by [time]" patterns
        const byPattern = /by\s+(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next\s+\w+)/i;
        const byMatch = text.match(byPattern);
        if (byMatch) {
            const keyword = byMatch[1].toLowerCase();
            if (TIME_KEYWORDS[keyword] !== undefined) {
                const deadline = new Date(baseDate);
                deadline.setDate(deadline.getDate() + TIME_KEYWORDS[keyword]);
                return {
                    date: deadline.toISOString(),
                    text: byMatch[0]
                };
            }
        }
        
        // Check for "within [number] days" pattern
        const withinPattern = /within\s+(\d+)\s+(day|week|month)s?/i;
        const withinMatch = text.match(withinPattern);
        if (withinMatch) {
            const num = parseInt(withinMatch[1]);
            const unit = withinMatch[2].toLowerCase();
            const deadline = new Date(baseDate);
            
            if (unit === 'day') {
                deadline.setDate(deadline.getDate() + num);
            } else if (unit === 'week') {
                deadline.setDate(deadline.getDate() + (num * 7));
            } else if (unit === 'month') {
                deadline.setMonth(deadline.getMonth() + num);
            }
            
            return {
                date: deadline.toISOString(),
                text: withinMatch[0]
            };
        }
        
        return null;
    } catch (error) {
        console.error('Error extracting deadline:', error);
        return null;
    }
}

/**
 * Extract priority from text
 */
function extractPriority(text) {
    const lowerText = text.toLowerCase();
    
    for (const [priority, keywords] of Object.entries(PRIORITY_KEYWORDS)) {
        if (keywords.some(k => lowerText.includes(k))) {
            return priority;
        }
    }
    
    return 'medium';
}

/**
 * Check for follow-up needed
 */
function checkFollowUpNeeded(email, tasks) {
    try {
        const lowerSubject = email.subject.toLowerCase();
        const lowerBody = email.body.toLowerCase();
        
        const followUpKeywords = [
            'follow up', 'follow-up', 'fyi', 'reminder', 'update',
            'checking in', 'checking on', 'any update', 'status'
        ];
        
        const hasFollowUpKeyword = followUpKeywords.some(k => 
            lowerSubject.includes(k) || lowerBody.includes(k)
        );
        
        const hasPendingTasks = tasks && tasks.length > 0;
        const isReply = lowerSubject.startsWith('re:') || lowerSubject.startsWith('re[');
        
        return {
            followUpNeeded: hasFollowUpKeyword || (hasPendingTasks && isReply),
            reason: hasFollowUpKeyword ? 'Explicit follow-up requested' : 
                    hasPendingTasks ? 'Pending tasks detected' : 'None',
            priority: hasPendingTasks && hasFollowUpKeyword ? 'high' : 
                     hasPendingTasks ? 'medium' : 'low'
        };
    } catch (error) {
        console.error('Error checking follow-up:', error);
        return {
            followUpNeeded: false,
            error: error.message
        };
    }
}

/**
 * Generate follow-up reminder
 */
function generateReminder(task, email) {
    try {
        const deadline = task.deadline ? new Date(task.deadline) : null;
        const now = new Date();
        
        let reminderText = '';
        let urgency = 'medium';
        
        if (deadline) {
            const daysUntilDeadline = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
            
            if (daysUntilDeadline < 0) {
                reminderText = `OVERDUE: ${task.description}`;
                urgency = 'high';
            } else if (daysUntilDeadline === 0) {
                reminderText = `Due today: ${task.description}`;
                urgency = 'high';
            } else if (daysUntilDeadline === 1) {
                reminderText = `Due tomorrow: ${task.description}`;
                urgency = 'high';
            } else if (daysUntilDeadline <= 3) {
                reminderText = `Due in ${daysUntilDeadline} days: ${task.description}`;
                urgency = 'medium';
            } else {
                reminderText = `Due ${task.deadlineText}: ${task.description}`;
                urgency = 'low';
            }
        } else {
            reminderText = `Task: ${task.description}`;
        }
        
        return {
            taskId: task._id || task.description.substring(0, 20),
            emailId: email.messageId,
            emailSubject: email.subject,
            from: email.from,
            reminderText: reminderText,
            deadline: task.deadline,
            priority: task.priority || 'medium',
            urgency: urgency,
            createdAt: now.toISOString()
        };
    } catch (error) {
        console.error('Error generating reminder:', error);
        return null;
    }
}

module.exports = {
    extractTasks,
    extractDeadline,
    extractPriority,
    checkFollowUpNeeded,
    generateReminder,
    ACTION_WORDS,
    TIME_KEYWORDS
};
