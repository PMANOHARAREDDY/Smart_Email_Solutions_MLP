/**
 * Calendar Service for Smart Email Solutions
 * Handles meeting scheduling with Google Calendar integration
 */

// Calendar event status
const EVENT_STATUS = {
    CONFIRMED: 'confirmed',
    TENTATIVE: 'tentative',
    CANCELLED: 'cancelled'
};

// Meeting duration options (in minutes)
const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120];

/**
 * Check calendar availability (placeholder - would integrate with Google Calendar API)
 */
async function checkAvailability(startDate, endDate, userId = null) {
    try {
        // This is a placeholder implementation
        // In production, this would call Google Calendar API
        // https://developers.google.com/calendar/api/v3/reference/freeBusy
        
        console.log(`Checking availability from ${startDate} to ${endDate}`);
        
        // Return mock availability
        const slots = generateMockAvailability(startDate, endDate);
        
        return {
            available: slots.length > 0,
            slots: slots,
            checkedAt: new Date().toISOString()
        };
    } catch (error) {
        console.error('Error checking availability:', error);
        return {
            available: false,
            slots: [],
            error: error.message
        };
    }
}

/**
 * Generate mock availability slots
 */
function generateMockAvailability(startDate, endDate) {
    const slots = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Generate slots for the next few days
    let current = new Date(start);
    current.setHours(9, 0, 0, 0); // Start at 9 AM
    
    const endOfDay = new Date(current);
    endOfDay.setHours(17, 0, 0, 0); // End at 5 PM
    
    while (current < end && current < endOfDay) {
        // Add 30-minute slots
        slots.push({
            start: new Date(current),
            end: new Date(current.getTime() + 30 * 60 * 1000),
            available: Math.random() > 0.3 // 70% chance available
        });
        
        current.setMinutes(current.getMinutes() + 30);
    }
    
    return slots.filter(slot => slot.available);
}

/**
 * Extract meeting time from email
 */
function extractMeetingTime(email) {
    try {
        const { subject, body } = email;
        const text = `${subject} ${body}`;
        
        // Extract date patterns
        const datePatterns = [
            /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/,
            /(\d{1,2})-(\d{1,2})-(\d{2,4})/,
            /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+(\d{1,2})/i
        ];
        
        // Extract time patterns
        const timePatterns = [
            /(\d{1,2}):(\d{2})\s*(am|pm)?/i,
            /at\s+(\d{1,2})\s*(am|pm)/i
        ];
        
        // Extract duration
        const durationPatterns = [
            /(\d+)\s*(minute|min|hour|hr)s?/i,
            /for\s+(\d+)\s*(minute|min|hour|hr)s?/i
        ];
        
        let extractedDate = null;
        let extractedTime = null;
        let duration = 30; // Default 30 minutes
        
        // Try to extract date
        for (const pattern of datePatterns) {
            const match = text.match(pattern);
            if (match) {
                extractedDate = new Date(match[0]);
                if (!isNaN(extractedDate.getTime())) {
                    break;
                }
            }
        }
        
        // Try to extract time
        for (const pattern of timePatterns) {
            const match = text.match(pattern);
            if (match) {
                let hours = parseInt(match[1]);
                const minutes = match[2] ? parseInt(match[2]) : 0;
                const period = match[3] ? match[3].toLowerCase() : null;
                
                if (period === 'pm' && hours < 12) {
                    hours += 12;
                } else if (period === 'am' && hours === 12) {
                    hours = 0;
                }
                
                extractedTime = { hours, minutes };
                break;
            }
        }
        
        // Try to extract duration
        for (const pattern of durationPatterns) {
            const match = text.match(pattern);
            if (match) {
                const value = parseInt(match[1]);
                const unit = match[2].toLowerCase();
                
                if (unit.startsWith('hour') || unit.startsWith('hr')) {
                    duration = value * 60;
                } else {
                    duration = value;
                }
                break;
            }
        }
        
        // Check for meeting keywords
        const meetingKeywords = ['meeting', 'call', 'discussion', 'sync', 'conference', 'zoom', 'teams'];
        const hasMeetingKeyword = meetingKeywords.some(k => text.toLowerCase().includes(k));
        
        if (!hasMeetingKeyword) {
            return null;
        }
        
        return {
            date: extractedDate,
            time: extractedTime,
            duration: duration,
            hasDate: !!extractedDate,
            hasTime: !!extractedTime,
            confidence: (extractedDate ? 0.5 : 0) + (extractedTime ? 0.3 : 0) + (hasMeetingKeyword ? 0.2 : 0)
        };
    } catch (error) {
        console.error('Error extracting meeting time:', error);
        return null;
    }
}

/**
 * Suggest meeting times based on email
 */
