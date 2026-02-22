/**
 * Calendar Routes for Smart Email Solutions
 * Handles meeting scheduling and calendar integration
 */

const express = require('express');
const router = express.Router();
const { 
    checkAvailability, 
    suggestMeetingTimes, 
    createCalendarEvent, 
    generateMeetingInvitation,
    getUpcomingEvents 
} = require('../services/calendarService');

/**
 * GET /api/calendar/availability
 * Check calendar availability
 */
router.get('/availability', async (req, res) => {
    try {
        const { startDate, endDate, userId } = req.query;
        
        if (!startDate || !endDate) {
            return res.status(400).json({ error: 'startDate and endDate are required' });
        }
        
        const result = await checkAvailability(new Date(startDate), new Date(endDate), userId);
        res.json(result);
    } catch (error) {
        console.error('Error checking availability:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /api/calendar/suggest-times
 * Suggest meeting times based on email
 */
router.get('/suggest-times', async (req, res) => {
    try {
        const { email, duration } = req.query;
        
        if (!email) {
            return res.status(400).json({ error: 'email is required' });
        }
        
        const emailObj = typeof email === 'string' ? JSON.parse(email) : email;
        const result = await suggestMeetingTimes(emailObj, parseInt(duration) || 30);
        res.json(result);
    } catch (error) {
        console.error('Error suggesting meeting times:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/calendar/events
 * Create a calendar event
 */
router.post('/events', async (req, res) => {
    try {
        const { title, startTime, endTime, attendees, description, location, calendarId } = req.body;
        
        if (!title || !startTime || !endTime) {
            return res.status(400).json({ error: 'title, startTime, and endTime are required' });
        }
        
        const result = await createCalendarEvent({
            title,
            startTime,
            endTime,
            attendees,
            description,
            location,
            calendarId
        });
        
        res.json(result);
    } catch (error) {
        console.error('Error creating calendar event:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /api/calendar/invitation
 * Generate meeting invitation from email
 */
router.post('/invitation', async (req, res) => {
    try {
        const { email, suggestedTime } = req.body;
        
        if (!email || !suggestedTime) {
            return res.status(400).json({ error: 'email and suggestedTime are required' });
        }
        
        const result = generateMeetingInvitation(email, suggestedTime);
        res.json(result);
    } catch (error) {
        console.error('Error generating meeting invitation:', error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /api/calendar/events/upcoming
 * Get upcoming events
 */
router.get('/events/upcoming', async (req, res) => {
    try {
        const { days } = req.query;
        const result = await getUpcomingEvents(parseInt(days) || 7);
        res.json(result);
    } catch (error) {
        console.error('Error getting upcoming events:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
