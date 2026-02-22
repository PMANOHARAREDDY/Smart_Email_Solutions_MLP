const mongoose = require('mongoose');

const emailSchema = new mongoose.Schema({
    messageId: {
        type: String,
        required: true,
        unique: true
    },
    provider: {
        type: String,
        enum: ['gmail', 'outlook'],
        required: true,
        default: 'gmail'
    },
    subject: {
        type: String,
        default: ''
    },
    from: {
        type: String,
        required: true
    },
    to: {
        type: String,
        default: ''
    },
    body: {
        type: String,
        default: ''
    },
    date: {
        type: Date,
        required: true
    },
    isEmbedded: {
        type: Boolean,
        default: false
    },
    embeddingId: {
        type: String
    },
    classification: {
        category: {
            type: String,
            default: 'General Communication'
        },
        confidence: {
            type: Number,
            default: 0
        },
        allScores: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        }
    },
    sentiment: {
        sentiment: {
            type: String,
            enum: ['positive', 'neutral', 'negative'],
            default: 'neutral'
        },
        score: {
            type: Number,
            default: 0
        },
        comparative: {
            type: Number,
            default: 0
        },
        emotions: [{
            type: String
        }],
        isRisky: {
            type: Boolean,
            default: false
        }
    },
    sender: {
        email: String,
        domain: String,
        type: {
            type: String,
            enum: ['vip', 'internal', 'external', 'unknown'],
            default: 'unknown'
        },
        isVIP: {
            type: Boolean,
            default: false
        },
        isInternal: {
            type: Boolean,
            default: false
        }
    },
    summary: {
        summary: String,
        sentenceCount: Number,
        originalLength: Number,
        summaryLength: Number
    },
    urgency: {
        score: {
            type: Number,
            default: 0
        },
        level: {
            type: String,
            enum: ['high', 'medium', 'low'],
            default: 'low'
        }
    },
    tasks: [{
        description: String,
        deadline: Date,
        deadlineText: String,
        priority: {
            type: String,
            enum: ['high', 'medium', 'low'],
            default: 'medium'
        },
        isCompleted: {
            type: Boolean,
            default: false
        },
        mentionedPeople: [String]
    }],
    followUp: {
        followUpNeeded: {
            type: Boolean,
            default: false
        },
        reason: String,
        priority: String,
        followedUpAt: Date
    },
    processedAt: Date,
    category: {
        type: String,
        default: 'email'
    }
}, { timestamps: true });

emailSchema.index({ date: -1 });
emailSchema.index({ 'classification.category': 1 });
emailSchema.index({ 'sentiment.sentiment': 1 });
emailSchema.index({ 'sender.type': 1 });
emailSchema.index({ 'urgency.level': 1 });

module.exports = mongoose.model('Email', emailSchema);
