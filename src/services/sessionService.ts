import { collection, doc, addDoc, updateDoc, deleteDoc, getDocs, query, where, onSnapshot, Timestamp, getDoc } from 'firebase/firestore';
import { db, auth } from '@/config/firebase';
import { MOCK_MODE } from '@/config/appConfig';
import { toast } from 'sonner';
import { chatService } from './chatService';

/**
 * Generate Google Calendar prefilled event URL
 * Opens in new tab for user to confirm and add Meet link
 */
const generateGoogleCalendarURL = (sessionData: {
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  location?: string;
  guestEmails?: string[];
}): string => {
  const formatDateForGoogle = (date: Date): string => {
    return date.toISOString().replace(/-|:|\\.\\d+/g, '');
  };

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: sessionData.title,
    details: sessionData.description,
    location: sessionData.location || 'Online',
    dates: `${formatDateForGoogle(sessionData.startTime)}/${formatDateForGoogle(sessionData.endTime)}`,
    add: sessionData.guestEmails?.join(',') || '',
  });

  return `https://calendar.google.com/calendar/u/0/r/eventedit?${params.toString()}`;
};

export interface Session {
  id: string;
  requestId: string;
  participants: string[]; // [userId1, userId2]
  requesterSkill: string;
  receiverSkill: string;
  scheduledDate: Date;
  duration: number; // minutes
  meetingType: 'video' | 'in-person';
  meetingLink?: string;
  location?: string;
  googleEventId?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: Date;
  createdBy: string;
}

interface CreateSessionData {
  requestId: string;
  participants: string[];
  requesterSkill: string;
  receiverSkill: string;
  scheduledDate: Date;
  duration: number;
  meetingType: 'video' | 'in-person';
  meetingLink?: string;
  location?: string;
  googleEventId?: string;
}

// Mock data for MOCK_MODE
let mockSessions: Session[] = [];

const mockCreateSession = async (data: CreateSessionData): Promise<Session> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const currentUserId = auth.currentUser?.uid || 'mock-user';
  const session: Session = {
    id: `session-${Date.now()}`,
    ...data,
    status: 'scheduled',
    createdAt: new Date(),
    createdBy: currentUserId,
  };
  
  mockSessions.push(session);
  return session;
};

const mockGetSessions = async (): Promise<Session[]> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  const currentUserId = auth.currentUser?.uid || 'mock-user';
  return mockSessions.filter(s => s.participants.includes(currentUserId));
};

// Live Firebase functions
const liveCreateSession = async (data: CreateSessionData): Promise<Session> => {
  try {
    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId) throw new Error('Not authenticated');

    // Filter out undefined values for Firestore
    const sessionData: any = {
      requestId: data.requestId,
      participants: data.participants,
      requesterSkill: data.requesterSkill,
      receiverSkill: data.receiverSkill,
      scheduledDate: Timestamp.fromDate(data.scheduledDate),
      duration: data.duration,
      meetingType: data.meetingType,
      status: 'scheduled',
      createdAt: Timestamp.fromDate(new Date()),
      createdBy: currentUserId,
    };

    // Only add optional fields if they have values
    if (data.meetingLink) sessionData.meetingLink = data.meetingLink;
    if (data.location) sessionData.location = data.location;
    if (data.googleEventId) sessionData.googleEventId = data.googleEventId;

    const docRef = await addDoc(collection(db, 'sessions'), sessionData);
    
    return {
      id: docRef.id,
      ...data,
      status: 'scheduled',
      createdAt: new Date(),
      createdBy: currentUserId,
    };
  } catch (error: any) {
    console.error('❌ Error creating session:', error);
    throw new Error(`Failed to create session: ${error.message}`);
  }
};

const liveGetSessions = async (): Promise<Session[]> => {
  try {
    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId) throw new Error('Not authenticated');

    const sessionsRef = collection(db, 'sessions');
    const q = query(sessionsRef, where('participants', 'array-contains', currentUserId));
    const snapshot = await getDocs(q);

    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        requestId: data.requestId,
        participants: data.participants,
        requesterSkill: data.requesterSkill,
        receiverSkill: data.receiverSkill,
        scheduledDate: data.scheduledDate?.toDate() || new Date(),
        duration: data.duration,
        meetingType: data.meetingType,
        meetingLink: data.meetingLink,
        location: data.location,
        googleEventId: data.googleEventId,
        status: data.status,
        createdAt: data.createdAt?.toDate() || new Date(),
        createdBy: data.createdBy,
      } as Session;
    });
  } catch (error: any) {
    console.error('❌ Error fetching sessions:', error);
    throw new Error(`Failed to fetch sessions: ${error.message}`);
  }
};

