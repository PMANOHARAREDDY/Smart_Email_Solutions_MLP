/**
 * AI Service for Smart Email Solutions
 * Handles classification, sentiment analysis, and summarization
 */

const Sentiment = require('sentiment');
const natural = require('natural');

// Initialize sentiment analyzer
const sentiment = new Sentiment();

// Initialize NLP tools
const tokenizer = new natural.WordTokenizer();
const TfIdf = natural.TfIdf;
const tfidf = new TfIdf();

// Email categories for classification
const EMAIL_CATEGORIES = [
    'Meeting Request',
    'Urgent',
    'Company Info Request',
    'Personal',
    'Newsletter',
    'Promotion',
    'Support Request',
    'Invoice/Payment',
    'Job Application',
    'General Communication'
];

// Sender types
const SENDER_TYPES = {
    VIP: 'vip',
    INTERNAL: 'internal',
    EXTERNAL: 'external',
    UNKNOWN: 'unknown'
};

// VIP domains (configurable)
const VIP_DOMAINS = ['c-level.com', 'executive.com', 'ceo.com', 'cto.com'];

/**
 * Classify email using zero-shot classification approach
 * Uses keyword matching and NLP as a lightweight alternative to BERT
 */
async function classifyEmail(email) {
    try {
        const { subject, body, from } = email;
        const text = `${subject} ${body}`.toLowerCase();
        
        // Calculate scores for each category based on keywords
        const categoryScores = {};
        
        const categoryKeywords = {
            'Meeting Request': ['meeting', 'schedule', 'calendar', 'available', 'appointment', 'discuss', 'call', 'zoom', 'teams', 'video conference'],
            'Urgent': ['urgent', 'asap', 'immediately', 'emergency', 'critical', 'deadline', 'priority'],
            'Company Info Request': ['information', 'details', 'documentation', 'policy', 'procedure', 'report', 'update'],
            'Personal': ['personal', 'private', 'confidential', 'regards', 'best'],
            'Newsletter': ['newsletter', 'subscribe', 'unsubscribe', 'update', 'weekly', 'monthly'],
            'Promotion': ['offer', 'discount', 'sale', 'buy', 'limited time', 'special', 'deal'],
            'Support Request': ['help', 'support', 'issue', 'problem', 'error', 'bug', 'complaint', 'fix'],
            'Invoice/Payment': ['invoice', 'payment', 'bill', 'receipt', 'transaction', 'charge', 'refund'],
            'Job Application': ['resume', 'cv', 'application', 'interview', 'position', 'job', 'hiring', 'candidate'],
            'General Communication': []
        };

        for (const [category, keywords] of Object.entries(categoryKeywords)) {
            let score = 0;
            for (const keyword of keywords) {
                if (text.includes(keyword)) {
                    score += 1;
                }
            }
            categoryScores[category] = score;
        }

        // Find the category with highest score
        let maxScore = -1;
        let bestCategory = 'General Communication';
        
        for (const [category, score] of Object.entries(categoryScores)) {
            if (score > maxScore) {
                maxScore = score;
                bestCategory = category;
            }
        }

        // If no keywords matched, default to General Communication
        if (maxScore === 0) {
            bestCategory = 'General Communication';
        }

        return {
            category: bestCategory,
            confidence: maxScore > 0 ? Math.min(0.9, 0.3 + (maxScore * 0.15)) : 0.3,
            allScores: categoryScores
        };
    } catch (error) {
        console.error('Error classifying email:', error);
        return {
            category: 'General Communication',
            confidence: 0.1,
            error: error.message
        };
    }
}

/**
 * Analyze sentiment of email content
 */
function analyzeSentiment(email) {
    try {
        const { subject, body } = email;
        const text = `${subject} ${body}`;
        
        const result = sentiment.analyze(text);
        
        // Determine sentiment label
        let sentimentLabel;
        let sentimentScore;
        
        if (result.comparative > 0.1) {
            sentimentLabel = 'positive';
            sentimentScore = Math.min(1, result.comparative * 10);
        } else if (result.comparative < -0.1) {
            sentimentLabel = 'negative';
            sentimentScore = Math.max(-1, result.comparative * 10);
        } else {
            sentimentLabel = 'neutral';
            sentimentScore = result.comparative;
        }

        // Detect specific emotions
        const emotions = [];
        const lowerText = text.toLowerCase();
        
        if (lowerText.includes('angry') || lowerText.includes('frustrat') || lowerText.includes('unacceptable')) {
            emotions.push('anger');
        }
        if (lowerText.includes('worried') || lowerText.includes('concern') || lowerText.includes('afraid')) {
            emotions.push('anxiety');
        }
        if (lowerText.includes('happy') || lowerText.includes('excited') || lowerText.includes('wonderful')) {
            emotions.push('happiness');
        }
        if (lowerText.includes('sad') || lowerText.includes('disappoint') || lowerText.includes('unfortunate')) {
            emotions.push('sadness');
        }
        if (lowerText.includes('urgent') || lowerText.includes('asap') || lowerText.includes('immediately')) {
            emotions.push('urgency');
        }

        return {
            sentiment: sentimentLabel,
            score: sentimentScore,
            comparative: result.comparative,
            words: result.positive.length + result.negative.length,
            positiveWords: result.positive,
            negativeWords: result.negative,
            emotions: emotions,
            isRisky: sentimentLabel === 'negative' || emotions.includes('anger') || emotions.includes('urgency')
        };
    } catch (error) {
        console.error('Error analyzing sentiment:', error);
        return {
            sentiment: 'neutral',
            score: 0,
            error: error.message
        };
    }
}

/**
 * Analyze sender (VIP, internal, external)
 */
