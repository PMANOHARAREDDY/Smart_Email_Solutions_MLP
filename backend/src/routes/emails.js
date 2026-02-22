/**
 * Email AI Routes for Smart Email Solutions
 * Handles classification, summarization, sentiment analysis, and RAG
 */

const express = require('express');
const router = express.Router();
const { processEmail, classifyEmail, analyzeSentiment, summarizeEmail, analyzeSender } = require('../services/aiService');
const { extractTasks, checkFollowUpNeeded, generateReminder } = require('../services/followUpService');
const { generateResponse, suggestToneAdjustment, indexToKnowledgeBase } = require('../services/ragService');
const Email = require('../models/Email');

/**
 * POST /api/emails/process
 * Process an email with all AI services (classification, sentiment, summarization)
 */
router.post('/process', async (req, res) => {
    try {
        const { email, vipContacts } = req.body;
        
        if (!email || !email.messageId) {
            return res.status(400).json({ error: 'Email object with messageId is required' });
        }
        
        const result = await processEmail(email, vipContacts || []);
        
        // Save processed email to database
        await Email.findOneAndUpdate(
            { messageId: email.messageId },
            {
                $set: {
                    classification: result.classification,
                    sentiment: result.sentiment,
                    sender: result.sender,
                    summary: result.summary,
                    urgency: result.urgency,
                    processedAt: result.processedAt
                }
            },
            { upsert: true }
        );
        
        res.json(result);
    } catch (error) {
        console.error('Error processing email:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/emails/classify
 * Classify an email into categories
 */
router.post('/classify', async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }
        
        const result = await classifyEmail(email);
        res.json(result);
    } catch (error) {
        console.error('Error classifying email:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/emails/sentiment
 * Analyze sentiment of an email
 */
router.post('/sentiment', async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }
        
        const result = analyzeSentiment(email);
        res.json(result);
    } catch (error) {
        console.error('Error analyzing sentiment:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/emails/summarize
 * Generate summary of an email
 */
router.post('/summarize', async (req, res) => {
    try {
        const { email, maxLength } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }
        
        const result = summarizeEmail(email, maxLength || 2);
        res.json(result);
    } catch (error) {
        console.error('Error summarizing email:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/emails/sender
 * Analyze sender information
 */
router.post('/sender', async (req, res) => {
    try {
        const { email, vipContacts } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }
        
        const result = analyzeSender(email, vipContacts || []);
        res.json(result);
    } catch (error) {
        console.error('Error analyzing sender:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/emails/extract-tasks
 * Extract tasks and deadlines from email
 */
router.post('/extract-tasks', async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }
        
        const result = extractTasks(email);
        
        // Check if follow-up is needed
        const followUpCheck = checkFollowUpNeeded(email, result.tasks);
        result.followUp = followUpCheck;
        
        res.json(result);
    } catch (error) {
        console.error('Error extracting tasks:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/emails/generate-response
 * Generate RAG-powered response
 */
router.post('/generate-response', async (req, res) => {
    try {
        const { email, userContext } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }
        
        const result = await generateResponse(email, userContext || {});
        res.json(result);
    } catch (error) {
        console.error('Error generating response:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/emails/tone-suggestion
 * Suggest tone adjustments for draft response
 */
router.post('/tone-suggestion', async (req, res) => {
    try {
        const { email, draftText } = req.body;
        
        if (!email || !draftText) {
            return res.status(400).json({ error: 'Email and draftText are required' });
        }
        
        // Analyze sentiment of incoming email
        const sentiment = analyzeSentiment(email);
        
        // Get tone suggestions
        const result = suggestToneAdjustment(draftText, sentiment);
        
        res.json(result);
    } catch (error) {
        console.error('Error suggesting tone:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/emails/index
 * Index email to knowledge base
 */
router.post('/index', async (req, res) => {
    try {
        const { emailId, content, category } = req.body;
        
        if (!emailId || !content) {
            return res.status(400).json({ error: 'emailId and content are required' });
        }
        
        const result = await indexToKnowledgeBase(emailId, content, category || 'email');
        res.json(result);
    } catch (error) {
        console.error('Error indexing email:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /api/emails
 * Get all processed emails
 */
router.get('/', async (req, res) => {
    try {
        const { category, sentiment, page = 1, limit = 20 } = req.query;
        
        const filter = {};
        if (category) filter['classification.category'] = category;
        if (sentiment) filter['sentiment.sentiment'] = sentiment;
        
        const emails = await Email.find(filter)
            .sort({ date: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));
        
        const total = await Email.countDocuments(filter);
        
        res.json({
            emails,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Error fetching emails:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /api/emails/:id
 * Get a specific email by ID
 */
router.get('/:id', async (req, res) => {
    try {
        const email = await Email.findById(req.params.id);
        
        if (!email) {
            return res.status(404).json({ error: 'Email not found' });
        }
        
        res.json(email);
    } catch (error) {
        console.error('Error fetching email:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
