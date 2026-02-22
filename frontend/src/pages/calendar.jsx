import React, { useState, useEffect } from 'react';
import { checkAvailability, getUpcomingEvents, createCalendarEvent } from '../api';

const Calendar = () => {
    const [availability, setAvailability] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [eventTitle, setEventTitle] = useState('');
    const [createdEvent, setCreatedEvent] = useState(null);

    useEffect(() => {
        loadAvailability();
        loadEvents();
    }, []);

    const loadAvailability = async () => {
        setLoading(true);
        try {
            const startDate = new Date().toISOString();
            const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
            const result = await checkAvailability(startDate, endDate);
            setAvailability(result.slots || []);
        } catch (error) {
            console.error('Error loading availability:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadEvents = async () => {
        try {
            const result = await getUpcomingEvents(7);
            setEvents(result.events || []);
        } catch (error) {
            console.error('Error loading events:', error);
        }
    };

    const handleCreateEvent = async () => {
        if (!selectedSlot || !eventTitle) {
            alert('Please select a time slot and enter event title');
            return;
        }
        
        setLoading(true);
        try {
            const result = await createCalendarEvent({
                title: eventTitle,
                startTime: selectedSlot.start,
                endTime: selectedSlot.end,
                description: 'Created from Smart Email Solutions'
            });
            
            if (result.success) {
                setCreatedEvent(result.event);
                alert('Event created successfully!');
                loadEvents();
            }
        } catch (error) {
            console.error('Error creating event:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
            <h2>Meeting Scheduler</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {/* Availability */}
                <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
                    <h3>Available Time Slots</h3>
                    <p style={{ color: '#666', marginBottom: '15px' }}>
                        Next 7 days availability
                    </p>
                    
                    {loading ? (
                        <div>Loading...</div>
                    ) : availability.length === 0 ? (
                        <div>No available slots found</div>
                    ) : (
                        <div style={{ maxHeight: '400px', overflow: 'auto' }}>
                            {availability.map((slot, index) => (
                                <div 
                                    key={index}
                                    onClick={() => setSelectedSlot(slot)}
                                    style={{
                                        padding: '10px',
                                        border: selectedSlot === slot ? '2px solid #007bff' : '1px solid #ccc',
                                        borderRadius: '5px',
                                        marginBottom: '5px',
                                        cursor: 'pointer',
                                        background: selectedSlot === slot ? '#e6f3ff' : 'white'
                                    }}
                                >
                                    <strong>{new Date(slot.start).toLocaleDateString()}</strong>
                                    <br />
                                    {new Date(slot.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - 
                                    {new Date(slot.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Create Event */}
                <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
                    <h3>Schedule Meeting</h3>
                    
                    {selectedSlot ? (
                        <div>
                            <div style={{ marginBottom: '15px', padding: '10px', background: '#f0f0f0', borderRadius: '5px' }}>
                                <p><strong>Selected Time:</strong></p>
                                <p>{new Date(selectedSlot.start).toLocaleDateString()}</p>
                                <p>{new Date(selectedSlot.start).toLocaleTimeString()} - {new Date(selectedSlot.end).toLocaleTimeString()}</p>
                            </div>
                            
                            <div style={{ marginBottom: '15px' }}>
                                <label style={{ display: 'block', marginBottom: '5px' }}>Meeting Title:</label>
                                <input 
                                    type="text"
                                    value={eventTitle}
                                    onChange={(e) => setEventTitle(e.target.value)}
                                    placeholder="Enter meeting title"
                                    style={{ width: '100%', padding: '8px' }}
                                />
                            </div>
                            
                            <button 
                                onClick={handleCreateEvent}
                                disabled={loading || !eventTitle}
                                style={{ 
                                    padding: '10px 20px', 
                                    background: '#007bff', 
                                    color: 'white', 
                                    border: 'none', 
                                    borderRadius: '5px',
                                    cursor: loading ? 'not-allowed' : 'pointer'
                                }}
                            >
                                {loading ? 'Creating...' : 'Create Event'}
                            </button>
                        </div>
                    ) : (
                        <p>Select a time slot to schedule a meeting</p>
                    )}

                    {createdEvent && (
                        <div style={{ marginTop: '20px', padding: '10px', background: '#d4edda', borderRadius: '5px' }}>
                            <h4>Event Created!</h4>
                            <p><strong>ID:</strong> {createdEvent.id}</p>
                            <p><strong>Title:</strong> {createdEvent.title}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Upcoming Events */}
            <div style={{ marginTop: '30px', border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
                <h3>Upcoming Events</h3>
                {events.length === 0 ? (
                    <p>No upcoming events</p>
                ) : (
                    <div>
                        {events.map((event, index) => (
                            <div 
                                key={index}
                                style={{
                                    padding: '15px',
                                    border: '1px solid #ccc',
                                    borderRadius: '5px',
                                    marginBottom: '10px'
                                }}
                            >
                                <h4>{event.title}</h4>
                                <p>
                                    {new Date(event.start).toLocaleDateString()} | 
                                    {new Date(event.start).toLocaleTimeString()} - 
                                    {new Date(event.end).toLocaleTimeString()}
                                </p>
                                {event.attendees && (
                                    <p><strong>Attendees:</strong> {event.attendees.join(', ')}</p>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Calendar;