const liveUpdateSession = async (sessionId: string, updates: Partial<Session>): Promise<void> => {
  try {
    const sessionRef = doc(db, 'sessions', sessionId);
    
    const updateData: any = { ...updates };
    if (updates.scheduledDate) {
      updateData.scheduledDate = Timestamp.fromDate(updates.scheduledDate);
    }
    
    await updateDoc(sessionRef, updateData);
  } catch (error: any) {
    console.error('❌ Error updating session:', error);
    throw new Error(`Failed to update session: ${error.message}`);
  }
};

const liveDeleteSession = async (sessionId: string): Promise<void> => {
  try {
    const sessionRef = doc(db, 'sessions', sessionId);
    await deleteDoc(sessionRef);
  } catch (error: any) {
    console.error('❌ Error deleting session:', error);
    throw new Error(`Failed to delete session: ${error.message}`);
  }
};

const liveGetSession = async (sessionId: string): Promise<Session | null> => {
  try {
    const sessionRef = doc(db, 'sessions', sessionId);
    const snapshot = await getDoc(sessionRef);
    
    if (!snapshot.exists()) return null;
    
    const data = snapshot.data();
    return {
      id: snapshot.id,
      requestId: data.requestId,
      participants: data.participants,
      requesterSkill: data.requesterSkill,
      receiverSkill: data.receiverSkill,
      scheduledDate: data.scheduledDate?.toDate() || new Date(),
      duration: data.duration,
      meetingType: data.meetingType,
      meetingLink: data.meetingLink,
      location: data.location,
      googleEventId: data.googleEventId,
      status: data.status,
      createdAt: data.createdAt?.toDate() || new Date(),
      createdBy: data.createdBy,
    } as Session;
  } catch (error: any) {
    console.error('❌ Error fetching session:', error);
    throw new Error(`Failed to fetch session: ${error.message}`);
  }
};

// Real-time listener
const liveOnSessionsChange = (callback: (sessions: Session[]) => void): (() => void) => {
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) return () => {};

  const sessionsRef = collection(db, 'sessions');
  const q = query(sessionsRef, where('participants', 'array-contains', currentUserId));

  return onSnapshot(q, (snapshot) => {
    const sessions = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        requestId: data.requestId,
        participants: data.participants,
        requesterSkill: data.requesterSkill,
        receiverSkill: data.receiverSkill,
        scheduledDate: data.scheduledDate?.toDate() || new Date(),
        duration: data.duration,
        meetingType: data.meetingType,
        meetingLink: data.meetingLink,
        location: data.location,
        googleEventId: data.googleEventId,
        status: data.status,
        createdAt: data.createdAt?.toDate() || new Date(),
        createdBy: data.createdBy,
      } as Session;
    });
    callback(sessions);
  });
};

