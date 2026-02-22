import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000';

const api = axios.create({
    baseURL: API_BASE_URL,
});

// Health check
export const checkHealth = async () => {
    try {
        const response = await api.get('/health');
        return response.data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

// Email operations
export const sendEmailTest = async (to, subject, text) => {
    try {
        const response = await api.get('/test/email/send', {
            params: { to, subject, text }
        });
        return response.data;
    } catch (error) {
        console.error('Send Email Error:', error);
        throw error;
    }
};

export const fetchEmailsTest = async () => {
    try {
        const response = await api.get('/test/email/fetch');
        return response.data;
    } catch (error) {
        console.error('Fetch Emails Error:', error);
        throw error;
    }
};

export const syncEmailsTest = async () => {
    try {
        const response = await api.get('/test/email/sync');
        return response.data;
    } catch (error) {
        console.error('Sync Emails Error:', error);
        throw error;
    }
};

// AI Processing endpoints
export const processEmail = async (email, vipContacts = []) => {
    try {
        const response = await api.post('/api/emails/process', { email, vipContacts });
        return response.data;
    } catch (error) {
        console.error('Process Email Error:', error);
        throw error;
    }
};

export const classifyEmail = async (email) => {
    try {
        const response = await api.post('/api/emails/classify', { email });
        return response.data;
    } catch (error) {
        console.error('Classify Email Error:', error);
        throw error;
    }
};

export const analyzeSentiment = async (email) => {
    try {
        const response = await api.post('/api/emails/sentiment', { email });
        return response.data;
    } catch (error) {
        console.error('Sentiment Analysis Error:', error);
        throw error;
    }
};

export const summarizeEmail = async (email, maxLength = 2) => {
    try {
        const response = await api.post('/api/emails/summarize', { email, maxLength });
        return response.data;
    } catch (error) {
        console.error('Summarize Email Error:', error);
        throw error;
    }
};

export const analyzeSender = async (email, vipContacts = []) => {
    try {
        const response = await api.post('/api/emails/sender', { email, vipContacts });
        return response.data;
    } catch (error) {
        console.error('Analyze Sender Error:', error);
        throw error;
    }
};

export const extractTasks = async (email) => {
    try {
        const response = await api.post('/api/emails/extract-tasks', { email });
        return response.data;
    } catch (error) {
        console.error('Extract Tasks Error:', error);
        throw error;
    }
};

export const generateResponse = async (email, userContext = {}) => {
    try {
        const response = await api.post('/api/emails/generate-response', { email, userContext });
        return response.data;
    } catch (error) {
        console.error('Generate Response Error:', error);
        throw error;
    }
};

export const getToneSuggestion = async (email, draftText) => {
    try {
        const response = await api.post('/api/emails/tone-suggestion', { email, draftText });
        return response.data;
    } catch (error) {
        console.error('Tone Suggestion Error:', error);
        throw error;
    }
};

export const indexEmail = async (emailId, content, category = 'email') => {
    try {
        const response = await api.post('/api/emails/index', { emailId, content, category });
        return response.data;
    } catch (error) {
        console.error('Index Email Error:', error);
        throw error;
    }
};

export const getEmails = async (filters = {}) => {
    try {
        const response = await api.get('/api/emails', { params: filters });
        return response.data;
    } catch (error) {
        console.error('Get Emails Error:', error);
        throw error;
    }
};

// Calendar endpoints
export const checkAvailability = async (startDate, endDate, userId) => {
    try {
        const response = await api.get('/api/calendar/availability', {
            params: { startDate, endDate, userId }
        });
        return response.data;
    } catch (error) {
        console.error('Check Availability Error:', error);
        throw error;
    }
};

export const suggestMeetingTimes = async (email, duration = 30) => {
    try {
        const response = await api.get('/api/calendar/suggest-times', {
            params: { email: JSON.stringify(email), duration }
        });
        return response.data;
    } catch (error) {
        console.error('Suggest Meeting Times Error:', error);
        throw error;
    }
};

export const createCalendarEvent = async (eventDetails) => {
    try {
        const response = await api.post('/api/calendar/events', eventDetails);
        return response.data;
    } catch (error) {
        console.error('Create Calendar Event Error:', error);
        throw error;
    }
};

export const getUpcomingEvents = async (days = 7) => {
    try {
        const response = await api.get('/api/calendar/events/upcoming', { params: { days } });
        return response.data;
    } catch (error) {
        console.error('Get Upcoming Events Error:', error);
        throw error;
    }
};

export default api;
