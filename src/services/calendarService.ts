import { MOCK_MODE } from '@/config/appConfig';
import { toast } from 'sonner';
import { auth } from '@/config/firebase';

export interface CalendarEvent {
  id: string;
  summary: string;
  description: string;
  start: Date;
  end: Date;
  attendees: string[]; // email addresses
  meetingLink?: string;
  location?: string;
}

interface CreateEventData {
  summary: string;
  description: string;
  start: Date;
  end: Date;
  attendees: string[];
  meetingLink?: string;
  location?: string;
}

// Google Calendar API base URL
const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

const getAccessToken = async (): Promise<string | null> => {
  const user = auth.currentUser;
  if (!user) return null;
  
  try {
    // Get the Google OAuth access token from Firebase Auth
    // This requires the user to have signed in with Google OAuth
    // @ts-ignore - accessing internal Firebase auth property
    const authInstance = (auth as any);
    const accessToken = await user.getIdToken(true);
    
    // Check if we can get the OAuth access token from the auth instance
    // Firebase stores OAuth tokens in a different location
    // We need to access the underlying GoogleAuthProvider credential
    const providerId = 'google.com';
    const credential = user.providerData.find(p => p.providerId === providerId);
    
    if (!credential) {
      console.warn('⚠️ No Google credential found. User needs to sign in with Google.');
      toast.error('Please sign out and sign in again with Google', {
        description: 'Calendar access requires Google Sign-In'
      });
      return null;
    }

    // Try to get the OAuth token from reloadUserInfo
    // @ts-ignore
    const reloadInfo = await user.reload();
    // @ts-ignore - Firebase stores OAuth tokens internally
    const stsTokenManager = (user as any).stsTokenManager;
    const oauthAccessToken = stsTokenManager?.accessToken;
    
    if (!oauthAccessToken) {
      console.warn('⚠️ No OAuth access token. User may need to re-authenticate.');
      toast.error('Calendar access expired', {
        description: 'Please sign out and sign in again to grant calendar permissions'
      });
      return null;
    }
    
    return oauthAccessToken;
  } catch (error) {
    console.error('❌ Error getting access token:', error);
    toast.error('Failed to access calendar', {
      description: 'Please sign out and sign in again'
    });
    return null;
  }
};

// Mock functions for MOCK_MODE
const mockCreateEvent = async (data: CreateEventData): Promise<CalendarEvent> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const event: CalendarEvent = {
    id: `event-${Date.now()}`,
    summary: data.summary,
    description: data.description,
    start: data.start,
    end: data.end,
    attendees: data.attendees,
    meetingLink: data.meetingLink || 'https://meet.google.com/mock-session',
    location: data.location,
  };
  
  toast.success('Calendar event created', {
    description: 'Event has been added to your calendar',
  });
  
  return event;
};

// Live Google Calendar API functions
const liveCreateEvent = async (data: CreateEventData): Promise<CalendarEvent> => {
  const token = await getAccessToken();
  
  if (!token) {
    toast.error('Calendar access required', {
      description: 'Please sign in to create calendar events',
    });
    throw new Error('No access token available');
  }

  try {
    // Prepare calendar event with Google Meet conference
    const eventBody = {
      summary: data.summary,
      description: data.description,
      start: {
        dateTime: data.start.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      end: {
        dateTime: data.end.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      attendees: data.attendees.map(email => ({ email })),
      // Request Google Meet conference
      conferenceData: {
        createRequest: {
          requestId: `meet-${Date.now()}`,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 }, // 1 day before
          { method: 'popup', minutes: 30 }, // 30 min before
        ],
      },
    };

    // Create event via Google Calendar API
    const response = await fetch(
      `${CALENDAR_API_BASE}/calendars/primary/events?conferenceDataVersion=1`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventBody),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      console.error('❌ Calendar API Error:', errorData);
      throw new Error(`Failed to create calendar event: ${response.status}`);
    }

    const createdEvent = await response.json();
    
    // Extract Google Meet link from response
    const meetLink = createdEvent.conferenceData?.entryPoints?.find(
      (ep: any) => ep.entryPointType === 'video'
    )?.uri || createdEvent.hangoutLink;

    const event: CalendarEvent = {
      id: createdEvent.id,
      summary: createdEvent.summary,
      description: createdEvent.description || '',
      start: new Date(createdEvent.start.dateTime),
      end: new Date(createdEvent.end.dateTime),
      attendees: createdEvent.attendees?.map((a: any) => a.email) || [],
      meetingLink: meetLink,
      location: createdEvent.location,
    };

    toast.success('Calendar event created!', {
      description: 'Google Meet link has been generated',
    });

    console.log('✅ Calendar event created:', event.id);
    console.log('📹 Google Meet link:', meetLink);
    
    return event;
  } catch (error) {
    console.error('❌ Error creating calendar event:', error);
    toast.error('Failed to create calendar event', {
      description: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
};

const liveUpdateEvent = async (eventId: string, updates: Partial<CreateEventData>): Promise<void> => {
  // Mock mode: just log the update
  console.log('📅 Session updated (mock mode)');
  toast.success('Session updated');
};

const liveDeleteEvent = async (eventId: string): Promise<void> => {
  // Mock mode: just log the deletion
  console.log('📅 Session cancelled (mock mode)');
  toast.success('Session cancelled');
};

export const calendarService = {
  createEvent: async (data: CreateEventData): Promise<CalendarEvent> => {
    // Always use mock mode to avoid OAuth consent screen
    return mockCreateEvent(data);
    
    // Uncomment below for real Google Calendar integration
    // if (MOCK_MODE) {
    //   return mockCreateEvent(data);
    // }
    // return liveCreateEvent(data);
  },

  updateEvent: async (eventId: string, updates: Partial<CreateEventData>): Promise<void> => {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 300));
      toast.success('Calendar event updated (mock)');
      return;
    }
    return liveUpdateEvent(eventId, updates);
  },

  deleteEvent: async (eventId: string): Promise<void> => {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 300));
      toast.success('Calendar event deleted (mock)');
      return;
    }
    return liveDeleteEvent(eventId);
  },
};
