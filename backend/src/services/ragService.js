/**
 * RAG (Retrieval-Augmented Generation) Service for Smart Email Solutions
 * Handles knowledge base retrieval and response generation
 */

const { searchRelevantEmails, upsertEmailEmbedding } = require('../vectorStore');
const Email = require('../models/Email');

// Knowledge base categories
const KB_CATEGORIES = {
    POLICY: 'policy',
    FAQ: 'faq',
    PAST_RESPONSES: 'past_responses',
    PROCEDURES: 'procedures',
    CONTACTS: 'contacts'
};

/**
 * Search knowledge base for relevant information
 */
async function searchKnowledgeBase(query, category = null, limit = 5) {
    try {
        // Search Pinecone for relevant emails
        const emailResults = await searchRelevantEmails(query);
        
        // Also search local database
        const searchQuery = {
            $or: [
                { subject: { $regex: query, $options: 'i' } },
                { body: { $regex: query, $options: 'i' } }
            ]
        };
        
        if (category) {
            searchQuery.category = category;
        }
        
        const localResults = await Email.find(searchQuery)
            .sort({ date: -1 })
            .limit(limit)
            .lean();
        
        return {
            pineconeResults: emailResults,
            localResults: localResults,
            totalResults: emailResults.length + localResults.length
        };
    } catch (error) {
        console.error('Error searching knowledge base:', error);
        return {
            pineconeResults: [],
            localResults: [],
            error: error.message
        };
    }
}

/**
 * Generate response using RAG approach
 */
async function generateResponse(email, userContext = {}) {
    try {
        const { subject, body, from } = email;
        
        // Extract key information from the incoming email
        const query = `${subject} ${body}`;
        
        // Search for relevant context
        const searchResults = await searchKnowledgeBase(query, null, 5);
        
        // Build context from search results
        let context = '';
        const sources = [];
        
        // Add email results to context
        for (const result of searchResults.localResults.slice(0, 3)) {
            context += `Previous Email:\nSubject: ${result.subject}\nContent: ${result.body.substring(0, 500)}\n\n`;
            sources.push({
                type: 'email',
                subject: result.subject,
                date: result.date
            });
        }
        
        // Add policy/procedure results
        const policyResults = searchResults.localResults.filter(r => r.category === 'policy');
        for (const policy of policyResults.slice(0, 2)) {
            context += `Policy: ${policy.subject}\n${policy.body.substring(0, 300)}\n\n`;
            sources.push({
                type: 'policy',
                subject: policy.subject
            });
        }
        
        // Generate response based on context
        const response = generateDraftResponse(email, context, userContext);
        
        return {
            draft: response.draft,
            tone: response.tone,
            suggestedActions: response.suggestedActions,
            sources: sources,
            context: context.substring(0, 1000), // Limit context length
            generatedAt: new Date().toISOString()
        };
    } catch (error) {
        console.error('Error generating response:', error);
        return {
            draft: '',
            error: error.message
        };
    }
}

/**
 * Generate a draft response based on context
 */
function generateDraftResponse(email, context, userContext) {
    const { subject, body, from } = email;
    
    // Extract sender name
    const senderMatch = from.match(/^([^<]+)/);
    const senderName = senderMatch ? senderMatch[0].trim() : 'there';
    
    // Determine response type based on email content
    const lowerSubject = subject.toLowerCase();
    const lowerBody = body.toLowerCase();
    
    let draft = '';
    let tone = 'professional';
    const suggestedActions = [];
    
    // Check for different email types
    if (lowerSubject.includes('meeting') || lowerSubject.includes('schedule')) {
        draft = `Hi ${senderName},\n\nThank you for reaching out about the meeting. I'm happy to discuss this further.\n\n`;
        draft += `Please let me know your available times, and I'll send a calendar invite.\n\n`;
        draft += `Best regards`;
        suggestedActions.push('Schedule meeting', 'Check calendar availability');
    } 
    else if (lowerSubject.includes('question') || lowerBody.includes('help')) {
        draft = `Hi ${senderName},\n\nThank you for your question. `;
        
        if (context) {
            draft += `Based on our previous communications and policies, `;
            // Extract relevant part from context
            const relevantPart = context.substring(0, 300);
            draft += `I'd like to provide you with the following information:\n\n${relevantPart}\n\n`;
        } else {
            draft += `I'd be happy to help you with this.\n\n`;
        }
        
        draft += `Please let me know if you need any further clarification.\n\nBest regards`;
        suggestedActions.push('Provide detailed information', 'Escalate if needed');
    }
    else if (lowerSubject.includes('urgent') || lowerSubject.includes('asap')) {
        draft = `Hi ${senderName},\n\nI understand this is urgent and I'm addressing it immediately.\n\n`;
        draft += `I'll get back to you shortly with an update.\n\nBest regards`;
        tone = 'urgent';
        suggestedActions.push('Priority follow-up', 'Notify supervisor if needed');
    }
    else if (lowerBody.includes('invoice') || lowerBody.includes('payment')) {
        draft = `Hi ${senderName},\n\nThank you for your invoice/payment related inquiry. `;
        draft += `I'll review this and get back to you within 24 hours.\n\n`;
        draft += `Best regards`;
        suggestedActions.push('Review invoice', 'Process payment');
    }
    else {
        // Default response
        draft = `Hi ${senderName},\n\nThank you for your email. `;
        
        if (context) {
            draft += `I've reviewed the relevant information and I'm happy to assist.\n\n`;
        } else {
            draft += `I appreciate you reaching out.\n\n`;
        }
        
        draft += `Please let me know if you have any questions.\n\nBest regards`;
    }
    
    // Add user signature if provided
    if (userContext.signature) {
        draft += `\n\n${userContext.signature}`;
    }
    
    return {
        draft: draft,
        tone: tone,
        suggestedActions: suggestedActions
    };
}