async function suggestMeetingTimes(email, preferredDuration = 30) {
    try {
        // Extract meeting time from email
        const extractedTime = extractMeetingTime(email);
        
        // Get available slots
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + 7); // Next 7 days
        
        const availability = await checkAvailability(startDate, endDate);
        
        // Filter slots matching extracted time if available
        let suggestedSlots = availability.slots;
        
        if (extractedTime && extractedTime.hasDate) {
            // Filter for the specific date
            const targetDate = extractedTime.date.toDateString();
            suggestedSlots = suggestedSlots.filter(slot => 
                slot.start.toDateString() === targetDate
            );
        }
        
        // If no specific time requested, just return available slots
        if (!extractedTime || !extractedTime.hasTime) {
            return {
                suggestions: suggestedSlots.slice(0, 5).map(slot => ({
                    start: slot.start.toISOString(),
                    end: slot.end.toISOString(),
                    duration: 30
                })),
                extractedInfo: extractedTime,
                generatedAt: new Date().toISOString()
            };
        }
        
        // Find slots close to requested time
        const targetHours = extractedTime.time.hours;
        const targetMinutes = extractedTime.time.minutes;
        
        suggestedSlots = suggestedSlots.filter(slot => {
            const slotHours = slot.start.getHours();
            const slotMinutes = slot.start.getMinutes();
            
            // Within 2 hours of requested time
            const diff = Math.abs((slotHours * 60 + slotMinutes) - (targetHours * 60 + targetMinutes));
            return diff <= 120;
        });
        
        return {
            suggestions: suggestedSlots.slice(0, 5).map(slot => ({
                start: slot.start.toISOString(),
                end: slot.end.toISOString(),
                duration: extractedTime.duration || preferredDuration
            })),
            extractedInfo: extractedTime,
            generatedAt: new Date().toISOString()
        };
    } catch (error) {
        console.error('Error suggesting meeting times:', error);
        return {
            suggestions: [],
            error: error.message
        };
    }
}

/**
 * Create calendar event (placeholder - would integrate with Google Calendar API)
 */
async function createCalendarEvent(eventDetails) {
    try {
        const {
            title,
            startTime,
            endTime,
            attendees,
            description,
            location,
            calendarId = 'primary'
        } = eventDetails;
        
        // This is a placeholder implementation
        // In production, this would call Google Calendar API
        // https://developers.google.com/calendar/api/v3/reference/events/insert
        
        console.log(`Creating calendar event: ${title}`);
        
        // Mock event creation
        const eventId = `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return {
            success: true,
            eventId: eventId,
            event: {
                id: eventId,
                title: title,
                start: startTime,
                end: endTime,
                attendees: attendees || [],
                description: description || '',
                location: location || '',
                status: EVENT_STATUS.CONFIRMED,
                createdAt: new Date().toISOString()
            }
        };
    } catch (error) {
        console.error('Error creating calendar event:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Generate meeting invitation draft
 */
function generateMeetingInvitation(email, suggestedTime) {
    try {
        // Extract sender info
        const senderMatch = email.from.match(/^([^<]+)/);
        const senderName = senderMatch ? senderMatch[0].trim() : 'Attendee';
        
        // Extract email for attendee
        const emailMatch = email.from.match(/<([^>]+)>/);
        const senderEmail = emailMatch ? emailMatch[1] : email.from;
        
        const startTime = new Date(suggestedTime.start);
        const endTime = new Date(suggestedTime.end);
        
        const invitation = {
            title: `Meeting: ${email.subject}`,
            description: `Meeting to discuss: ${email.body.substring(0, 500)}`,
            start: startTime.toISOString(),
            end: endTime.toISOString(),
            attendees: [senderEmail],
            location: '', // Could be enhanced to suggest location
            duration: suggestedTime.duration || 30
        };
        
        return {
            invitation: invitation,
            emailDraft: `Hi ${senderName},\n\nI'd like to schedule a meeting to discuss "${email.subject}".\n\n`
                + `Proposed Time: ${startTime.toLocaleString()}\n`
                + `Duration: ${invitation.duration} minutes\n\n`
                + `Please let me know if this works for you or suggest an alternative time.\n\nBest regards`
        };
    } catch (error) {
        console.error('Error generating meeting invitation:', error);
        return {
            error: error.message
        };
    }
}

/**
 * Get upcoming events (placeholder)
 */
async function getUpcomingEvents(days = 7) {
    try {
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + days);
        
        // This would call Google Calendar API in production
        // Mock events for now
        const events = [
            {
                id: 'event_1',
                title: 'Team Standup',
                start: new Date().toISOString(),
                end: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
                attendees: ['team@company.com']
            }
        ];
        
        return {
            events: events,
            fetchedAt: new Date().toISOString()
        };
    } catch (error) {
        console.error('Error getting upcoming events:', error);
        return {
            events: [],
            error: error.message
        };
    }
}

module.exports = {
    checkAvailability,
    extractMeetingTime,
    suggestMeetingTimes,
    createCalendarEvent,
    generateMeetingInvitation,
    getUpcomingEvents,
    EVENT_STATUS,
    DURATION_OPTIONS
};