export const sessionService = {
  createSession: async (data: CreateSessionData): Promise<Session> => {
    if (MOCK_MODE) {
      return mockCreateSession(data);
    }
    return liveCreateSession(data);
  },

  getSessions: async (): Promise<Session[]> => {
    if (MOCK_MODE) {
      return mockGetSessions();
    }
    return liveGetSessions();
  },

  getSession: async (sessionId: string): Promise<Session | null> => {
    if (MOCK_MODE) {
      return mockSessions.find(s => s.id === sessionId) || null;
    }
    return liveGetSession(sessionId);
  },

  updateSession: async (sessionId: string, updates: Partial<Session>): Promise<void> => {
    if (MOCK_MODE) {
      const index = mockSessions.findIndex(s => s.id === sessionId);
      if (index !== -1) {
        mockSessions[index] = { ...mockSessions[index], ...updates };
      }
      return;
    }
    return liveUpdateSession(sessionId, updates);
  },

  cancelSession: async (sessionId: string): Promise<void> => {
    if (MOCK_MODE) {
      const index = mockSessions.findIndex(s => s.id === sessionId);
      if (index !== -1) {
        mockSessions[index].status = 'cancelled';
      }
      toast.success('Session cancelled');
      return;
    }
    await liveUpdateSession(sessionId, { status: 'cancelled' });
    toast.success('Session cancelled');
  },

  completeSession: async (sessionId: string): Promise<void> => {
    if (MOCK_MODE) {
      const index = mockSessions.findIndex(s => s.id === sessionId);
      if (index !== -1) {
        mockSessions[index].status = 'completed';
      }
      toast.success('Session marked as completed');
      return;
    }
    await liveUpdateSession(sessionId, { status: 'completed' });
    toast.success('Session marked as completed');
  },

  deleteSession: async (sessionId: string): Promise<void> => {
    if (MOCK_MODE) {
      mockSessions = mockSessions.filter(s => s.id !== sessionId);
      return;
    }
    return liveDeleteSession(sessionId);
  },

  onSessionsChange: (callback: (sessions: Session[]) => void): (() => void) => {
    if (MOCK_MODE) {
      callback(mockSessions.filter(s => s.participants.includes(auth.currentUser?.uid || 'mock-user')));
      return () => {};
    }
    return liveOnSessionsChange(callback);
  },

  /**
   * Schedule session with Google Calendar prefilled link
   * Opens Google Calendar in new tab and saves session data
   * Sends automatic chat notification to other participant
   */
  scheduleWithGoogleCalendar: async (data: CreateSessionData & { 
    title: string; 
    description: string; 
    otherUserName: string;
    otherUserEmail: string;
  }): Promise<Session> => {
    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId) throw new Error('Not authenticated');

    // Create session in database first
    const session = await sessionService.createSession(data);

    // Generate Google Calendar URL
    const calendarURL = generateGoogleCalendarURL({
      title: data.title,
      description: data.description,
      startTime: data.scheduledDate,
      endTime: new Date(data.scheduledDate.getTime() + data.duration * 60000),
      location: data.meetingType === 'video' ? 'Online - Google Meet will be added' : data.location,
      guestEmails: [data.otherUserEmail],
    });

    // Open Google Calendar in new tab
    const newWindow = window.open(calendarURL, '_blank');
    
    if (newWindow) {
      toast.success('Google Calendar opened', {
        description: 'Save the event to add a Google Meet link automatically.',
      });
    } else {
      toast.error('Popup blocked', {
        description: 'Please allow popups to schedule sessions.',
      });
    }

    // Send automatic chat notification to other participant
    try {
      const otherUserId = data.participants.find(id => id !== currentUserId);
      if (otherUserId) {
        // Create or get conversation
        const conversationId = await chatService.createConversation([currentUserId, otherUserId]);
        
        // Format session details
        const dateStr = data.scheduledDate.toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
        const timeStr = data.scheduledDate.toLocaleTimeString('en-US', { 
          hour: 'numeric', 
          minute: '2-digit',
          hour12: true 
        });
        
        const message = `📅 SESSION SCHEDULED!\n\n` +
          `Skills: ${data.requesterSkill} ↔ ${data.receiverSkill}\n\n` +
          `📆 Date: ${dateStr}\n` +
          `🕐 Time: ${timeStr}\n` +
          `⏱️ Duration: ${data.duration} minutes\n` +
          `${data.meetingType === 'video' ? '💻 Type: Video Call' : '📍 Type: In-Person'}\n` +
          `${data.location ? `📍 Location: ${data.location}\n` : ''}\n` +
          `🔗 Add to your Google Calendar:\nhttps://calendar.google.com/calendar/u/0/r\n\n` +
          `Click the link above to add this session to your calendar and create a Google Meet link!`;
        
        await chatService.sendMessage(conversationId, message);
        
        toast.success('Notification sent', {
          description: `${data.otherUserName} will be notified via chat.`,
        });
      }
    } catch (error) {
      console.error('Failed to send chat notification:', error);
      // Don't fail the whole operation if chat fails
    }

    return session;
  },

  /**
   * Auto-update session statuses based on current time
   */
  autoUpdateSessionStatuses: (sessions: Session[]): Session[] => {
    const now = new Date();
    return sessions.map(session => {
      const endTime = new Date(session.scheduledDate.getTime() + session.duration * 60000);
      
      // Auto-complete past scheduled sessions
      if (session.status === 'scheduled' && now > endTime) {
        return { ...session, status: 'completed' as const };
      }
      
      return session;
    });
  },
};