/**
 * Index email to knowledge base
 */
async function indexToKnowledgeBase(emailId, content, category = 'email') {
    try {
        // Upsert to Pinecone
        const result = await upsertEmailEmbedding(emailId, content);
        
        // Update email record
        await Email.findOneAndUpdate(
            { messageId: emailId },
            { 
                isEmbedded: true,
                category: category,
                embeddingId: result?.id || emailId
            }
        );
        
        return {
            success: true,
            emailId: emailId,
            indexedAt: new Date().toISOString()
        };
    } catch (error) {
        console.error('Error indexing to knowledge base:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Get response templates
 */
function getResponseTemplates() {
    return {
        meeting_request: {
            template: `Hi {sender_name},\n\nThank you for reaching out about the meeting. I'm happy to discuss this further.\n\nPlease let me know your available times, and I'll send a calendar invite.\n\nBest regards`,
            suggestedActions: ['Schedule meeting', 'Check calendar availability']
        },
        question: {
            template: `Hi {sender_name},\n\nThank you for your question. I'd be happy to help you with this.\n\nPlease let me know if you need any further clarification.\n\nBest regards`,
            suggestedActions: ['Provide detailed information']
        },
        urgent: {
            template: `Hi {sender_name},\n\nI understand this is urgent and I'm addressing it immediately.\n\nI'll get back to you shortly with an update.\n\nBest regards`,
            suggestedActions: ['Priority follow-up']
        },
        invoice: {
            template: `Hi {sender_name},\n\nThank you for your invoice/payment related inquiry. I'll review this and get back to you within 24 hours.\n\nBest regards`,
            suggestedActions: ['Review invoice', 'Process payment']
        },
        thank_you: {
            template: `Hi {sender_name},\n\nYou're welcome! I'm glad I could help.\n\nPlease don't hesitate to reach out if you have any more questions.\n\nBest regards`,
            suggestedActions: ['Follow up if needed']
        }
    };
}

/**
 * Suggest tone adjustment
 */
function suggestToneAdjustment(originalText, sentiment) {
    const suggestions = [];
    
    if (sentiment.sentiment === 'negative') {
        suggestions.push({
            type: 'tone',
            original: 'Direct/assertive',
            suggested: 'Empathetic and understanding',
            reason: 'The recipient seems upset. Consider softening your tone.'
        });
    }
    
    if (sentiment.emotions && sentiment.emotions.includes('anger')) {
        suggestions.push({
            type: 'tone',
            original: 'Normal',
            suggested: 'Apologetic and reassuring',
            reason: 'High emotion detected. Consider acknowledging their concerns first.'
        });
    }
    
    // Check for potentially harsh phrases
    const harshPhrases = [
        { original: 'I don\'t know', suggested: 'I\'ll look into this' },
        { original: 'That\'s not my job', suggested: 'Let me direct you to the right person' },
        { original: 'You should have', suggested: 'In the future' },
        { original: 'This is unacceptable', suggested: 'I understand your concerns' }
    ];
    
    for (const phrase of harshPhrases) {
        if (originalText.toLowerCase().includes(phrase.original.toLowerCase())) {
            suggestions.push({
                type: 'phrase',
                original: phrase.original,
                suggested: phrase.suggested,
                reason: 'Consider using more positive language'
            });
        }
    }
    
    return {
        hasSuggestions: suggestions.length > 0,
        suggestions: suggestions,
        overallTone: sentiment.sentiment === 'positive' ? 'Good' : 
                     sentiment.sentiment === 'negative' ? 'Needs adjustment' : 'Professional'
    };
}

module.exports = {
    searchKnowledgeBase,
    generateResponse,
    indexToKnowledgeBase,
    getResponseTemplates,
    suggestToneAdjustment,
    KB_CATEGORIES
};