function analyzeSender(email, vipContacts = []) {
    try {
        const { from } = email;
        
        // Extract email address
        const emailMatch = from.match(/<([^>]+)>/) || from.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/);
        const emailAddress = emailMatch ? emailMatch[1] : from;
        const domain = emailAddress.includes('@') ? emailAddress.split('@')[1].toLowerCase() : '';
        
        // Check if VIP
        const isVIP = vipContacts.includes(emailAddress) || VIP_DOMAINS.some(d => domain.includes(d));
        
        // Check if internal (company domain would be configured)
        const companyDomain = process.env.COMPANY_DOMAIN || 'company.com';
        const isInternal = domain.includes(companyDomain);
        
        // Determine sender type
        let senderType = SENDER_TYPES.UNKNOWN;
        if (isVIP) {
            senderType = SENDER_TYPES.VIP;
        } else if (isInternal) {
            senderType = SENDER_TYPES.INTERNAL;
        } else {
            senderType = SENDER_TYPES.EXTERNAL;
        }

        return {
            email: emailAddress,
            domain: domain,
            type: senderType,
            isVIP: isVIP,
            isInternal: isInternal
        };
    } catch (error) {
        console.error('Error analyzing sender:', error);
        return {
            email: from,
            domain: '',
            type: SENDER_TYPES.UNKNOWN,
            isVIP: false,
            isInternal: false,
            error: error.message
        };
    }
}

/**
 * Generate a brief summary of email content
 * Uses extractive summarization based on TF-IDF
 */
function summarizeEmail(email, maxLength = 2) {
    try {
        const { subject, body } = email;
        
        // Combine subject and body
        const text = `${subject}. ${body}`;
        
        // Tokenize
        const tokens = tokenizer.tokenize(text.toLowerCase());
        
        // Calculate TF-IDF scores
        tfidf.addDocument(tokens);
        
        // Get top sentences
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
        const sentenceScores = sentences.map(sentence => {
            const sentenceTokens = tokenizer.tokenize(sentence.toLowerCase());
            let score = 0;
            sentenceTokens.forEach(token => {
                score += tfidf.tfidf(token, 0);
            });
            return {
                sentence: sentence.trim(),
                score: score,
                wordCount: sentenceTokens.length
            };
        });
        
        // Sort by score and take top sentences
        sentenceScores.sort((a, b) => b.score - a.score);
        const topSentences = sentenceScores.slice(0, maxLength);
        
        // Sort by original order
        topSentences.sort((a, b) => {
            const indexA = text.indexOf(a.sentence);
            const indexB = text.indexOf(b.sentence);
            return indexA - indexB;
        });
        
        const summary = topSentences.map(s => s.sentence).join('. ');
        
        return {
            summary: summary || subject,
            sentenceCount: topSentences.length,
            originalLength: text.length,
            summaryLength: summary.length
        };
    } catch (error) {
        console.error('Error summarizing email:', error);
        return {
            summary: email.subject || 'Unable to generate summary',
            error: error.message
        };
    }
}

/**
 * Calculate urgency score based on multiple factors
 */
function calculateUrgencyScore(email, sentimentResult, classification) {
    try {
        let urgencyScore = 0;
        
        // From sentiment
        if (sentimentResult.emotions && sentimentResult.emotions.includes('urgency')) {
            urgencyScore += 0.3;
        }
        if (sentimentResult.sentiment === 'negative') {
            urgencyScore += 0.2;
        }
        
        // From classification
        if (classification.category === 'Urgent') {
            urgencyScore += 0.4;
        }
        if (classification.category === 'Meeting Request') {
            urgencyScore += 0.2;
        }
        
        // From sender
        const senderType = analyzeSender(email);
        if (senderType.type === SENDER_TYPES.VIP) {
            urgencyScore += 0.3;
        } else if (senderType.type === SENDER_TYPES.INTERNAL) {
            urgencyScore += 0.1;
        }
        
        // Check for explicit urgency keywords
        const text = `${email.subject} ${email.body}`.toLowerCase();
        const urgencyKeywords = ['asap', 'urgent', 'immediately', 'critical', 'deadline today', 'end of day'];
        for (const keyword of urgencyKeywords) {
            if (text.includes(keyword)) {
                urgencyScore += 0.2;
                break;
            }
        }
        
        // Normalize to 0-1
        urgencyScore = Math.min(1, urgencyScore);
        
        return {
            score: urgencyScore,
            level: urgencyScore >= 0.7 ? 'high' : urgencyScore >= 0.4 ? 'medium' : 'low'
        };
    } catch (error) {
        console.error('Error calculating urgency:', error);
        return { score: 0, level: 'low', error: error.message };
    }
}

/**
 * Process email with all AI services
 */
async function processEmail(email, vipContacts = []) {
    try {
        // Run classification
        const classification = await classifyEmail(email);
        
        // Run sentiment analysis
        const sentimentResult = analyzeSentiment(email);
        
        // Analyze sender
        const senderInfo = analyzeSender(email, vipContacts);
        
        // Generate summary
        const summary = summarizeEmail(email);
        
        // Calculate urgency
        const urgency = calculateUrgencyScore(email, sentimentResult, classification);
        
        return {
            messageId: email.messageId,
            classification: classification,
            sentiment: sentimentResult,
            sender: senderInfo,
            summary: summary,
            urgency: urgency,
            processedAt: new Date().toISOString()
        };
    } catch (error) {
        console.error('Error processing email:', error);
        return {
            messageId: email.messageId,
            error: error.message
        };
    }
}

module.exports = {
    classifyEmail,
    analyzeSentiment,
    analyzeSender,
    summarizeEmail,
    calculateUrgencyScore,
    processEmail,
    EMAIL_CATEGORIES,
    SENDER_TYPES
};
